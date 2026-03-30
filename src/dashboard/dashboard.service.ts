import { Injectable } from '@nestjs/common'
import { PrismaService } from '../prisma/prisma.service'
import { AiService } from '../ai/ai.service'
import { WeatherService } from '../weather/weather.service'

@Injectable()
export class DashboardService {
  constructor(
    private prisma: PrismaService,
    private ai: AiService,
    private weather: WeatherService,
  ) {}

  async getSummary(farmId: string) {
    const [farm, fields, recentActivities, harvests, financial, alerts, unreadAlerts] = await Promise.all([
      this.prisma.farm.findUnique({ where: { id: farmId } }),
      this.prisma.field.findMany({ where: { farmId, active: true }, include: { cycles: { where: { status: 'ACTIVE' }, take: 1 } } }),
      this.prisma.activity.findMany({
        where: { farmId },
        orderBy: { date: 'desc' },
        take: 5,
        include: { field: { select: { name: true } }, operator: { select: { name: true } } },
      }),
      this.prisma.harvest.aggregate({ where: { farmId }, _sum: { quantity: true }, _avg: { yieldPerHa: true }, _count: true }),
      this.prisma.financialEntry.groupBy({
        by: ['type'],
        where: { farmId },
        _sum: { amount: true },
      }),
      this.prisma.alert.findMany({ where: { farmId, read: false }, orderBy: { createdAt: 'desc' }, take: 5 }),
      this.prisma.alert.count({ where: { farmId, read: false } }),
    ])

    const income = financial.find(f => f.type === 'INCOME')?._sum.amount || 0
    const expense = financial.find(f => f.type === 'EXPENSE')?._sum.amount || 0

    const now = new Date()
    const weekAgo = new Date(now.getTime() - 7 * 86400000)
    const monthAgo = new Date(now.getTime() - 30 * 86400000)

    const [weekActivities, monthActivities] = await Promise.all([
      this.prisma.activity.count({ where: { farmId, date: { gte: weekAgo } } }),
      this.prisma.activity.count({ where: { farmId, date: { gte: monthAgo } } }),
    ])

    const weatherData = farm?.latitude
      ? await this.weather.getForecast(farm.latitude, farm.longitude)
      : null

    return {
      farm,
      fields: {
        total: fields.length,
        active: fields.filter(f => f.cycles.length > 0).length,
        totalArea: fields.reduce((s, f) => s + f.area, 0),
      },
      activities: {
        thisWeek: weekActivities,
        thisMonth: monthActivities,
        recentList: recentActivities,
      },
      harvests: {
        count: harvests._count,
        totalKg: harvests._sum.quantity || 0,
        avgYieldPerHa: harvests._avg.yieldPerHa || 0,
      },
      financial: {
        totalIncome: income,
        totalExpense: expense,
        balance: income - expense,
        costPerHa: farm?.totalArea ? expense / farm.totalArea : 0,
        revenuePerHa: farm?.totalArea ? income / farm.totalArea : 0,
        roi: expense > 0 ? ((income - expense) / expense) * 100 : 0,
      },
      alerts,
      unreadAlerts,
      weather: weatherData,
    }
  }
}
