import {
  Controller,
  Post,
  Get,
  Param,
  Body,
  UseGuards,
  Headers,
  Req,
  RawBodyRequest,
} from '@nestjs/common';
import { Request } from 'express';
import { ApiTags, ApiBearerAuth } from '@nestjs/swagger';
import { PaymentsService } from './payments.service';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { Public } from '../../common/decorators/public.decorator';
import { User, UserRole } from '../../database/entities/user.entity';

@ApiTags('Payments')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('payments')
export class PaymentsController {
  constructor(private paymentsService: PaymentsService) {}

  @Post('initiate')
  @Roles(UserRole.OWNER)
  initiatePayment(@CurrentUser() user: User, @Body('bookingId') bookingId: string) {
    return this.paymentsService.createPaymentIntent(bookingId, user.id);
  }

  @Get('history')
  @Roles(UserRole.OWNER)
  getHistory(@CurrentUser() user: User) {
    return this.paymentsService.getPaymentHistory(user.id);
  }

  @Get('earnings')
  @Roles(UserRole.WALKER)
  getEarnings(@CurrentUser() user: User) {
    return this.paymentsService.getEarnings(user.id);
  }

  @Post('connect/onboard')
  @Roles(UserRole.WALKER)
  onboardToStripe(@CurrentUser() user: User) {
    return this.paymentsService.createWalkerConnectAccount(user.id);
  }

  // Stripe webhook — must be raw body, public endpoint
  @Public()
  @Post('webhook/stripe')
  stripeWebhook(@Req() req: RawBodyRequest<Request>, @Headers('stripe-signature') sig: string) {
    return this.paymentsService.handleStripeWebhook(req.rawBody!, sig);
  }
}
