import { Injectable, NotFoundException } from '@nestjs/common'
import { PrismaService } from '../prisma/prisma.service'

@Injectable()
export class FieldsService {
  constructor(private prisma: PrismaService) {}

  findAll(farmId: string) {
    return this.prisma.field.findMany({
      where: { farmId, active: true },
      include: {
        cycles: { where: { status: 'ACTIVE' }, take: 1, orderBy: { createdAt: 'desc' } },
        _count: { select: { activities: true, harvests: true } },
      },
      orderBy: { name: 'asc' },
    })
  }

  async findOne(id: string) {
    const field = await this.prisma.field.findUnique({
      where: { id },
      include: {
        cycles: { orderBy: { createdAt: 'desc' }, take: 5 },
        harvests: { orderBy: { date: 'desc' }, take: 10 },
        activities: { orderBy: { date: 'desc' }, take: 20, include: { operator: { select: { name: true } } } },
      },
    })
    if (!field) throw new NotFoundException('Talhão não encontrado')
    return field
  }

  create(farmId: string, data: any) {
    return this.prisma.field.create({ data: { ...data, farmId } })
  }

  update(id: string, data: any) {
    return this.prisma.field.update({ where: { id }, data })
  }

  softDelete(id: string) {
    return this.prisma.field.update({ where: { id }, data: { active: false } })
  }

  createCycle(fieldId: string, data: any) {
    return this.prisma.productionCycle.create({ data: { ...data, fieldId } })
  }

  getCycles(fieldId: string) {
    return this.prisma.productionCycle.findMany({
      where: { fieldId },
      orderBy: { createdAt: 'desc' },
    })
  }
}
