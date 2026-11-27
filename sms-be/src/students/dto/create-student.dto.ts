import {
  IsDateString,
  IsEmail,
  IsMobilePhone,
  IsOptional,
  IsString,
  MinLength,
} from 'class-validator';

export class CreateStudentDto {
  @IsString()
  @MinLength(1)
  firstName: string;

  @IsString()
  @MinLength(1)
  lastName: string;

  @IsEmail()
  email: string;

  @IsDateString()
  dateOfBirth: string;

  @IsString()
  @MinLength(1)
  gradeLevel: string;

  @IsDateString()
  enrollmentDate: string;

  @IsOptional()
  @IsString()
  phone?: string;

  @IsOptional()
  @IsString()
  address?: string;

  @IsString()
  @MinLength(1)
  year: string;

  @IsString()
  @MinLength(1)
  section: string;

  @IsString()
  @MinLength(1)
  studentId: string;

  @IsMobilePhone()
  parentMobile: string;
}
