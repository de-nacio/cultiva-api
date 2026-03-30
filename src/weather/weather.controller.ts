import { Controller, Get, Query, UseGuards, Request } from '@nestjs/common'
import { ApiTags, ApiBearerAuth } from '@nestjs/swagger'
import { JwtAuthGuard } from '../auth/jwt-auth.guard'
import { WeatherService } from './weather.service'
import { PrismaService } from '../prisma/prisma.service'

@ApiTags('Weather')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('weather')
export class WeatherController {
  constructor(private weather: WeatherService, private prisma: PrismaService) {}

  @Get()
  async getForecast(@Request() req: any) {
    const farm = await this.prisma.farm.findUnique({ where: { id: req.user.farmId } })
    const lat = farm?.latitude ?? -12.55
    const lon = farm?.longitude ?? -55.72
    return this.weather.getForecast(lat, lon)
  }

  @Get('custom')
  getCustom(@Query('lat') lat: string, @Query('lon') lon: string) {
    return this.weather.getForecast(parseFloat(lat), parseFloat(lon))
  }
}
