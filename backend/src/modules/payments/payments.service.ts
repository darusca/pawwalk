import { Injectable, NotFoundException, BadRequestException, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ConfigService } from '@nestjs/config';
import Stripe from 'stripe';
import { Payment, PaymentStatus } from '../../database/entities/payment.entity';
import { WalkBooking, WalkStatus } from '../../database/entities/walk-booking.entity';
import { User } from '../../database/entities/user.entity';
import { NotificationsService } from '../notifications/notifications.service';

@Injectable()
export class PaymentsService {
  private stripe: Stripe;
  private readonly logger = new Logger(PaymentsService.name);

  constructor(
    @InjectRepository(Payment) private paymentRepo: Repository<Payment>,
    @InjectRepository(WalkBooking) private bookingRepo: Repository<WalkBooking>,
    @InjectRepository(User) private userRepo: Repository<User>,
    private config: ConfigService,
    private notificationsService: NotificationsService
  ) {
    this.stripe = new Stripe(this.config.get('stripe.secretKey')!, {
      apiVersion: '2023-10-16',
    });
  }

  // Step 1: Create PaymentIntent — called when owner confirms booking
  async createPaymentIntent(
    bookingId: string,
    ownerId: string
  ): Promise<{ clientSecret: string; paymentIntentId: string }> {
    const booking = await this.bookingRepo.findOne({
      where: { id: bookingId, ownerId },
      relations: ['walker'],
    });
    if (!booking) throw new NotFoundException('Booking not found');
    if (booking.status === WalkStatus.CANCELLED) {
      throw new BadRequestException('Cannot pay for a cancelled booking');
    }

    // Ensure walker has a Stripe Connect account for the transfer
    if (!booking.walker.stripeAccountId) {
      throw new BadRequestException('Walker has not set up their payout account');
    }

    const amountCents = Math.round(booking.totalAmount * 100);

    const intent = await this.stripe.paymentIntents.create({
      amount: amountCents,
      currency: this.config.get('stripe.currency')!,
      metadata: { bookingId, ownerId, walkerId: booking.walkerId },
      // Automatic transfer to walker on capture
      transfer_data: {
        destination: booking.walker.stripeAccountId,
        amount: Math.round(booking.walkerEarnings * 100),
      },
    });

    // Record pending payment
    const payment = this.paymentRepo.create({
      bookingId,
      amount: booking.totalAmount,
      currency: this.config.get('stripe.currency')!,
      status: PaymentStatus.PENDING,
      stripePaymentIntentId: intent.id,
    });
    await this.paymentRepo.save(payment);

    return { clientSecret: intent.client_secret!, paymentIntentId: intent.id };
  }

  // Step 2: Stripe webhook — payment_intent.succeeded
  async handlePaymentSuccess(paymentIntentId: string): Promise<void> {
    const payment = await this.paymentRepo.findOne({
      where: { stripePaymentIntentId: paymentIntentId },
      relations: ['booking', 'booking.walker', 'booking.owner'],
    });
    if (!payment) return;

    payment.status = PaymentStatus.CAPTURED;
    await this.paymentRepo.save(payment);

    const { booking } = payment;

    await this.notificationsService.sendToUser(booking.ownerId, {
      title: '💳 Payment Confirmed',
      body: `Payment of $${payment.amount} processed successfully.`,
      data: { bookingId: booking.id, type: 'payment_confirmed' },
    });

    await this.notificationsService.sendToUser(booking.walkerId, {
      title: '💰 Earnings Incoming!',
      body: `$${booking.walkerEarnings} will be transferred to your account.`,
      data: { bookingId: booking.id, type: 'earning_confirmed' },
    });
  }

  // Stripe webhook — payment_intent.payment_failed
  async handlePaymentFailed(paymentIntentId: string): Promise<void> {
    const payment = await this.paymentRepo.findOne({
      where: { stripePaymentIntentId: paymentIntentId },
    });
    if (!payment) return;
    payment.status = PaymentStatus.FAILED;
    await this.paymentRepo.save(payment);
  }

  async getEarnings(walkerId: string) {
    const results = await this.paymentRepo
      .createQueryBuilder('p')
      .innerJoin('p.booking', 'b')
      .where('b.walkerId = :walkerId', { walkerId })
      .andWhere('p.status = :status', { status: PaymentStatus.CAPTURED })
      .select([
        'SUM(b.walkerEarnings) AS "totalEarned"',
        `SUM(CASE WHEN p.createdAt >= NOW() - INTERVAL '7 days' THEN b.walkerEarnings ELSE 0 END) AS "thisWeek"`,
        `SUM(CASE WHEN p.createdAt >= DATE_TRUNC('month', NOW()) THEN b.walkerEarnings ELSE 0 END) AS "thisMonth"`,
        'COUNT(b.id) AS "completedWalks"',
      ])
      .getRawOne();

    const breakdown = await this.paymentRepo
      .createQueryBuilder('p')
      .innerJoin('p.booking', 'b')
      .where('b.walkerId = :walkerId', { walkerId })
      .andWhere('p.status = :status', { status: PaymentStatus.CAPTURED })
      .select(['DATE(p.createdAt) AS date', 'b.walkerEarnings AS amount', 'b.id AS "walkId"'])
      .orderBy('p.createdAt', 'DESC')
      .limit(30)
      .getRawMany();

    return {
      totalEarned: parseFloat(results.totalEarned ?? 0),
      thisWeek: parseFloat(results.thisWeek ?? 0),
      thisMonth: parseFloat(results.thisMonth ?? 0),
      pendingPayout: 0,
      completedWalks: parseInt(results.completedWalks ?? 0),
      breakdown,
    };
  }

  async getPaymentHistory(ownerId: string) {
    return this.paymentRepo
      .createQueryBuilder('p')
      .innerJoin('p.booking', 'b', 'b.ownerId = :ownerId', { ownerId })
      .orderBy('p.createdAt', 'DESC')
      .getMany();
  }

  // Stripe webhook entry point
  async handleStripeWebhook(rawBody: Buffer, signature: string): Promise<void> {
    let event: Stripe.Event;
    try {
      event = this.stripe.webhooks.constructEvent(
        rawBody,
        signature,
        this.config.get('stripe.webhookSecret')!
      );
    } catch {
      throw new BadRequestException('Invalid Stripe webhook signature');
    }

    switch (event.type) {
      case 'payment_intent.succeeded':
        await this.handlePaymentSuccess((event.data.object as Stripe.PaymentIntent).id);
        break;
      case 'payment_intent.payment_failed':
        await this.handlePaymentFailed((event.data.object as Stripe.PaymentIntent).id);
        break;
      default:
        this.logger.log(`Unhandled Stripe event: ${event.type}`);
    }
  }

  // Onboard walker to Stripe Connect
  async createWalkerConnectAccount(walkerId: string): Promise<{ url: string }> {
    const walker = await this.userRepo.findOne({ where: { id: walkerId } });
    if (!walker) throw new NotFoundException();

    let accountId = walker.stripeAccountId;
    if (!accountId) {
      const account = await this.stripe.accounts.create({
        type: 'express',
        country: 'US',
        email: walker.email,
        capabilities: { transfers: { requested: true } },
      });
      accountId = account.id;
      await this.userRepo.update(walkerId, { stripeAccountId: accountId });
    }

    const link = await this.stripe.accountLinks.create({
      account: accountId,
      refresh_url: 'https://app.pawwalk.com/wallet/refresh',
      return_url: 'https://app.pawwalk.com/wallet/success',
      type: 'account_onboarding',
    });

    return { url: link.url };
  }
}
