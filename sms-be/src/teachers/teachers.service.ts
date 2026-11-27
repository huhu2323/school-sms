import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import * as bcrypt from 'bcrypt';
import { QueryFailedError, Repository } from 'typeorm';
import { Role } from '../common/enums/role.enum';
import { UsersService } from '../users/users.service';
import { CreateTeacherDto } from './dto/create-teacher.dto';
import { UpdateTeacherDto } from './dto/update-teacher.dto';
import { Teacher } from './entities/teacher.entity';

const SALT_ROUNDS = 10;

@Injectable()
export class TeachersService {
  constructor(
    @InjectRepository(Teacher)
    private readonly teachersRepository: Repository<Teacher>,
    private readonly usersService: UsersService,
  ) {}

  findAll(): Promise<Teacher[]> {
    return this.teachersRepository.find({ order: { createdAt: 'DESC' } });
  }

  async findOne(id: string): Promise<Teacher> {
    const teacher = await this.teachersRepository.findOne({ where: { id } });
    if (!teacher) throw new NotFoundException(`Teacher ${id} not found`);
    return teacher;
  }

  async create(dto: CreateTeacherDto): Promise<Teacher> {
    const existingEmail = await this.usersService.findByEmail(dto.email);
    if (existingEmail) {
      throw new ConflictException('Email is already registered');
    }

    const passwordHash = await bcrypt.hash(dto.password, SALT_ROUNDS);
    const user = await this.usersService.create({
      name: `${dto.firstName} ${dto.lastName}`,
      email: dto.email,
      passwordHash,
      role: Role.Teacher,
    });

    const teacher = this.teachersRepository.create({
      firstName: dto.firstName,
      lastName: dto.lastName,
      email: dto.email,
      phone: dto.phone,
      employeeId: dto.employeeId,
      department: dto.department,
      hireDate: dto.hireDate,
      userId: user.id,
    });
    return this.save(teacher);
  }

  async update(id: string, dto: UpdateTeacherDto): Promise<Teacher> {
    const teacher = await this.findOne(id);
    Object.assign(teacher, dto);
    return this.save(teacher);
  }

  async remove(id: string): Promise<void> {
    const result = await this.teachersRepository.delete(id);
    if (!result.affected)
      throw new NotFoundException(`Teacher ${id} not found`);
  }

  private async save(teacher: Teacher): Promise<Teacher> {
    try {
      return await this.teachersRepository.save(teacher);
    } catch (error) {
      if (
        error instanceof QueryFailedError &&
        (error as unknown as { code?: string }).code === 'ER_DUP_ENTRY'
      ) {
        throw new ConflictException('Email or employee ID is already in use');
      }
      throw error;
    }
  }
}
