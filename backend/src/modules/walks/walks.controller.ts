import {
  Controller,
  Post,
  Get,
  Patch,
  Body,
  Param,
  Query,
  UseGuards,
  UseInterceptors,
  UploadedFile,
  ParseIntPipe,
  DefaultValuePipe,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiTags, ApiBearerAuth } from '@nestjs/swagger';
import { WalksService } from './walks.service';
import { BookWalkDto } from './dto/book-walk.dto';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { User, UserRole } from '../../database/entities/user.entity';

@ApiTags('Walks')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('walks')
export class WalksController {
  constructor(private walksService: WalksService) {}

  @Post('book')
  @Roles(UserRole.OWNER)
  book(@CurrentUser() user: User, @Body() dto: BookWalkDto) {
    return this.walksService.bookWalk(user.id, dto);
  }

  @Get('mine')
  getMyBookings(
    @CurrentUser() user: User,
    @Query('page', new DefaultValuePipe(1), ParseIntPipe) page: number
  ) {
    return this.walksService.getMyBookings(user.id, user.role, page);
  }

  @Patch(':id/confirm')
  @Roles(UserRole.WALKER)
  confirm(@Param('id') id: string, @CurrentUser() user: User) {
    return this.walksService.confirmBooking(id, user.id);
  }

  @Post(':id/start')
  @Roles(UserRole.WALKER)
  start(@Param('id') id: string, @CurrentUser() user: User) {
    return this.walksService.startWalk(id, user.id);
  }

  @Post(':id/end')
  @Roles(UserRole.WALKER)
  end(@Param('id') id: string, @CurrentUser() user: User) {
    return this.walksService.endWalk(id, user.id);
  }

  @Get(':id/session')
  getSession(@Param('id') id: string, @CurrentUser() user: User) {
    return this.walksService.getSession(id, user.id);
  }

  @Post(':id/updates')
  @Roles(UserRole.WALKER)
  @UseInterceptors(FileInterceptor('photo'))
  postUpdate(
    @Param('id') id: string,
    @CurrentUser() user: User,
    @Body('message') message: string,
    @UploadedFile() photo?: Express.Multer.File
  ) {
    // photo upload to S3 handled in service (omitted for brevity)
    return this.walksService.postUpdate(id, user.id, message, undefined);
  }
}
