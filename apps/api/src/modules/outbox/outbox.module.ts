import { Module } from '@nestjs/common';
import { OutboxService } from './outbox.service.js';
import { OutboxPublisher } from './publisher.js';

@Module({ providers: [OutboxService, OutboxPublisher], exports: [OutboxService, OutboxPublisher] })
export class OutboxModule {}
