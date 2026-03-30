import { Module } from '@nestjs/common'
import { SyncService } from './sync.service'
import { SyncController } from './sync.controller'
import { AiModule } from '../ai/ai.module'

@Module({ imports: [AiModule], providers: [SyncService], controllers: [SyncController] })
export class SyncModule {}
