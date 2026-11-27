import { useEffect, useState } from 'react';
import type { ChangeEvent, FormEvent } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { resolveAssetUrl } from '../api/client';
import { createStudent, getStudent, updateStudent, uploadStudentPhoto } from '../api/students';
import type { StudentPayload } from '../types/student';

const emptyForm: StudentPayload = {
  firstName: '',
  lastName: '',
  email: '',
  dateOfBirth: '',
  gradeLevel: '',
  phone: '',
  address: '',
  enrollmentDate: '',
  year: '',
  section: '',
  studentId: '',
  parentMobile: '',
};

export function StudentFormPage() {
  const { id } = useParams<{ id: string }>();
  const isEditing = Boolean(id);
  const navigate = useNavigate();

  const [form, setForm] = useState<StudentPayload>(emptyForm);
  const [photoUrl, setPhotoUrl] = useState<string | undefined>(undefined);
  const [isLoading, setIsLoading] = useState(isEditing);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isUploadingPhoto, setIsUploadingPhoto] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [photoError, setPhotoError] = useState<string | null>(null);

  useEffect(() => {
    if (!id) return;
    getStudent(id)
      .then((student) => {
        const { id: _id, photoUrl: fetchedPhotoUrl, createdAt: _createdAt, updatedAt: _updatedAt, ...rest } = student;
        setForm(rest);
        setPhotoUrl(fetchedPhotoUrl);
      })
      .catch(() => setError('Could not load student.'))
      .finally(() => setIsLoading(false));
  }, [id]);

  const handleChange = (field: keyof StudentPayload) => (event: ChangeEvent<HTMLInputElement>) => {
    setForm((prev) => ({ ...prev, [field]: event.target.value }));
  };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setError(null);
    setIsSubmitting(true);
    try {
      if (isEditing && id) {
        await updateStudent(id, form);
        navigate('/students');
      } else {
        const created = await createStudent(form);
        // Photo upload needs an id, so drop into edit mode for the student just created.
        navigate(`/students/${created.id}/edit`);
      }
    } catch {
      setError('Could not save student.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handlePhotoSelected = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file || !id) return;

    setPhotoError(null);
    setIsUploadingPhoto(true);
    try {
      const updated = await uploadStudentPhoto(id, file);
      setPhotoUrl(updated.photoUrl);
    } catch {
      setPhotoError('Could not upload photo. Use a JPEG, PNG, or WEBP under 5MB.');
    } finally {
      setIsUploadingPhoto(false);
    }
  };

  if (isLoading) {
    return <p>Loading...</p>;
  }

  return (
    <div className="student-form-page">
      <div className="page-header">
        <div>
          <h1>{isEditing ? 'Edit student' : 'Add student'}</h1>
        </div>
      </div>
      {error && <p className="form-error">{error}</p>}

      {isEditing && (
        <div className="photo-upload">
          {photoUrl ? (
            <img src={resolveAssetUrl(photoUrl)} alt="Student" className="photo-preview" />
          ) : (
            <div className="photo-placeholder">No photo</div>
          )}
          <label className="photo-upload-label">
            {isUploadingPhoto ? 'Uploading...' : photoUrl ? 'Replace photo' : 'Upload photo'}
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={handlePhotoSelected}
              disabled={isUploadingPhoto}
              hidden
            />
          </label>
          {photoError && <p className="form-error">{photoError}</p>}
        </div>
      )}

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
          Date of birth
          <input type="date" value={form.dateOfBirth} onChange={handleChange('dateOfBirth')} required />
        </label>
        <label>
          Grade level
          <input value={form.gradeLevel} onChange={handleChange('gradeLevel')} required />
        </label>
        <label>
          Enrollment date
          <input type="date" value={form.enrollmentDate} onChange={handleChange('enrollmentDate')} required />
        </label>
        <label>
          Student ID
          <input value={form.studentId} onChange={handleChange('studentId')} required />
        </label>
        <label>
          Year
          <input value={form.year} onChange={handleChange('year')} required />
        </label>
        <label>
          Section
          <input value={form.section} onChange={handleChange('section')} required />
        </label>
        <label>
          Parent mobile
          <input
            type="tel"
            value={form.parentMobile}
            onChange={handleChange('parentMobile')}
            placeholder="+15551234567"
            required
          />
        </label>
        <label>
          Phone
          <input value={form.phone} onChange={handleChange('phone')} />
        </label>
        <label>
          Address
          <input value={form.address} onChange={handleChange('address')} />
        </label>
        <div className="form-actions">
          <button type="submit" className="button-primary" disabled={isSubmitting}>
            {isSubmitting ? 'Saving...' : 'Save'}
          </button>
          <button type="button" className="button-secondary" onClick={() => navigate('/students')}>
            Cancel
          </button>
        </div>
      </form>
    </div>
  );
}
