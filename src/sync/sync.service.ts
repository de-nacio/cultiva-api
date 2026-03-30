import { Injectable, Logger } from '@nestjs/common'
import { PrismaService } from '../prisma/prisma.service'
import { AiService } from '../ai/ai.service'

@Injectable()
export class SyncService {
  private readonly logger = new Logger(SyncService.name)

  constructor(private prisma: PrismaService, private ai: AiService) {}

  async sync(farmId: string, userId: string, payload: any) {
    const { activities = [], harvests = [] } = payload
    let synced = 0, errors = 0, conflicts = 0

    for (const activity of activities) {
      try {
        const existing = activity.localId
          ? await this.prisma.activity.findFirst({ where: { localId: activity.localId, farmId } })
          : null

        if (existing) {
          // Conflict check: server updated after last sync
          if (existing.updatedAt > new Date(payload.lastSyncAt || 0)) {
            conflicts++
            continue
          }
          await this.prisma.activity.update({ where: { id: existing.id }, data: { ...activity, syncStatus: 'SYNCED' } })
        } else {
          const created = await this.prisma.activity.create({
            data: { ...activity, farmId, operatorId: userId, syncStatus: 'SYNCED', localId: activity.localId },
          })
          // Async AI analysis
          this.ai.analyzeActivity(created.id).catch(() => {})
        }
        synced++
      } catch (e) {
        this.logger.error(`Sync error for activity ${activity.localId}`, e)
        errors++
      }
    }

    for (const harvest of harvests) {
      try {
        await this.prisma.harvest.create({
          data: { ...harvest, farmId, yieldPerHa: harvest.quantity / harvest.area },
        })
        synced++
      } catch (e) {
        errors++
      }
    }

    return { synced, errors, conflicts, serverTimestamp: new Date().toISOString() }
  }

  async getChanges(farmId: string, since: string) {
    const sinceDate = since ? new Date(since) : new Date(0)
    const [activities, fields, inputs, alerts, harvests] = await Promise.all([
      this.prisma.activity.findMany({ where: { farmId, updatedAt: { gt: sinceDate } }, take: 200 }),
      this.prisma.field.findMany({ where: { farmId, updatedAt: { gt: sinceDate } } }),
      this.prisma.input.findMany({ where: { farmId, updatedAt: { gt: sinceDate } } }),
      this.prisma.alert.findMany({ where: { farmId, createdAt: { gt: sinceDate } } }),
      this.prisma.harvest.findMany({ where: { farmId, updatedAt: { gt: sinceDate } }, take: 200 }),
    ])
    return { activities, fields, inputs, alerts, harvests, serverTimestamp: new Date().toISOString() }
  }
}
