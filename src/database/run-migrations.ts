import dataSource from './data-source';

const MIGRATION_LOCK_NAMESPACE = 2187;
const MIGRATION_LOCK_KEY = 3900;

async function runPendingMigrations(): Promise<void> {
  if (!process.env.DIRECT_URL) {
    throw new Error('DIRECT_URL must be set to run production database migrations.');
  }

  await dataSource.initialize();
  const lockRunner = dataSource.createQueryRunner();
  let connected = false;

  try {
    await lockRunner.connect();
    connected = true;
    await lockRunner.query('SELECT pg_advisory_lock($1, $2)', [
      MIGRATION_LOCK_NAMESPACE,
      MIGRATION_LOCK_KEY,
    ]);

    const applied = await dataSource.runMigrations({ transaction: 'all' });
    console.info(`[database] Applied ${applied.length} pending migration(s).`);
  } finally {
    try {
      if (connected) {
        try {
          await lockRunner.query('SELECT pg_advisory_unlock($1, $2)', [
            MIGRATION_LOCK_NAMESPACE,
            MIGRATION_LOCK_KEY,
          ]);
        } finally {
          await lockRunner.release();
        }
      }
    } finally {
      if (dataSource.isInitialized) {
        await dataSource.destroy();
      }
    }
  }
}

runPendingMigrations().catch((error: unknown) => {
  console.error('[database] Migration startup failed; the API was not started.', error);
  process.exitCode = 1;
});
