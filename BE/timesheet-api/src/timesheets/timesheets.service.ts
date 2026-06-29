import { Injectable, NotFoundException, ForbiddenException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../common/prisma.service';
import { TimesheetStatus } from '@prisma/client';
import { CreateTimesheetDto } from './dto/create-timesheet.dto';
import { UpdateTimesheetDto } from './dto/update-timesheet.dto';
import { ReturnTimesheetDto } from './dto/return-timesheet.dto';

@Injectable()
export class TimesheetsService {
  constructor(private prisma: PrismaService) {}

  private validateDateRestriction(recordDate: string): void {
    // Parse as UTC midnight (ISO date strings like "2026-06-06" are UTC by spec)
    const date = new Date(recordDate);
    // Normalize today to UTC midnight for comparison
    const now = new Date();
    const todayUtc = new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()));
    const sevenDaysAgoUtc = new Date(todayUtc);
    sevenDaysAgoUtc.setUTCDate(todayUtc.getUTCDate() - 7);
    if (date > todayUtc) throw new BadRequestException('Timesheet entries cannot be for future dates');
    if (date < sevenDaysAgoUtc) throw new BadRequestException('Timesheet entries cannot be more than 7 days in the past');
  }

  async create(employeeId: string, dto: CreateTimesheetDto) {
    this.validateDateRestriction(dto.recordDate);
    const employee = await this.prisma.user.findUnique({ where: { id: employeeId } });
    if (!employee?.supervisorId) throw new BadRequestException('Employee does not have an assigned supervisor');
    return this.prisma.timesheet.create({
      data: {
        employeeId,
        supervisorId: employee.supervisorId,
        recordDate: new Date(dto.recordDate),
        taskDescription: dto.taskDescription,
        hoursWorked: dto.hoursWorked,
        projectDepartment: dto.projectDepartment,
        leaveType: dto.leaveType,
        remarks: dto.remarks,
      },
    });
  }

  findOwn(employeeId: string) {
    return this.prisma.timesheet.findMany({
      where: { employeeId },
      include: { employee: { select: { id: true, name: true, email: true } } },
      orderBy: { recordDate: 'desc' },
    });
  }

  async update(id: string, employeeId: string, dto: UpdateTimesheetDto) {
    const timesheet = await this.prisma.timesheet.findUnique({ where: { id } });
    if (!timesheet) throw new NotFoundException('Timesheet not found');
    if (timesheet.employeeId !== employeeId) throw new ForbiddenException();
    if (timesheet.status === TimesheetStatus.Approved || timesheet.status === TimesheetStatus.Submitted) {
      throw new ForbiddenException('Cannot edit an Approved or Submitted timesheet');
    }
    if (dto.recordDate) this.validateDateRestriction(dto.recordDate);
    const { recordDate, ...rest } = dto;
    return this.prisma.timesheet.update({
      where: { id },
      data: {
        ...rest,
        ...(recordDate && { recordDate: new Date(recordDate) }),
      },
    });
  }

  async submit(id: string, employeeId: string) {
    const timesheet = await this.prisma.timesheet.findUnique({ where: { id } });
    if (!timesheet) throw new NotFoundException('Timesheet not found');
    if (timesheet.employeeId !== employeeId) throw new ForbiddenException();
    if (timesheet.status !== TimesheetStatus.Draft) throw new BadRequestException('Only Draft timesheets can be submitted');
    return this.prisma.timesheet.update({ where: { id }, data: { status: TimesheetStatus.Submitted } });
  }

  findPending(supervisorId: string) {
    return this.prisma.timesheet.findMany({
      where: { supervisorId, status: TimesheetStatus.Submitted },
      include: { employee: { select: { id: true, name: true, email: true } } },
      orderBy: { recordDate: 'asc' },
    });
  }

  async findOne(id: string) {
    const timesheet = await this.prisma.timesheet.findUnique({
      where: { id },
      include: {
        employee: { select: { id: true, name: true, email: true } },
        supervisor: { select: { id: true, name: true, email: true } },
        approvalLogs: {
          include: { actor: { select: { id: true, name: true } } },
          orderBy: { createdAt: 'desc' },
        },
      },
    });
    if (!timesheet) throw new NotFoundException('Timesheet not found');
    return timesheet;
  }

  async approve(id: string, actorId: string) {
    const timesheet = await this.prisma.timesheet.findUnique({ where: { id } });
    if (!timesheet) throw new NotFoundException('Timesheet not found');
    if (timesheet.supervisorId !== actorId) throw new ForbiddenException();
    if (timesheet.status !== TimesheetStatus.Submitted) throw new BadRequestException('Only Submitted timesheets can be approved');
    return this.prisma.$transaction(async (tx) => {
      const updated = await tx.timesheet.update({ where: { id }, data: { status: TimesheetStatus.Approved } });
      await tx.approvalLog.create({ data: { timesheetId: id, action: 'Approved', actorId } });
      return updated;
    });
  }

  async returnTimesheet(id: string, actorId: string, dto: ReturnTimesheetDto) {
    const timesheet = await this.prisma.timesheet.findUnique({ where: { id } });
    if (!timesheet) throw new NotFoundException('Timesheet not found');
    if (timesheet.supervisorId !== actorId) throw new ForbiddenException();
    if (timesheet.status !== TimesheetStatus.Submitted) throw new BadRequestException('Only Submitted timesheets can be returned');
    return this.prisma.$transaction(async (tx) => {
      const updated = await tx.timesheet.update({ where: { id }, data: { status: TimesheetStatus.Returned } });
      await tx.approvalLog.create({ data: { timesheetId: id, action: 'Returned', actorId, comments: dto.comments } });
      return updated;
    });
  }
}
