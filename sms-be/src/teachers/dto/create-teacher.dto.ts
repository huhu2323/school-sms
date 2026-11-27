import {
  IsDateString,
  IsEmail,
  IsOptional,
  IsString,
  MinLength,
} from 'class-validator';

export class CreateTeacherDto {
  @IsString()
  @MinLength(1)
  firstName: string;

  @IsString()
  @MinLength(1)
  lastName: string;

  @IsEmail()
  email: string;

  @IsOptional()
  @IsString()
  phone?: string;

  @IsString()
  @MinLength(1)
  employeeId: string;

  @IsOptional()
  @IsString()
  department?: string;

  @IsDateString()
  hireDate: string;

  @IsString()
  @MinLength(8)
  password: string;
}
