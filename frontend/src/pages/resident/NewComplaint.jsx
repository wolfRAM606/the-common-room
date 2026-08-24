import { useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { createComplaint } from '../../services/complaints';
import { useToast } from '../../context/ToastContext';
import { extractApiError, CATEGORIES } from '../../utils/helpers';
import { useAuth } from '../../context/AuthContext';

const MAX_SIZE = 5 * 1024 * 1024; // 5MB
const ALLOWED = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];

export default function NewComplaint() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const toast = useToast();
  const fileRef = useRef(null);

  const [form, setForm] = useState({ category: '', description: '' });
  const [photo, setPhoto] = useState(null);
  const [preview, setPreview] = useState(null);
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);

  function handlePhotoChange(e) {
    const file = e.target.files[0];
    if (!file) return;

    if (!ALLOWED.includes(file.type)) {
      toast('Unsupported file type. Use JPG, PNG, or WebP.', 'error');
      return;
    }
    if (file.size > MAX_SIZE) {
      toast('File is too large. Maximum size is 5MB.', 'error');
      return;
    }

    setPhoto(file);
    const reader = new FileReader();
    reader.onload = (ev) => setPreview(ev.target.result);
    reader.readAsDataURL(file);
  }

  function removePhoto() {
    setPhoto(null);
    setPreview(null);
    if (fileRef.current) fileRef.current.value = '';
  }

  function validate() {
    const errs = {};
    if (!form.category) errs.category = 'Please select a category.';
    if (form.description.length < 10) errs.description = 'Description must be at least 10 characters.';
    setErrors(errs);
    return Object.keys(errs).length === 0;
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (!validate()) return;

    setLoading(true);
    try {
      const fd = new FormData();
      fd.append('category', form.category);
      fd.append('description', form.description);
      if (photo) fd.append('photo', photo);

      const complaint = await createComplaint(fd);
      toast('Complaint submitted successfully.', 'success');
      navigate(`/complaints/${complaint.id}`);
    } catch (err) {
      toast(extractApiError(err), 'error');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div style={{ maxWidth: '640px' }}>
      <div className="page-header">
        <div className="page-header__left">
          <div className="page-header__eyebrow">Resident</div>
          <h1 className="page-title">Report an issue</h1>
        </div>
      </div>

      <div className="panel">
        <div className="panel-body">
          <form onSubmit={handleSubmit} noValidate>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--sp-6)' }}>

              {/* Category */}
              <div className="form-group">
                <label htmlFor="category" className="form-label form-label--required">What needs attention?</label>
                <select
                  id="category"
                  className="form-select"
                  value={form.category}
                  onChange={e => setForm({ ...form, category: e.target.value })}
                  aria-required="true"
                >
                  <option value="">Select a category</option>
                  {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
                </select>
                {errors.category && <span className="form-error">{errors.category}</span>}
              </div>

              {/* Location */}
              <div className="form-group">
                <label className="form-label">Where is it happening?</label>
                <input
                  type="text"
                  className="form-input"
                  value={`Apartment ${user?.apartmentNumber || 'N/A'}`}
                  disabled
                  style={{ opacity: 0.6, cursor: 'not-allowed' }}
                  aria-label="Apartment number (auto-filled)"
                />
                <span className="form-hint">Automatically associated with your apartment.</span>
              </div>

              {/* Description */}
              <div className="form-group">
                <label htmlFor="description" className="form-label form-label--required">Tell us what happened</label>
                <textarea
                  id="description"
                  className="form-textarea"
                  style={{ minHeight: '120px' }}
                  placeholder="Describe where the issue is occurring and what you observed. Be as specific as possible to help the maintenance team."
                  value={form.description}
                  onChange={e => setForm({ ...form, description: e.target.value })}
                  aria-required="true"
                />
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  {errors.description ? <span className="form-error">{errors.description}</span> : <span />}
                  <span className="form-hint">{form.description.length} / 2000</span>
                </div>
              </div>

              {/* Photo */}
              <div className="form-group">
                <label className="form-label">Add a photo <span style={{ color: 'var(--text-muted)', fontWeight: 400 }}>(optional)</span></label>

                {preview ? (
                  <div className="photo-preview">
                    <img src={preview} alt="Complaint photo preview" />
                    <button type="button" className="photo-preview__remove" onClick={removePhoto}>Remove</button>
                    <div className="photo-preview__meta">{photo?.name} &middot; {(photo?.size / 1024).toFixed(0)} KB</div>
                  </div>
                ) : (
                  <div
                    className="photo-upload"
                    role="button"
                    tabIndex={0}
                    onClick={() => fileRef.current?.click()}
                    onKeyDown={e => e.key === 'Enter' && fileRef.current?.click()}
                    aria-label="Upload complaint photo"
                  >
                    <div className="photo-upload__label">Click to upload a photo</div>
                    <div className="photo-upload__hint">JPG, PNG, or WebP &middot; max 5MB</div>
                  </div>
                )}

                <input
                  ref={fileRef}
                  type="file"
                  accept="image/jpeg,image/jpg,image/png,image/webp"
                  style={{ display: 'none' }}
                  onChange={handlePhotoChange}
                  aria-label="Photo upload input"
                />
              </div>

              {/* Submit */}
              <div style={{ display: 'flex', gap: 'var(--sp-3)', paddingTop: 'var(--sp-2)' }}>
                <button
                  id="submit-complaint"
                  type="submit"
                  className="btn btn--primary btn--lg"
                  disabled={loading}
                >
                  {loading ? <><span className="spinner spinner--sm spinner--light" /> Submitting...</> : 'Submit complaint'}
                </button>
                <button
                  type="button"
                  className="btn btn--secondary"
                  onClick={() => navigate('/complaints')}
                  disabled={loading}
                >
                  Cancel
                </button>
              </div>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
