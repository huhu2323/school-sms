import { useEffect, useState } from 'react';
import { listStudents } from '../api/students';
import { listSubjects } from '../api/subjects';
import { listTeachers } from '../api/teachers';
import type { Student } from '../types/student';
import type { Subject } from '../types/subject';
import type { Teacher } from '../types/teacher';

interface ActivityEntry {
  key: string;
  icon: string;
  variant: 'secondary' | 'tertiary';
  title: string;
  detail: string;
  createdAt: string;
}

export function DashboardPage() {
  const [students, setStudents] = useState<Student[]>([]);
  const [teachers, setTeachers] = useState<Teacher[]>([]);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    Promise.all([listStudents(), listTeachers(), listSubjects()])
      .then(([studentData, teacherData, subjectData]) => {
        setStudents(studentData);
        setTeachers(teacherData);
        setSubjects(subjectData);
      })
      .catch(() => setError('Could not load dashboard data.'))
      .finally(() => setIsLoading(false));
  }, []);

  if (isLoading) {
    return <p>Loading dashboard...</p>;
  }

  if (error) {
    return <p className="form-error">{error}</p>;
  }

  const assignedSubjects = subjects.filter((subject) => subject.teacherId);
  const assignedRatio = subjects.length === 0 ? 0 : Math.round((assignedSubjects.length / subjects.length) * 100);

  const gradeCounts = new Map<string, number>();
  students.forEach((student) => {
    gradeCounts.set(student.gradeLevel, (gradeCounts.get(student.gradeLevel) ?? 0) + 1);
  });
  const gradeEntries = [...gradeCounts.entries()].sort((a, b) => a[0].localeCompare(b[0], undefined, { numeric: true }));
  const maxGradeCount = Math.max(1, ...gradeEntries.map(([, count]) => count));

  const activity: ActivityEntry[] = [
    ...students.map((student) => ({
      key: `student-${student.id}`,
      icon: 'person_add',
      variant: 'secondary' as const,
      title: 'New Student Enrollment',
      detail: `${student.firstName} ${student.lastName} — Grade ${student.gradeLevel}, Section ${student.section}`,
      createdAt: student.createdAt,
    })),
    ...teachers.map((teacher) => ({
      key: `teacher-${teacher.id}`,
      icon: 'person_4',
      variant: 'tertiary' as const,
      title: 'Teacher Onboarded',
      detail: `${teacher.firstName} ${teacher.lastName} joined ${teacher.department ?? 'the faculty'}`,
      createdAt: teacher.createdAt,
    })),
    ...subjects.map((subject) => ({
      key: `subject-${subject.id}`,
      icon: 'book',
      variant: 'secondary' as const,
      title: 'Subject Created',
      detail: `${subject.name} (${subject.code})`,
      createdAt: subject.createdAt,
    })),
  ]
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    .slice(0, 5);

  const teacherLoad = teachers
    .map((teacher) => ({
      teacher,
      count: subjects.filter((subject) => subject.teacherId === teacher.id).length,
    }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 5);
  const maxTeacherLoad = Math.max(1, ...teacherLoad.map((entry) => entry.count));

  return (
    <div className="dashboard-page">
      <div className="page-header">
        <div>
          <h1>Academic Overview</h1>
          <p>Welcome back. Here is what's happening across the school.</p>
        </div>
      </div>

      <div className="stat-grid">
        <div className="stat-card">
          <div className="stat-card-top">
            <div className="stat-icon">
              <span className="material-symbols-outlined">groups</span>
            </div>
          </div>
          <p className="stat-label">Total Students</p>
          <h3 className="stat-value">{students.length}</h3>
        </div>
        <div className="stat-card">
          <div className="stat-card-top">
            <div className="stat-icon secondary">
              <span className="material-symbols-outlined">person_4</span>
            </div>
          </div>
          <p className="stat-label">Total Teachers</p>
          <h3 className="stat-value">{teachers.length}</h3>
        </div>
        <div className="stat-card">
          <div className="stat-card-top">
            <div className="stat-icon tertiary">
              <span className="material-symbols-outlined">book</span>
            </div>
          </div>
          <p className="stat-label">Total Subjects</p>
          <h3 className="stat-value">{subjects.length}</h3>
        </div>
        <div className="stat-card">
          <div className="stat-card-top">
            <div className="stat-icon">
              <span className="material-symbols-outlined">assignment_turned_in</span>
            </div>
          </div>
          <p className="stat-label">Subjects With a Teacher Assigned</p>
          <h3 className="stat-value">{assignedRatio}%</h3>
        </div>
      </div>

      <div className="dashboard-columns">
        <div className="dashboard-stack">
          <div className="panel panel-padded">
            <div className="panel-header" style={{ padding: 0, border: 'none', marginBottom: '1.5rem' }}>
              <div>
                <h4>Students by Grade Level</h4>
                <p className="panel-subtitle">Current enrollment breakdown</p>
              </div>
            </div>
            {gradeEntries.length === 0 ? (
              <p>No students yet.</p>
            ) : (
              <div className="bar-chart">
                {gradeEntries.map(([grade, count]) => (
                  <div className="bar-chart-col" key={grade}>
                    <div className="bar-track">
                      <div className="bar-fill" style={{ height: `${(count / maxGradeCount) * 100}%` }} />
                    </div>
                    <span className="bar-chart-label">{grade}</span>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="panel">
            <div className="panel-header">
              <h4>Recent Activity</h4>
            </div>
            {activity.length === 0 ? (
              <p style={{ padding: '1.5rem' }}>No activity yet.</p>
            ) : (
              <div className="activity-list">
                {activity.map((entry) => (
                  <div className="activity-item" key={entry.key}>
                    <div className={`activity-icon${entry.variant === 'tertiary' ? ' tertiary' : ''}`}>
                      <span className="material-symbols-outlined">{entry.icon}</span>
                    </div>
                    <div className="activity-body">
                      <p className="activity-title">{entry.title}</p>
                      <p>{entry.detail}</p>
                      <p className="activity-meta">{new Date(entry.createdAt).toLocaleString()}</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="dashboard-stack">
          <div className="panel panel-padded">
            <h4>Subjects per Teacher</h4>
            {teacherLoad.length === 0 ? (
              <p>No teachers yet.</p>
            ) : (
              <div className="progress-list" style={{ marginTop: '1.25rem' }}>
                {teacherLoad.map(({ teacher, count }) => (
                  <div key={teacher.id}>
                    <div className="progress-row-top">
                      <span>
                        {teacher.firstName} {teacher.lastName}
                      </span>
                      <span>{count}</span>
                    </div>
                    <div className="progress-track">
                      <div className="progress-fill" style={{ width: `${(count / maxTeacherLoad) * 100}%` }} />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
