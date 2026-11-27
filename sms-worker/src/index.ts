import { Hono } from 'hono';
import type { AuthVariables } from './auth/middleware';
import { authMiddleware, requireRole } from './auth/middleware';
import authRoutes from './routes/auth';
import photosRoutes from './routes/photos';
import studentsRoutes from './routes/students';
import subjectsRoutes from './routes/subjects';
import teachersRoutes from './routes/teachers';
import usersRoutes from './routes/users';
import type { Env } from './types/env';

const app = new Hono<{ Bindings: Env; Variables: AuthVariables }>();

app.get('/api/health', (c) => c.json({ status: 'ok' }));

app.route('/api/auth', authRoutes);
app.route('/api/photos', photosRoutes);

app.use('/api/students/*', authMiddleware);
app.route('/api/students', studentsRoutes);

app.use('/api/teachers/*', authMiddleware);
app.route('/api/teachers', teachersRoutes);

app.use('/api/subjects/*', authMiddleware);
app.route('/api/subjects', subjectsRoutes);

app.use('/api/users/*', authMiddleware, requireRole('admin'));
app.route('/api/users', usersRoutes);

app.onError((err, c) => {
  console.error(err);
  return c.json({ message: 'Internal server error' }, 500);
});

export default {
  async fetch(request: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
    const url = new URL(request.url);
    if (url.pathname.startsWith('/api/')) {
      return app.fetch(request, env, ctx);
    }
    return env.ASSETS.fetch(request);
  },
};
