import { createMiddleware } from 'hono/factory';
import { openConnection } from '../db/client';
import type { UserRow } from '../db/types';
import type { Env } from '../types/env';
import { verifyJwt } from './jwt';
import type { Role } from './role';

export type AuthVariables = {
  userId: string;
  userEmail: string;
  userRole: Role;
};

export const authMiddleware = createMiddleware<{ Bindings: Env; Variables: AuthVariables }>(async (c, next) => {
  const authHeader = c.req.header('Authorization');
  const token = authHeader?.startsWith('Bearer ') ? authHeader.slice(7) : null;

  if (!token) {
    return c.json({ message: 'Unauthorized' }, 401);
  }

  let payload;
  try {
    payload = await verifyJwt(token, c.env.JWT_SECRET);
  } catch {
    return c.json({ message: 'Unauthorized' }, 401);
  }

  // Role is re-read from the DB on every request (not trusted from the JWT) so a role
  // change or account removal takes effect immediately instead of waiting a day for expiry.
  const conn = await openConnection(c.env);
  try {
    const [rows] = await conn.query<any[]>('SELECT role FROM users WHERE id = ?', [payload.sub]);
    const user = (rows as Pick<UserRow, 'role'>[])[0];
    if (!user) {
      return c.json({ message: 'Unauthorized' }, 401);
    }
    c.set('userId', payload.sub);
    c.set('userEmail', payload.email);
    c.set('userRole', user.role);
  } finally {
    c.executionCtx.waitUntil(conn.end());
  }

  await next();
});

export const requireRole = (...roles: Role[]) =>
  createMiddleware<{ Bindings: Env; Variables: AuthVariables }>(async (c, next) => {
    if (!roles.includes(c.get('userRole'))) {
      return c.json({ message: 'Forbidden' }, 403);
    }
    await next();
  });
