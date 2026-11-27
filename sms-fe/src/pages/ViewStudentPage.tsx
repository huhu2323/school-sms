import { useEffect, useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { Link, useParams } from 'react-router-dom';
import { resolveAssetUrl } from '../api/client';
import { getStudent, getStudentLogs } from '../api/students';
import { listSubjectsByStudent } from '../api/subjects';
import type { Student, StudentLog } from '../types/student';
import type { Subject } from '../types/subject';

const LOG_ICONS: Record<string, string> = {
  qr_scan: 'qr_code_scanner',
};

export function ViewStudentPage() {
  const { id } = useParams<{ id: string }>();
  const [student, setStudent] = useState<Student | null>(null);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [logs, setLogs] = useState<StudentLog[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!id) return;
    Promise.all([getStudent(id), listSubjectsByStudent(id), getStudentLogs(id)])
      .then(([studentData, subjectData, logData]) => {
        setStudent(studentData);
        setSubjects(subjectData);
        setLogs(logData);
      })
      .catch(() => setError('Could not load student.'))
      .finally(() => setIsLoading(false));
  }, [id]);

  if (isLoading) {
    return <p>Loading...</p>;
  }

  if (error || !student) {
    return <p className="form-error">{error ?? 'Student not found.'}</p>;
  }

  return (
    <div className="view-student-page">
      <div className="page-header">
        <div>
          <h1>
            {student.firstName} {student.lastName}
          </h1>
          <p>
            {student.studentId} · Grade {student.gradeLevel} · Section {student.section}
          </p>
        </div>
        <Link to="/students" className="button-secondary">
          Back to Students
        </Link>
      </div>

      <div className="panel panel-padded" style={{ display: 'flex', gap: '2rem', flexWrap: 'wrap' }}>
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '1rem' }}>
          {student.photoUrl ? (
            <img src={resolveAssetUrl(student.photoUrl)} alt="" className="photo-preview" style={{ width: 128, height: 128 }} />
          ) : (
            <div className="photo-placeholder" style={{ width: 128, height: 128 }}>
              No photo
            </div>
          )}
          <div className="id-card-qr">
            <QRCodeSVG value={student.studentId} size={112} />
          </div>
        </div>

        <dl className="id-card-details" style={{ flex: 1, minWidth: 260 }}>
          <dt>Email</dt>
          <dd>{student.email}</dd>
          <dt>Date of birth</dt>
          <dd>{student.dateOfBirth}</dd>
          <dt>Enrollment date</dt>
          <dd>{student.enrollmentDate}</dd>
          <dt>Year</dt>
          <dd>{student.year}</dd>
          <dt>Phone</dt>
          <dd>{student.phone || '—'}</dd>
          <dt>Address</dt>
          <dd>{student.address || '—'}</dd>
          <dt>Parent mobile</dt>
          <dd>{student.parentMobile}</dd>
        </dl>
      </div>

      <div className="panel panel-padded" style={{ marginTop: 'var(--gutter)' }}>
        <h4>Enrolled Subjects</h4>
        {subjects.length === 0 ? (
          <p style={{ marginTop: '0.75rem' }}>Not enrolled in any subjects yet.</p>
        ) : (
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.75rem', marginTop: '1rem' }}>
            {subjects.map((subject) => (
              <span key={subject.id} className="badge badge-assigned" title={subject.teacher ? `${subject.teacher.firstName} ${subject.teacher.lastName}` : undefined}>
                {subject.name} ({subject.code})
              </span>
            ))}
          </div>
        )}
      </div>

      <div className="panel" style={{ marginTop: 'var(--gutter)' }}>
        <div className="panel-header">
          <h3>Scan Logs</h3>
          <span className="cell-sub">{logs.length} total</span>
        </div>
        {logs.length === 0 ? (
          <p style={{ padding: '1.5rem' }}>No scans recorded yet.</p>
        ) : (
          <div className="activity-list">
            {logs.map((log) => (
              <div className="activity-item" key={log.id}>
                <div className="activity-icon">
                  <span className="material-symbols-outlined">{LOG_ICONS[log.action] ?? 'history'}</span>
                </div>
                <div className="activity-body">
                  <p className="activity-title">{log.action === 'qr_scan' ? 'QR Scanned' : log.action}</p>
                  {log.message && <p>{log.message}</p>}
                  <p className="activity-meta">{new Date(log.createdAt).toLocaleString()}</p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
