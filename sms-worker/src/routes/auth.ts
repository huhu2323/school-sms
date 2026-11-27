import { Hono } from 'hono';
import { z } from 'zod';
import { verifyPassword, hashPassword } from '../auth/password';
import { signJwt } from '../auth/jwt';
import { authMiddleware } from '../auth/middleware';
import type { AuthVariables } from '../auth/middleware';
import { openConnection } from '../db/client';
import type { UserRow } from '../db/types';
import type { Env } from '../types/env';

const registerSchema = z.object({
  name: z.string().min(1),
  email: z.string().email(),
  password: z.string().min(8),
});

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string(),
});

const auth = new Hono<{ Bindings: Env; Variables: AuthVariables }>();

auth.post('/register', async (c) => {
  const parsed = registerSchema.safeParse(await c.req.json().catch(() => null));
  if (!parsed.success) {
    return c.json({ message: 'Invalid request body', errors: parsed.error.flatten() }, 400);
  }
  const { name, email, password } = parsed.data;

  const conn = await openConnection(c.env);
  try {
    const [existingRows] = await conn.query<any[]>('SELECT id FROM users WHERE email = ?', [email]);
    if ((existingRows as UserRow[]).length > 0) {
      return c.json({ message: 'Email is already registered' }, 409);
    }

    const id = crypto.randomUUID();
    const passwordHash = await hashPassword(password);
    await conn.query('INSERT INTO users (id, name, email, password_hash) VALUES (?, ?, ?, ?)', [
      id,
      name,
      email,
      passwordHash,
    ]);
    const [rows] = await conn.query<any[]>('SELECT role FROM users WHERE id = ?', [id]);
    const role = (rows as Pick<UserRow, 'role'>[])[0].role;

    const accessToken = await signJwt({ sub: id, email }, c.env.JWT_SECRET);
    return c.json({ accessToken, user: { id, name, email, role } }, 201);
  } finally {
    c.executionCtx.waitUntil(conn.end());
  }
});

auth.post('/login', async (c) => {
  const parsed = loginSchema.safeParse(await c.req.json().catch(() => null));
  if (!parsed.success) {
    return c.json({ message: 'Invalid request body', errors: parsed.error.flatten() }, 400);
  }
  const { email, password } = parsed.data;

  const conn = await openConnection(c.env);
  try {
    const [rows] = await conn.query<any[]>(
      'SELECT id, name, email, password_hash, role FROM users WHERE email = ?',
      [email],
    );
    const user = (rows as UserRow[])[0];
    if (!user) {
      return c.json({ message: 'Invalid credentials' }, 401);
    }

    const valid = await verifyPassword(password, user.password_hash);
    if (!valid) {
      return c.json({ message: 'Invalid credentials' }, 401);
    }

    const accessToken = await signJwt({ sub: user.id, email: user.email }, c.env.JWT_SECRET);
    return c.json({ accessToken, user: { id: user.id, name: user.name, email: user.email, role: user.role } });
  } finally {
    c.executionCtx.waitUntil(conn.end());
  }
});

auth.get('/me', authMiddleware, async (c) => {
  const conn = await openConnection(c.env);
  try {
    const [rows] = await conn.query<any[]>('SELECT id, name, email, role FROM users WHERE id = ?', [
      c.get('userId'),
    ]);
    const user = (rows as UserRow[])[0];
    if (!user) {
      return c.json({ message: 'Unauthorized' }, 401);
    }
    return c.json({ id: user.id, name: user.name, email: user.email, role: user.role });
  } finally {
    c.executionCtx.waitUntil(conn.end());
  }
});

export default auth;
