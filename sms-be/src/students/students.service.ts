import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import * as fs from 'fs/promises';
import { basename, join } from 'path';
import { QueryFailedError, Repository } from 'typeorm';
import { ScanAlertResult, SmsService } from '../sms/sms.service';
import { CreateStudentDto } from './dto/create-student.dto';
import { UpdateStudentDto } from './dto/update-student.dto';
import { StudentLog } from './entities/student-log.entity';
import { Student } from './entities/student.entity';
import { STUDENT_PHOTOS_DIR } from './students-photo.config';

export interface ScanResult {
  student: Student;
  sms: ScanAlertResult;
}

@Injectable()
export class StudentsService {
  constructor(
    @InjectRepository(Student)
    private readonly studentsRepository: Repository<Student>,
    @InjectRepository(StudentLog)
    private readonly studentLogsRepository: Repository<StudentLog>,
    private readonly smsService: SmsService,
  ) {}

  findAll(): Promise<Student[]> {
    return this.studentsRepository.find({ order: { createdAt: 'DESC' } });
  }

  async findOne(id: string): Promise<Student> {
    const student = await this.studentsRepository.findOne({ where: { id } });
    if (!student) {
      throw new NotFoundException(`Student ${id} not found`);
    }
    return student;
  }

  async findByStudentId(studentId: string): Promise<Student> {
    const student = await this.studentsRepository.findOne({
      where: { studentId },
    });
    if (!student) {
      throw new NotFoundException(`Student with ID ${studentId} not found`);
    }
    return student;
  }

  async scanByStudentId(studentId: string): Promise<ScanResult> {
    const student = await this.findByStudentId(studentId);
    const sms = await this.smsService.sendScanAlert(student);

    const message = sms.sent
      ? `SMS alert sent to parent (${student.parentMobile}).`
      : `SMS alert not sent (${sms.reason ?? 'unknown reason'}).`;
    await this.studentLogsRepository.save(
      this.studentLogsRepository.create({
        studentId: student.id,
        action: 'qr_scan',
        message,
      }),
    );

    return { student, sms };
  }

  async getLogs(studentId: string): Promise<StudentLog[]> {
    await this.findOne(studentId);
    return this.studentLogsRepository.find({
      where: { studentId },
      order: { createdAt: 'DESC' },
    });
  }

  async create(dto: CreateStudentDto): Promise<Student> {
    const student = this.studentsRepository.create(dto);
    return this.save(student);
  }

  async update(id: string, dto: UpdateStudentDto): Promise<Student> {
    const student = await this.findOne(id);
    Object.assign(student, dto);
    return this.save(student);
  }

  async setPhoto(id: string, filename: string): Promise<Student> {
    const student = await this.findOne(id);

    if (student.photoUrl) {
      const oldPath = join(STUDENT_PHOTOS_DIR, basename(student.photoUrl));
      await fs.unlink(oldPath).catch(() => undefined);
    }

    student.photoUrl = `/uploads/students/${filename}`;
    return this.save(student);
  }

  async remove(id: string): Promise<void> {
    const result = await this.studentsRepository.delete(id);
    if (!result.affected) {
      throw new NotFoundException(`Student ${id} not found`);
    }
  }

  private async save(student: Student): Promise<Student> {
    try {
      return await this.studentsRepository.save(student);
    } catch (error) {
      if (
        error instanceof QueryFailedError &&
        (error as unknown as { code?: string }).code === 'ER_DUP_ENTRY'
      ) {
        throw new ConflictException('Email or student ID is already in use');
      }
      throw error;
    }
  }
}
