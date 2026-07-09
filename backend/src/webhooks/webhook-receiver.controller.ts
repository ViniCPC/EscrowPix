import { Body, Controller, Get, Headers, Post, Query } from '@nestjs/common';
import { WebhookService } from './webhook.service';
import type { WebhookJsonObject } from './webhook.service';

@Controller('webhook-receiver')
export class WebhookReceiverController {
  constructor(private readonly webhookService: WebhookService) {}

  @Get('events')
  listEvents(@Query('contractId') contractId?: string) {
    return this.webhookService.listReceivedWebhooks({
      contractId,
    });
  }

  @Post()
  receive(
    @Body() payload: WebhookJsonObject,
    @Headers('x-escrowpix-signature') signature?: string,
    @Headers('x-escrowpix-timestamp') timestamp?: string,
  ) {
    return this.webhookService.receiveWebhook({
      payload,
      signature,
      timestamp,
    });
  }
}
