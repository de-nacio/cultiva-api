import { Controller, Post, Get, Body, Param, UseGuards, Request } from '@nestjs/common'
import { ApiTags, ApiBearerAuth } from '@nestjs/swagger'
import { JwtAuthGuard } from '../auth/jwt-auth.guard'
import { AiService } from './ai.service'

@ApiTags('AI')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('ai')
export class AiController {
  constructor(private ai: AiService) {}

  @Post('chat')
  chat(@Request() req: any, @Body() body: { sessionId?: string; message: string }) {
    return this.ai.chat(req.user.farmId, req.user.sub, body.sessionId, body.message)
  }

  @Get('sessions')
  sessions(@Request() req: any) {
    return this.ai.getSessions(req.user.farmId, req.user.sub)
  }

  @Get('sessions/:id')
  session(@Param('id') id: string) {
    return this.ai.getSession(id)
  }

  @Post('analyze/activity/:id')
  analyzeActivity(@Param('id') id: string) {
    return this.ai.analyzeActivity(id)
  }

  @Post('analyze/pest')
  identifyPest(@Request() req: any, @Body() body: { description: string; cropType: string }) {
    return this.ai.identifyPest(body.description, body.cropType, req.user.farmId)
  }

  @Get('predict/yield/:fieldId')
  predictYield(@Param('fieldId') fieldId: string) {
    return this.ai.predictYield(fieldId)
  }

  @Get('insight/dashboard')
  dashboardInsight(@Request() req: any) {
    return this.ai.generateDashboardInsight(req.user.farmId)
  }
}
