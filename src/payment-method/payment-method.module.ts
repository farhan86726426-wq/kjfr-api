import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { PaymentMethod } from './entities/payment-method.entity';
import {
  AdminPaymentMethodController,
  PublicPaymentMethodController,
} from './payment-method.controller';
import { PaymentMethodService } from './payment-method.service';

@Module({
  imports: [TypeOrmModule.forFeature([PaymentMethod])],
  controllers: [PublicPaymentMethodController, AdminPaymentMethodController],
  providers: [PaymentMethodService],
  exports: [PaymentMethodService, TypeOrmModule],
})
export class PaymentMethodModule {}
