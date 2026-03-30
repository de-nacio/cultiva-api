import { Injectable } from '@nestjs/common'
import { PrismaService } from '../prisma/prisma.service'

@Injectable()
export class InputsService {
  constructor(private prisma: PrismaService) {}

  findAll(farmId: string) {
    return this.prisma.input.findMany({ where: { farmId, active: true }, orderBy: { name: 'asc' } })
  }

  create(farmId: string, data: any) {
    return this.prisma.input.create({ data: { ...data, farmId } })
  }

  update(id: string, data: any) {
    return this.prisma.input.update({ where: { id }, data })
  }

  async getLowStock(farmId: string) {
    const inputs = await this.prisma.input.findMany({ where: { farmId, active: true } })
    return inputs.filter(i => i.currentStock <= i.minStock)
  }
}
