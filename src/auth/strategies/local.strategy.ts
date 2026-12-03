import { Injectable, UnauthorizedException } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import * as argon2 from 'argon2';
import { Strategy } from 'passport-local';
import { AdminService } from '../../admin/admin.service';
import { AdminUser } from '../../admin/entities/admin-user.entity';
import { AdminRole } from '../../common/constants/roles.constant';

@Injectable()
export class LocalStrategy extends PassportStrategy(Strategy, 'local') {
  constructor(private readonly adminService: AdminService) {
    super({
      usernameField: 'email',
      passwordField: 'password',
    });
  }

  async validate(email: string, password: string): Promise<AdminUser> {
    if (!email || !password) {
      throw new UnauthorizedException('Invalid email or password');
    }

    const admin = await this.adminService.findByEmailForAuth(email);
    if (!admin || !admin.isActive || admin.role !== AdminRole.SUPER_ADMIN) {
      throw new UnauthorizedException('Invalid email or password');
    }

    const isValid = await argon2.verify(admin.passwordHash, password);
    if (!isValid) {
      throw new UnauthorizedException('Invalid email or password');
    }

    return admin;
  }
}
