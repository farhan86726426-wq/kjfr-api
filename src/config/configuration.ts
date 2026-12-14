export interface AppConfiguration {
  nodeEnv: string;
  port: number;
  apiPrefix: string;
  trustProxy: boolean;
  swaggerEnabled: boolean;
  database: {
    url: string;
    directUrl: string;
    ssl: boolean;
    sslRejectUnauthorized: boolean;
    poolMax: number;
  };
  jwt: {
    accessSecret: string;
    refreshSecret: string;
    accessExpiresIn: string;
    refreshExpiresIn: string;
  };
  cookie: {
    secret: string;
    secure: boolean;
    sameSite: 'strict' | 'lax' | 'none';
    domain?: string;
  };
  cors: {
    frontendUrl: string;
    adminFrontendUrl: string;
    origins: string[];
  };
  throttle: {
    ttlMs: number;
    limit: number;
    authLimit: number;
    donationLimit: number;
  };
  storage: {
    endpoint: string;
    region: string;
    bucket: string;
    accessKey: string;
    secretKey: string;
    publicBaseUrl: string;
    forcePathStyle: boolean;
    maxFileSizeBytes: number;
  };
}

export default (): AppConfiguration => {
  const nodeEnv = process.env.NODE_ENV || 'development';
  const corsRaw = process.env.CORS_ORIGINS || '';
  const normalizeOrigin = (val: string) => val.trim().replace(/\/+$/, '');
  const frontendUrl = normalizeOrigin(process.env.FRONTEND_URL || '');
  const adminFrontendUrl = normalizeOrigin(
    process.env.ADMIN_FRONTEND_URL || '',
  );
  const isHostedProd =
    nodeEnv === 'production' ||
    process.env.RENDER === 'true' ||
    frontendUrl.startsWith('https://');
  const origins = Array.from(
    new Set(
      [
        ...corsRaw.split(',').map(normalizeOrigin),
        frontendUrl,
        adminFrontendUrl,
        'https://kjfr.vercel.app',
        'https://www.qard-e-hasana-rowmari.com',
        'https://qard-e-hasana-rowmari.com',
      ].filter(Boolean),
    ),
  );

  return {
    nodeEnv,
    port: parseInt(process.env.PORT || '3000', 10),
    apiPrefix: process.env.API_PREFIX || 'api/v1',
    trustProxy: process.env.TRUST_PROXY === 'true',
    swaggerEnabled:
      process.env.SWAGGER_ENABLED !== undefined
        ? process.env.SWAGGER_ENABLED === 'true'
        : nodeEnv !== 'production',
    database: {
      url: process.env.DATABASE_URL!,
      directUrl: process.env.DIRECT_URL || process.env.DATABASE_URL!,
      ssl: process.env.DB_SSL !== 'false',
      sslRejectUnauthorized:
        process.env.DB_SSL_REJECT_UNAUTHORIZED !== 'false',
      poolMax: parseInt(process.env.DB_POOL_MAX || '10', 10),
    },
    jwt: {
      accessSecret: process.env.JWT_ACCESS_SECRET!,
      refreshSecret: process.env.JWT_REFRESH_SECRET!,
      accessExpiresIn: process.env.ACCESS_TOKEN_EXPIRES_IN || '15m',
      refreshExpiresIn: process.env.REFRESH_TOKEN_EXPIRES_IN || '7d',
    },
    cookie: {
      secret: process.env.COOKIE_SECRET!,
      secure: isHostedProd ? true : process.env.COOKIE_SECURE === 'true',
      sameSite: (process.env.COOKIE_SAME_SITE ||
        (isHostedProd ? 'none' : 'lax')) as
        | 'strict'
        | 'lax'
        | 'none',
      domain: process.env.COOKIE_DOMAIN || undefined,
    },
    cors: {
      frontendUrl,
      adminFrontendUrl,
      origins,
    },
    throttle: {
      ttlMs: parseInt(process.env.THROTTLE_TTL_MS || '60000', 10),
      limit: parseInt(process.env.THROTTLE_LIMIT || '100', 10),
      authLimit: parseInt(process.env.AUTH_THROTTLE_LIMIT || '10', 10),
      donationLimit: parseInt(process.env.DONATION_THROTTLE_LIMIT || '10', 10),
    },
    storage: {
      endpoint: process.env.STORAGE_ENDPOINT || '',
      region: process.env.STORAGE_REGION || 'auto',
      bucket: process.env.STORAGE_BUCKET || '',
      accessKey: process.env.STORAGE_ACCESS_KEY || '',
      secretKey: process.env.STORAGE_SECRET_KEY || '',
      publicBaseUrl: (process.env.STORAGE_PUBLIC_BASE_URL || '').replace(
        /\/+$/,
        '',
      ),
      forcePathStyle: process.env.STORAGE_FORCE_PATH_STYLE === 'true',
      maxFileSizeBytes: parseInt(
        process.env.MAX_UPLOAD_FILE_SIZE_BYTES || String(5 * 1024 * 1024),
        10,
      ),
    },
  };
};
