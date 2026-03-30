import { Controller, Get, Patch, Body, UseGuards, Request } from '@nestjs/common'
import { ApiTags, ApiBearerAuth } from '@nestjs/swagger'
import { JwtAuthGuard } from '../auth/jwt-auth.guard'
import { FarmsService } from './farms.service'

@ApiTags('Farms')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('farms')
export class FarmsController {
  constructor(private farms: FarmsService) {}

  @Get('me')
  me(@Request() req: any) { return this.farms.findById(req.user.farmId) }

  @Get('me/stats')
  stats(@Request() req: any) { return this.farms.getStats(req.user.farmId) }

  @Patch('me')
  update(@Request() req: any, @Body() body: any) { return this.farms.update(req.user.farmId, body) }
}
