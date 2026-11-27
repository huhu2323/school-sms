import { Hono } from 'hono';
import { z } from 'zod';
import type { AuthVariables } from '../auth/middleware';
import { requireRole } from '../auth/middleware';
import { openConnection } from '../db/client';
import type { StudentRow, SubjectRow, TeacherRow } from '../db/types';
import type { Env } from '../types/env';

const createSubjectSchema = z.object({
  name: z.string().min(1),
  code: z.string().min(1),
  description: z.string().optional(),
  teacherId: z.string().uuid().optional(),
});

const updateSubjectSchema = createSubjectSchema.partial();

const enrollSchema = z.object({
  studentId: z.string().uuid(),
});

const SUBJECT_WITH_TEACHER_SELECT = `
  SELECT
    s.*,
    t.id AS teacher__id,
    t.first_name AS teacher__first_name,
    t.last_name AS teacher__last_name,
    t.email AS teacher__email
  FROM subjects s
  LEFT JOIN teachers t ON t.id = s.teacher_id
`;

type SubjectWithTeacherRow = SubjectRow & {
  teacher__id: string | null;
  teacher__first_name: string | null;
  teacher__last_name: string | null;
  teacher__email: string | null;
};

function toSubjectJson(row: SubjectWithTeacherRow, students?: StudentRow[]) {
  return {
    id: row.id,
    name: row.name,
    code: row.code,
    description: row.description,
    teacherId: row.teacher_id,
    teacher: row.teacher__id
      ? {
          id: row.teacher__id,
          firstName: row.teacher__first_name,
          lastName: row.teacher__last_name,
          email: row.teacher__email,
        }
      : null,
    ...(students
      ? {
          students: students.map((student) => ({
            id: student.id,
            firstName: student.first_name,
            lastName: student.last_name,
            studentId: student.student_id,
          })),
        }
      : {}),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function isDuplicateKeyError(error: unknown): boolean {
  return typeof error === 'object' && error !== null && (error as { code?: string }).code === 'ER_DUP_ENTRY';
}

function isMissingReferenceError(error: unknown): boolean {
  return typeof error === 'object' && error !== null && (error as { code?: string }).code === 'ER_NO_REFERENCED_ROW_2';
}

async function findTeacher(conn: Awaited<ReturnType<typeof openConnection>>, teacherId: string) {
  const [rows] = await conn.query<any[]>('SELECT id FROM teachers WHERE id = ?', [teacherId]);
  return (rows as TeacherRow[])[0] ?? null;
}

const subjects = new Hono<{ Bindings: Env; Variables: AuthVariables }>();

subjects.get('/', async (c) => {
  const conn = await openConnection(c.env);
  try {
    const [rows] = await conn.query<any[]>(`${SUBJECT_WITH_TEACHER_SELECT} ORDER BY s.created_at DESC`);
    return c.json((rows as SubjectWithTeacherRow[]).map((row) => toSubjectJson(row)));
  } finally {
    c.executionCtx.waitUntil(conn.end());
  }
});

subjects.get('/by-student/:studentId', async (c) => {
  const studentId = c.req.param('studentId');
  const conn = await openConnection(c.env);
  try {
    const [rows] = await conn.query<any[]>(
      `${SUBJECT_WITH_TEACHER_SELECT}
       JOIN subject_students ss ON ss.subject_id = s.id
       WHERE ss.student_id = ?
       ORDER BY s.created_at DESC`,
      [studentId],
    );
    return c.json((rows as SubjectWithTeacherRow[]).map((row) => toSubjectJson(row)));
  } finally {
    c.executionCtx.waitUntil(conn.end());
  }
});

subjects.get('/:id', async (c) => {
  const id = c.req.param('id');
  const conn = await openConnection(c.env);
  try {
    const [rows] = await conn.query<any[]>(`${SUBJECT_WITH_TEACHER_SELECT} WHERE s.id = ?`, [id]);
    const row = (rows as SubjectWithTeacherRow[])[0];
    if (!row) {
      return c.json({ message: `Subject ${id} not found` }, 404);
    }

    const [studentRows] = await conn.query<any[]>(
      `SELECT st.* FROM students st
       JOIN subject_students ss ON ss.student_id = st.id
       WHERE ss.subject_id = ?`,
      [id],
    );

    return c.json(toSubjectJson(row, studentRows as StudentRow[]));
  } finally {
    c.executionCtx.waitUntil(conn.end());
  }
});

subjects.post('/', requireRole('admin'), async (c) => {
  const parsed = createSubjectSchema.safeParse(await c.req.json().catch(() => null));
  if (!parsed.success) {
    return c.json({ message: 'Invalid request body', errors: parsed.error.flatten() }, 400);
  }
  const dto = parsed.data;
  const id = crypto.randomUUID();

  const conn = await openConnection(c.env);
  try {
    if (dto.teacherId && !(await findTeacher(conn, dto.teacherId))) {
      return c.json({ message: `Teacher ${dto.teacherId} not found` }, 404);
    }

    await conn.query('INSERT INTO subjects (id, name, code, description, teacher_id) VALUES (?, ?, ?, ?, ?)', [
      id,
      dto.name,
      dto.code,
      dto.description ?? null,
      dto.teacherId ?? null,
    ]);

    const [rows] = await conn.query<any[]>(`${SUBJECT_WITH_TEACHER_SELECT} WHERE s.id = ?`, [id]);
    return c.json(toSubjectJson((rows as SubjectWithTeacherRow[])[0]), 201);
  } catch (error) {
    if (isDuplicateKeyError(error)) {
      return c.json({ message: 'Subject code is already in use' }, 409);
    }
    throw error;
  } finally {
    c.executionCtx.waitUntil(conn.end());
  }
});

subjects.patch('/:id', requireRole('admin'), async (c) => {
  const id = c.req.param('id');
  const parsed = updateSubjectSchema.safeParse(await c.req.json().catch(() => null));
  if (!parsed.success) {
    return c.json({ message: 'Invalid request body', errors: parsed.error.flatten() }, 400);
  }
  const dto = parsed.data;

  const columnMap: Record<string, string> = {
    name: 'name',
    code: 'code',
    description: 'description',
    teacherId: 'teacher_id',
  };
  const entries = Object.entries(dto).filter(([, value]) => value !== undefined);

  const conn = await openConnection(c.env);
  try {
    const [existingRows] = await conn.query<any[]>('SELECT id FROM subjects WHERE id = ?', [id]);
    if ((existingRows as SubjectRow[]).length === 0) {
      return c.json({ message: `Subject ${id} not found` }, 404);
    }

    if (dto.teacherId && !(await findTeacher(conn, dto.teacherId))) {
      return c.json({ message: `Teacher ${dto.teacherId} not found` }, 404);
    }

    if (entries.length > 0) {
      const setClause = entries.map(([key]) => `${columnMap[key]} = ?`).join(', ');
      const values = entries.map(([, value]) => value);
      await conn.query(`UPDATE subjects SET ${setClause} WHERE id = ?`, [...values, id]);
    }

    const [rows] = await conn.query<any[]>(`${SUBJECT_WITH_TEACHER_SELECT} WHERE s.id = ?`, [id]);
    return c.json(toSubjectJson((rows as SubjectWithTeacherRow[])[0]));
  } catch (error) {
    if (isDuplicateKeyError(error)) {
      return c.json({ message: 'Subject code is already in use' }, 409);
    }
    throw error;
  } finally {
    c.executionCtx.waitUntil(conn.end());
  }
});

subjects.delete('/:id', requireRole('admin'), async (c) => {
  const id = c.req.param('id');
  const conn = await openConnection(c.env);
  try {
    const [rows] = await conn.query<any[]>('SELECT id FROM subjects WHERE id = ?', [id]);
    if ((rows as SubjectRow[]).length === 0) {
      return c.json({ message: `Subject ${id} not found` }, 404);
    }
    await conn.query('DELETE FROM subjects WHERE id = ?', [id]);
    return c.body(null, 204);
  } finally {
    c.executionCtx.waitUntil(conn.end());
  }
});

subjects.post('/:id/enroll', requireRole('admin', 'registrar'), async (c) => {
  const id = c.req.param('id');
  const parsed = enrollSchema.safeParse(await c.req.json().catch(() => null));
  if (!parsed.success) {
    return c.json({ message: 'Invalid request body', errors: parsed.error.flatten() }, 400);
  }
  const { studentId } = parsed.data;

  const conn = await openConnection(c.env);
  try {
    const [subjectRows] = await conn.query<any[]>('SELECT id FROM subjects WHERE id = ?', [id]);
    if ((subjectRows as SubjectRow[]).length === 0) {
      return c.json({ message: `Subject ${id} not found` }, 404);
    }

    await conn.query('INSERT IGNORE INTO subject_students (subject_id, student_id) VALUES (?, ?)', [id, studentId]);
    return c.body(null, 204);
  } catch (error) {
    if (isMissingReferenceError(error)) {
      return c.json({ message: `Student ${studentId} not found` }, 404);
    }
    throw error;
  } finally {
    c.executionCtx.waitUntil(conn.end());
  }
});

subjects.delete('/:id/enroll/:studentId', requireRole('admin', 'registrar'), async (c) => {
  const id = c.req.param('id');
  const studentId = c.req.param('studentId');

  const conn = await openConnection(c.env);
  try {
    const [subjectRows] = await conn.query<any[]>('SELECT id FROM subjects WHERE id = ?', [id]);
    if ((subjectRows as SubjectRow[]).length === 0) {
      return c.json({ message: `Subject ${id} not found` }, 404);
    }

    await conn.query('DELETE FROM subject_students WHERE subject_id = ? AND student_id = ?', [id, studentId]);
    return c.body(null, 204);
  } finally {
    c.executionCtx.waitUntil(conn.end());
  }
});

export default subjects;
