import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export interface PaginationMeta {
  page: number;
  limit: number;
  totalItems: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPreviousPage: boolean;
}

export interface ServiceResult<T> {
  data: T;
  message?: string;
  meta?: PaginationMeta | Record<string, unknown> | null;
}

export class ApiResponseDto<T> {
  @ApiProperty({ example: true })
  success!: boolean;

  @ApiProperty({ example: 'Data retrieved successfully' })
  message!: string;

  @ApiPropertyOptional()
  data!: T;

  @ApiPropertyOptional({ nullable: true })
  meta!: PaginationMeta | Record<string, unknown> | null;
}

export class ApiErrorResponseDto {
  @ApiProperty({ example: false })
  success!: boolean;

  @ApiProperty({ example: 'Validation failed' })
  message!: string;

  @ApiProperty({ type: [String], example: ['email must be an email'] })
  errors!: unknown[];
}

export function buildPaginationMeta(
  totalItems: number,
  page: number,
  limit: number,
): PaginationMeta {
  const totalPages = Math.max(1, Math.ceil(totalItems / limit));
  return {
    page,
    limit,
    totalItems,
    totalPages,
    hasNextPage: page < totalPages,
    hasPreviousPage: page > 1,
  };
}
