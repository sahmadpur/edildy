import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { pilotRequestInputSchema } from '@edildy/contracts';
import { createZodDto } from 'nestjs-zod';
import { Public } from '../common/decorators';
import { PilotRequestsService } from './pilot-requests.service';

class PilotRequestDto extends createZodDto(pilotRequestInputSchema) {}

/** The landing page's "Request a pilot" form (edildy.com, same origin through the edge proxy). No account needed. */
@ApiTags('public')
@Controller('public/pilot-requests')
export class PilotRequestsController {
  constructor(private readonly pilots: PilotRequestsService) {}

  @Public()
  @Post()
  @HttpCode(204)
  async create(@Body() body: PilotRequestDto): Promise<void> {
    await this.pilots.submit(body);
  }
}
