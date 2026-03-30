import { Controller, Get, Post, Patch, Delete, Body, Param, Query, UseGuards, Request } from '@nestjs/common'
import { ApiTags, ApiBearerAuth } from '@nestjs/swagger'
import { JwtAuthGuard } from '../auth/jwt-auth.guard'
import { ActivitiesService } from './activities.service'

@ApiTags('Activities')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('activities')
export class ActivitiesController {
  constructor(private activities: ActivitiesService) {}

  @Get()
  findAll(@Request() req: any, @Query() query: any) { return this.activities.findAll(req.user.farmId, query) }

  @Get(':id')
  findOne(@Param('id') id: string) { return this.activities.findOne(id) }

  @Post()
  create(@Request() req: any, @Body() body: any) { return this.activities.create(req.user.farmId, req.user.sub, body) }

  @Patch(':id')
  update(@Param('id') id: string, @Body() body: any) { return this.activities.update(id, body) }

  @Delete(':id')
  remove(@Param('id') id: string) { return this.activities.remove(id) }
}
