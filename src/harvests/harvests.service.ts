import { Injectable } from '@nestjs/common'
import { PrismaService } from '../prisma/prisma.service'

@Injectable()
export class HarvestsService {
  constructor(private prisma: PrismaService) {}

  findAll(farmId: string) {
    return this.prisma.harvest.findMany({
      where: { farmId },
      include: { field: { select: { name: true } }, cycle: { select: { cropType: true, variety: true } } },
      orderBy: { date: 'desc' },
    })
  }

  create(farmId: string, data: any) {
    const yieldPerHa = data.quantity / data.area
    return this.prisma.harvest.create({ data: { ...data, farmId, yieldPerHa } })
  }

  async getStats(farmId: string) {
    const agg = await this.prisma.harvest.aggregate({
      where: { farmId },
      _sum: { quantity: true, area: true },
      _avg: { yieldPerHa: true },
      _count: true,
    })
    return {
      total: agg._count,
      totalKg: agg._sum.quantity || 0,
      totalArea: agg._sum.area || 0,
      avgYieldPerHa: agg._avg.yieldPerHa || 0,
    }
  }
}
