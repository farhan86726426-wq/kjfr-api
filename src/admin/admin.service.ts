import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { AdminProfileDto } from './dto/admin-profile.dto';
import { AdminUser } from './entities/admin-user.entity';

@Injectable()
export class AdminService {
  constructor(
    @InjectRepository(AdminUser)
    private readonly adminRepo: Repository<AdminUser>,
  ) {}

  async findByEmailForAuth(email: string): Promise<AdminUser | null> {
    return this.adminRepo
      .createQueryBuilder('admin')
      .addSelect('admin.passwordHash')
      .where('LOWER(admin.email) = LOWER(:email)', { email: email.trim() })
      .getOne();
  }

  async findById(id: string): Promise<AdminUser | null> {
    return this.adminRepo.findOne({ where: { id } });
  }

  async updateLastLogin(id: string): Promise<void> {
    await this.adminRepo.update({ id }, { lastLoginAt: new Date() });
  }

  toProfileDto(admin: AdminUser): AdminProfileDto {
    return {
      id: admin.id,
      email: admin.email,
      fullName: admin.fullName,
      role: admin.role,
      isActive: admin.isActive,
      lastLoginAt: admin.lastLoginAt,
      createdAt: admin.createdAt,
    };
  }
}
