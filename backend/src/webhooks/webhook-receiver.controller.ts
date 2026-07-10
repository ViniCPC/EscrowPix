import { Body, Controller, Get, Headers, Post, Query } from '@nestjs/common';
import { ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';
import { WebhookService } from './webhook.service';
import type { WebhookJsonObject } from './webhook.service';

@ApiTags('webhooks')
@Controller('webhook-receiver')
export class WebhookReceiverController {
  constructor(private readonly webhookService: WebhookService) {}

  @ApiOperation({
    summary: 'List received signed webhooks',
  })
  @ApiQuery({
    name: 'contractId',
    required: false,
  })
  @Get('events')
  listEvents(@Query('contractId') contractId?: string) {
    return this.webhookService.listReceivedWebhooks({
      contractId,
    });
  }

  @ApiOperation({
    summary: 'Receive and validate a signed webhook',
  })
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
