import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { ThrottlerModule, ThrottlerGuard } from '@nestjs/throttler';
import { CacheModule } from '@nestjs/cache-manager';
import { APP_GUARD } from '@nestjs/core';

import configuration from './config/configuration';
import { PrismaModule } from './prisma/prisma.module';

@Module({
  imports: [
    // Loads and validates .env, makes ConfigService injectable everywhere
    ConfigModule.forRoot({
      isGlobal: true,
      load: [configuration],
    }),

    // ---- CACHING ----
    // In-memory cache for now (swap to Redis store later once redis package is added).
    // Anything we cache (e.g. user profile lookups) is stored here with a TTL.
    CacheModule.registerAsync({
      isGlobal: true,
      inject: [ConfigService],
      useFactory: () => ({
        ttl: 30_000, // default: 30 seconds
      }),
    }),

    // ---- RATE LIMITING ----
    // Protects every endpoint from brute-force / abuse by default.
    // e.g. THROTTLE_LIMIT=20 requests per THROTTLE_TTL=60 seconds, per IP.
    ThrottlerModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        throttlers: [
          {
            ttl: config.get<number>('throttle.ttl')! * 1000,
            limit: config.get<number>('throttle.limit')!,
          },
        ],
      }),
    }),

    PrismaModule,
    // Feature modules (Auth, Users, Mail, etc.) get added here in later steps
  ],
  providers: [
    // Applies rate limiting to EVERY route in the app automatically.
    // Specific routes (like login) can set stricter custom limits later.
    {
      provide: APP_GUARD,
      useClass: ThrottlerGuard,
    },
  ],
})
export class AppModule {}
