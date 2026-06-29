import { Test, TestingModule } from '@nestjs/testing';
import { TimesheetsService } from './timesheets.service';
import { PrismaService } from '../common/prisma.service';
import { BadRequestException, ForbiddenException, NotFoundException } from '@nestjs/common';
import { TimesheetStatus } from '@prisma/client';

const mockPrisma = {
  $transaction: jest.fn(),
  user: { findUnique: jest.fn() },
  timesheet: { create: jest.fn(), findMany: jest.fn(), findUnique: jest.fn(), update: jest.fn() },
  approvalLog: { create: jest.fn() },
};

describe('TimesheetsService', () => {
  let service: TimesheetsService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [TimesheetsService, { provide: PrismaService, useValue: mockPrisma }],
    }).compile();
    service = module.get<TimesheetsService>(TimesheetsService);
  });

  afterEach(() => jest.clearAllMocks());

  describe('create — date restriction', () => {
    it('throws BadRequestException for a future date', async () => {
      mockPrisma.user.findUnique.mockResolvedValue({ id: 'emp1', supervisorId: 'sup1' });
      const future = new Date(); future.setDate(future.getDate() + 1);
      await expect(
        service.create('emp1', { recordDate: future.toISOString().split('T')[0], taskDescription: 'work', hoursWorked: 8 }),
      ).rejects.toThrow(BadRequestException);
    });

    it('throws BadRequestException for date more than 7 days in the past', async () => {
      mockPrisma.user.findUnique.mockResolvedValue({ id: 'emp1', supervisorId: 'sup1' });
      const old = new Date(); old.setDate(old.getDate() - 8);
      await expect(
        service.create('emp1', { recordDate: old.toISOString().split('T')[0], taskDescription: 'work', hoursWorked: 8 }),
      ).rejects.toThrow(BadRequestException);
    });

    it('throws BadRequestException when employee has no supervisor', async () => {
      mockPrisma.user.findUnique.mockResolvedValue({ id: 'emp1', supervisorId: null });
      const today = new Date().toISOString().split('T')[0];
      await expect(
        service.create('emp1', { recordDate: today, taskDescription: 'work', hoursWorked: 8 }),
      ).rejects.toThrow(BadRequestException);
    });

    it('creates timesheet for today with supervisorId from employee profile', async () => {
      mockPrisma.user.findUnique.mockResolvedValue({ id: 'emp1', supervisorId: 'sup1' });
      mockPrisma.timesheet.create.mockResolvedValue({ id: 'ts1', status: 'Draft' });
      const today = new Date().toISOString().split('T')[0];
      const result = await service.create('emp1', { recordDate: today, taskDescription: 'Feature X', hoursWorked: 8 });
      expect(result.status).toBe('Draft');
      expect(mockPrisma.timesheet.create).toHaveBeenCalledWith(
        expect.objectContaining({ data: expect.objectContaining({ employeeId: 'emp1', supervisorId: 'sup1' }) }),
      );
    });

    it('allows a date exactly 7 days in the past', async () => {
      mockPrisma.user.findUnique.mockResolvedValue({ id: 'emp1', supervisorId: 'sup1' });
      mockPrisma.timesheet.create.mockResolvedValue({ id: 'ts1', status: 'Draft' });
      const boundary = new Date();
      boundary.setDate(boundary.getDate() - 7);
      await expect(
        service.create('emp1', { recordDate: boundary.toISOString().split('T')[0], taskDescription: 'work', hoursWorked: 8 }),
      ).resolves.toBeDefined();
    });
  });

  describe('findOwn', () => {
    it('returns all timesheets for the employee', async () => {
      mockPrisma.timesheet.findMany.mockResolvedValue([{ id: 'ts1' }, { id: 'ts2' }]);
      const result = await service.findOwn('emp1');
      expect(result).toHaveLength(2);
      expect(mockPrisma.timesheet.findMany).toHaveBeenCalledWith(
        expect.objectContaining({ where: { employeeId: 'emp1' } }),
      );
    });
  });

  describe('update', () => {
    it('throws NotFoundException when timesheet does not exist', async () => {
      mockPrisma.timesheet.findUnique.mockResolvedValue(null);
      await expect(service.update('bad', 'emp1', { taskDescription: 'x' })).rejects.toThrow(NotFoundException);
    });

    it('throws ForbiddenException when employee is not the owner', async () => {
      mockPrisma.timesheet.findUnique.mockResolvedValue({ id: 'ts1', employeeId: 'other', status: TimesheetStatus.Draft });
      await expect(service.update('ts1', 'emp1', {})).rejects.toThrow(ForbiddenException);
    });

    it('throws ForbiddenException when status is Submitted', async () => {
      mockPrisma.timesheet.findUnique.mockResolvedValue({ id: 'ts1', employeeId: 'emp1', status: TimesheetStatus.Submitted });
      await expect(service.update('ts1', 'emp1', {})).rejects.toThrow(ForbiddenException);
    });

    it('throws ForbiddenException when status is Approved', async () => {
      mockPrisma.timesheet.findUnique.mockResolvedValue({ id: 'ts1', employeeId: 'emp1', status: TimesheetStatus.Approved });
      await expect(service.update('ts1', 'emp1', {})).rejects.toThrow(ForbiddenException);
    });

    it('updates timesheet when status is Draft', async () => {
      mockPrisma.timesheet.findUnique.mockResolvedValue({ id: 'ts1', employeeId: 'emp1', status: TimesheetStatus.Draft });
      mockPrisma.timesheet.update.mockResolvedValue({ id: 'ts1', taskDescription: 'updated', status: TimesheetStatus.Draft });
      const result = await service.update('ts1', 'emp1', { taskDescription: 'updated' });
      expect(result.taskDescription).toBe('updated');
    });

    it('updates timesheet when status is Returned', async () => {
      mockPrisma.timesheet.findUnique.mockResolvedValue({ id: 'ts1', employeeId: 'emp1', status: TimesheetStatus.Returned });
      mockPrisma.timesheet.update.mockResolvedValue({ id: 'ts1', status: TimesheetStatus.Returned });
      await expect(service.update('ts1', 'emp1', { remarks: 'added detail' })).resolves.toBeDefined();
    });
  });

  describe('submit', () => {
    it('throws NotFoundException when timesheet does not exist', async () => {
      mockPrisma.timesheet.findUnique.mockResolvedValue(null);
      await expect(service.submit('bad', 'emp1')).rejects.toThrow(NotFoundException);
    });

    it('throws ForbiddenException when employee is not the owner', async () => {
      mockPrisma.timesheet.findUnique.mockResolvedValue({ id: 'ts1', employeeId: 'other', status: TimesheetStatus.Draft });
      await expect(service.submit('ts1', 'emp1')).rejects.toThrow(ForbiddenException);
    });

    it('throws BadRequestException when status is not Draft', async () => {
      mockPrisma.timesheet.findUnique.mockResolvedValue({ id: 'ts1', employeeId: 'emp1', status: TimesheetStatus.Submitted });
      await expect(service.submit('ts1', 'emp1')).rejects.toThrow(BadRequestException);
    });

    it('updates status to Submitted', async () => {
      mockPrisma.timesheet.findUnique.mockResolvedValue({ id: 'ts1', employeeId: 'emp1', status: TimesheetStatus.Draft });
      mockPrisma.timesheet.update.mockResolvedValue({ id: 'ts1', status: TimesheetStatus.Submitted });
      const result = await service.submit('ts1', 'emp1');
      expect(result.status).toBe(TimesheetStatus.Submitted);
    });
  });

  describe('findPending', () => {
    it('returns only Submitted timesheets filtered by supervisorId', async () => {
      mockPrisma.timesheet.findMany.mockResolvedValue([{ id: 'ts1', status: 'Submitted' }]);
      const result = await service.findPending('sup1');
      expect(result).toHaveLength(1);
      expect(mockPrisma.timesheet.findMany).toHaveBeenCalledWith(
        expect.objectContaining({ where: { supervisorId: 'sup1', status: TimesheetStatus.Submitted } }),
      );
    });
  });

  describe('findOne', () => {
    it('throws NotFoundException when timesheet does not exist', async () => {
      mockPrisma.timesheet.findUnique.mockResolvedValue(null);
      await expect(service.findOne('bad')).rejects.toThrow(NotFoundException);
    });

    it('returns timesheet with employee, supervisor, and approval logs', async () => {
      mockPrisma.timesheet.findUnique.mockResolvedValue({
        id: 'ts1',
        employee: { id: 'emp1', name: 'Alice', email: 'a@b.com' },
        supervisor: { id: 'sup1', name: 'Bob', email: 'b@b.com' },
        approvalLogs: [],
      });
      const result = await service.findOne('ts1');
      expect(result.employee.name).toBe('Alice');
    });
  });

  describe('approve', () => {
    it('throws NotFoundException when timesheet does not exist', async () => {
      mockPrisma.timesheet.findUnique.mockResolvedValue(null);
      await expect(service.approve('bad', 'sup1')).rejects.toThrow(NotFoundException);
    });

    it('throws ForbiddenException when user is not the assigned supervisor', async () => {
      mockPrisma.timesheet.findUnique.mockResolvedValue({ id: 'ts1', supervisorId: 'other', status: TimesheetStatus.Submitted });
      await expect(service.approve('ts1', 'sup1')).rejects.toThrow(ForbiddenException);
    });

    it('throws BadRequestException when status is not Submitted', async () => {
      mockPrisma.timesheet.findUnique.mockResolvedValue({ id: 'ts1', supervisorId: 'sup1', status: TimesheetStatus.Draft });
      await expect(service.approve('ts1', 'sup1')).rejects.toThrow(BadRequestException);
    });

    it('runs transaction: sets Approved status and inserts ApprovalLog', async () => {
      mockPrisma.timesheet.findUnique.mockResolvedValue({ id: 'ts1', supervisorId: 'sup1', status: TimesheetStatus.Submitted });
      mockPrisma.$transaction.mockImplementation(async (fn: any) => fn(mockPrisma));
      mockPrisma.timesheet.update.mockResolvedValue({ id: 'ts1', status: TimesheetStatus.Approved });
      mockPrisma.approvalLog.create.mockResolvedValue({});
      const result = await service.approve('ts1', 'sup1');
      expect(mockPrisma.$transaction).toHaveBeenCalled();
      expect(mockPrisma.approvalLog.create).toHaveBeenCalledWith(
        expect.objectContaining({ data: expect.objectContaining({ action: 'Approved', actorId: 'sup1', timesheetId: 'ts1' }) }),
      );
      expect(result.status).toBe(TimesheetStatus.Approved);
    });
  });

  describe('returnTimesheet', () => {
    it('throws NotFoundException when timesheet does not exist', async () => {
      mockPrisma.timesheet.findUnique.mockResolvedValue(null);
      await expect(service.returnTimesheet('bad', 'sup1', { comments: 'x' })).rejects.toThrow(NotFoundException);
    });

    it('throws ForbiddenException when user is not the assigned supervisor', async () => {
      mockPrisma.timesheet.findUnique.mockResolvedValue({ id: 'ts1', supervisorId: 'other', status: TimesheetStatus.Submitted });
      await expect(service.returnTimesheet('ts1', 'sup1', { comments: 'x' })).rejects.toThrow(ForbiddenException);
    });

    it('throws BadRequestException when status is not Submitted', async () => {
      mockPrisma.timesheet.findUnique.mockResolvedValue({ id: 'ts1', supervisorId: 'sup1', status: TimesheetStatus.Draft });
      await expect(service.returnTimesheet('ts1', 'sup1', { comments: 'x' })).rejects.toThrow(BadRequestException);
    });

    it('runs transaction: sets Returned status and inserts ApprovalLog with comments', async () => {
      mockPrisma.timesheet.findUnique.mockResolvedValue({ id: 'ts1', supervisorId: 'sup1', status: TimesheetStatus.Submitted });
      mockPrisma.$transaction.mockImplementation(async (fn: any) => fn(mockPrisma));
      mockPrisma.timesheet.update.mockResolvedValue({ id: 'ts1', status: TimesheetStatus.Returned });
      mockPrisma.approvalLog.create.mockResolvedValue({});
      const result = await service.returnTimesheet('ts1', 'sup1', { comments: 'Please add detail' });
      expect(mockPrisma.$transaction).toHaveBeenCalled();
      expect(mockPrisma.approvalLog.create).toHaveBeenCalledWith(
        expect.objectContaining({ data: expect.objectContaining({ action: 'Returned', actorId: 'sup1', comments: 'Please add detail' }) }),
      );
      expect(result.status).toBe(TimesheetStatus.Returned);
    });
  });
});
