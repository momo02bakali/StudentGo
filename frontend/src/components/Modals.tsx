import { useState } from 'react';
import type {
  AccountType,
  EnterpriseAdminProfile,
  JobOffer,
  JobWritePayload,
  Language,
  PortalMode,
  StudentAdminProfile,
  UserSession
} from '../types';
import { CAMPUSES, CONTRACT_TYPES, SECTORS } from '../utils/domain';
import { authClient } from '../api/authClient';
import { jobsClient } from '../api/jobsClient';

function OverlayShell({
  maxWidth = '600px',
  onClose,
  children
}: {
  maxWidth?: string;
  onClose: () => void;
  children: React.ReactNode;
}) {
  return (
    <div
      className="modal-overlay"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="modal-content" style={{ maxWidth }}>
        <button type="button" className="modal-close-btn" onClick={onClose} aria-label="Fermer">
          ✕
        </button>
        {children}
      </div>
    </div>
  );
}

export function JobDetailModal({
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
    <OverlayShell onClose={onClose}>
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
                <label className="form-label">{t.fullName}</label>
                <input
                  type="text"
                  required
                  minLength={2}
                  className="custom-input no-icon"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Jean Dupont"
                />
              </div>
              <div>
                <label className="form-label">{t.studentEmail}</label>
                <input
                  type="email"
                  required
                  className="custom-input no-icon"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="j.dupont@student.ulb.be"
                />
              </div>
            </div>
            <div>
              <label className="form-label">{t.uploadCv}</label>
              <input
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
    </OverlayShell>
  );
}

export function AlertModal({
  t,
  selectedCity,
  selectedSector,
  onClose
}: {
  t: Record<string, string>;
  selectedCity: string;
  selectedSector: string;
  onClose: () => void;
}) {
  const [email, setEmail] = useState('');
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      await jobsClient.subscribeAlert(email.trim(), { city: selectedCity, sector: selectedSector });
      setDone(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erreur lors de l'abonnement.");
    }
  };

  return (
    <OverlayShell maxWidth="480px" onClose={onClose}>
      <div style={{ textAlign: 'center', marginBottom: '1.25rem' }}>
        <div className="icon-bubble">🔔</div>
        <h2 style={{ fontSize: '1.45rem', fontWeight: 800 }}>{t.createAlert}</h2>
        <p style={{ fontSize: '0.9rem', color: 'var(--text-muted)' }}>
          Recevez les nouveaux jobs étudiants correspondant à votre campus.
        </p>
      </div>

      {done ? (
        <div className="success-box">
          <h4 style={{ fontWeight: 800, color: 'var(--accent-emerald)' }}>✓ Abonnement Confirmé !</h4>
          <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginTop: '0.25rem' }}>
            Les alertes seront envoyées à <strong>{email}</strong>.
          </p>
        </div>
      ) : (
        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          <div>
            <label className="form-label">Votre Adresse E-mail :</label>
            <input
              type="email"
              required
              className="custom-input no-icon"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder={t.emailPlaceholder}
            />
          </div>
          {error && <div style={{ color: 'var(--accent-red)', fontSize: '0.85rem' }}>{error}</div>}
          <button type="submit" className="btn-primary" style={{ width: '100%' }}>
            {t.subscribe}
          </button>
        </form>
      )}
    </OverlayShell>
  );
}

export function AuthModal({
  t,
  initialMode,
  onAuthenticated,
  onAdminAuthenticated,
  onClose
}: {
  t: Record<string, string>;
  initialMode: PortalMode;
  onAuthenticated: (user: UserSession, mode: PortalMode) => void;
  onAdminAuthenticated: (admin: { username: string; name: string }) => void;
  onClose: () => void;
}) {
  const [role, setRole] = useState<PortalMode>(initialMode);
  const [isSignUp, setIsSignUp] = useState(false);
  const [name, setName] = useState('');
  const [university, setUniversity] = useState(CAMPUSES[0].name);
  const [companyName, setCompanyName] = useState('');
  const [vatNumber, setVatNumber] = useState('');
  const [sector, setSector] = useState('Horeca');
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const idClean = identifier.trim();

    if (!isSignUp && !idClean.includes('@')) {
      try {
        const admin = await authClient.adminLogin(idClean, password);
        onAdminAuthenticated(admin);
        onClose();
      } catch {
        setError('Identifiant ou mot de passe administrateur erroné.');
      }
      return;
    }

    setLoading(true);
    try {
      let user: UserSession;
      if (role === 'enterprise') {
        user = isSignUp
          ? await authClient.registerEnterprise({
              companyName: companyName.trim(),
              email: idClean,
              password,
              vatNumber: vatNumber.trim(),
              sector
            })
          : await authClient.loginEnterprise(idClean, password);
      } else {
        user = isSignUp
          ? await authClient.registerStudent({
              name: name.trim(),
              email: idClean,
              password,
              university
            })
          : await authClient.loginStudent(idClean, password);
      }
      onAuthenticated(user, role);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur lors de la vérification du compte.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <OverlayShell maxWidth="520px" onClose={onClose}>
      <div style={{ textAlign: 'center', marginBottom: '1.25rem' }}>
        <h2 style={{ fontSize: '1.5rem', fontWeight: 800 }}>
          {isSignUp ? t.createAccount : `${t.loginTo} ${t.brandName}`}
        </h2>
        <p style={{ fontSize: '0.88rem', color: 'var(--text-muted)' }}>{t.authSubtitle}</p>
      </div>

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: '1fr 1fr',
          gap: '0.5rem',
          background: 'var(--bg-subtle)',
          padding: '4px',
          borderRadius: 'var(--radius-md)',
          marginBottom: '1.25rem',
          border: '1px solid var(--border-color)'
        }}
      >
        <button
          type="button"
          className={`lang-btn ${role === 'student' ? 'active' : ''}`}
          style={{ justifyContent: 'center' }}
          onClick={() => setRole('student')}
        >
          🎓 {t.studentAccount}
        </button>
        <button
          type="button"
          className={`lang-btn ${role === 'enterprise' ? 'active' : ''}`}
          style={{ justifyContent: 'center' }}
          onClick={() => setRole('enterprise')}
        >
          🏢 {t.enterpriseAccount}
        </button>
      </div>

      <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '0.95rem' }}>
        {isSignUp && role === 'student' && (
          <>
            <div>
              <label className="form-label">{t.fullName} *</label>
              <input
                type="text"
                required
                minLength={2}
                className="custom-input no-icon"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Alexandre Mercier"
              />
            </div>
            <div>
              <label className="form-label">{t.universityCampus}</label>
              <select
                className="custom-select no-icon"
                value={university}
                onChange={(e) => setUniversity(e.target.value)}
              >
                {CAMPUSES.map((c) => (
                  <option key={c.name} value={c.name}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
          </>
        )}

        {isSignUp && role === 'enterprise' && (
          <>
            <div>
              <label className="form-label">{t.companyName} *</label>
              <input
                type="text"
                required
                minLength={2}
                className="custom-input no-icon"
                value={companyName}
                onChange={(e) => setCompanyName(e.target.value)}
                placeholder="Fnac Belgium SA"
              />
            </div>
            <div className="form-row-2">
              <div>
                <label className="form-label">{t.vatNumber} *</label>
                <input
                  type="text"
                  required
                  className="custom-input no-icon"
                  value={vatNumber}
                  onChange={(e) => setVatNumber(e.target.value)}
                  placeholder="BE 0123.456.789"
                />
              </div>
              <div>
                <label className="form-label">Secteur</label>
                <select
                  className="custom-select no-icon"
                  value={sector}
                  onChange={(e) => setSector(e.target.value)}
                >
                  {SECTORS.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </>
        )}

        <div>
          <label className="form-label">{role === 'student' ? t.studentEmail : t.proEmail} *</label>
          <input
            type="text"
            required
            className="custom-input no-icon"
            value={identifier}
            onChange={(e) => setIdentifier(e.target.value)}
            placeholder={role === 'student' ? 'votre.email@student.be' : 'contact@entreprise.be'}
          />
        </div>

        <div>
          <label className="form-label">{t.password} *</label>
          <input
            type="password"
            required
            className="custom-input no-icon"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="••••••••••••"
          />
        </div>

        {error && <div style={{ color: 'var(--accent-red)', fontSize: '0.85rem' }}>{error}</div>}

        <button type="submit" disabled={loading} className="btn-primary" style={{ width: '100%' }}>
          {isSignUp ? t.createAccount : t.login}
        </button>
      </form>

      <div
        style={{
          textAlign: 'center',
          marginTop: '1.15rem',
          borderTop: '1px solid var(--border-color)',
          paddingTop: '0.95rem',
          fontSize: '0.85rem',
          color: 'var(--text-subtle)'
        }}
      >
        <span>{isSignUp ? t.alreadyHaveAccount : t.noAccountYet}</span>
        <button
          type="button"
          onClick={() => {
            setIsSignUp((prev) => !prev);
            setError(null);
          }}
          style={{
            background: 'none',
            border: 'none',
            color: 'var(--primary)',
            fontWeight: 700,
            cursor: 'pointer',
            textDecoration: 'underline',
            marginLeft: '0.35rem'
          }}
        >
          {isSignUp ? t.login : t.signUpFree}
        </button>
      </div>
    </OverlayShell>
  );
}

export function AdminLoginModal({
  onAdminAuthenticated,
  onClose
}: {
  onAdminAuthenticated: (admin: { username: string; name: string }) => void;
  onClose: () => void;
}) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const admin = await authClient.adminLogin(username.trim(), password);
      onAdminAuthenticated(admin);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Identifiant ou mot de passe erroné.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <OverlayShell maxWidth="440px" onClose={onClose}>
      <div style={{ textAlign: 'center', marginBottom: '1.5rem' }}>
        <div
          className="icon-bubble"
          style={{ background: '#fef3c7', borderColor: '#fde68a', color: '#d97706' }}
        >
          🛡️
        </div>
        <h3 style={{ fontSize: '1.35rem', fontWeight: 800 }}>Console d'Administration</h3>
        <p style={{ fontSize: '0.84rem', color: 'var(--text-muted)', marginTop: '0.25rem' }}>
          Portail sécurisé réservé aux administrateurs de StudentGo.be
        </p>
      </div>

      <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
        <div>
          <label className="form-label">Nom d'utilisateur</label>
          <input
            type="text"
            required
            autoFocus
            className="admin-input"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            placeholder="Nom d'utilisateur"
          />
        </div>
        <div>
          <label className="form-label">Mot de passe</label>
          <input
            type="password"
            required
            className="admin-input"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="••••••••••••"
          />
        </div>
        {error && <div style={{ color: 'var(--accent-red)', fontSize: '0.82rem' }}>{error}</div>}
        <button
          type="submit"
          disabled={loading}
          className="action-pill action-pill-cta"
          style={{ width: '100%', height: '44px', justifyContent: 'center' }}
        >
          {loading ? 'Vérification...' : '⌨️ Valider & Déverrouiller'}
        </button>
      </form>
    </OverlayShell>
  );
}

export function AdminJobModal({
  existingJob,
  onSave,
  onClose
}: {
  existingJob: JobOffer | null;
  onSave: (id: string | null, payload: JobWritePayload) => Promise<void>;
  onClose: () => void;
}) {
  const isEdit = Boolean(existingJob);
  const [title, setTitle] = useState(existingJob?.title ?? '');
  const [employer, setEmployer] = useState(existingJob?.employer ?? '');
  const [city, setCity] = useState(existingJob?.city ?? 'Brussels');
  const [sector, setSector] = useState(existingJob?.sector ?? 'Horeca');
  const [contractType, setContractType] = useState(existingJob?.contractType ?? 'Dimona 650h');
  const [wage, setWage] = useState(String(existingJob?.wage ?? 14.5));
  const [commuteMinutes, setCommuteMinutes] = useState(String(existingJob?.commuteMinutes ?? 15));
  const [bilingual, setBilingual] = useState(Boolean(existingJob?.bilingual ?? true));
  const [description, setDescription] = useState(existingJob?.description ?? '');
  const [requirements, setRequirements] = useState(
    (existingJob?.requirements ?? ['Statut étudiant en règle', 'Ponctualité']).join(', ')
  );
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSaving(true);
    try {
      const wageVal = parseFloat(wage.replace(',', '.')) || 14.0;
      const reqList = requirements
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);

      await onSave(existingJob?.id ?? null, {
        title: title.trim(),
        employer: employer.trim(),
        city: city.trim(),
        sector,
        contractType,
        wage: wageVal,
        commuteMinutes: parseInt(commuteMinutes, 10) || 15,
        bilingual,
        description: description.trim(),
        requirements: reqList,
        verified: true,
        status: 'approved'
      });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur lors de la sauvegarde.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <OverlayShell maxWidth="640px" onClose={onClose}>
      <div
        style={{
          marginBottom: '1.25rem',
          borderBottom: '1px solid var(--border-color)',
          paddingBottom: '0.85rem'
        }}
      >
        <h3 style={{ fontSize: '1.25rem', fontWeight: 800 }}>
          {isEdit ? "✏️ Éditeur Maître — Offre d'Emploi" : "➕ Créer une Nouvelle Offre d'Emploi"}
        </h3>
        <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
          {isEdit && existingJob ? `Identifiant : ${existingJob.id}` : 'Publication directe via jobs-service'}
        </span>
      </div>

      <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
        <div>
          <label className="form-label">Intitulé du Poste</label>
          <input
            type="text"
            required
            minLength={3}
            className="admin-input"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />
        </div>

        <div className="form-row-2">
          <div>
            <label className="form-label">Employeur / Entreprise</label>
            <input
              type="text"
              required
              className="admin-input"
              value={employer}
              onChange={(e) => setEmployer(e.target.value)}
            />
          </div>
          <div>
            <label className="form-label">Ville / Commune (Belgique)</label>
            <input
              type="text"
              required
              className="admin-input"
              value={city}
              onChange={(e) => setCity(e.target.value)}
            />
          </div>
        </div>

        <div className="form-row-3">
          <div>
            <label className="form-label">Salaire Brut (€/h)</label>
            <input
              type="text"
              required
              className="admin-input"
              value={wage}
              onChange={(e) => setWage(e.target.value)}
            />
          </div>
          <div>
            <label className="form-label">Trajet (min)</label>
            <input
              type="number"
              min={1}
              max={180}
              className="admin-input"
              value={commuteMinutes}
              onChange={(e) => setCommuteMinutes(e.target.value)}
            />
          </div>
          <div>
            <label className="form-label">Secteur</label>
            <select className="admin-input" value={sector} onChange={(e) => setSector(e.target.value)}>
              {SECTORS.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label className="form-label">Contrat</label>
          <select
            className="admin-input"
            value={contractType}
            onChange={(e) => setContractType(e.target.value)}
          >
            {CONTRACT_TYPES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="form-label">Description Complète</label>
          <textarea
            rows={3}
            required
            minLength={5}
            className="admin-input"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />
        </div>

        <div>
          <label className="form-label">Prérequis (séparés par des virgules)</label>
          <input
            type="text"
            className="admin-input"
            value={requirements}
            onChange={(e) => setRequirements(e.target.value)}
          />
        </div>

        <label className="checkbox-label">
          <input
            type="checkbox"
            className="checkbox-input"
            checked={bilingual}
            onChange={(e) => setBilingual(e.target.checked)}
          />
          <span>Bilingue FR/NL requis</span>
        </label>

        {error && <div style={{ color: 'var(--accent-red)', fontSize: '0.84rem' }}>{error}</div>}

        <div
          style={{
            display: 'flex',
            justifyContent: 'flex-end',
            gap: '0.65rem',
            borderTop: '1px solid var(--border-color)',
            paddingTop: '1rem'
          }}
        >
          <button type="button" className="btn-secondary" onClick={onClose}>
            Annuler
          </button>
          <button type="submit" disabled={saving} className="btn-primary">
            {isEdit ? '💾 Enregistrer Modifications' : '➕ Publier Immédiatement'}
          </button>
        </div>
      </form>
    </OverlayShell>
  );
}

export function AdminResetPasswordModal({
  accountType,
  account,
  onClose
}: {
  accountType: AccountType;
  account: EnterpriseAdminProfile | StudentAdminProfile;
  onClose: () => void;
}) {
  const [newPassword, setNewPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const label =
    accountType === 'enterprise'
      ? (account as EnterpriseAdminProfile).companyName
      : (account as StudentAdminProfile).fullName;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSaving(true);
    try {
      await authClient.resetAccountPassword(accountType, account.id, newPassword);
      onClose();
      window.alert(`Mot de passe mis à jour avec succès (BCrypt) pour ${account.email}.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur lors de la mise à jour du mot de passe.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <OverlayShell maxWidth="440px" onClose={onClose}>
      <div style={{ textAlign: 'center', marginBottom: '1.25rem' }}>
        <div className="icon-bubble">🔑</div>
        <h3 style={{ fontSize: '1.25rem', fontWeight: 800 }}>Réinitialiser le mot de passe</h3>
        <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginTop: '0.25rem' }}>
          {label} ({account.email})
        </p>
      </div>

      <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
        <div>
          <label className="form-label">Nouveau mot de passe (min. 4 caractères)</label>
          <input
            type="password"
            required
            minLength={4}
            autoFocus
            className="admin-input"
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            placeholder="Nouveau mot de passe"
          />
        </div>
        {error && <div style={{ color: 'var(--accent-red)', fontSize: '0.84rem' }}>{error}</div>}
        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.65rem' }}>
          <button type="button" className="btn-secondary" onClick={onClose}>
            Annuler
          </button>
          <button type="submit" disabled={saving} className="btn-primary">
            💾 Enregistrer (BCrypt)
          </button>
        </div>
      </form>
    </OverlayShell>
  );
}

export function LegalModal({
  initialTab,
  onClose
}: {
  initialTab: 'mentions' | 'rgpd' | 'cgu';
  onClose: () => void;
}) {
  const [tab, setTab] = useState<'mentions' | 'rgpd' | 'cgu'>(initialTab);

  return (
    <OverlayShell maxWidth="720px" onClose={onClose}>
      <h2 style={{ fontSize: '1.45rem', fontWeight: 800, marginBottom: '1rem' }}>
        Informations Légales &amp; RGPD
      </h2>
      <div
        style={{
          display: 'flex',
          gap: '0.5rem',
          marginBottom: '1.25rem',
          borderBottom: '1px solid var(--border-color)',
          paddingBottom: '0.5rem',
          flexWrap: 'wrap'
        }}
      >
        <button
          type="button"
          className={`capsule-item ${tab === 'mentions' ? 'active' : ''}`}
          onClick={() => setTab('mentions')}
        >
          Mentions Légales
        </button>
        <button
          type="button"
          className={`capsule-item ${tab === 'rgpd' ? 'active' : ''}`}
          onClick={() => setTab('rgpd')}
        >
          Politique RGPD
        </button>
        <button
          type="button"
          className={`capsule-item ${tab === 'cgu' ? 'active' : ''}`}
          onClick={() => setTab('cgu')}
        >
          CGU &amp; Dimona 650h
        </button>
      </div>

      <div style={{ color: 'var(--text-muted)', fontSize: '0.92rem', lineHeight: 1.65 }}>
        {tab === 'rgpd' && (
          <>
            <h3 style={{ color: 'var(--text-main)', marginBottom: '0.5rem' }}>
              1. Conformité RGPD (UE 2016/679) &amp; APD Belgique
            </h3>
            <p style={{ marginBottom: '1rem' }}>
              Les mots de passe sont chiffrés via BCrypt et les jetons administrateur sont hachés via SHA-256.
              Vos données ne sont jamais revendues.
            </p>
            <h3 style={{ color: 'var(--text-main)', marginBottom: '0.5rem' }}>2. Conservation &amp; Droits</h3>
            <p>Droit d'accès, de rectification et d'effacement sur simple demande à dpo@studentgo.be.</p>
          </>
        )}
        {tab === 'cgu' && (
          <>
            <h3 style={{ color: 'var(--text-main)', marginBottom: '0.5rem' }}>
              1. Contingent Légal Dimona 650 Heures
            </h3>
            <p style={{ marginBottom: '1rem' }}>
              Les offres publiées respectent la réglementation du SPF Emploi et de l'ONSS relative au contingent
              annuel de 650 heures à cotisation réduite (2,71%).
            </p>
            <h3 style={{ color: 'var(--text-main)', marginBottom: '0.5rem' }}>2. Salaire Minimum</h3>
            <p>Le barème minimum légal belge (≥ 10,00 €/h) est contrôlé côté client et côté serveur.</p>
          </>
        )}
        {tab === 'mentions' && (
          <>
            <h3 style={{ color: 'var(--text-main)', marginBottom: '0.5rem' }}>1. Projet Académique (Fins d'Études)</h3>
            <p style={{ marginBottom: '0.75rem' }}>
              <strong>StudentGo.be</strong> est un prototype pédagogique développé dans le cadre du cours{' '}
              <em>Projet d'intégration de développement</em> (EAFC Namur-Cadets). Toutes les offres, sociétés et
              données présentées sont fictives et publiées uniquement à titre de démonstration technique.
            </p>
            <h3 style={{ color: 'var(--text-main)', marginBottom: '0.5rem' }}>2. Architecture</h3>
            <p>
              Interface React + TypeScript connectée à deux micro-services Java Spring Boot (Flyway + SQL)
              déployés en conteneurs Docker versionnés.
            </p>
          </>
        )}
      </div>
    </OverlayShell>
  );
}

const DISCLAIMER_COPY: Record<
  Language,
  { badge: string; title: string; body: string; note: string; cta: string }
> = {
  FR: {
    badge: 'PROJET ÉTUDIANT • DÉMONSTRATION ACADÉMIQUE',
    title: 'Site de démonstration à vocation pédagogique',
    body: "Cette plateforme est une version d'essai réalisée exclusivement dans le cadre d'un projet d'études (Projet d'intégration de développement — EAFC Namur-Cadets).",
    note: "Aucune offre d'emploi, entreprise, candidature ou information affichée sur ce site n'est réelle.",
    cta: "J'ai compris — Accéder au site"
  },
  NL: {
    badge: 'STUDENTENPROJECT • ACADEMISCHE DEMO',
    title: 'Demonstratiewebsite voor studiedoeleinden',
    body: 'Dit platform is een proefversie die uitsluitend werd ontwikkeld in het kader van een studieproject (Integratieproject — EAFC Namur-Cadets).',
    note: 'Geen enkele vacature, onderneming, sollicitatie of informatie op deze website is echt.',
    cta: 'Ik begrijp het — Website openen'
  },
  EN: {
    badge: 'STUDENT PROJECT • ACADEMIC TRIAL ONLY',
    title: 'Trial website for study purposes only',
    body: 'This platform is a demonstration prototype built strictly for educational and study purposes (Software Integration Project — EAFC Namur-Cadets).',
    note: 'None of the job offers, companies, applications, or information displayed on this website are real.',
    cta: 'I understand — Enter website'
  }
};

export function StudyDisclaimerModal({
  lang,
  onChangeLang,
  onAccept
}: {
  lang: Language;
  onChangeLang: (lang: Language) => void;
  onAccept: () => void;
}) {
  const copy = DISCLAIMER_COPY[lang] ?? DISCLAIMER_COPY.FR;

  return (
    <div
      className="modal-overlay"
      role="dialog"
      aria-modal="true"
      aria-labelledby="study-disclaimer-title"
      style={{ backdropFilter: 'blur(6px)', zIndex: 1200 }}
    >
      <div className="modal-content" style={{ maxWidth: '520px', textAlign: 'center' }}>
        <div style={{ display: 'flex', justifyContent: 'center', gap: '0.35rem', marginBottom: '1rem' }}>
          {(['FR', 'NL', 'EN'] as const).map((code) => (
            <button
              key={code}
              type="button"
              className={`lang-btn ${lang === code ? 'active' : ''}`}
              onClick={() => onChangeLang(code)}
            >
              {code}
            </button>
          ))}
        </div>

        <div
          className="icon-bubble"
          style={{ background: '#eff6ff', borderColor: '#bfdbfe', color: '#1d4ed8', margin: '0 auto 0.85rem' }}
        >
          🎓
        </div>

        <div style={{ marginBottom: '0.6rem' }}>
          <span className="badge badge-dimona">{copy.badge}</span>
        </div>

        <h2 id="study-disclaimer-title" style={{ fontSize: '1.45rem', fontWeight: 800, marginBottom: '0.75rem' }}>
          {copy.title}
        </h2>

        <p style={{ fontSize: '0.93rem', color: 'var(--text-muted)', lineHeight: 1.6, marginBottom: '0.85rem' }}>
          {copy.body}
        </p>

        <div
          className="stat-panel"
          style={{
            marginBottom: '1.35rem',
            padding: '0.85rem 1rem',
            fontSize: '0.88rem',
            fontWeight: 600,
            color: 'var(--text-main)',
            background: '#fffbeb',
            borderColor: '#fde68a'
          }}
        >
          ⚠️ {copy.note}
        </div>

        <button
          type="button"
          className="btn-primary"
          style={{ width: '100%', height: '46px', fontSize: '0.96rem', justifyContent: 'center' }}
          onClick={onAccept}
        >
          {copy.cta}
        </button>
      </div>
    </div>
  );
}
