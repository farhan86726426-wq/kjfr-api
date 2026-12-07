import { Logger, ValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import { NestExpressApplication } from '@nestjs/platform-express';
import { DataSource } from 'typeorm';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import * as cookieParser from 'cookie-parser';
import * as express from 'express';
import helmet from 'helmet';
import { AppModule } from './app.module';
import { ACCESS_TOKEN_COOKIE } from './common/constants/cookies.constant';
import { CorsIoAdapter } from './realtime/cors-io.adapter';

async function bootstrap(): Promise<void> {
  const logger = new Logger('Bootstrap');
  const app = await NestFactory.create<NestExpressApplication>(AppModule);
  const configService = app.get(ConfigService);

  try {
    const pendingMigrations = await app.get(DataSource).showMigrations();
    if (pendingMigrations) {
      logger.warn(
        'Production database has pending migrations. Run `npm run migration:run:prod` with DIRECT_URL before deploying schema-dependent features.',
      );
    }
  } catch (error) {
    logger.error('Could not check database migration status during startup.', error);
  }

  if (configService.get<boolean>('trustProxy', false)) {
    app.set('trust proxy', 1);
  }

  app.enableShutdownHooks();
  app.useWebSocketAdapter(new CorsIoAdapter(app, configService));

  const apiPrefix = configService.get<string>('apiPrefix', 'api/v1');
  app.setGlobalPrefix(apiPrefix);

  app.use(helmet());
  app.use(cookieParser(configService.get<string>('cookie.secret')));
  app.use(express.json({ limit: '1mb' }));
  app.use(express.urlencoded({ extended: true, limit: '1mb' }));

  const allowedOrigins = configService.get<string[]>('cors.origins', []);
  app.enableCors({
    origin: (
      origin: string | undefined,
      callback: (err: Error | null, allow?: boolean) => void,
    ) => {
      if (!origin || allowedOrigins.includes(origin)) {
        callback(null, true);
      } else {
        callback(null, false);
      }
    },
    credentials: true,
    methods: ['GET', 'POST', 'PATCH', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: [
      'Content-Type',
      'Authorization',
      'X-CSRF-Token',
      'X-Request-Id',
    ],
  });

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
      transformOptions: {
        enableImplicitConversion: false,
      },
    }),
  );

  if (configService.get<boolean>('swaggerEnabled', false)) {
    const swaggerConfig = new DocumentBuilder()
      .setTitle('Karye-Hasana-Foundation-Roumari (KJFR) API')
      .setDescription(
        'Production-grade REST API backend for Karye-Hasana-Foundation-Roumari public website and Super Admin dashboard.',
      )
      .setVersion('1.0.0')
      .addCookieAuth(ACCESS_TOKEN_COOKIE)
      .addBearerAuth()
      .build();

    const swaggerDocument = SwaggerModule.createDocument(app, swaggerConfig);
    SwaggerModule.setup('docs', app, swaggerDocument, {
      useGlobalPrefix: true,
      swaggerOptions: {
        persistAuthorization: true,
        withCredentials: true,
        requestInterceptor: (req: {
          method?: string;
          headers: Record<string, string>;
        }) => {
          const browserDoc = (
            globalThis as unknown as { document?: { cookie?: string } }
          ).document;
          if (
            req.method &&
            !['GET', 'HEAD', 'OPTIONS'].includes(req.method.toUpperCase()) &&
            browserDoc?.cookie
          ) {
            const match = browserDoc.cookie.match(
              /(?:^|;\s*)rjf_csrf_token=([^;]+)/,
            );
            if (match) {
              req.headers['X-CSRF-Token'] = decodeURIComponent(match[1]);
            }
          }
          return req;
        },
      },
    });
  }

  const port = configService.get<number>('port', 3000);
  await app.listen(port);
  logger.log(
    `Karye-Hasana-Foundation-Roumari API running on port ${port} with prefix /${apiPrefix}`,
  );
}

void bootstrap();
