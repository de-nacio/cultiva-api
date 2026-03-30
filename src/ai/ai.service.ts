import { Injectable, Logger } from '@nestjs/common'
import { ConfigService } from '@nestjs/config'
import Anthropic from '@anthropic-ai/sdk'
import { PrismaService } from '../prisma/prisma.service'

const CULTIVA_SYSTEM_PROMPT = `Você é o Assistente CULTIVA — um especialista em agronomia e gestão rural com IA integrada.

Você tem acesso ao contexto completo da fazenda e pode:
- Analisar atividades de campo e identificar padrões
- Recomendar manejo baseado em cultura, solo e clima
- Prever riscos fitossanitários e climáticos
- Calcular custo de produção e ROI por talhão
- Interpretar análises de solo e recomendar correções
- Identificar pragas e doenças por descrição ou foto
- Gerar relatórios executivos da safra

Seja preciso, use terminologia agronômica brasileira e sempre base suas respostas nos dados reais da fazenda quando disponíveis.
Responda sempre em português brasileiro.`

@Injectable()
export class AiService {
  private readonly client: Anthropic
  private readonly logger = new Logger(AiService.name)

  constructor(
    private config: ConfigService,
    private prisma: PrismaService,
  ) {
    this.client = new Anthropic({ apiKey: this.config.get('ANTHROPIC_API_KEY') })
  }

  // ─── Build farm context ────────────────────────────────────
  async buildFarmContext(farmId: string): Promise<string> {
    const [farm, fields, recentActivities, alerts, financialSummary] = await Promise.all([
      this.prisma.farm.findUnique({
        where: { id: farmId },
        include: { users: { select: { name: true, role: true } } },
      }),
      this.prisma.field.findMany({
        where: { farmId, active: true },
        include: { cycles: { where: { status: 'ACTIVE' }, take: 1 } },
      }),
      this.prisma.activity.findMany({
        where: { farmId },
        orderBy: { date: 'desc' },
        take: 10,
        include: { field: { select: { name: true } }, operator: { select: { name: true } } },
      }),
      this.prisma.alert.findMany({
        where: { farmId, read: false },
        orderBy: { createdAt: 'desc' },
        take: 5,
      }),
      this.prisma.financialEntry.aggregate({
        where: { farmId },
        _sum: { amount: true },
      }),
    ])

    return `
=== CONTEXTO DA FAZENDA ===
Nome: ${farm?.name}
Localização: ${farm?.city}, ${farm?.state}
Área total: ${farm?.totalArea} ha
Culturas: ${farm?.cropTypes.join(', ')}

=== TALHÕES ATIVOS (${fields.length}) ===
${fields.map(f => `- ${f.name}: ${f.area}ha, ${f.cropType}, ${f.irrigated ? 'irrigado' : 'sequeiro'}${f.cycles[0] ? `, ciclo ativo: ${f.cycles[0].variety || f.cycles[0].cropType}` : ''}`).join('\n')}

=== ATIVIDADES RECENTES ===
${recentActivities.map(a => `[${new Date(a.date).toLocaleDateString('pt-BR')}] ${a.type} - ${a.description} (talhão: ${a.field?.name || 'geral'}, operador: ${a.operator.name})`).join('\n')}

=== ALERTAS ATIVOS ===
${alerts.length ? alerts.map(a => `[${a.severity}] ${a.title}: ${a.message}`).join('\n') : 'Nenhum alerta ativo'}

=== RESUMO FINANCEIRO ===
Total de lançamentos: R$ ${financialSummary._sum.amount?.toLocaleString('pt-BR') || 0}
`
  }

  // ─── Chat ──────────────────────────────────────────────────
  async chat(farmId: string, userId: string, sessionId: string | null, userMessage: string) {
    let session = sessionId
      ? await this.prisma.aiChatSession.findUnique({ where: { id: sessionId }, include: { messages: { orderBy: { createdAt: 'asc' }, take: 20 } } })
      : null

    if (!session) {
      session = await this.prisma.aiChatSession.create({
        data: { farmId, userId, title: userMessage.substring(0, 60) },
        include: { messages: true },
      })
    }

    const farmContext = await this.buildFarmContext(farmId)
    const history = session.messages.map(m => ({ role: m.role as 'user' | 'assistant', content: m.content }))

    await this.prisma.aiMessage.create({
      data: { sessionId: session.id, role: 'user', content: userMessage },
    })

    const response = await this.client.messages.create({
      model: 'claude-sonnet-4-6',
      max_tokens: 2048,
      system: CULTIVA_SYSTEM_PROMPT + '\n\n' + farmContext,
      messages: [...history, { role: 'user', content: userMessage }],
    })

    const assistantContent = response.content[0].type === 'text' ? response.content[0].text : ''

    const aiMessage = await this.prisma.aiMessage.create({
      data: { sessionId: session.id, role: 'assistant', content: assistantContent },
    })

    return { sessionId: session.id, message: aiMessage }
  }

  // ─── Analyze activity ─────────────────────────────────────
  async analyzeActivity(activityId: string) {
    const activity = await this.prisma.activity.findUnique({
      where: { id: activityId },
      include: { field: true, cycle: true, operator: true },
    })
    if (!activity) return null

    const farmContext = await this.buildFarmContext(activity.farmId)

    const prompt = `Analise esta atividade agrícola e forneça insights:

Tipo: ${activity.type}
Descrição: ${activity.description}
Data: ${new Date(activity.date).toLocaleDateString('pt-BR')}
Talhão: ${activity.field?.name || 'geral'} (${activity.field?.area}ha, ${activity.field?.cropType})
Área trabalhada: ${activity.area || 'n/a'} ha
Clima: ${activity.weather ? JSON.stringify(activity.weather) : 'não registrado'}
Insumos: ${activity.inputs ? JSON.stringify(activity.inputs) : 'nenhum'}

Forneça: resumo executivo, insights técnicos, recomendações de follow-up e riscos identificados.
Responda em JSON com: { summary, insights, recommendations, risks, confidence }`

    const response = await this.client.messages.create({
      model: 'claude-sonnet-4-6',
      max_tokens: 1024,
      system: CULTIVA_SYSTEM_PROMPT + '\n\n' + farmContext,
      messages: [{ role: 'user', content: prompt }],
    })

    try {
      const text = response.content[0].type === 'text' ? response.content[0].text : '{}'
      const jsonMatch = text.match(/\{[\s\S]*\}/)
      const analysis = JSON.parse(jsonMatch?.[0] || '{}')
      analysis.generatedAt = new Date().toISOString()

      await this.prisma.activity.update({
        where: { id: activityId },
        data: { aiAnalysis: analysis },
      })

      return analysis
    } catch (e) {
      this.logger.error('Failed to parse AI analysis', e)
      return null
    }
  }

  // ─── Generate dashboard insight ───────────────────────────
  async generateDashboardInsight(farmId: string) {
    const farmContext = await this.buildFarmContext(farmId)

    const response = await this.client.messages.create({
      model: 'claude-sonnet-4-6',
      max_tokens: 800,
      system: CULTIVA_SYSTEM_PROMPT,
      messages: [{
        role: 'user',
        content: `${farmContext}\n\nGere um insight executivo do dashboard para hoje. Inclua o estado geral da fazenda, principais alertas, oportunidades e recomendações prioritárias. Responda em JSON: { summary, insights, recommendations, risks, confidence }`,
      }],
    })

    try {
      const text = response.content[0].type === 'text' ? response.content[0].text : '{}'
      const jsonMatch = text.match(/\{[\s\S]*\}/)
      const result = JSON.parse(jsonMatch?.[0] || '{}')
      result.generatedAt = new Date().toISOString()
      return result
    } catch {
      return { summary: 'Análise em processamento...', insights: [], recommendations: [], confidence: 0, generatedAt: new Date().toISOString() }
    }
  }

  // ─── Pest/disease identification from description ─────────
  async identifyPest(description: string, cropType: string, farmId: string) {
    const farmContext = await this.buildFarmContext(farmId)

    const response = await this.client.messages.create({
      model: 'claude-sonnet-4-6',
      max_tokens: 1024,
      system: CULTIVA_SYSTEM_PROMPT + '\n\n' + farmContext,
      messages: [{
        role: 'user',
        content: `Identifique a praga/doença com base nesta descrição e recomende o controle:
Cultura: ${cropType}
Descrição: ${description}

Responda em JSON: { pest, scientificName, severity, probability, symptoms, chemicalControl, biologicalControl, preventionMeasures, urgency }`,
      }],
    })

    try {
      const text = response.content[0].type === 'text' ? response.content[0].text : '{}'
      const jsonMatch = text.match(/\{[\s\S]*\}/)
      return JSON.parse(jsonMatch?.[0] || '{}')
    } catch {
      return null
    }
  }

  // ─── Yield prediction ─────────────────────────────────────
  async predictYield(fieldId: string) {
    const field = await this.prisma.field.findUnique({
      where: { id: fieldId },
      include: {
        cycles: { where: { status: 'ACTIVE' }, take: 1 },
        activities: { orderBy: { date: 'desc' }, take: 20 },
        harvests: { orderBy: { date: 'desc' }, take: 3 },
      },
    })
    if (!field) return null

    const prompt = `Preveja a produtividade deste talhão:
Talhão: ${field.name} — ${field.area}ha
Cultura atual: ${field.cropType}
Solo: ${field.soilType || 'não informado'}
Irrigado: ${field.irrigated}
Ciclo: ${JSON.stringify(field.cycles[0] || {})}
Atividades recentes: ${field.activities.slice(0, 5).map(a => `${a.type}: ${a.description}`).join('; ')}
Histórico colheitas: ${field.harvests.map(h => `${h.yieldPerHa} kg/ha`).join(', ')}

Responda em JSON: { predictedYieldKgHa, confidencePercent, reasoning, riskFactors, optimisticYield, pessimisticYield }`

    const response = await this.client.messages.create({
      model: 'claude-sonnet-4-6',
      max_tokens: 800,
      system: CULTIVA_SYSTEM_PROMPT,
      messages: [{ role: 'user', content: prompt }],
    })

    try {
      const text = response.content[0].type === 'text' ? response.content[0].text : '{}'
      const jsonMatch = text.match(/\{[\s\S]*\}/)
      return JSON.parse(jsonMatch?.[0] || '{}')
    } catch {
      return null
    }
  }

  // ─── Get sessions ─────────────────────────────────────────
  async getSessions(farmId: string, userId: string) {
    return this.prisma.aiChatSession.findMany({
      where: { farmId, userId },
      orderBy: { updatedAt: 'desc' },
      include: { messages: { orderBy: { createdAt: 'desc' }, take: 1 } },
    })
  }

  async getSession(sessionId: string) {
    return this.prisma.aiChatSession.findUnique({
      where: { id: sessionId },
      include: { messages: { orderBy: { createdAt: 'asc' } } },
    })
  }
}
