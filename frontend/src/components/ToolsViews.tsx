import { useState } from 'react';
import { jobsClient } from '../api/jobsClient';
import { calculateDimonaQuota } from '../utils/domain';

/**
 * Interactive Belgian Dimona 650h quota simulator estimating remaining reduced-rate hours
 * and ONSS solidarity savings (2.71% vs 13.07% standard employee rate).
 */
export function DimonaCalculatorView({
  t,
  initialHours
}: {
  t: Record<string, string>;
  initialHours?: number | null;
}) {
  const [hours, setHours] = useState<string>(
    initialHours !== undefined && initialHours !== null ? String(initialHours) : '120'
  );
  const quota = calculateDimonaQuota(hours, 650);

  return (
    <section className="container tool-page">
      <div className="tool-box-card">
        <div className="tool-head">
          <div className="tool-icon" aria-hidden="true">⏱️</div>
          <div>
            <h1>{t.calcTitle}</h1>
            <p style={{ color: 'var(--text-muted)', fontSize: '0.92rem' }}>{t.calcSubtitle}</p>
          </div>
        </div>

        <div className="tool-grid">
          <div>
            <label className="form-label" htmlFor="dimona-hours">
              {t.loggedHours}
            </label>
            <input
              id="dimona-hours"
              type="number"
              min={0}
              max={1000}
              className="custom-input no-icon"
              value={hours}
              onChange={(e) => setHours(e.target.value)}
            />

            <div style={{ marginTop: '1.5rem' }}>
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'flex-end',
                  marginBottom: '0.4rem',
                  fontWeight: 700,
                  color: quota.percentageUsed > 90 ? 'var(--accent-red)' : 'var(--accent-emerald)'
                }}
              >
                <span>
                  {quota.loggedHours}h / 650h ({quota.percentageUsed}%)
                </span>
              </div>
              <div
                className="progress-bar-bg"
                role="progressbar"
                aria-label={t.calcTitle}
                aria-valuemin={0}
                aria-valuemax={650}
                aria-valuenow={quota.loggedHours}
              >
                <div
                  className="progress-bar-fill"
                  style={{
                    width: `${quota.percentageUsed}%`,
                    background:
                      quota.percentageUsed > 90
                        ? 'linear-gradient(90deg, #f59e0b, #ef4444)'
                        : 'linear-gradient(90deg, #10b981, #2563eb)'
                  }}
                />
              </div>
            </div>

            {quota.isExceeded && (
              <div className="stat-panel warn" role="alert" style={{ marginTop: '1.25rem', fontSize: '0.88rem' }}>
                <span aria-hidden="true">⚠️</span> <span>{t.legalLimitWarning}</span>
              </div>
            )}
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            <div className="stat-panel">
              <div className="kpi-label">{t.remainingHours}</div>
              <div className="stat-number">{quota.remainingHours} h</div>
            </div>
            <div className="stat-panel success">
              <div className="kpi-label" style={{ color: 'inherit' }}>
                {t.onssSavingsEst}
              </div>
              <div className="stat-number">~€{quota.estimatedTaxSavings}</div>
              <div style={{ fontSize: '0.82rem' }}>{t.comparedStandardContract}</div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

/** Informational overview of Belgian Dimona regulations and StudentGo's architecture. */
export function AboutView({ t }: { t: Record<string, string> }) {
  return (
    <>
      <section className="page-hero">
        <div className="container">
          <div className="hero-badge">
            🇧🇪 {t.aboutBadge || 'Cadre Réglementaire & Architecture Micro-Services'}
          </div>
          <h1 className="hero-title">{t.aboutTitle || 'À propos de StudentGo.be'}</h1>
          <p className="hero-subtitle">
            {t.aboutSubtitle ||
              "Plateforme belge connectant les étudiants de l'enseignement supérieur et les entreprises vérifiées."}
          </p>
        </div>
      </section>

      <section className="container page-section">
        <div className="info-grid">
          <article className="info-card">
            <h3>⏱️ {t.aboutCard1Title || 'Contingent Légal Dimona 650h'}</h3>
            <p>
              {t.aboutCard1Desc ||
                "Chaque étudiant en Belgique dispose d'un contingent annuel de 650 heures à cotisation ONSS réduite de 2,71 % (contre 13,07 % hors contingent)."}
            </p>
          </article>
          <article className="info-card">
            <h3>🛡️ {t.aboutCard2Title || 'Protection Anti-Fraude & SHA-256'}</h3>
            <p>
              {t.aboutCard2Desc ||
                'Inspection automatique à la frontière API : détection de mots-clés frauduleux, contrôle du salaire minimum légal belge (≥ 10,00 €/h) et dédoublonnage SHA-256.'}
            </p>
          </article>
          <article className="info-card">
            <h3>🏢 {t.aboutCard3Title || 'Portail Entreprise & Vérification BCE/TVA'}</h3>
            <p>
              {t.aboutCard3Desc ||
                'Comptes étudiants et entreprises isolés en base SQL, validation du numéro TVA/BCE belge (10 chiffres) et modération complète avant publication des offres.'}
            </p>
          </article>
          <article className="info-card">
            <h3>🏗️ {t.aboutCard4Title || 'React + 2 Micro-Services Spring Boot'}</h3>
            <p>
              {t.aboutCard4Desc ||
                'Interface React + TypeScript découplée de deux micro-services Java Spring Boot indépendants (auth-service et jobs-service) avec migrations Flyway et indépendance SGBD.'}
            </p>
          </article>
        </div>
      </section>
    </>
  );
}

/** Public Contact page backed by `POST /api/jobs/contact` and persisted in SQL (`contact_messages`). */
export function ContactView({ t }: { t: Record<string, string> }) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      await jobsClient.sendContactMessage({
        name: name.trim(),
        email: email.trim(),
        message: message.trim()
      });
      setName('');
      setEmail('');
      setMessage('');
      setSubmitted(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : t.contactErrorDefault || "Impossible d'envoyer le message.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      <section className="page-hero">
        <div className="container">
          <div className="hero-badge">✉️ {t.contactBadge || 'Support Étudiants & Entreprises'}</div>
          <h1 className="hero-title">{t.contactTitle || "Contactez l'équipe StudentGo"}</h1>
          <p className="hero-subtitle">
            {t.contactSubtitle ||
              'Une question sur votre contingent Dimona 650h ou le recrutement étudiant ? Notre équipe vous répond sous 24h.'}
          </p>
        </div>
      </section>

      <section className="container page-section">
        <div className="tool-grid">
          <div className="info-card">
            <h3>📍 {t.contactDetailsTitle || 'Coordonnées Officielles'}</h3>
            <ul
              style={{
                listStyle: 'none',
                display: 'flex',
                flexDirection: 'column',
                gap: '0.85rem',
                marginTop: '1rem',
                fontSize: '0.92rem'
              }}
            >
              <li>
                🏢 <strong>{t.contactHqLabel || 'Siège :'}</strong> Boulevard du Triomphe 1, 1050 Bruxelles
              </li>
              <li>
                📧 <strong>{t.contactStudentSupportLabel || 'Support Étudiants :'}</strong> support@studentgo.be
              </li>
              <li>
                🤝 <strong>{t.contactEnterprisesLabel || 'Entreprises :'}</strong> entreprises@studentgo.be
              </li>
              <li>
                🔒 <strong>RGPD (DPO) :</strong> dpo@studentgo.be
              </li>
              <li>
                🏛️ <strong>BCE :</strong> BE 0842.193.582
              </li>
            </ul>
          </div>

          <div className="info-card">
            <h3>📨 {t.contactFormTitle || 'Envoyer un Message'}</h3>
            {submitted ? (
              <div className="success-box" style={{ marginTop: '1rem' }}>
                <h4 style={{ color: 'var(--accent-emerald)', fontWeight: 800 }}>
                  ✓ {t.contactSuccessTitle || 'Message envoyé avec succès !'}
                </h4>
                <p
                  style={{
                    fontSize: '0.88rem',
                    color: 'var(--text-muted)',
                    marginTop: '0.25rem',
                    marginBottom: '0.85rem'
                  }}
                >
                  {t.contactSuccessDesc ||
                    'Votre message a été enregistré dans notre base de données. Notre équipe vous répondra sous 24h ouvrables.'}
                </p>
                <button type="button" className="btn-secondary" onClick={() => setSubmitted(false)}>
                  {t.contactSendAnother || 'Envoyer un autre message'}
                </button>
              </div>
            ) : (
              <form
                onSubmit={handleSubmit}
                style={{ display: 'flex', flexDirection: 'column', gap: '1rem', marginTop: '1rem' }}
              >
                <div>
                  <label className="form-label" htmlFor="c-name">
                    {t.fullName || 'Nom complet'} *
                  </label>
                  <input
                    id="c-name"
                    name="name"
                    type="text"
                    autoComplete="name"
                    required
                    minLength={2}
                    className="custom-input no-icon"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Marie Janssens"
                  />
                </div>
                <div>
                  <label className="form-label" htmlFor="c-email">
                    {t.contactEmailLabel || 'Adresse e-mail'} *
                  </label>
                  <input
                    id="c-email"
                    name="email"
                    type="email"
                    autoComplete="email"
                    required
                    className="custom-input no-icon"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="marie@student.be"
                  />
                </div>
                <div>
                  <label className="form-label" htmlFor="c-msg">
                    {t.contactMessageLabel || 'Votre message'} *
                  </label>
                  <textarea
                    id="c-msg"
                    name="message"
                    rows={4}
                    required
                    minLength={5}
                    className="custom-input no-icon"
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder={t.contactMessagePlaceholder || 'Détaillez votre demande...'}
                  />
                </div>
                {error && <div style={{ color: 'var(--accent-red)', fontSize: '0.86rem' }}>{error}</div>}
                <button type="submit" disabled={submitting} className="btn-primary" style={{ width: '100%' }}>
                  {submitting ? t.contactSending || 'Envoi en cours...' : t.contactSendBtn || 'Envoyer le message'}
                </button>
              </form>
            )}
          </div>
        </div>
      </section>
    </>
  );
}
