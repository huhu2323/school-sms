import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Student } from '../students/entities/student.entity';

const TEXTBEE_API_BASE = 'https://api.textbee.dev/api/v1';

export type ScanAlertReason =
  'not_configured' | 'no_parent_mobile' | 'send_failed';

export interface ScanAlertResult {
  sent: boolean;
  reason?: ScanAlertReason;
}

@Injectable()
export class SmsService {
  private readonly logger = new Logger(SmsService.name);

  constructor(private readonly configService: ConfigService) {}

  async sendScanAlert(student: Student): Promise<ScanAlertResult> {
    const apiKey = this.configService.get<string>('TEXTBEE_API_KEY');
    const deviceId = this.configService.get<string>('TEXTBEE_DEVICE_ID');

    if (!apiKey || !deviceId) {
      this.logger.warn(
        'TEXTBEE_API_KEY / TEXTBEE_DEVICE_ID not configured; skipping scan alert SMS',
      );
      return { sent: false, reason: 'not_configured' };
    }

    if (!student.parentMobile) {
      this.logger.warn(
        `Student ${student.studentId} ${student.firstName} ${student.lastName} has no parentMobile on file; skipping scan alert SMS`,
      );
      return { sent: false, reason: 'no_parent_mobile' };
    }

    const scannedAt = new Date().toLocaleString('en-US', {
      dateStyle: 'medium',
      timeStyle: 'short',
    });
    const message = `Hi, this is ${student.firstName} ${student.lastName}'s school. Student ID ${student.studentId} was just scanned in at the gate on ${scannedAt}. Have a great day!`;

    try {
      const response = await fetch(
        `${TEXTBEE_API_BASE}/gateway/devices/${deviceId}/send-sms`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'x-api-key': apiKey,
          },
          body: JSON.stringify({
            recipients: [student.parentMobile],
            message,
          }),
        },
      );

      if (!response.ok) {
        const body = await response.text();
        this.logger.error(
          `TextBee send-sms failed (${response.status}): ${body}`,
        );
        return { sent: false, reason: 'send_failed' };
      }

      this.logger.log(`Scan alert SMS sent to parent of ${student.studentId}`);
      return { sent: true };
    } catch (error) {
      this.logger.error(
        'Failed to send scan alert SMS',
        error instanceof Error ? error.stack : error,
      );
      return { sent: false, reason: 'send_failed' };
    }
  }
}
