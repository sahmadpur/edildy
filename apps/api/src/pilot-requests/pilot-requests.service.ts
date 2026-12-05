import { Inject, Injectable, Logger } from '@nestjs/common';
import type { pilotRequestInputSchema } from '@edildy/contracts';
import type { z } from 'zod';
import { RateLimitService } from '../auth/rate-limit.service';
import { AppError } from '../common/app-error';
import { currentRequestMeta } from '../common/request-context';
import { APP_CONFIG, type AppConfig } from '../config/config';
import { MAILER, type Mailer, type MailMessage } from '../mail/mailer';

type PilotRequest = z.output<typeof pilotRequestInputSchema>;

const countryNames = new Intl.DisplayNames('en', { type: 'region' });
const oneLine = (value: string): string => value.replace(/\s+/g, ' ').trim();

/** The mail to the Edildy team: the country leads the subject, so requests sort by country at a glance. */
export function pilotRequestMail(to: string, input: PilotRequest): MailMessage {
  const country = countryNames.of(input.country) ?? input.country;
  const rows: [string, string | undefined][] = [
    ['Name', input.name],
    ['Company', input.company],
    ['E-mail', input.email],
    ['Phone', input.phone],
    ['Country', `${country} (${input.country})`],
    ['Team size', input.teamSize],
    ['Site language', input.language],
  ];
  const text = [
    'A pilot request from the form on edildy.com.',
    '',
    ...rows.filter(([, v]) => v).map(([k, v]) => `${k}: ${v}`),
    '',
    'Message:',
    input.message ?? '(none)',
    '',
    'Reply to this e-mail to answer the sender.',
  ].join('\n');
  return {
    to,
    replyTo: input.email,
    subject: oneLine(`Pilot request · ${country} · ${input.company}`),
    text,
  };
}

@Injectable()
export class PilotRequestsService {
  private readonly logger = new Logger('PilotRequestsService');

  constructor(
    private readonly rateLimit: RateLimitService,
    @Inject(MAILER) private readonly mailer: Mailer,
    @Inject(APP_CONFIG) private readonly config: AppConfig,
  ) {}

  async submit(input: PilotRequest): Promise<void> {
    await this.rateLimit.consume(
      `pilot:ip:${currentRequestMeta().ip}`,
      this.config.RL_PILOT_IP_PER_HOUR,
      3600,
    );
    // The honeypot field is hidden from people: a value means a bot, which gets the same answer as a person.
    if (input.website) return;
    const to = this.config.PILOT_REQUEST_EMAIL;
    if (!to) {
      this.logger.error('A pilot request arrived but PILOT_REQUEST_EMAIL is not set; nothing was sent');
      throw new AppError('INTERNAL');
    }
    // An SMTP failure propagates, so the form shows an error instead of thanking for a request nobody received.
    await this.mailer.send(pilotRequestMail(to, input));
  }
}
