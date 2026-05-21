import { DynamicModule, Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { BullModule } from '@nestjs/bullmq';

@Module({})
export class QueueModule {
  static register(): DynamicModule {
    const redisUrl = process.env.REDIS_URL;
    const redisHost = process.env.REDIS_HOST;

    if (!redisUrl && !redisHost) {
      return { module: QueueModule };
    }

    return {
      module: QueueModule,
      imports: [
        BullModule.forRootAsync({
          imports: [ConfigModule],
          inject: [ConfigService],
          useFactory: (configService: ConfigService) => ({
            connection: redisUrl
              ? { url: redisUrl }
              : {
                  host: configService.get<string>('redis.host'),
                  port: configService.get<number>('redis.port'),
                },
          }),
        }),
        BullModule.registerQueue(
          { name: 'notification.queue' },
          { name: 'report.queue' },
          { name: 'audit.queue' },
          { name: 'inventory.queue' },
        ),
      ],
      exports: [BullModule],
    };
  }
}
