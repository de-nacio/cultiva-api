import { Injectable, UnauthorizedException, ConflictException } from '@nestjs/common'
import { JwtService } from '@nestjs/jwt'
import { ConfigService } from '@nestjs/config'
import * as bcrypt from 'bcryptjs'
import { PrismaService } from '../prisma/prisma.service'
import { RegisterDto } from './dto/register.dto'
import { LoginDto } from './dto/login.dto'

@Injectable()
export class AuthService {
  constructor(
    private prisma: PrismaService,
    private jwt: JwtService,
    private config: ConfigService,
  ) {}

  async register(dto: RegisterDto) {
    const exists = await this.prisma.user.findUnique({ where: { email: dto.email } })
    if (exists) throw new ConflictException('Email já cadastrado')

    const password = await bcrypt.hash(dto.password, 10)
    const user = await this.prisma.user.create({
      data: { ...dto, password },
      select: { id: true, name: true, email: true, role: true, farmId: true, createdAt: true },
    })
    return { user, tokens: await this.generateTokens(user.id, user.email, user.role) }
  }

  async login(dto: LoginDto) {
    const user = await this.prisma.user.findUnique({ where: { email: dto.email } })
    if (!user || !await bcrypt.compare(dto.password, user.password))
      throw new UnauthorizedException('Credenciais inválidas')
    if (!user.active) throw new UnauthorizedException('Conta desativada')

    const tokens = await this.generateTokens(user.id, user.email, user.role, user.farmId ?? undefined)
    await this.prisma.user.update({ where: { id: user.id }, data: { refreshToken: tokens.refreshToken } })

    return {
      user: { id: user.id, name: user.name, email: user.email, role: user.role, farmId: user.farmId },
      tokens,
    }
  }

  async refresh(refreshToken: string) {
    try {
      const payload = this.jwt.verify(refreshToken, { secret: this.config.get('JWT_SECRET') })
      const user = await this.prisma.user.findUnique({ where: { id: payload.sub } })
      if (!user || user.refreshToken !== refreshToken) throw new Error()
      return { tokens: await this.generateTokens(user.id, user.email, user.role, user.farmId ?? undefined) }
    } catch {
      throw new UnauthorizedException('Refresh token inválido')
    }
  }

  async me(userId: string) {
    return this.prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, name: true, email: true, role: true, phone: true, farmId: true, farm: { select: { id: true, name: true, city: true, state: true } }, createdAt: true },
    })
  }

  private async generateTokens(userId: string, email: string, role: any, farmId?: string) {
    const payload = { sub: userId, email, role, farmId }
    const [accessToken, refreshToken] = await Promise.all([
      this.jwt.signAsync(payload, { expiresIn: this.config.get('JWT_EXPIRES_IN', '7d') }),
      this.jwt.signAsync(payload, { expiresIn: this.config.get('JWT_REFRESH_EXPIRES_IN', '30d') }),
    ])
    return { accessToken, refreshToken, expiresIn: 7 * 24 * 3600 }
  }
}
