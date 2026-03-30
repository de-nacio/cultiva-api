import { Injectable } from '@nestjs/common'
import { PrismaService } from '../prisma/prisma.service'
import { AiService } from '../ai/ai.service'

@Injectable()
export class ActivitiesService {
  constructor(private prisma: PrismaService, private ai: AiService) {}

  findAll(farmId: string, params: any = {}) {
    const { fieldId, type, from, to, limit = 50, page = 1 } = params
    const where: any = { farmId }
    if (fieldId) where.fieldId = fieldId
    if (type) where.type = type
    if (from || to) where.date = { ...(from && { gte: new Date(from) }), ...(to && { lte: new Date(to) }) }

    return this.prisma.activity.findMany({
      where,
      include: {
        field: { select: { name: true, cropType: true } },
        operator: { select: { name: true } },
      },
      orderBy: { date: 'desc' },
      take: Number(limit),
      skip: (Number(page) - 1) * Number(limit),
    })
  }

  findOne(id: string) {
    return this.prisma.activity.findUnique({
      where: { id },
      include: {
        field: true,
        cycle: true,
        operator: { select: { id: true, name: true, role: true } },
      },
    })
  }

  async create(farmId: string, operatorId: string, data: any) {
    const activity = await this.prisma.activity.create({
      data: { ...data, farmId, operatorId, syncStatus: 'SYNCED' },
      include: { field: { select: { name: true } }, operator: { select: { name: true } } },
    })
    // Async AI analysis (fire and forget)
    this.ai.analyzeActivity(activity.id).catch(() => {})
    return activity
  }

  update(id: string, data: any) {
    return this.prisma.activity.update({ where: { id }, data })
  }

  remove(id: string) {
    return this.prisma.activity.delete({ where: { id } })
  }
}
