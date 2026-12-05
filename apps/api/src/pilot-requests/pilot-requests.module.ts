import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { PilotRequestsController } from './pilot-requests.controller';
import { PilotRequestsService } from './pilot-requests.service';

@Module({ imports: [AuthModule], controllers: [PilotRequestsController], providers: [PilotRequestsService] })
export class PilotRequestsModule {}
