import { Controller, Get, Post, Body, UseGuards, Request } from '@nestjs/common'
import { ApiTags, ApiBearerAuth } from '@nestjs/swagger'
import { JwtAuthGuard } from '../auth/jwt-auth.guard'
import { HarvestsService } from './harvests.service'

@ApiTags('Harvests')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('harvests')
export class HarvestsController {
  constructor(private harvests: HarvestsService) {}

  @Get() findAll(@Request() req: any) { return this.harvests.findAll(req.user.farmId) }
  @Post() create(@Request() req: any, @Body() body: any) { return this.harvests.create(req.user.farmId, body) }
  @Get('stats') stats(@Request() req: any) { return this.harvests.getStats(req.user.farmId) }
}
