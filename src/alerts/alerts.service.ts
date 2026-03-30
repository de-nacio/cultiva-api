import { Injectable } from '@nestjs/common'
import { PrismaService } from '../prisma/prisma.service'

@Injectable()
export class AlertsService {
  constructor(private prisma: PrismaService) {}

  findAll(farmId: string) {
    return this.prisma.alert.findMany({ where: { farmId }, orderBy: { createdAt: 'desc' } })
  }

  findUnread(farmId: string) {
    return this.prisma.alert.findMany({ where: { farmId, read: false }, orderBy: { createdAt: 'desc' } })
  }

  markRead(id: string) {
    return this.prisma.alert.update({ where: { id }, data: { read: true } })
  }

  markAllRead(farmId: string) {
    return this.prisma.alert.updateMany({ where: { farmId, read: false }, data: { read: true } })
  }

  create(farmId: string, data: any) {
    return this.prisma.alert.create({ data: { ...data, farmId } })
  }
}
