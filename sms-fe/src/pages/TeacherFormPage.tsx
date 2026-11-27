import { useEffect, useState } from 'react';
import type { ChangeEvent, FormEvent } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { createTeacher, getTeacher, updateTeacher } from '../api/teachers';
import type { NewTeacherPayload } from '../types/teacher';

const emptyForm: NewTeacherPayload = {
  firstName: '',
  lastName: '',
  email: '',
  phone: '',
  employeeId: '',
  department: '',
  hireDate: '',
  password: '',
};

export function TeacherFormPage() {
  const { id } = useParams<{ id: string }>();
  const isEditing = Boolean(id);
  const navigate = useNavigate();

  const [form, setForm] = useState<NewTeacherPayload>(emptyForm);
  const [isLoading, setIsLoading] = useState(isEditing);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!id) return;
    getTeacher(id)
      .then((teacher) => {
        const { id: _id, createdAt: _createdAt, updatedAt: _updatedAt, ...rest } = teacher;
        setForm({ ...rest, password: '' });
      })
      .catch(() => setError('Could not load teacher.'))
      .finally(() => setIsLoading(false));
  }, [id]);

  const handleChange = (field: keyof NewTeacherPayload) => (event: ChangeEvent<HTMLInputElement>) => {
    setForm((prev) => ({ ...prev, [field]: event.target.value }));
  };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setError(null);
    setIsSubmitting(true);
    try {
      if (isEditing && id) {
        const { password: _password, ...updatePayload } = form;
        await updateTeacher(id, updatePayload);
      } else {
        await createTeacher(form);
      }
      navigate('/teachers');
    } catch {
      setError('Could not save teacher.');
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isLoading) {
    return <p>Loading...</p>;
  }

  return (
    <div className="teacher-form-page">
      <div className="page-header">
        <div>
          <h1>{isEditing ? 'Edit teacher' : 'Add teacher'}</h1>
        </div>
      </div>
      {error && <p className="form-error">{error}</p>}

      <form className="entity-form panel panel-padded" onSubmit={handleSubmit}>
        <label>
          First name
          <input value={form.firstName} onChange={handleChange('firstName')} required />
        </label>
        <label>
          Last name
          <input value={form.lastName} onChange={handleChange('lastName')} required />
        </label>
        <label>
          Email
          <input type="email" value={form.email} onChange={handleChange('email')} required />
        </label>
        <label>
          Employee ID
          <input value={form.employeeId} onChange={handleChange('employeeId')} required />
        </label>
        <label>
          Department
          <input value={form.department} onChange={handleChange('department')} />
        </label>
        <label>
          Hire date
          <input type="date" value={form.hireDate} onChange={handleChange('hireDate')} required />
        </label>
        <label>
          Phone
          <input value={form.phone} onChange={handleChange('phone')} />
        </label>
        {!isEditing && (
          <label>
            Password
            <input
              type="password"
              value={form.password}
              onChange={handleChange('password')}
              minLength={8}
              required
            />
          </label>
        )}
        <div className="form-actions">
          <button type="submit" className="button-primary" disabled={isSubmitting}>
            {isSubmitting ? 'Saving...' : 'Save'}
          </button>
          <button type="button" className="button-secondary" onClick={() => navigate('/teachers')}>
            Cancel
          </button>
        </div>
      </form>
    </div>
  );
}
