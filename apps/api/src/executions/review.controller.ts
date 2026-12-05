import { Body, Controller, HttpCode, Inject, Param, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiOkResponse, ApiTags } from '@nestjs/swagger';
import type { ReworkRequest } from '@edildy/contracts';
import { CurrentPrincipal } from '../common/decorators';
import { ParseIdPipe } from '../common/parse-id.pipe';
import type { Principal } from '../common/request';
import { CorrectionsService } from './corrections.service';
import { ReworkRequestResponse, SendBackDto } from './dto';

/**
 * The assignment reviewer's step (owner feedback of 5 Dec 2026, point 24). No permission decorator: the service lets only
 * the run's assignment reviewer through, so a reviewer needs no correction or audit permission.
 */
@ApiTags('executions')
@ApiBearerAuth()
@Controller('executions')
export class ReviewController {
  constructor(@Inject(CorrectionsService) private readonly corrections: CorrectionsService) {}

  @Post(':id/review/approve')
  @HttpCode(204)
  approve(@CurrentPrincipal() p: Principal, @Param('id', ParseIdPipe) id: string): Promise<void> {
    return this.corrections.reviewApprove(p, id);
  }

  @Post(':id/review/reject')
  @HttpCode(200)
  @ApiOkResponse({ type: ReworkRequestResponse })
  reject(@CurrentPrincipal() p: Principal, @Param('id', ParseIdPipe) id: string, @Body() body: SendBackDto): Promise<ReworkRequest> {
    return this.corrections.reviewReject(p, id, body);
  }
}
