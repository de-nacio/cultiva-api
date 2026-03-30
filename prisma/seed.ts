import { PrismaClient, UserRole, CropType, CycleStatus } from '@prisma/client'
import * as bcrypt from 'bcryptjs'

const prisma = new PrismaClient()

async function main() {
  console.log('Seeding CULTIVA database...')

  // Farm
  const farm = await prisma.farm.upsert({
    where: { document: '12.345.678/0001-99' },
    update: {},
    create: {
      name: 'Fazenda Boa Vista',
      document: '12.345.678/0001-99',
      car: 'MT-5103254-...',
      totalArea: 2400,
      city: 'Sorriso',
      state: 'MT',
      latitude: -12.5500,
      longitude: -55.7200,
      cropTypes: [CropType.SOY, CropType.CORN],
    },
  })

  // Owner
  const owner = await prisma.user.upsert({
    where: { email: 'proprietario@cultivademo.com' },
    update: {},
    create: {
      name: 'Carlos Mendonça',
      email: 'proprietario@cultivademo.com',
      password: await bcrypt.hash('cultiva123', 10),
      role: UserRole.OWNER,
      farmId: farm.id,
    },
  })

  // Manager
  await prisma.user.upsert({
    where: { email: 'gerente@cultivademo.com' },
    update: {},
    create: {
      name: 'Ana Silveira',
      email: 'gerente@cultivademo.com',
      password: await bcrypt.hash('cultiva123', 10),
      role: UserRole.MANAGER,
      farmId: farm.id,
    },
  })

  // Operator
  const operator = await prisma.user.upsert({
    where: { email: 'operador@cultivademo.com' },
    update: {},
    create: {
      name: 'João Pereira',
      email: 'operador@cultivademo.com',
      password: await bcrypt.hash('cultiva123', 10),
      role: UserRole.OPERATOR,
      farmId: farm.id,
    },
  })

  // Fields
  const field1 = await prisma.field.create({
    data: {
      farmId: farm.id,
      name: 'Talhão 01 — Norte',
      area: 420,
      cropType: CropType.SOY,
      irrigated: false,
      soilType: 'Latossolo Vermelho',
      geometry: {
        type: 'Polygon',
        coordinates: [[
          [-55.71, -12.54], [-55.70, -12.54],
          [-55.70, -12.55], [-55.71, -12.55], [-55.71, -12.54],
        ]],
      },
    },
  })

  const field2 = await prisma.field.create({
    data: {
      farmId: farm.id,
      name: 'Talhão 02 — Sul',
      area: 380,
      cropType: CropType.CORN,
      irrigated: true,
      soilType: 'Latossolo Amarelo',
    },
  })

  const field3 = await prisma.field.create({
    data: {
      farmId: farm.id,
      name: 'Talhão 03 — Leste',
      area: 560,
      cropType: CropType.SOY,
      irrigated: false,
      soilType: 'Latossolo Vermelho',
    },
  })

  // Production cycle
  const cycle1 = await prisma.productionCycle.create({
    data: {
      fieldId: field1.id,
      cropType: CropType.SOY,
      variety: 'Brasmax Titan IPRO',
      plantingDate: new Date('2024-10-15'),
      expectedHarvestDate: new Date('2025-03-10'),
      expectedYield: 3600,
      status: CycleStatus.ACTIVE,
    },
  })

  // Activities
  await prisma.activity.createMany({
    data: [
      {
        farmId: farm.id,
        fieldId: field1.id,
        cycleId: cycle1.id,
        operatorId: operator.id,
        type: 'PLANTING',
        description: 'Plantio de soja Brasmax Titan — espaçamento 45cm, densidade 14 sem/m',
        date: new Date('2024-10-15'),
        area: 420,
        syncStatus: 'SYNCED',
        weather: { temperature: 28, humidity: 65, windSpeed: 12, precipitation: 0, condition: 'Ensolarado' },
      },
      {
        farmId: farm.id,
        fieldId: field1.id,
        cycleId: cycle1.id,
        operatorId: operator.id,
        type: 'FERTILIZING',
        description: 'Adubação base NPK 00-20-20',
        date: new Date('2024-10-10'),
        area: 420,
        syncStatus: 'SYNCED',
        inputs: [{ inputId: 'seed-nkp', name: 'NPK 00-20-20', quantity: 250, unit: 'kg/ha', costPerUnit: 3.2 }],
      },
      {
        farmId: farm.id,
        fieldId: field1.id,
        cycleId: cycle1.id,
        operatorId: operator.id,
        type: 'SPRAYING',
        description: 'Aplicação de fungicida preventivo — Oper WG',
        date: new Date('2024-12-20'),
        area: 420,
        syncStatus: 'SYNCED',
      },
    ],
  })

  // Inputs (insumos)
  await prisma.input.createMany({
    data: [
      { farmId: farm.id, name: 'Glifosato 480 g/L', category: 'PESTICIDE', unit: 'L', currentStock: 800, minStock: 200, costPerUnit: 12.5 },
      { farmId: farm.id, name: 'NPK 00-20-20', category: 'FERTILIZER', unit: 'kg', currentStock: 15000, minStock: 5000, costPerUnit: 3.2 },
      { farmId: farm.id, name: 'Soja Brasmax Titan IPRO', category: 'SEED', unit: 'sc', currentStock: 200, minStock: 50, costPerUnit: 180 },
      { farmId: farm.id, name: 'Diesel S10', category: 'FUEL', unit: 'L', currentStock: 5000, minStock: 1000, costPerUnit: 6.4 },
      { farmId: farm.id, name: 'Oper WG Fungicida', category: 'PESTICIDE', unit: 'kg', currentStock: 120, minStock: 30, costPerUnit: 85 },
    ],
  })

  // Financials
  await prisma.financialEntry.createMany({
    data: [
      { farmId: farm.id, fieldId: field1.id, cycleId: cycle1.id, type: 'EXPENSE', category: 'Sementes', description: 'Compra de sementes soja', amount: 36000, date: new Date('2024-10-01') },
      { farmId: farm.id, fieldId: field1.id, cycleId: cycle1.id, type: 'EXPENSE', category: 'Fertilizantes', description: 'NPK base', amount: 134400, date: new Date('2024-10-05') },
      { farmId: farm.id, fieldId: field1.id, cycleId: cycle1.id, type: 'EXPENSE', category: 'Defensivos', description: 'Fungicida + herbicida', amount: 28000, date: new Date('2024-12-01') },
      { farmId: farm.id, type: 'EXPENSE', category: 'Combustível', description: 'Diesel safra', amount: 32000, date: new Date('2024-11-01') },
    ],
  })

  // Alerts
  await prisma.alert.createMany({
    data: [
      { farmId: farm.id, severity: 'WARNING', title: 'Estoque baixo', message: 'Diesel S10 abaixo do estoque mínimo.', type: 'STOCK' },
      { farmId: farm.id, severity: 'INFO', title: 'Previsão de chuva', message: 'Chuva prevista para os próximos 3 dias — evitar pulverizações.', type: 'WEATHER' },
    ],
  })

  console.log('Seed completo!')
  console.log('Login: proprietario@cultivademo.com / cultiva123')
  console.log('Login: gerente@cultivademo.com / cultiva123')
  console.log('Login: operador@cultivademo.com / cultiva123')
}

main().catch(console.error).finally(() => prisma.$disconnect())
