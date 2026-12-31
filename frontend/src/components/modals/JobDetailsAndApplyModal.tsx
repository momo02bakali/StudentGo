import { useState } from 'react';
import { jobsClient } from '../../api/jobsClient';
import type { JobOffer } from '../../types';
import { ModalDialog } from './ModalDialog';

export function JobDetailsAndApplyModal({
  t,
  job,
  onClose
}: {
  t: Record<string, string>;
  job: JobOffer;
  onClose: () => void;
}) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [cvFile, setCvFile] = useState<string>('');
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleApply = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      await jobsClient.applyToJob(job.id, {
        name: name.trim(),
        email: email.trim(),
        cvFilename: cvFile || 'CV_Etudiant.pdf'
      });
      setSubmitted(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Impossible d'envoyer la candidature.");
    }
  };

  return (
    <ModalDialog ariaLabel={job.title} onClose={onClose}>
      <div style={{ marginBottom: '0.5rem' }}>
        <span className="badge badge-dimona">{job.contractType || 'Dimona 650h'}</span>
      </div>
      <h2 style={{ fontSize: '1.55rem', fontWeight: 800, marginBottom: '0.4rem' }}>{job.title}</h2>
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: '0.75rem',
          color: 'var(--text-muted)',
          marginBottom: '1.25rem',
          fontSize: '0.92rem',
          flexWrap: 'wrap'
        }}
      >
        <strong style={{ color: 'var(--text-main)' }}>{job.employer}</strong>
        <span>•</span>
        <span>📍 {job.city}</span>
        <span>•</span>
        <strong style={{ color: 'var(--primary)' }}>
          €{Number(job.wage).toFixed(2)}
          {t.perHour || '/h'}
        </strong>
      </div>

      <div className="stat-panel success" style={{ marginBottom: '1.25rem', fontSize: '0.85rem' }}>
        <div style={{ fontWeight: 700, marginBottom: '0.2rem' }}>✓ {t.dimonaGuarantee}</div>
        <div>{t.dimonaNotice}</div>
      </div>

      <div style={{ marginBottom: '1.25rem' }}>
        <h3 style={{ fontSize: '1rem', fontWeight: 700, marginBottom: '0.4rem' }}>{t.jobDescTitle}</h3>
        <p style={{ color: 'var(--text-muted)', fontSize: '0.92rem' }}>{job.description}</p>
      </div>

      <div style={{ marginBottom: '1.5rem' }}>
        <h3 style={{ fontSize: '1rem', fontWeight: 700, marginBottom: '0.5rem' }}>{t.requirementsTitle}</h3>
        <ul style={{ listStyle: 'none', display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
          {(job.requirements ?? []).map((r, idx) => (
            <li key={idx} style={{ fontSize: '0.9rem' }}>
              ✓ {r}
            </li>
          ))}
        </ul>
      </div>

      <div style={{ borderTop: '1px solid var(--border-color)', paddingTop: '1.25rem' }}>
        <h3 style={{ fontSize: '1.05rem', fontWeight: 700, marginBottom: '0.85rem' }}>{t.quickApplyTitle}</h3>
        {submitted ? (
          <div className="success-box">
            <h4 style={{ fontWeight: 800, color: 'var(--accent-emerald)' }}>✓ {t.appSuccessTitle}</h4>
            <p style={{ fontSize: '0.88rem', color: 'var(--text-muted)', marginTop: '0.25rem' }}>
              {t.appSuccessDesc}
            </p>
          </div>
        ) : (
          <form onSubmit={handleApply} style={{ display: 'flex', flexDirection: 'column', gap: '0.9rem' }}>
            <div className="form-row-2">
              <div>
                <label className="form-label" htmlFor="apply-name">{t.fullName}</label>
                <input
                  id="apply-name"
                  name="name"
                  type="text"
                  autoComplete="name"
                  required
                  minLength={2}
                  className="custom-input no-icon"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Jean Dupont"
                />
              </div>
              <div>
                <label className="form-label" htmlFor="apply-email">{t.studentEmail}</label>
                <input
                  id="apply-email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  required
                  className="custom-input no-icon"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="j.dupont@student.ulb.be"
                />
              </div>
            </div>
            <div>
              <label className="form-label" htmlFor="apply-cv">{t.uploadCv}</label>
              <input
                id="apply-cv"
                name="cv"
                type="file"
                accept=".pdf,.doc,.docx"
                className="custom-input no-icon"
                style={{ paddingTop: '0.55rem' }}
                onChange={(e) => setCvFile(e.target.files?.[0]?.name ?? '')}
              />
            </div>
            {error && <div style={{ color: 'var(--accent-red)', fontSize: '0.85rem' }}>{error}</div>}
            <button type="submit" className="btn-primary" style={{ width: '100%' }}>
              📨 {t.sendApplication}
            </button>
          </form>
        )}
      </div>
    </ModalDialog>
  );
}
