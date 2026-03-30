import { Injectable, Logger } from '@nestjs/common'
import { ConfigService } from '@nestjs/config'

@Injectable()
export class WeatherService {
  private readonly logger = new Logger(WeatherService.name)
  private readonly baseUrl: string

  constructor(private config: ConfigService) {
    this.baseUrl = config.get('OPENMETEO_BASE_URL', 'https://api.open-meteo.com/v1')
  }

  async getForecast(lat: number, lon: number) {
    try {
      const url = `${this.baseUrl}/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,relative_humidity_2m,wind_speed_10m,precipitation&daily=temperature_2m_max,temperature_2m_min,precipitation_sum,wind_speed_10m_max,relative_humidity_2m_max&timezone=America/Sao_Paulo&forecast_days=7`
      const res = await fetch(url)
      const data = await res.json() as any

      const current = data.current
      const daily = data.daily

      return {
        current: {
          temperature: current.temperature_2m,
          humidity: current.relative_humidity_2m,
          windSpeed: current.wind_speed_10m,
          precipitation: current.precipitation,
          condition: this.describeCondition(current.precipitation, current.wind_speed_10m),
        },
        daily: daily.time.map((date: string, i: number) => ({
          date,
          tempMin: daily.temperature_2m_min[i],
          tempMax: daily.temperature_2m_max[i],
          precipitation: daily.precipitation_sum[i],
          humidity: daily.relative_humidity_2m_max[i],
          condition: this.describeCondition(daily.precipitation_sum[i], daily.wind_speed_10m_max[i]),
          suitableForSpraying: daily.wind_speed_10m_max[i] < 15 && daily.precipitation_sum[i] < 2,
          suitableForHarvest: daily.precipitation_sum[i] < 1 && daily.relative_humidity_2m_max[i] < 70,
        })),
      }
    } catch (e) {
      this.logger.error('Weather fetch failed', e)
      return this.getMockWeather()
    }
  }

  private describeCondition(precip: number, wind: number): string {
    if (precip > 10) return 'Chuva intensa'
    if (precip > 2) return 'Chuva moderada'
    if (precip > 0) return 'Chuva leve'
    if (wind > 30) return 'Ventoso'
    return 'Ensolarado'
  }

  private getMockWeather() {
    return {
      current: { temperature: 28, humidity: 65, windSpeed: 12, precipitation: 0, condition: 'Ensolarado' },
      daily: Array.from({ length: 7 }, (_, i) => ({
        date: new Date(Date.now() + i * 86400000).toISOString().split('T')[0],
        tempMin: 18 + Math.random() * 5,
        tempMax: 28 + Math.random() * 6,
        precipitation: Math.random() * 8,
        humidity: 55 + Math.random() * 30,
        condition: 'Parcialmente nublado',
        suitableForSpraying: Math.random() > 0.3,
        suitableForHarvest: Math.random() > 0.4,
      })),
    }
  }
}
