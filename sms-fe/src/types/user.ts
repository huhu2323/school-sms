import type { Role, User } from './auth';

export interface ManagedUser extends User {
  createdAt: string;
}

export type { Role };
