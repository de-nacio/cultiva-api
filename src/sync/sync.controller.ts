import { Controller, Post, Get, Body, Query, UseGuards, Request } from '@nestjs/common'
import { ApiTags, ApiBearerAuth } from '@nestjs/swagger'
import { JwtAuthGuard } from '../auth/jwt-auth.guard'
import { SyncService } from './sync.service'

@ApiTags('Sync')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('sync')
export class SyncController {
  constructor(private sync: SyncService) {}

  @Post('push')
  push(@Request() req: any, @Body() body: any) {
    return this.sync.sync(req.user.farmId, req.user.sub, body)
  }

  @Get('pull')
  pull(@Request() req: any, @Query('since') since: string) {
    return this.sync.getChanges(req.user.farmId, since)
  }
}
