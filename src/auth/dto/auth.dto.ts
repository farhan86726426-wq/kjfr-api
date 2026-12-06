import { ApiProperty } from '@nestjs/swagger';
import { IsEmail, IsNotEmpty, IsString, MaxLength, MinLength } from 'class-validator';
import { AdminProfileDto } from '../../admin/dto/admin-profile.dto';

export class LoginDto {
  @ApiProperty({ example: 'admin@example.org' })
  @IsEmail()
  @MaxLength(255)
  email!: string;

  @ApiProperty({ example: 'StrongPassword!123', minLength: 8 })
  @IsString()
  @IsNotEmpty()
  @MinLength(8)
  @MaxLength(128)
  password!: string;
}

export class AuthResponseDto {
  @ApiProperty({ type: AdminProfileDto })
  admin!: AdminProfileDto;

  @ApiProperty({ description: 'CSRF token to send in x-csrf-token header for state-changing requests' })
  csrfToken!: string;

  @ApiProperty({ description: 'JWT access token for Bearer authentication' })
  accessToken!: string;

  @ApiProperty({ example: '15m' })
  accessTokenExpiresIn!: string;
}

export class SessionResponseDto {
  @ApiProperty()
  id!: string;

  @ApiProperty({ nullable: true })
  userAgent!: string | null;

  @ApiProperty({ nullable: true })
  ipAddress!: string | null;

  @ApiProperty()
  createdAt!: Date;

  @ApiProperty()
  expiresAt!: Date;

  @ApiProperty()
  isCurrent!: boolean;
}
