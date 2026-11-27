import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { SmsModule } from '../sms/sms.module';
import { StudentLog } from './entities/student-log.entity';
import { Student } from './entities/student.entity';
import { StudentsController } from './students.controller';
import { StudentsService } from './students.service';

@Module({
  imports: [TypeOrmModule.forFeature([Student, StudentLog]), SmsModule],
  controllers: [StudentsController],
  providers: [StudentsService],
})
export class StudentsModule {}
