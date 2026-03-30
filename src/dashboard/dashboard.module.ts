import { Module } from '@nestjs/common'
import { DashboardService } from './dashboard.service'
import { DashboardController } from './dashboard.controller'
import { AiModule } from '../ai/ai.module'
import { WeatherModule } from '../weather/weather.module'

@Module({ imports: [AiModule, WeatherModule], providers: [DashboardService], controllers: [DashboardController] })
export class DashboardModule {}
