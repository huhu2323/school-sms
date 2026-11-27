import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { QueryFailedError, Repository } from 'typeorm';
import { Student } from '../students/entities/student.entity';
import { Teacher } from '../teachers/entities/teacher.entity';
import { CreateSubjectDto } from './dto/create-subject.dto';
import { UpdateSubjectDto } from './dto/update-subject.dto';
import { Subject } from './entities/subject.entity';

@Injectable()
export class SubjectsService {
  constructor(
    @InjectRepository(Subject)
    private readonly subjectsRepository: Repository<Subject>,
    @InjectRepository(Student)
    private readonly studentsRepository: Repository<Student>,
    @InjectRepository(Teacher)
    private readonly teachersRepository: Repository<Teacher>,
  ) {}

  findAll(): Promise<Subject[]> {
    return this.subjectsRepository.find({
      relations: { teacher: true },
      order: { createdAt: 'DESC' },
    });
  }

  async findOne(id: string): Promise<Subject> {
    const subject = await this.subjectsRepository.findOne({
      where: { id },
      relations: { teacher: true, students: true },
    });
    if (!subject) throw new NotFoundException(`Subject ${id} not found`);
    return subject;
  }

  findByStudent(studentId: string): Promise<Subject[]> {
    return this.subjectsRepository
      .createQueryBuilder('subject')
      .leftJoinAndSelect('subject.teacher', 'teacher')
      .innerJoin('subject.students', 'student', 'student.id = :studentId', {
        studentId,
      })
      .orderBy('subject.name', 'ASC')
      .getMany();
  }

  async create(dto: CreateSubjectDto): Promise<Subject> {
    if (dto.teacherId) {
      await this.requireTeacher(dto.teacherId);
    }
    const subject = this.subjectsRepository.create(dto);
    return this.save(subject);
  }

  async update(id: string, dto: UpdateSubjectDto): Promise<Subject> {
    const subject = await this.findOne(id);
    if (dto.teacherId) {
      await this.requireTeacher(dto.teacherId);
    }
    Object.assign(subject, dto);
    return this.save(subject);
  }

  async remove(id: string): Promise<void> {
    const result = await this.subjectsRepository.delete(id);
    if (!result.affected)
      throw new NotFoundException(`Subject ${id} not found`);
  }

  async enrollStudent(subjectId: string, studentId: string): Promise<Subject> {
    const subject = await this.findOne(subjectId);
    const student = await this.requireStudent(studentId);
    if (!subject.students.some((enrolled) => enrolled.id === student.id)) {
      subject.students.push(student);
    }
    return this.save(subject);
  }

  async unenrollStudent(
    subjectId: string,
    studentId: string,
  ): Promise<Subject> {
    const subject = await this.findOne(subjectId);
    subject.students = subject.students.filter(
      (enrolled) => enrolled.id !== studentId,
    );
    return this.save(subject);
  }

  private async requireTeacher(teacherId: string): Promise<Teacher> {
    const teacher = await this.teachersRepository.findOne({
      where: { id: teacherId },
    });
    if (!teacher) throw new NotFoundException(`Teacher ${teacherId} not found`);
    return teacher;
  }

  private async requireStudent(studentId: string): Promise<Student> {
    const student = await this.studentsRepository.findOne({
      where: { id: studentId },
    });
    if (!student) throw new NotFoundException(`Student ${studentId} not found`);
    return student;
  }

  private async save(subject: Subject): Promise<Subject> {
    try {
      return await this.subjectsRepository.save(subject);
    } catch (error) {
      if (
        error instanceof QueryFailedError &&
        (error as unknown as { code?: string }).code === 'ER_DUP_ENTRY'
      ) {
        throw new ConflictException('Subject code is already in use');
      }
      throw error;
    }
  }
}
