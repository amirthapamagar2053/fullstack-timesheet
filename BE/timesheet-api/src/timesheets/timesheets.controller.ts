import { Controller, Get, Post, Put, Body, Param, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth, ApiResponse } from '@nestjs/swagger';
import { TimesheetsService } from './timesheets.service';
import { CreateTimesheetDto } from './dto/create-timesheet.dto';
import { UpdateTimesheetDto } from './dto/update-timesheet.dto';
import { ReturnTimesheetDto } from './dto/return-timesheet.dto';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { CurrentUser } from '../common/decorators/current-user.decorator';

@ApiTags('timesheets')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('timesheets')
export class TimesheetsController {
  constructor(private timesheets: TimesheetsService) {}

  @Post()
  @Roles('employee')
  @ApiOperation({ summary: 'Create a new Draft timesheet entry' })
  @ApiResponse({ status: 201 })
  create(@CurrentUser() user: any, @Body() dto: CreateTimesheetDto) {
    return this.timesheets.create(user.id, dto);
  }

  @Get()
  @Roles('employee')
  @ApiOperation({ summary: "List the authenticated employee's own timesheet records" })
  findOwn(@CurrentUser() user: any) {
    return this.timesheets.findOwn(user.id);
  }

  // IMPORTANT: 'pending' MUST be declared BEFORE ':id' to avoid route collision
  @Get('pending')
  @Roles('supervisor')
  @ApiOperation({ summary: "List Submitted timesheets for supervisor's direct reports" })
  findPending(@CurrentUser() user: any) {
    return this.timesheets.findPending(user.id);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get full detail of a single timesheet' })
  findOne(@Param('id') id: string) {
    return this.timesheets.findOne(id);
  }

  @Put(':id')
  @Roles('employee')
  @ApiOperation({ summary: 'Edit a Draft or Returned timesheet' })
  update(@Param('id') id: string, @CurrentUser() user: any, @Body() dto: UpdateTimesheetDto) {
    return this.timesheets.update(id, user.id, dto);
  }

  @Put(':id/submit')
  @Roles('employee')
  @ApiOperation({ summary: 'Submit a Draft timesheet — locks it pending approval' })
  submit(@Param('id') id: string, @CurrentUser() user: any) {
    return this.timesheets.submit(id, user.id);
  }

  @Put(':id/approve')
  @Roles('supervisor')
  @ApiOperation({ summary: 'Approve a Submitted timesheet' })
  approve(@Param('id') id: string, @CurrentUser() user: any) {
    return this.timesheets.approve(id, user.id);
  }

  @Put(':id/return')
  @Roles('supervisor')
  @ApiOperation({ summary: 'Return a Submitted timesheet with remarks (comments required)' })
  returnTimesheet(@Param('id') id: string, @CurrentUser() user: any, @Body() dto: ReturnTimesheetDto) {
    return this.timesheets.returnTimesheet(id, user.id, dto);
  }
}
