import { Hono } from 'hono';
import { z } from 'zod';
import type { AuthVariables } from '../auth/middleware';
import { requireRole } from '../auth/middleware';
import { hashPassword } from '../auth/password';
import { openConnection } from '../db/client';
import type { TeacherRow, UserRow } from '../db/types';
import type { Env } from '../types/env';

const dateOnly = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'must be a YYYY-MM-DD date');

const createTeacherSchema = z.object({
  firstName: z.string().min(1),
  lastName: z.string().min(1),
  email: z.string().email(),
  phone: z.string().optional(),
  employeeId: z.string().min(1),
  department: z.string().optional(),
  hireDate: dateOnly,
  password: z.string().min(8),
});

const updateTeacherSchema = createTeacherSchema.omit({ password: true }).partial();

function toTeacherJson(row: TeacherRow) {
  return {
    id: row.id,
    firstName: row.first_name,
    lastName: row.last_name,
    email: row.email,
    phone: row.phone,
    employeeId: row.employee_id,
    department: row.department,
    hireDate: row.hire_date,
    userId: row.user_id,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function isDuplicateKeyError(error: unknown): boolean {
  return typeof error === 'object' && error !== null && (error as { code?: string }).code === 'ER_DUP_ENTRY';
}

const teachers = new Hono<{ Bindings: Env; Variables: AuthVariables }>();

teachers.get('/', async (c) => {
  const conn = await openConnection(c.env);
  try {
    const [rows] = await conn.query<any[]>('SELECT * FROM teachers ORDER BY created_at DESC');
    return c.json((rows as TeacherRow[]).map(toTeacherJson));
  } finally {
    c.executionCtx.waitUntil(conn.end());
  }
});

teachers.get('/:id', async (c) => {
  const id = c.req.param('id');
  const conn = await openConnection(c.env);
  try {
    const [rows] = await conn.query<any[]>('SELECT * FROM teachers WHERE id = ?', [id]);
    const row = (rows as TeacherRow[])[0];
    if (!row) {
      return c.json({ message: `Teacher ${id} not found` }, 404);
    }
    return c.json(toTeacherJson(row));
  } finally {
    c.executionCtx.waitUntil(conn.end());
  }
});

teachers.post('/', requireRole('admin'), async (c) => {
  const parsed = createTeacherSchema.safeParse(await c.req.json().catch(() => null));
  if (!parsed.success) {
    return c.json({ message: 'Invalid request body', errors: parsed.error.flatten() }, 400);
  }
  const dto = parsed.data;

  const conn = await openConnection(c.env);
  try {
    const [existingRows] = await conn.query<any[]>('SELECT id FROM users WHERE email = ?', [dto.email]);
    if ((existingRows as UserRow[]).length > 0) {
      return c.json({ message: 'Email is already registered' }, 409);
    }

    const userId = crypto.randomUUID();
    const teacherId = crypto.randomUUID();
    const passwordHash = await hashPassword(dto.password);

    await conn.beginTransaction();
    try {
      await conn.query('INSERT INTO users (id, name, email, password_hash, role) VALUES (?, ?, ?, ?, ?)', [
        userId,
        `${dto.firstName} ${dto.lastName}`,
        dto.email,
        passwordHash,
        'teacher',
      ]);
      await conn.query(
        `INSERT INTO teachers
          (id, first_name, last_name, email, phone, employee_id, department, hire_date, user_id)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          teacherId,
          dto.firstName,
          dto.lastName,
          dto.email,
          dto.phone ?? null,
          dto.employeeId,
          dto.department ?? null,
          dto.hireDate,
          userId,
        ],
      );
      await conn.commit();
    } catch (error) {
      await conn.rollback();
      throw error;
    }

    const [rows] = await conn.query<any[]>('SELECT * FROM teachers WHERE id = ?', [teacherId]);
    return c.json(toTeacherJson((rows as TeacherRow[])[0]), 201);
  } catch (error) {
    if (isDuplicateKeyError(error)) {
      return c.json({ message: 'Email or employee ID is already in use' }, 409);
    }
    throw error;
  } finally {
    c.executionCtx.waitUntil(conn.end());
  }
});

teachers.patch('/:id', requireRole('admin'), async (c) => {
  const id = c.req.param('id');
  const parsed = updateTeacherSchema.safeParse(await c.req.json().catch(() => null));
  if (!parsed.success) {
    return c.json({ message: 'Invalid request body', errors: parsed.error.flatten() }, 400);
  }
  const dto = parsed.data;

  const columnMap: Record<string, string> = {
    firstName: 'first_name',
    lastName: 'last_name',
    email: 'email',
    phone: 'phone',
    employeeId: 'employee_id',
    department: 'department',
    hireDate: 'hire_date',
  };
  const entries = Object.entries(dto).filter(([, value]) => value !== undefined);

  const conn = await openConnection(c.env);
  try {
    const [existingRows] = await conn.query<any[]>('SELECT * FROM teachers WHERE id = ?', [id]);
    if ((existingRows as TeacherRow[]).length === 0) {
      return c.json({ message: `Teacher ${id} not found` }, 404);
    }

    if (entries.length > 0) {
      const setClause = entries.map(([key]) => `${columnMap[key]} = ?`).join(', ');
      const values = entries.map(([, value]) => value);
      await conn.query(`UPDATE teachers SET ${setClause} WHERE id = ?`, [...values, id]);
    }

    const [rows] = await conn.query<any[]>('SELECT * FROM teachers WHERE id = ?', [id]);
    return c.json(toTeacherJson((rows as TeacherRow[])[0]));
  } catch (error) {
    if (isDuplicateKeyError(error)) {
      return c.json({ message: 'Email or employee ID is already in use' }, 409);
    }
    throw error;
  } finally {
    c.executionCtx.waitUntil(conn.end());
  }
});

teachers.delete('/:id', requireRole('admin'), async (c) => {
  const id = c.req.param('id');
  const conn = await openConnection(c.env);
  try {
    const [rows] = await conn.query<any[]>('SELECT id FROM teachers WHERE id = ?', [id]);
    if ((rows as TeacherRow[]).length === 0) {
      return c.json({ message: `Teacher ${id} not found` }, 404);
    }
    await conn.query('DELETE FROM teachers WHERE id = ?', [id]);
    return c.body(null, 204);
  } finally {
    c.executionCtx.waitUntil(conn.end());
  }
});

export default teachers;
