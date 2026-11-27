/**
 * Interactive QR-scan simulator.
 *
 * Runs the exact same code path the mobile app triggers when a student's QR
 * is scanned (StudentsService.scanByStudentId) — including SMS alert sending
 * and the resulting scan-log entry — without needing the mobile app, a real
 * QR code, or an HTTP/auth round-trip.
 *
 * Usage: npm run scan:simulate
 */
import { NestFactory } from '@nestjs/core';
import { stdin as input, stdout as output } from 'node:process';
import * as readline from 'node:readline/promises';
import { AppModule } from '../src/app.module';
import { StudentsService } from '../src/students/students.service';

async function main() {
  console.log('Starting application context (connecting to the database)...');
  const app = await NestFactory.createApplicationContext(AppModule, { logger: false });
  const studentsService = app.get(StudentsService);
  const rl = readline.createInterface({ input, output });

  console.log('\nSimulated QR scanner ready.');
  console.log('Enter a student ID (e.g. S-2001) to simulate a scan at the gate.');
  console.log('Press Enter with no input to quit.\n');

  try {
    for (;;) {
      let answer: string;
      try {
        answer = await rl.question('Scan student ID > ');
      } catch {
        break; // stdin closed (Ctrl+D or piped input ended)
      }

      const studentId = answer.trim();
      if (!studentId) break;

      try {
        const result = await studentsService.scanByStudentId(studentId);
        const { student, sms } = result;
        console.log(`✓ Scanned ${student.firstName} ${student.lastName} (${student.studentId})`);
        console.log(`  SMS alert: ${sms.sent ? 'sent' : `not sent (${sms.reason ?? 'unknown reason'})`}`);
        console.log('  Logged on the student\'s Scan Logs.\n');
      } catch (error) {
        const message = error instanceof Error ? error.message : 'Scan failed';
        console.log(`✗ ${message}\n`);
      }
    }
  } finally {
    rl.close();
    await app.close();
  }

  console.log('Done.');
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
