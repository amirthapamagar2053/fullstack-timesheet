import { IsNotEmpty, IsString } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class ReturnTimesheetDto {
  @ApiProperty({ example: 'Please add more detail to the task description' })
  @IsString() @IsNotEmpty()
  comments: string;
}
