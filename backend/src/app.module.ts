import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { PrismaModule } from './prisma/prisma.module';
import { AuthModule } from './modules/auth/auth.module';
import { UsersModule } from './modules/users/users.module';
import { CustomersModule } from './modules/customers/customers.module';
import { MasterDataModule } from './modules/master-data/master-data.module';
import { OrdersModule } from './modules/orders/orders.module';
import { InventoryModule } from './modules/inventory/inventory.module';
import { PricingCpqModule } from './modules/pricing-cpq/pricing-cpq.module';
import { TransportationModule } from './modules/transportation/transportation.module';
import { OperationsModule } from './modules/operations/operations.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: ['.env', '../.env'],
    }),
    PrismaModule,
    AuthModule,
    UsersModule,
    CustomersModule,
    MasterDataModule,
    OrdersModule,
    InventoryModule,
    PricingCpqModule,
    TransportationModule,
    OperationsModule,
  ],
})
export class AppModule {}
