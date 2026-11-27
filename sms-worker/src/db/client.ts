import { createConnection } from 'mysql2/promise';
import type { Connection } from 'mysql2/promise';
import type { Env } from '../types/env';

export function openConnection(env: Env): Promise<Connection> {
  return createConnection({
    host: env.HYPERDRIVE.host,
    user: env.HYPERDRIVE.user,
    password: env.HYPERDRIVE.password,
    database: env.HYPERDRIVE.database,
    port: env.HYPERDRIVE.port,
    disableEval: true, // required for Workers — see Hyperdrive MySQL docs
    dateStrings: ['DATE'], // keep DATE columns as plain 'YYYY-MM-DD' (matches <input type="date">); DATETIME stays a JS Date, which JSON-serializes to ISO
  });
}
