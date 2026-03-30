import { Injectable, NotFoundException } from '@nestjs/common'
import { PrismaService } from '../prisma/prisma.service'

@Injectable()
export class FarmsService {
  constructor(private prisma: PrismaService) {}

  async findById(id: string) {
    const farm = await this.prisma.farm.findUnique({
      where: { id },
      include: {
        users: { select: { id: true, name: true, email: true, role: true } },
        _count: { select: { fields: true, activities: true } },
      },
    })
    if (!farm) throw new NotFoundException('Fazenda não encontrada')
    return farm
  }

  async update(id: string, data: any) {
    return this.prisma.farm.update({ where: { id }, data })
  }

  async getStats(farmId: string) {
    const [fields, activities, harvests, inputs] = await Promise.all([
      this.prisma.field.aggregate({ where: { farmId, active: true }, _count: true, _sum: { area: true } }),
      this.prisma.activity.count({ where: { farmId } }),
      this.prisma.harvest.aggregate({ where: { farmId }, _sum: { quantity: true, area: true }, _count: true }),
      this.prisma.input.count({ where: { farmId, active: true } }),
    ])

    return {
      fields: { count: fields._count, totalArea: fields._sum.area || 0 },
      activities: { total: activities },
      harvests: { count: harvests._count, totalKg: harvests._sum.quantity || 0, totalArea: harvests._sum.area || 0 },
      inputs: { count: inputs },
    }
  }
}
