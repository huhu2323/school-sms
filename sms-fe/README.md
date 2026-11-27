# sms-fe

React + TypeScript + Vite frontend for the Student Management System. Talks to `sms-be` over REST.

## Setup

```bash
npm install
npm run dev
```

Configure the API base URL in `.env.development` (defaults to `http://localhost:3000`):

```
VITE_API_URL=http://localhost:3000
```

## Features

- JWT-based auth (login/register), token stored in `localStorage`, attached via an axios interceptor
- Protected routes — unauthenticated users are redirected to `/login`
- Student CRUD: list, create, edit, delete

## Expected backend API (`sms-be`)

| Method | Path             | Body                              | Response                    |
|--------|------------------|------------------------------------|------------------------------|
| POST   | /auth/register   | `{ name, email, password }`        | `{ accessToken, user }`      |
| POST   | /auth/login      | `{ email, password }`              | `{ accessToken, user }`      |
| GET    | /auth/me         | —                                   | `user`                       |
| GET    | /students        | —                                   | `Student[]`                  |
| GET    | /students/:id    | —                                   | `Student`                    |
| POST   | /students        | `StudentPayload`                    | `Student`                    |
| PATCH  | /students/:id    | `StudentPayload`                    | `Student`                    |
| DELETE | /students/:id    | —                                   | —                             |

`Student` shape: `{ id, firstName, lastName, email, dateOfBirth, gradeLevel, phone?, address?, enrollmentDate }`.

All `/students` routes and `/auth/me` are expected to require a `Bearer` token; the client sends
`Authorization: Bearer <token>` and redirects to `/login` on a `401`.

`sms-be` does not implement these endpoints yet — they need to be added for the frontend to work end to end.
