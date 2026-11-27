import { Hono } from 'hono';
import { z } from 'zod';
import type { AuthVariables } from '../auth/middleware';
import { openConnection } from '../db/client';
import type { StudentLogRow, StudentRow } from '../db/types';
import { sendScanAlert } from '../sms/textbee';
import type { Env } from '../types/env';

const dateOnly = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'must be a YYYY-MM-DD date');
const phoneish = z.string().regex(/^[+]?[\d\s()-]{7,20}$/, 'must be a phone number');

const createStudentSchema = z.object({
  firstName: z.string().min(1),
  lastName: z.string().min(1),
  email: z.string().email(),
  dateOfBirth: dateOnly,
  gradeLevel: z.string().min(1),
  enrollmentDate: dateOnly,
  phone: z.string().optional(),
  address: z.string().optional(),
  year: z.string().min(1),
  section: z.string().min(1),
  studentId: z.string().min(1),
  parentMobile: phoneish,
});

const updateStudentSchema = createStudentSchema.partial();

const ALLOWED_PHOTO_TYPES: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
};
const MAX_PHOTO_BYTES = 5 * 1024 * 1024;

function toStudentJson(row: StudentRow) {
  return {
    id: row.id,
    firstName: row.first_name,
    lastName: row.last_name,
    email: row.email,
    dateOfBirth: row.date_of_birth,
    gradeLevel: row.grade_level,
    phone: row.phone,
    address: row.address,
    enrollmentDate: row.enrollment_date,
    year: row.year,
    section: row.section,
    studentId: row.student_id,
    parentMobile: row.parent_mobile,
    photoUrl: row.photo_url,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function isDuplicateKeyError(error: unknown): boolean {
  return typeof error === 'object' && error !== null && (error as { code?: string }).code === 'ER_DUP_ENTRY';
}

function toStudentLogJson(row: StudentLogRow) {
  return {
    id: row.id,
    action: row.action,
    message: row.message ?? undefined,
    createdAt: row.created_at,
  };
}

const students = new Hono<{ Bindings: Env; Variables: AuthVariables }>();

students.get('/', async (c) => {
  const conn = await openConnection(c.env);
  try {
    const [rows] = await conn.query<any[]>('SELECT * FROM students ORDER BY created_at DESC');
    return c.json((rows as StudentRow[]).map(toStudentJson));
  } finally {
    c.executionCtx.waitUntil(conn.end());
  }
});

students.get('/lookup/:studentId', async (c) => {
  const studentId = c.req.param('studentId');
  const conn = await openConnection(c.env);
  try {
    const [rows] = await conn.query<any[]>('SELECT * FROM students WHERE student_id = ?', [studentId]);
    const row = (rows as StudentRow[])[0];
    if (!row) {
      return c.json({ message: `Student with ID ${studentId} not found` }, 404);
    }

    const sms = await sendScanAlert(c.env, {
      firstName: row.first_name,
      lastName: row.last_name,
      studentId: row.student_id,
      parentMobile: row.parent_mobile,
    });

    const message = sms.sent
      ? `SMS alert sent to parent (${row.parent_mobile}).`
      : `SMS alert not sent (${sms.reason ?? 'unknown reason'}).`;
    await conn.query('INSERT INTO student_logs (id, student_id, action, message) VALUES (?, ?, ?, ?)', [
      crypto.randomUUID(),
      row.id,
      'qr_scan',
      message,
    ]);

    return c.json({ student: toStudentJson(row), sms });
  } finally {
    c.executionCtx.waitUntil(conn.end());
  }
});

students.get('/:id/logs', async (c) => {
  const id = c.req.param('id');
  const conn = await openConnection(c.env);
  try {
    const [studentRows] = await conn.query<any[]>('SELECT id FROM students WHERE id = ?', [id]);
    if ((studentRows as StudentRow[]).length === 0) {
      return c.json({ message: `Student ${id} not found` }, 404);
    }

    const [rows] = await conn.query<any[]>(
      'SELECT * FROM student_logs WHERE student_id = ? ORDER BY created_at DESC',
      [id],
    );
    return c.json((rows as StudentLogRow[]).map(toStudentLogJson));
  } finally {
    c.executionCtx.waitUntil(conn.end());
  }
});

students.get('/:id', async (c) => {
  const id = c.req.param('id');
  const conn = await openConnection(c.env);
  try {
    const [rows] = await conn.query<any[]>('SELECT * FROM students WHERE id = ?', [id]);
    const row = (rows as StudentRow[])[0];
    if (!row) {
      return c.json({ message: `Student ${id} not found` }, 404);
    }
    return c.json(toStudentJson(row));
  } finally {
    c.executionCtx.waitUntil(conn.end());
  }
});

students.post('/', async (c) => {
  const parsed = createStudentSchema.safeParse(await c.req.json().catch(() => null));
  if (!parsed.success) {
    return c.json({ message: 'Invalid request body', errors: parsed.error.flatten() }, 400);
  }
  const dto = parsed.data;
  const id = crypto.randomUUID();

  const conn = await openConnection(c.env);
  try {
    await conn.query(
      `INSERT INTO students
        (id, first_name, last_name, email, date_of_birth, grade_level, phone, address, enrollment_date, year, section, student_id, parent_mobile)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        id,
        dto.firstName,
        dto.lastName,
        dto.email,
        dto.dateOfBirth,
        dto.gradeLevel,
        dto.phone ?? null,
        dto.address ?? null,
        dto.enrollmentDate,
        dto.year,
        dto.section,
        dto.studentId,
        dto.parentMobile,
      ],
    );
    const [rows] = await conn.query<any[]>('SELECT * FROM students WHERE id = ?', [id]);
    return c.json(toStudentJson((rows as StudentRow[])[0]), 201);
  } catch (error) {
    if (isDuplicateKeyError(error)) {
      return c.json({ message: 'Email or student ID is already in use' }, 409);
    }
    throw error;
  } finally {
    c.executionCtx.waitUntil(conn.end());
  }
});

students.patch('/:id', async (c) => {
  const id = c.req.param('id');
  const parsed = updateStudentSchema.safeParse(await c.req.json().catch(() => null));
  if (!parsed.success) {
    return c.json({ message: 'Invalid request body', errors: parsed.error.flatten() }, 400);
  }
  const dto = parsed.data;

  const columnMap: Record<string, string> = {
    firstName: 'first_name',
    lastName: 'last_name',
    email: 'email',
    dateOfBirth: 'date_of_birth',
    gradeLevel: 'grade_level',
    phone: 'phone',
    address: 'address',
    enrollmentDate: 'enrollment_date',
    year: 'year',
    section: 'section',
    studentId: 'student_id',
    parentMobile: 'parent_mobile',
  };
  const entries = Object.entries(dto).filter(([, value]) => value !== undefined);

  const conn = await openConnection(c.env);
  try {
    const [existingRows] = await conn.query<any[]>('SELECT * FROM students WHERE id = ?', [id]);
    if ((existingRows as StudentRow[]).length === 0) {
      return c.json({ message: `Student ${id} not found` }, 404);
    }

    if (entries.length > 0) {
      const setClause = entries.map(([key]) => `${columnMap[key]} = ?`).join(', ');
      const values = entries.map(([, value]) => value);
      await conn.query(`UPDATE students SET ${setClause} WHERE id = ?`, [...values, id]);
    }

    const [rows] = await conn.query<any[]>('SELECT * FROM students WHERE id = ?', [id]);
    return c.json(toStudentJson((rows as StudentRow[])[0]));
  } catch (error) {
    if (isDuplicateKeyError(error)) {
      return c.json({ message: 'Email or student ID is already in use' }, 409);
    }
    throw error;
  } finally {
    c.executionCtx.waitUntil(conn.end());
  }
});

students.delete('/:id', async (c) => {
  const id = c.req.param('id');
  const conn = await openConnection(c.env);
  try {
    const [rows] = await conn.query<any[]>('SELECT photo_url FROM students WHERE id = ?', [id]);
    const row = (rows as StudentRow[])[0];
    if (!row) {
      return c.json({ message: `Student ${id} not found` }, 404);
    }

    await conn.query('DELETE FROM students WHERE id = ?', [id]);

    if (row.photo_url) {
      const key = row.photo_url.replace(/^\/api\/photos\//, '');
      c.executionCtx.waitUntil(c.env.PHOTOS.delete(key));
    }

    return c.body(null, 204);
  } finally {
    c.executionCtx.waitUntil(conn.end());
  }
});

students.post('/:id/photo', async (c) => {
  const id = c.req.param('id');

  const body = await c.req.parseBody();
  const file = body['photo'];
  if (!(file instanceof File)) {
    return c.json({ message: 'No photo file provided' }, 400);
  }

  const ext = ALLOWED_PHOTO_TYPES[file.type];
  if (!ext) {
    return c.json({ message: 'Only JPEG, PNG, or WEBP images are allowed' }, 400);
  }
  if (file.size > MAX_PHOTO_BYTES) {
    return c.json({ message: 'Photo must be 5MB or smaller' }, 400);
  }

  const conn = await openConnection(c.env);
  try {
    const [rows] = await conn.query<any[]>('SELECT photo_url FROM students WHERE id = ?', [id]);
    const existing = (rows as StudentRow[])[0];
    if (!existing) {
      return c.json({ message: `Student ${id} not found` }, 404);
    }

    const key = `students/${crypto.randomUUID()}.${ext}`;
    await c.env.PHOTOS.put(key, await file.arrayBuffer(), {
      httpMetadata: { contentType: file.type },
    });

    if (existing.photo_url) {
      const oldKey = existing.photo_url.replace(/^\/api\/photos\//, '');
      c.executionCtx.waitUntil(c.env.PHOTOS.delete(oldKey));
    }

    const photoUrl = `/api/photos/${key}`;
    await conn.query('UPDATE students SET photo_url = ? WHERE id = ?', [photoUrl, id]);

    const [updatedRows] = await conn.query<any[]>('SELECT * FROM students WHERE id = ?', [id]);
    return c.json(toStudentJson((updatedRows as StudentRow[])[0]), 201);
  } finally {
    c.executionCtx.waitUntil(conn.end());
  }
});

export default students;
