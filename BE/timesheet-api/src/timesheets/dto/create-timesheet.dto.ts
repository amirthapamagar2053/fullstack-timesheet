import { IsDateString, IsEnum, IsNotEmpty, IsNumber, IsOptional, IsString, Max, Min } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { LeaveType } from '@prisma/client';

export class CreateTimesheetDto {
  @ApiProperty({ example: '2026-06-06', description: 'Date of work (not future, not >7 days past)' })
  @IsDateString()
  recordDate: string;

  @ApiProperty({ example: 'Developed login feature and wrote unit tests' })
  @IsString() @IsNotEmpty()
  taskDescription: string;

  @ApiProperty({ example: 8.0, minimum: 0.01, maximum: 24 })
  @Type(() => Number) @IsNumber() @Min(0.01) @Max(24)
  hoursWorked: number;

  @ApiPropertyOptional({ example: 'Engineering' })
  @IsOptional() @IsString()
  projectDepartment?: string;

  @ApiPropertyOptional({ enum: LeaveType })
  @IsOptional() @IsEnum(LeaveType)
  leaveType?: LeaveType;

  @ApiPropertyOptional({ example: 'Worked from home today' })
  @IsOptional() @IsString()
  remarks?: string;
}
