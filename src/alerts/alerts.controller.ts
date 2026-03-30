import { Controller, Get, Post, Patch, Body, Param, UseGuards, Request } from '@nestjs/common'
import { ApiTags, ApiBearerAuth } from '@nestjs/swagger'
import { JwtAuthGuard } from '../auth/jwt-auth.guard'
import { AlertsService } from './alerts.service'

@ApiTags('Alerts')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('alerts')
export class AlertsController {
  constructor(private alerts: AlertsService) {}

  @Get() findAll(@Request() req: any) { return this.alerts.findAll(req.user.farmId) }
  @Get('unread') unread(@Request() req: any) { return this.alerts.findUnread(req.user.farmId) }
  @Patch(':id/read') markRead(@Param('id') id: string) { return this.alerts.markRead(id) }
  @Patch('read-all') markAllRead(@Request() req: any) { return this.alerts.markAllRead(req.user.farmId) }
}
