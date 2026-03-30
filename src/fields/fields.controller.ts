import { Controller, Get, Post, Patch, Delete, Body, Param, UseGuards, Request } from '@nestjs/common'
import { ApiTags, ApiBearerAuth } from '@nestjs/swagger'
import { JwtAuthGuard } from '../auth/jwt-auth.guard'
import { FieldsService } from './fields.service'

@ApiTags('Fields')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('fields')
export class FieldsController {
  constructor(private fields: FieldsService) {}

  @Get()
  findAll(@Request() req: any) { return this.fields.findAll(req.user.farmId) }

  @Get(':id')
  findOne(@Param('id') id: string) { return this.fields.findOne(id) }

  @Post()
  create(@Request() req: any, @Body() body: any) { return this.fields.create(req.user.farmId, body) }

  @Patch(':id')
  update(@Param('id') id: string, @Body() body: any) { return this.fields.update(id, body) }

  @Delete(':id')
  remove(@Param('id') id: string) { return this.fields.softDelete(id) }

  @Get(':id/cycles')
  cycles(@Param('id') id: string) { return this.fields.getCycles(id) }

  @Post(':id/cycles')
  createCycle(@Param('id') id: string, @Body() body: any) { return this.fields.createCycle(id, body) }
}
