import { useState } from 'react';
import { authClient } from '../../api/authClient';
import type { PortalMode, UserSession } from '../../types';
import { BELGIAN_UNIVERSITY_CITIES, CAMPUSES, SECTORS } from '../../utils/domain';
import { ModalDialog } from './ModalDialog';

export function AccountAuthModal({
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
  const [birthDate, setBirthDate] = useState('');
  const [university, setUniversity] = useState(CAMPUSES[0].name);
  const [companyName, setCompanyName] = useState('');
  const [vatNumber, setVatNumber] = useState('');
  const [sector, setSector] = useState('Horeca');
  const [contactName, setContactName] = useState('');
  const [phone, setPhone] = useState('');
  const [city, setCity] = useState('Brussels');
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const idClean = identifier.trim();

    if (!isSignUp && !idClean.includes('@')) {
      setLoading(true);
      try {
        const admin = await authClient.adminLogin(idClean, password);
        onAdminAuthenticated(admin);
        onClose();
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Identifiant ou mot de passe administrateur erroné.');
      } finally {
        setLoading(false);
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
              sector,
              contactName: contactName.trim(),
              phone: phone.trim(),
              city
            })
          : await authClient.loginEnterprise(idClean, password);
      } else {
        user = isSignUp
          ? await authClient.registerStudent({
              name: name.trim(),
              email: idClean,
              password,
              university,
              birthDate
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
    <ModalDialog
      maxWidth="520px"
      ariaLabel={isSignUp ? t.createAccount : `${t.loginTo} ${t.brandName}`}
      onClose={onClose}
    >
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
            <div className="form-row-2">
              <div>
                <label className="form-label" htmlFor="auth-name">{t.fullName} *</label>
                <input
                  id="auth-name"
                  name="name"
                  type="text"
                  autoComplete="name"
                  required
                  minLength={2}
                  className="custom-input no-icon"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Alexandre Mercier"
                />
              </div>
              <div>
                <label className="form-label" htmlFor="auth-birthdate">Date de naissance *</label>
                <input
                  id="auth-birthdate"
                  name="birthDate"
                  type="date"
                  autoComplete="bday"
                  required
                  className="custom-input no-icon"
                  value={birthDate}
                  onChange={(e) => setBirthDate(e.target.value)}
                />
              </div>
            </div>
            <div>
              <label className="form-label" htmlFor="auth-university">{t.universityCampus}</label>
              <select
                id="auth-university"
                name="university"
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
            <div className="form-row-2">
              <div>
                <label className="form-label" htmlFor="auth-company">{t.companyName} *</label>
                <input
                  id="auth-company"
                  name="companyName"
                  type="text"
                  autoComplete="organization"
                  required
                  minLength={2}
                  className="custom-input no-icon"
                  value={companyName}
                  onChange={(e) => setCompanyName(e.target.value)}
                  placeholder="Fnac Belgium SA"
                />
              </div>
              <div>
                <label className="form-label" htmlFor="auth-contact-name">Contact RH / Responsable *</label>
                <input
                  id="auth-contact-name"
                  name="contactName"
                  type="text"
                  autoComplete="name"
                  required
                  minLength={2}
                  className="custom-input no-icon"
                  value={contactName}
                  onChange={(e) => setContactName(e.target.value)}
                  placeholder="Sophie Laurent"
                />
              </div>
            </div>
            <div className="form-row-2">
              <div>
                <label className="form-label" htmlFor="auth-vat">{t.vatNumber} *</label>
                <input
                  id="auth-vat"
                  name="vatNumber"
                  type="text"
                  required
                  className="custom-input no-icon"
                  value={vatNumber}
                  onChange={(e) => setVatNumber(e.target.value)}
                  placeholder="BE 0123.456.789"
                />
              </div>
              <div>
                <label className="form-label" htmlFor="auth-phone">Téléphone *</label>
                <input
                  id="auth-phone"
                  name="phone"
                  type="tel"
                  autoComplete="tel"
                  required
                  className="custom-input no-icon"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+32 2 123 45 67"
                />
              </div>
            </div>
            <div className="form-row-2">
              <div>
                <label className="form-label" htmlFor="auth-city">Ville (Belgique)</label>
                <select
                  id="auth-city"
                  name="city"
                  className="custom-select no-icon"
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                >
                  {BELGIAN_UNIVERSITY_CITIES.map((c) => (
                    <option key={c.value} value={c.value}>
                      {c.label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="form-label" htmlFor="auth-sector">Secteur</label>
                <select
                  id="auth-sector"
                  name="sector"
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
          <label className="form-label" htmlFor="auth-identifier">{role === 'student' ? t.studentEmail : t.proEmail} *</label>
          <input
            id="auth-identifier"
            name="email"
            type="text"
            autoComplete="username"
            required
            className="custom-input no-icon"
            value={identifier}
            onChange={(e) => setIdentifier(e.target.value)}
            placeholder={role === 'student' ? 'votre.email@student.be' : 'contact@entreprise.be'}
          />
        </div>

        <div>
          <label className="form-label" htmlFor="auth-password">{t.password} *</label>
          <input
            id="auth-password"
            name="password"
            type="password"
            autoComplete={isSignUp ? 'new-password' : 'current-password'}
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
    </ModalDialog>
  );
}
