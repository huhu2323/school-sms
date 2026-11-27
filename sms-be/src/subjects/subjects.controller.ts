import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import { Roles } from '../auth/decorators/roles.decorator';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Role } from '../common/enums/role.enum';
import { CreateSubjectDto } from './dto/create-subject.dto';
import { EnrollStudentDto } from './dto/enroll-student.dto';
import { UpdateSubjectDto } from './dto/update-subject.dto';
import { SubjectsService } from './subjects.service';

@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('subjects')
export class SubjectsController {
  constructor(private readonly subjectsService: SubjectsService) {}

  @Get()
  findAll() {
    return this.subjectsService.findAll();
  }

  @Get('by-student/:studentId')
  findByStudent(@Param('studentId') studentId: string) {
    return this.subjectsService.findByStudent(studentId);
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.subjectsService.findOne(id);
  }

  @Post()
  @Roles(Role.Admin)
  create(@Body() dto: CreateSubjectDto) {
    return this.subjectsService.create(dto);
  }

  @Patch(':id')
  @Roles(Role.Admin)
  update(@Param('id') id: string, @Body() dto: UpdateSubjectDto) {
    return this.subjectsService.update(id, dto);
  }

  @Delete(':id')
  @Roles(Role.Admin)
  @HttpCode(HttpStatus.NO_CONTENT)
  remove(@Param('id') id: string) {
    return this.subjectsService.remove(id);
  }

  @Post(':id/enroll')
  @Roles(Role.Admin, Role.Registrar)
  enroll(@Param('id') id: string, @Body() dto: EnrollStudentDto) {
    return this.subjectsService.enrollStudent(id, dto.studentId);
  }

  @Delete(':id/enroll/:studentId')
  @Roles(Role.Admin, Role.Registrar)
  unenroll(@Param('id') id: string, @Param('studentId') studentId: string) {
    return this.subjectsService.unenrollStudent(id, studentId);
  }
}
