import * as Joi from 'joi';

export const envValidationSchema = Joi.object({
  NODE_ENV: Joi.string()
    .valid('development', 'production', 'test')
    .default('development'),
  PORT: Joi.number().port().default(3000),
  API_PREFIX: Joi.string().default('api/v1'),
  TRUST_PROXY: Joi.boolean().default(false),
  SWAGGER_ENABLED: Joi.boolean().optional(),

  DATABASE_URL: Joi.string().uri({ scheme: ['postgres', 'postgresql'] }).required(),
  DIRECT_URL: Joi.string()
    .uri({ scheme: ['postgres', 'postgresql'] })
    .optional()
    .allow(''),
  DB_SSL: Joi.boolean().default(true),
  DB_SSL_REJECT_UNAUTHORIZED: Joi.boolean().default(true),
  DB_POOL_MAX: Joi.number().integer().min(1).max(100).default(10),

  JWT_ACCESS_SECRET: Joi.string().min(32).required(),
  JWT_REFRESH_SECRET: Joi.string()
    .min(32)
    .disallow(Joi.ref('JWT_ACCESS_SECRET'))
    .required(),
  ACCESS_TOKEN_EXPIRES_IN: Joi.string().default('15m'),
  REFRESH_TOKEN_EXPIRES_IN: Joi.string().default('7d'),

  COOKIE_SECRET: Joi.string().min(32).required(),
  COOKIE_SECURE: Joi.boolean().default(false),
  COOKIE_SAME_SITE: Joi.string().valid('strict', 'lax', 'none').default('lax'),
  COOKIE_DOMAIN: Joi.string().optional().allow(''),

  FRONTEND_URL: Joi.string().uri().required(),
  ADMIN_FRONTEND_URL: Joi.string().uri().required(),
  CORS_ORIGINS: Joi.string().required(),

  THROTTLE_TTL_MS: Joi.number().integer().min(1000).default(60000),
  THROTTLE_LIMIT: Joi.number().integer().min(1).default(100),
  AUTH_THROTTLE_LIMIT: Joi.number().integer().min(1).default(10),
  DONATION_THROTTLE_LIMIT: Joi.number().integer().min(1).default(10),

  INITIAL_ADMIN_EMAIL: Joi.string().email().optional().allow(''),
  INITIAL_ADMIN_PASSWORD: Joi.string().min(12).optional().allow(''),
  INITIAL_ADMIN_NAME: Joi.string().optional().allow(''),

  STORAGE_ENDPOINT: Joi.string().uri().optional().allow(''),
  STORAGE_REGION: Joi.string().default('auto'),
  STORAGE_BUCKET: Joi.string().optional().allow(''),
  STORAGE_ACCESS_KEY: Joi.string().optional().allow(''),
  STORAGE_SECRET_KEY: Joi.string().optional().allow(''),
  STORAGE_PUBLIC_BASE_URL: Joi.string().uri().optional().allow(''),
  STORAGE_FORCE_PATH_STYLE: Joi.boolean().default(false),
  MAX_UPLOAD_FILE_SIZE_BYTES: Joi.number()
    .integer()
    .min(1024)
    .max(20 * 1024 * 1024)
    .default(5 * 1024 * 1024),
});
