import { Module } from '@nestjs/common';
import { CacheModule } from '@nestjs/cache-manager';
import KeyvRedis from '@keyv/redis';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { APP_GUARD } from '@nestjs/core';
import { ThrottlerModule, ThrottlerGuard } from '@nestjs/throttler';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { CheckpointModule } from './checkpoint/checkpoint.module';

@Module({
  imports: [
    CacheModule.registerAsync({
      inject: [ConfigService],
      isGlobal: true,
      useFactory: async (configService: ConfigService) => {
        return {
          stores: [
            new KeyvRedis(configService.get<string>('REDIS_URL')),
          ],
        };
      },
    }),
    ConfigModule.forRoot({
      isGlobal: true,
    }),
    ThrottlerModule.forRoot({
      throttlers: [
        {
          name: 'seconds',
          ttl: 1000 * 10,
          limit: 10,
        },
        {
          name: 'minute',
          ttl: 1000 * 60,
          limit: 25,
        },
        {
          name: 'hour',
          ttl: 1000 * 60 * 60,
          limit: 50,
        },
        {
          name: 'day',
          ttl: 1000 * 60 * 60 * 24,
          limit: 100,
        },
      ],
    }),
    CheckpointModule,
  ],
  controllers: [AppController],
  providers: [
    {
      provide: APP_GUARD,
      useClass: ThrottlerGuard,
    },
    AppService,
  ],
})
export class AppModule {}
