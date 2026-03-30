import { Controller, Get, Post, Patch, Body, Param, UseGuards, Request } from '@nestjs/common'
import { ApiTags, ApiBearerAuth } from '@nestjs/swagger'
import { JwtAuthGuard } from '../auth/jwt-auth.guard'
import { InputsService } from './inputs.service'

@ApiTags('Inputs')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('inputs')
export class InputsController {
  constructor(private inputs: InputsService) {}

  @Get() findAll(@Request() req: any) { return this.inputs.findAll(req.user.farmId) }
  @Post() create(@Request() req: any, @Body() body: any) { return this.inputs.create(req.user.farmId, body) }
  @Patch(':id') update(@Param('id') id: string, @Body() body: any) { return this.inputs.update(id, body) }
  @Get('low-stock') lowStock(@Request() req: any) { return this.inputs.getLowStock(req.user.farmId) }
}
