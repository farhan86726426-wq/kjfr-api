import * as argon2 from 'argon2';
import * as dotenv from 'dotenv';
import { AdminUser } from '../../admin/entities/admin-user.entity';
import { AdminRole } from '../../common/constants/roles.constant';
import dataSource from '../data-source';

dotenv.config();

async function seedSuperAdmin(): Promise<void> {
  const email = process.env.INITIAL_ADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.INITIAL_ADMIN_PASSWORD;
  const fullName =
    process.env.INITIAL_ADMIN_NAME?.trim() ||
    'Karye-Hasana-Foundation-Roumari Super Admin';

  if (!email || !password) {
    throw new Error(
      'INITIAL_ADMIN_EMAIL and INITIAL_ADMIN_PASSWORD environment variables are required.',
    );
  }

  if (password.length < 12) {
    throw new Error(
      'INITIAL_ADMIN_PASSWORD must be at least 12 characters long.',
    );
  }

  await dataSource.initialize();

  try {
    const adminRepo = dataSource.getRepository(AdminUser);

    const existing = await adminRepo.findOne({
      where: { email },
    });

    if (existing) {
      console.log(`Super Admin already exists for email: ${email}`);
      return;
    }

    const existingSuperAdmin = await adminRepo.findOne({
      where: { role: AdminRole.SUPER_ADMIN },
    });

    if (existingSuperAdmin) {
      console.log(
        `A Super Admin account already exists (${existingSuperAdmin.email}). Skipping seed.`,
      );
      return;
    }

    const passwordHash = await argon2.hash(password, {
      type: argon2.argon2id,
    });

    const admin = adminRepo.create({
      email,
      passwordHash,
      fullName,
      role: AdminRole.SUPER_ADMIN,
      isActive: true,
    });

    await adminRepo.save(admin);
    console.log(`Successfully seeded Super Admin: ${email}`);
  } finally {
    await dataSource.destroy();
  }
}

seedSuperAdmin().catch((err) => {
  console.error('Failed to seed Super Admin:', err.message);
  process.exit(1);
});
