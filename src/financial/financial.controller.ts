import { Controller, Get, Post, Body, Query, UseGuards, Request } from '@nestjs/common'
import { ApiTags, ApiBearerAuth } from '@nestjs/swagger'
import { JwtAuthGuard } from '../auth/jwt-auth.guard'
import { FinancialService } from './financial.service'

@ApiTags('Financial')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('financial')
export class FinancialController {
  constructor(private financial: FinancialService) {}

  @Get() findAll(@Request() req: any, @Query() q: any) { return this.financial.findAll(req.user.farmId, q) }
  @Post() create(@Request() req: any, @Body() body: any) { return this.financial.create(req.user.farmId, body) }
  @Get('summary') summary(@Request() req: any) { return this.financial.getSummary(req.user.farmId) }
  @Get('by-category') byCategory(@Request() req: any) { return this.financial.getByCategory(req.user.farmId) }
}
