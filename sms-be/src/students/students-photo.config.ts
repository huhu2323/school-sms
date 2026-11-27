import { BadRequestException } from '@nestjs/common';
import { randomUUID } from 'crypto';
import * as fs from 'fs';
import { diskStorage } from 'multer';
import { extname, join } from 'path';

export const STUDENT_PHOTOS_DIR = join(process.cwd(), 'uploads', 'students');
fs.mkdirSync(STUDENT_PHOTOS_DIR, { recursive: true });

const ALLOWED_MIME_TYPES = /^image\/(jpeg|png|webp)$/;

export const studentPhotoMulterOptions = {
  storage: diskStorage({
    destination: STUDENT_PHOTOS_DIR,
    filename: (_req, file, callback) => {
      callback(null, `${randomUUID()}${extname(file.originalname)}`);
    },
  }),
  fileFilter: (
    _req: unknown,
    file: Express.Multer.File,
    callback: (error: Error | null, accept: boolean) => void,
  ) => {
    if (!ALLOWED_MIME_TYPES.test(file.mimetype)) {
      callback(
        new BadRequestException('Only JPEG, PNG, or WEBP images are allowed'),
        false,
      );
      return;
    }
    callback(null, true);
  },
  limits: { fileSize: 5 * 1024 * 1024 },
};
