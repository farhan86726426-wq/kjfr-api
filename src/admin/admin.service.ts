import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import * as argon2 from 'argon2';
import { Repository } from 'typeorm';
import { AdminRole } from '../common/constants/roles.constant';
import {
  AdminProfileDto,
  CreateAdminUserDto,
  UpdateAdminUserDto,
  UpdateMyProfileDto,
} from './dto/admin-profile.dto';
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

  async listAll(): Promise<AdminProfileDto[]> {
    const admins = await this.adminRepo.find({
      order: { createdAt: 'DESC' },
    });
    return admins.map((a) => this.toProfileDto(a));
  }

  async updateMyProfile(
    id: string,
    dto: UpdateMyProfileDto,
  ): Promise<AdminProfileDto> {
    const existing = await this.findById(id);
    if (!existing) {
      throw new NotFoundException('অ্যাডমিন অ্যাকাউন্ট পাওয়া যায়নি');
    }
    if (dto.fullName !== undefined) {
      existing.fullName = dto.fullName.trim();
    }
    if (dto.avatarUrl !== undefined) {
      existing.avatarUrl = dto.avatarUrl?.trim() || null;
    }
    const saved = await this.adminRepo.save(existing);
    return this.toProfileDto(saved);
  }

  async createAdmin(dto: CreateAdminUserDto): Promise<AdminProfileDto> {
    const email = dto.email.trim().toLowerCase();
    const existing = await this.adminRepo
      .createQueryBuilder('admin')
      .where('LOWER(admin.email) = LOWER(:email)', { email })
      .getOne();

    if (existing) {
      throw new ConflictException(
        'এই ইমেইল দিয়ে ইতিমধ্যেই একটি অ্যাডমিন অ্যাকাউন্ট রয়েছে',
      );
    }

    const passwordHash = await argon2.hash(dto.password, {
      type: argon2.argon2id,
    });

    const created = this.adminRepo.create({
      email,
      passwordHash,
      fullName: dto.fullName.trim(),
      avatarUrl: dto.avatarUrl?.trim() || null,
      role: AdminRole.SUPER_ADMIN,
      isActive: dto.isActive ?? true,
    });

    const saved = await this.adminRepo.save(created);
    return this.toProfileDto(saved);
  }

  async updateAdmin(
    id: string,
    dto: UpdateAdminUserDto,
    currentAdminId: string,
  ): Promise<AdminProfileDto> {
    const existing = await this.findById(id);
    if (!existing) {
      throw new NotFoundException('অ্যাডমিন অ্যাকাউন্ট পাওয়া যায়নি');
    }

    if (id === currentAdminId && dto.isActive === false) {
      throw new BadRequestException('নিজের অ্যাকাউন্ট নিষ্ক্রিয় করা যাবে না');
    }

    if (dto.fullName !== undefined) {
      existing.fullName = dto.fullName.trim();
    }
    if (dto.avatarUrl !== undefined) {
      existing.avatarUrl = dto.avatarUrl?.trim() || null;
    }
    if (dto.isActive !== undefined) {
      existing.isActive = dto.isActive;
    }
    if (dto.password && dto.password.trim().length > 0) {
      existing.passwordHash = await argon2.hash(dto.password, {
        type: argon2.argon2id,
      });
    }

    const saved = await this.adminRepo.save(existing);
    return this.toProfileDto(saved);
  }

  async deleteAdmin(id: string, currentAdminId: string): Promise<void> {
    if (id === currentAdminId) {
      throw new BadRequestException('নিজের অ্যাকাউন্ট মুছে ফেলা যাবে না');
    }
    const existing = await this.findById(id);
    if (!existing) {
      throw new NotFoundException('অ্যাডমিন অ্যাকাউন্ট পাওয়া যায়নি');
    }
    await this.adminRepo.remove(existing);
  }

  toProfileDto(admin: AdminUser): AdminProfileDto {
    return {
      id: admin.id,
      email: admin.email,
      fullName: admin.fullName,
      avatarUrl: admin.avatarUrl ?? null,
      role: admin.role,
      isActive: admin.isActive,
      lastLoginAt: admin.lastLoginAt,
      createdAt: admin.createdAt,
    };
  }
}
