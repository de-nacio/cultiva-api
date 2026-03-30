import { Injectable } from '@nestjs/common'
import { PrismaService } from '../prisma/prisma.service'

@Injectable()
export class FinancialService {
  constructor(private prisma: PrismaService) {}

  findAll(farmId: string, params: any = {}) {
    const { from, to, type, fieldId } = params
    const where: any = { farmId }
    if (type) where.type = type
    if (fieldId) where.fieldId = fieldId
    if (from || to) where.date = { ...(from && { gte: new Date(from) }), ...(to && { lte: new Date(to) }) }

    return this.prisma.financialEntry.findMany({
      where,
      include: { field: { select: { name: true } }, cycle: { select: { cropType: true } } },
      orderBy: { date: 'desc' },
    })
  }

  create(farmId: string, data: any) {
    return this.prisma.financialEntry.create({ data: { ...data, farmId } })
  }

  async getSummary(farmId: string) {
    const [income, expense] = await Promise.all([
      this.prisma.financialEntry.aggregate({ where: { farmId, type: 'INCOME' }, _sum: { amount: true } }),
      this.prisma.financialEntry.aggregate({ where: { farmId, type: 'EXPENSE' }, _sum: { amount: true } }),
    ])

    const totalIncome = income._sum.amount || 0
    const totalExpense = expense._sum.amount || 0
    const farm = await this.prisma.farm.findUnique({ where: { id: farmId }, select: { totalArea: true } })

    return {
      totalIncome,
      totalExpense,
      balance: totalIncome - totalExpense,
      costPerHa: farm?.totalArea ? totalExpense / farm.totalArea : 0,
      revenuePerHa: farm?.totalArea ? totalIncome / farm.totalArea : 0,
      roi: totalExpense > 0 ? ((totalIncome - totalExpense) / totalExpense) * 100 : 0,
    }
  }

  async getByCategory(farmId: string) {
    const entries = await this.prisma.financialEntry.findMany({ where: { farmId } })
    const grouped: Record<string, { income: number; expense: number }> = {}
    entries.forEach(e => {
      if (!grouped[e.category]) grouped[e.category] = { income: 0, expense: 0 }
      if (e.type === 'INCOME') grouped[e.category].income += e.amount
      else grouped[e.category].expense += e.amount
    })
    return Object.entries(grouped).map(([category, values]) => ({ category, ...values }))
  }
}
