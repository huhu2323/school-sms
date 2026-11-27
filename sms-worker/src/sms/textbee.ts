import type { Env } from '../types/env';

const TEXTBEE_API_BASE = 'https://api.textbee.dev/api/v1';

export type ScanAlertReason = 'not_configured' | 'no_parent_mobile' | 'send_failed';

export interface ScanAlertResult {
  sent: boolean;
  reason?: ScanAlertReason;
}

export interface ScanAlertStudent {
  firstName: string;
  lastName: string;
  studentId: string;
  parentMobile: string | null;
}

export async function sendScanAlert(env: Env, student: ScanAlertStudent): Promise<ScanAlertResult> {
  const apiKey = env.TEXTBEE_API_KEY;
  const deviceId = env.TEXTBEE_DEVICE_ID;

  if (!apiKey || !deviceId) {
    console.warn('TEXTBEE_API_KEY / TEXTBEE_DEVICE_ID not configured; skipping scan alert SMS');
    return { sent: false, reason: 'not_configured' };
  }

  if (!student.parentMobile) {
    console.warn(`Student ${student.studentId} has no parentMobile on file; skipping scan alert SMS`);
    return { sent: false, reason: 'no_parent_mobile' };
  }

  const scannedAt = new Date().toLocaleString('en-US', { dateStyle: 'medium', timeStyle: 'short' });
  const message = `Hi, this is ${student.firstName} ${student.lastName}'s school. Student ID ${student.studentId} was just scanned in at the gate on ${scannedAt}. Have a great day!`;

  try {
    const response = await fetch(`${TEXTBEE_API_BASE}/gateway/devices/${deviceId}/send-sms`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': apiKey,
      },
      body: JSON.stringify({
        recipients: [student.parentMobile],
        message,
      }),
    });

    if (!response.ok) {
      const body = await response.text();
      console.error(`TextBee send-sms failed (${response.status}): ${body}`);
      return { sent: false, reason: 'send_failed' };
    }

    console.log(`Scan alert SMS sent to parent of ${student.studentId}`);
    return { sent: true };
  } catch (error) {
    console.error('Failed to send scan alert SMS', error);
    return { sent: false, reason: 'send_failed' };
  }
}
