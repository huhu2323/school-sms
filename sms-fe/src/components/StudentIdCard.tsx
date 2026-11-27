import { QRCodeSVG } from 'qrcode.react';
import { resolveAssetUrl } from '../api/client';
import type { Student } from '../types/student';
import { Modal } from './Modal';

export function StudentIdCard({ student, onClose }: { student: Student; onClose: () => void }) {
  return (
    <Modal onClose={onClose}>
      <div className="id-card">
        <div className="id-card-header">
          <span className="id-card-school">Student Management System</span>
          <span className="id-card-label">Student ID</span>
        </div>

        <div className="id-card-body">
          <div className="id-card-side">
            {student.photoUrl ? (
              <img src={resolveAssetUrl(student.photoUrl)} alt="" className="id-card-photo" />
            ) : (
              <div className="id-card-photo id-card-photo-placeholder" />
            )}
            <div className="id-card-qr">
              <QRCodeSVG value={student.studentId} size={96} />
            </div>
          </div>

          <div className="id-card-details">
            <h2>
              {student.firstName} {student.lastName}
            </h2>
            <dl>
              <dt>Student ID</dt>
              <dd>{student.studentId}</dd>
              <dt>Grade</dt>
              <dd>{student.gradeLevel}</dd>
              <dt>Year / Section</dt>
              <dd>
                {student.year} - {student.section}
              </dd>
              <dt>Email</dt>
              <dd>{student.email}</dd>
            </dl>
          </div>
        </div>
      </div>
    </Modal>
  );
}
