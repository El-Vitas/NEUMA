import 'reflect-metadata';
import { ValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import { NestNodeApplication, NodeAdapter } from '@nestjs/platform-node';
import { Logger } from 'nestjs-pino';

import { AppModule } from './app.module';
import { parseCorsOrigins } from './common/config/cors.config';
import { configureHttpBodyLimits } from './common/config/http-body.config';
import { getTrustProxy } from './common/config/trust-proxy.config';
import { CORS_ORIGIN_KEY, PORT_KEY } from './common/constants/env.constants';
import { GlobalExceptionFilter } from './common/infrastructure/filters/global.exception.filter';
import { RefreshSessionRetentionScheduler } from './modules/auth/infrastructure/schedulers/refresh-session.retention.scheduler';
import { BlockLiveGateway } from './modules/blocks/block.live.gateway';
import { NotificationRetentionScheduler } from './modules/notifications/infrastructure/schedulers/notification.retention.scheduler';
import { PageRetentionScheduler } from './modules/pages/infrastructure/schedulers/page.retention.scheduler';
import { PageVerificationExpiryScheduler } from './modules/pages/infrastructure/schedulers/page.verification-expiry.scheduler';

const bootstrap = async (): Promise<void> => {
  const app = await NestFactory.create<NestNodeApplication>(
    AppModule,
    new NodeAdapter({ trustProxy: getTrustProxy() }),
    {
      bufferLogs: true,
      // A live socket never goes idle, so without this the server would
      // wait forever for it while shutting down.
      forceCloseConnections: true,
    },
  );
  const logger = app.get(Logger);

  app.useLogger(logger);
  app.enableShutdownHooks();
  const configService = app.get(ConfigService);

  const corsOrigin = configService.get<string>(CORS_ORIGIN_KEY);
  app.enableCors({
    credentials: true,
    origin: parseCorsOrigins(corsOrigin),
  });
  app.setGlobalPrefix('api/v1');
  configureHttpBodyLimits(app);

  app.useGlobalPipes(
    new ValidationPipe({
      forbidNonWhitelisted: true,
      transform: true,
      transformOptions: { enableImplicitConversion: false },
      whitelist: true,
    }),
  );
  app.useGlobalFilters(new GlobalExceptionFilter(logger));

  await app.init();
  await app.get(BlockLiveGateway).start();
  await app.listen(configService.getOrThrow<number>(PORT_KEY), '0.0.0.0');
  app.get(PageRetentionScheduler).start();
  app.get(PageVerificationExpiryScheduler).start();
  app.get(NotificationRetentionScheduler).start();
  app.get(RefreshSessionRetentionScheduler).start();
};

void bootstrap();
