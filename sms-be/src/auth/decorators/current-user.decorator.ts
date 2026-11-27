import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import { Role } from '../../common/enums/role.enum';

export interface AuthenticatedUser {
  id: string;
  name: string;
  email: string;
  role: Role;
}

export const CurrentUser = createParamDecorator(
  (_data: unknown, ctx: ExecutionContext): AuthenticatedUser => {
    const request = ctx.switchToHttp().getRequest();
    return request.user;
  },
);
