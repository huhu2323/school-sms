import { Hono } from 'hono';
import { z } from 'zod';
import { ROLES } from '../auth/role';
import type { AuthVariables } from '../auth/middleware';
import { openConnection } from '../db/client';
import type { UserRow } from '../db/types';
import type { Env } from '../types/env';

const updateRoleSchema = z.object({
  role: z.enum(ROLES),
});

type ManagedUserRow = Pick<UserRow, 'id' | 'name' | 'email' | 'role' | 'created_at'>;

function toManagedUserJson(row: ManagedUserRow) {
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    role: row.role,
    createdAt: row.created_at,
  };
}

const users = new Hono<{ Bindings: Env; Variables: AuthVariables }>();

users.get('/', async (c) => {
  const conn = await openConnection(c.env);
  try {
    const [rows] = await conn.query<any[]>(
      'SELECT id, name, email, role, created_at FROM users ORDER BY created_at DESC',
    );
    return c.json((rows as ManagedUserRow[]).map(toManagedUserJson));
  } finally {
    c.executionCtx.waitUntil(conn.end());
  }
});

users.patch('/:id/role', async (c) => {
  const id = c.req.param('id');
  const parsed = updateRoleSchema.safeParse(await c.req.json().catch(() => null));
  if (!parsed.success) {
    return c.json({ message: 'Invalid request body', errors: parsed.error.flatten() }, 400);
  }

  const conn = await openConnection(c.env);
  try {
    const [existingRows] = await conn.query<any[]>('SELECT id FROM users WHERE id = ?', [id]);
    if ((existingRows as UserRow[]).length === 0) {
      return c.json({ message: `User ${id} not found` }, 404);
    }

    await conn.query('UPDATE users SET role = ? WHERE id = ?', [parsed.data.role, id]);

    const [rows] = await conn.query<any[]>(
      'SELECT id, name, email, role, created_at FROM users WHERE id = ?',
      [id],
    );
    return c.json(toManagedUserJson((rows as ManagedUserRow[])[0]));
  } finally {
    c.executionCtx.waitUntil(conn.end());
  }
});

export default users;
