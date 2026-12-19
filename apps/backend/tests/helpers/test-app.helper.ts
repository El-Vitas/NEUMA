import type { Server } from 'node:http';
import { ValidationPipe } from '@nestjs/common';
import { type NestNodeApplication, NodeAdapter } from '@nestjs/platform-node';
import { Test, type TestingModule } from '@nestjs/testing';
import type { Logger } from 'nestjs-pino';
import { AppModule } from '@/app.module';
import { configureHttpBodyLimits } from '@/common/config/http-body.config';
import { GlobalExceptionFilter } from '@/common/infrastructure/filters/global.exception.filter';

/* eslint-disable no-restricted-syntax */
const silentLogger = {
  assign: () => {},
  debug: () => {},
  error: () => {},
  fatal: () => {},
  getLogger: () => {},
  log: () => {},
  setContext: () => {},
  verbose: () => {},
  warn: () => {},
} as unknown as Logger;

export interface TestApp {
  app: NestNodeApplication;
  close: () => Promise<void>;
  get: <T>(token: abstract new (...args: never[]) => T) => T;
  getServer: () => Server;
  module: TestingModule;
}

export const bootstrapTestApp = async (): Promise<TestApp> => {
  const moduleRef: TestingModule = await Test.createTestingModule({
    imports: [AppModule],
  }).compile();

  const app = moduleRef.createNestApplication<NestNodeApplication>(new NodeAdapter(), {
    bufferLogs: true,
  });
  app.useLogger(silentLogger);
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
  app.useGlobalFilters(new GlobalExceptionFilter(silentLogger));
  await app.init();

  return {
    app,
    close: async (): Promise<void> => {
      await app.close();
    },
    get: <T>(token: abstract new (...args: never[]) => T): T => moduleRef.get(token),
    getServer: (): Server => app.getHttpServer(),
    module: moduleRef,
  };
};
