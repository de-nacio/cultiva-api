import { Module } from '@nestjs/common'
import { ConfigModule } from '@nestjs/config'
import { ThrottlerModule } from '@nestjs/throttler'
import { PrismaModule } from './prisma/prisma.module'
import { AuthModule } from './auth/auth.module'
import { FarmsModule } from './farms/farms.module'
import { FieldsModule } from './fields/fields.module'
import { ActivitiesModule } from './activities/activities.module'
import { InputsModule } from './inputs/inputs.module'
import { HarvestsModule } from './harvests/harvests.module'
import { FinancialModule } from './financial/financial.module'
import { AiModule } from './ai/ai.module'
import { AlertsModule } from './alerts/alerts.module'
import { SyncModule } from './sync/sync.module'
import { DashboardModule } from './dashboard/dashboard.module'
import { WeatherModule } from './weather/weather.module'

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true, envFilePath: '../../.env' }),
    ThrottlerModule.forRoot([{ ttl: 60000, limit: 120 }]),
    PrismaModule,
    AuthModule,
    FarmsModule,
    FieldsModule,
    ActivitiesModule,
    InputsModule,
    HarvestsModule,
    FinancialModule,
    AiModule,
    AlertsModule,
    SyncModule,
    DashboardModule,
    WeatherModule,
  ],
})
export class AppModule {}
