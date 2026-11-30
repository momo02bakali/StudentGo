import { useState } from 'react';
import type {
  AccountType,
  AdminStatusFilter,
  AdminSubTab,
  ApplicationAdminRecord,
  EnterpriseAdminProfile,
  JobOffer,
  StudentAdminProfile
} from '../types';

interface AdminConsoleProps {
  t: Record<string, string>;
  jobs: JobOffer[];
  enterprises: EnterpriseAdminProfile[];
  students: StudentAdminProfile[];
  applications: ApplicationAdminRecord[];
  onApproveJob: (job: JobOffer) => Promise<void>;
  onEditJob: (job: JobOffer) => void;
  onDeleteJob: (job: JobOffer) => Promise<void>;
  onOpenResetPassword: (
    accountType: AccountType,
    account: EnterpriseAdminProfile | StudentAdminProfile
  ) => void;
  onDeleteAccount: (accountType: AccountType, id: number, label: string) => Promise<void>;
}

export function AdminConsole({
  t,
  jobs,
  enterprises,
  students,
  applications,
  onApproveJob,
  onEditJob,
  onDeleteJob,
  onOpenResetPassword,
  onDeleteAccount
}: AdminConsoleProps) {
  const [subTab, setSubTab] = useState<AdminSubTab>('moderation');
  const [statusFilter, setStatusFilter] = useState<AdminStatusFilter>('all');
  const [enterpriseQuery, setEnterpriseQuery] = useState('');
  const [studentQuery, setStudentQuery] = useState('');

  const pendingCount = jobs.filter((j) => j.status === 'pending_moderation' || !j.verified).length;
  const approvedCount = jobs.length - pendingCount;

  const displayedJobs = jobs.filter((j) => {
    if (statusFilter === 'pending') return j.status === 'pending_moderation' || !j.verified;
    if (statusFilter === 'approved') return j.status === 'approved';
    return true;
  });

  const filteredEnterprises = enterprises.filter((ent) => {
    const q = enterpriseQuery.toLowerCase().trim();
    if (!q) return true;
    return `${ent.companyName} ${ent.email} ${ent.vatNumber} ${ent.sector}`.toLowerCase().includes(q);
  });

  const filteredStudents = students.filter((stu) => {
    const q = studentQuery.toLowerCase().trim();
    if (!q) return true;
    return `${stu.fullName} ${stu.email} ${stu.university}`.toLowerCase().includes(q);
  });

  return (
    <section className="container tool-page">
      <div style={{ marginBottom: '1.5rem' }}>
        <h2 style={{ fontSize: '1.6rem', fontWeight: 800 }}>{t.adminPanel}</h2>
        <p style={{ color: 'var(--text-muted)' }}>{t.adminSubtitle}</p>
      </div>

      <div className="kpi-grid">
        <div className="kpi-card">
          <div className="kpi-label">📋 Offres d'Emploi</div>
          <div className="kpi-value">{jobs.length}</div>
        </div>
        <div className="kpi-card">
          <div className="kpi-label">🏢 Entreprises inscrites</div>
          <div className="kpi-value">{enterprises.length}</div>
        </div>
        <div className="kpi-card">
          <div className="kpi-label">🎓 Étudiants inscrits</div>
          <div className="kpi-value">{students.length}</div>
        </div>
        <div className="kpi-card">
          <div className="kpi-label">👥 {t.applicationsSent}</div>
          <div className="kpi-value">{applications.length}</div>
        </div>
      </div>

      <div className="tab-switch-group" style={{ marginBottom: '1.25rem' }}>
        <button
          type="button"
          className={`lang-btn ${subTab === 'moderation' ? 'active' : ''}`}
          onClick={() => setSubTab('moderation')}
        >
          📋 Offres / Jobs
        </button>
        <button
          type="button"
          className={`lang-btn ${subTab === 'enterprises' ? 'active' : ''}`}
          onClick={() => setSubTab('enterprises')}
        >
          🏢 Entreprises
        </button>
        <button
          type="button"
          className={`lang-btn ${subTab === 'students' ? 'active' : ''}`}
          onClick={() => setSubTab('students')}
        >
          🎓 Étudiants
        </button>
        <button
          type="button"
          className={`lang-btn ${subTab === 'applications' ? 'active' : ''}`}
          onClick={() => setSubTab('applications')}
        >
          👥 Candidatures
        </button>
      </div>

      {subTab === 'moderation' && (
        <div className="tool-box-card">
          <div className="city-pills" style={{ justifyContent: 'flex-start', margin: '0 0 1rem' }}>
            <button
              type="button"
              className={`pill-btn ${statusFilter === 'all' ? 'active' : ''}`}
              onClick={() => setStatusFilter('all')}
            >
              Tous ({jobs.length})
            </button>
            <button
              type="button"
              className={`pill-btn ${statusFilter === 'pending' ? 'active' : ''}`}
              onClick={() => setStatusFilter('pending')}
            >
              En Attente ({pendingCount})
            </button>
            <button
              type="button"
              className={`pill-btn ${statusFilter === 'approved' ? 'active' : ''}`}
              onClick={() => setStatusFilter('approved')}
            >
              Approuvés ({approvedCount})
            </button>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
            {displayedJobs.map((job) => {
              const isPending = job.status === 'pending_moderation';
              return (
                <div key={job.id} className={`moderation-row ${isPending ? 'flagged' : ''}`}>
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                      <strong style={{ color: 'var(--text-main)' }}>{job.title}</strong>
                      <span className="badge badge-source">{job.source || 'Direct'}</span>
                      {isPending ? (
                        <span
                          className="badge"
                          style={{ background: '#fee2e2', color: '#dc2626', border: '1px solid #fecaca' }}
                        >
                          ⚠️ En modération (Scam: {job.scamScore}%)
                        </span>
                      ) : (
                        <span className="badge badge-verified">✓ Approuvé</span>
                      )}
                    </div>
                    <div style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginTop: '0.2rem' }}>
                      {job.employer} • {job.city} • €{Number(job.wage).toFixed(2)}
                      {t.perHour || '/h'}
                    </div>
                  </div>

                  <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                    {job.status !== 'approved' && (
                      <button
                        type="button"
                        className="btn-secondary"
                        style={{ color: 'var(--accent-emerald)', borderColor: '#a7f3d0' }}
                        onClick={() => void onApproveJob(job)}
                      >
                        ✓ {t.approve}
                      </button>
                    )}
                    <button type="button" className="btn-secondary" onClick={() => onEditJob(job)}>
                      ✏️ {t.edit || 'Éditer'}
                    </button>
                    <button
                      type="button"
                      className="btn-secondary"
                      style={{ color: 'var(--accent-red)', borderColor: '#fecaca' }}
                      onClick={() => void onDeleteJob(job)}
                    >
                      🗑️ {t.delete || 'Supprimer'}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {subTab === 'enterprises' && (
        <div className="tool-box-card">
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              marginBottom: '1rem',
              flexWrap: 'wrap',
              gap: '0.75rem'
            }}
          >
            <div>
              <h3 style={{ fontSize: '1.1rem', fontWeight: 700 }}>🏢 Profils Entreprises (auth-service)</h3>
              <p style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                Détails complets des comptes recruteurs. Les mots de passe sont chiffrés (BCrypt) et
                réinitialisables par l'admin.
              </p>
            </div>
            <input
              type="text"
              className="custom-input no-icon admin-search-input"
              value={enterpriseQuery}
              onChange={(e) => setEnterpriseQuery(e.target.value)}
              placeholder="Rechercher entreprise, email, TVA..."
            />
          </div>

          {filteredEnterprises.length === 0 ? (
            <div className="empty-state">
              <div style={{ fontSize: '2rem' }}>🏢</div>
              <h3>Aucune entreprise trouvée</h3>
              <p>Les entreprises inscrites sur le portail apparaîtront ici avec leur profil complet.</p>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              {filteredEnterprises.map((ent) => (
                <div key={ent.id} className="moderation-row">
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.55rem', flexWrap: 'wrap' }}>
                      <strong style={{ color: 'var(--text-main)', fontSize: '1rem' }}>
                        {ent.companyName}
                      </strong>
                      <span className="badge badge-source">ID #{ent.id}</span>
                      <span className="badge badge-dimona">🏷️ {ent.sector}</span>
                      {ent.verified && <span className="badge badge-verified">✓ Vérifiée</span>}
                    </div>
                    <div
                      style={{
                        fontSize: '0.86rem',
                        color: 'var(--text-muted)',
                        marginTop: '0.35rem',
                        display: 'flex',
                        gap: '1rem',
                        flexWrap: 'wrap'
                      }}
                    >
                      <span>
                        📧 <strong>{ent.email}</strong>
                      </span>
                      <span>
                        🏛️ TVA/BCE : <strong>{ent.vatNumber}</strong>
                      </span>
                    </div>
                    <div
                      style={{
                        fontSize: '0.8rem',
                        color: 'var(--text-subtle)',
                        marginTop: '0.25rem',
                        display: 'flex',
                        gap: '1rem',
                        flexWrap: 'wrap'
                      }}
                    >
                      <span>
                        🔒 Mot de passe : <strong>Sécurisé (BCrypt)</strong>
                      </span>
                      <span>📅 Inscrite le : {ent.createdAt?.slice(0, 16).replace('T', ' ') || '—'}</span>
                    </div>
                  </div>
                  <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                    <button
                      type="button"
                      className="btn-secondary"
                      onClick={() => onOpenResetPassword('enterprise', ent)}
                    >
                      🔑 Réinitialiser MDP
                    </button>
                    <button
                      type="button"
                      className="btn-secondary"
                      style={{ color: 'var(--accent-red)', borderColor: '#fecaca' }}
                      onClick={() => void onDeleteAccount('enterprise', ent.id, ent.companyName)}
                    >
                      🗑️ Supprimer
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {subTab === 'students' && (
        <div className="tool-box-card">
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              marginBottom: '1rem',
              flexWrap: 'wrap',
              gap: '0.75rem'
            }}
          >
            <div>
              <h3 style={{ fontSize: '1.1rem', fontWeight: 700 }}>🎓 Profils Étudiants (auth-service)</h3>
              <p style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                Détails complets des comptes étudiants. Les mots de passe sont chiffrés (BCrypt) et
                réinitialisables par l'admin.
              </p>
            </div>
            <input
              type="text"
              className="custom-input no-icon admin-search-input"
              value={studentQuery}
              onChange={(e) => setStudentQuery(e.target.value)}
              placeholder="Rechercher étudiant, email, campus..."
            />
          </div>

          {filteredStudents.length === 0 ? (
            <div className="empty-state">
              <div style={{ fontSize: '2rem' }}>🎓</div>
              <h3>Aucun étudiant trouvé</h3>
              <p>Les étudiants inscrits sur la plateforme apparaîtront ici avec leur profil complet.</p>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              {filteredStudents.map((stu) => (
                <div key={stu.id} className="moderation-row">
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.55rem', flexWrap: 'wrap' }}>
                      <strong style={{ color: 'var(--text-main)', fontSize: '1rem' }}>{stu.fullName}</strong>
                      <span className="badge badge-source">ID #{stu.id}</span>
                      <span className="badge badge-dimona">⏱️ {stu.dimonaHoursLogged}h / 650h Dimona</span>
                    </div>
                    <div
                      style={{
                        fontSize: '0.86rem',
                        color: 'var(--text-muted)',
                        marginTop: '0.35rem',
                        display: 'flex',
                        gap: '1rem',
                        flexWrap: 'wrap'
                      }}
                    >
                      <span>
                        📧 <strong>{stu.email}</strong>
                      </span>
                      <span>🎓 {stu.university}</span>
                    </div>
                    <div
                      style={{
                        fontSize: '0.8rem',
                        color: 'var(--text-subtle)',
                        marginTop: '0.25rem',
                        display: 'flex',
                        gap: '1rem',
                        flexWrap: 'wrap'
                      }}
                    >
                      <span>
                        🔒 Mot de passe : <strong>Sécurisé (BCrypt)</strong>
                      </span>
                      <span>📅 Inscrit le : {stu.createdAt?.slice(0, 16).replace('T', ' ') || '—'}</span>
                    </div>
                  </div>
                  <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                    <button
                      type="button"
                      className="btn-secondary"
                      onClick={() => onOpenResetPassword('student', stu)}
                    >
                      🔑 Réinitialiser MDP
                    </button>
                    <button
                      type="button"
                      className="btn-secondary"
                      style={{ color: 'var(--accent-red)', borderColor: '#fecaca' }}
                      onClick={() => void onDeleteAccount('student', stu.id, stu.fullName)}
                    >
                      🗑️ Supprimer
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {subTab === 'applications' && (
        <div className="tool-box-card">
          {applications.length === 0 ? (
            <div className="empty-state">
              <div style={{ fontSize: '2rem' }}>📭</div>
              <h3>Aucune candidature enregistrée</h3>
              <p>Les candidatures soumises par les étudiants apparaîtront ici en temps réel depuis jobs-service.</p>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              {applications.map((app) => (
                <div key={app.id} className="moderation-row">
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', flexWrap: 'wrap' }}>
                      <strong style={{ color: 'var(--text-main)' }}>{app.candidateName}</strong>
                      <span className="badge badge-dimona">🛡️ {app.status}</span>
                    </div>
                    <div style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginTop: '0.2rem' }}>
                      {app.candidateEmail}
                      {app.cvFilename ? ` • 📄 ${app.cvFilename}` : ''}
                    </div>
                    <div style={{ fontSize: '0.8rem', color: 'var(--text-subtle)', marginTop: '0.15rem' }}>
                      Offre : <em>{app.jobTitle || app.jobId}</em>
                      {app.employer ? ` (${app.employer})` : ''}
                    </div>
                  </div>
                  <div style={{ fontSize: '0.8rem', color: 'var(--text-subtle)' }}>
                    {app.createdAt?.slice(0, 16).replace('T', ' ') || ''}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </section>
  );
}
