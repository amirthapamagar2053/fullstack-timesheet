import { IsEmail, IsEnum, IsOptional, IsString, IsUUID, MinLength } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Role } from '@prisma/client';

export class RegisterDto {
  @ApiProperty({ example: 'Alice Cruz' }) @IsString() name: string;
  @ApiProperty({ example: 'alice@company.com' }) @IsEmail() email: string;
  @ApiProperty({ example: 'secret123', minLength: 6 }) @IsString() @MinLength(6) password: string;
  @ApiProperty({ enum: Role, default: Role.employee }) @IsEnum(Role) role: Role;
  @ApiPropertyOptional({ example: 'uuid-of-supervisor' }) @IsOptional() @IsUUID() supervisorId?: string;
}
