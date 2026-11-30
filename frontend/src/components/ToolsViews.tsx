import { useState } from 'react';
import type { JobOffer } from '../types';
import { CAMPUSES, calculateDimonaQuota, normalizeCityKey } from '../utils/domain';

export function DimonaCalculatorView({ t }: { t: Record<string, string> }) {
  const [hours, setHours] = useState<string>('120');
  const quota = calculateDimonaQuota(hours, 650);

  return (
    <section className="container tool-page">
      <div className="tool-box-card">
        <div className="tool-head">
          <div className="tool-icon">⏱️</div>
          <div>
            <h2>{t.calcTitle}</h2>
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
              <div className="progress-bar-bg">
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
              <div className="stat-panel warn" style={{ marginTop: '1.25rem', fontSize: '0.88rem' }}>
                ⚠️ <span>{t.legalLimitWarning}</span>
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

export function CommuteEstimatorView({
  t,
  jobs
}: {
  t: Record<string, string>;
  jobs: JobOffer[];
}) {
  const [selectedCampus, setSelectedCampus] = useState<string>(CAMPUSES[0].name);
  const current = CAMPUSES.find((c) => c.name === selectedCampus) ?? CAMPUSES[0];
  const approved = jobs.filter((j) => j.status === 'approved');

  return (
    <section className="container tool-page">
      <div className="tool-box-card">
        <div className="tool-head">
          <div className="tool-icon cyan">🚆</div>
          <div>
            <h2>{t.navCommute}</h2>
            <p style={{ color: 'var(--text-muted)', fontSize: '0.92rem' }}>{t.commuteSub}</p>
          </div>
        </div>

        <div style={{ maxWidth: '420px', marginBottom: '1.5rem' }}>
          <label className="form-label" htmlFor="campus-select">
            {t.yourCampus}
          </label>
          <select
            id="campus-select"
            className="custom-select no-icon"
            value={selectedCampus}
            onChange={(e) => setSelectedCampus(e.target.value)}
          >
            {CAMPUSES.map((c) => (
              <option key={c.name} value={c.name}>
                {c.name}
              </option>
            ))}
          </select>
        </div>

        <h3 style={{ fontSize: '1.05rem', fontWeight: 700, marginBottom: '1rem' }}>
          <span>{t.jobsFromCampus} </span>
          <span style={{ color: 'var(--primary)' }}>{selectedCampus}</span>
        </h3>

        <div className="commute-grid">
          {approved.map((job) => {
            const isLocal = normalizeCityKey(job.city) === current.key;
            const estMinutes = isLocal ? job.commuteMinutes : job.commuteMinutes + 25;
            return (
              <div key={job.id} className="commute-card">
                <div>
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'flex-start',
                      marginBottom: '0.4rem',
                      gap: '0.75rem'
                    }}
                  >
                    <h4 style={{ fontWeight: 700, fontSize: '1rem', color: 'var(--text-main)' }}>
                      {job.title}
                    </h4>
                    <span style={{ fontSize: '0.9rem', fontWeight: 800, color: 'var(--accent-emerald)' }}>
                      €{Number(job.wage).toFixed(2)}
                      {t.perHour || '/h'}
                    </span>
                  </div>
                  <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>
                    {job.employer} ({job.city})
                  </p>
                </div>
                <div className="transit-chip">
                  <span style={{ color: 'var(--accent-cyan)', fontWeight: 600 }}>
                    🚌 {isLocal ? t.directRoute || 'Direct' : t.transferRoute || 'Correspondance'}
                  </span>
                  <strong style={{ color: 'var(--text-main)' }}>~{estMinutes} min</strong>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

export function AboutView() {
  return (
    <>
      <section className="page-hero">
        <div className="container">
          <div className="hero-badge">🇧🇪 Cadre Réglementaire &amp; Architecture Micro-Services</div>
          <h1 className="hero-title">À propos de StudentGo.be</h1>
          <p className="hero-subtitle">
            Plateforme belge connectant les étudiants de l'enseignement supérieur et les entreprises vérifiées.
          </p>
        </div>
      </section>

      <section className="container page-section">
        <div className="info-grid">
          <article className="info-card">
            <h3>⏱️ Contingent Légal Dimona 650h</h3>
            <p>
              Chaque étudiant en Belgique dispose d'un contingent annuel de <strong>650 heures</strong> à cotisation
              ONSS réduite de <strong>2,71%</strong> (contre 13,07% hors contingent).
            </p>
          </article>
          <article className="info-card">
            <h3>🛡️ Protection Anti-Fraude &amp; SHA-256</h3>
            <p>
              Inspection automatique à la frontière API : détection de mots-clés frauduleux, contrôle du salaire
              minimum légal belge (≥ 10,00 €/h) et dédoublonnage SHA-256.
            </p>
          </article>
          <article className="info-card">
            <h3>🚆 Mobilité Campus Belges</h3>
            <p>
              Estimation des temps de trajet en transports publics (SNCB, STIB, TEC, De Lijn) depuis l'ULB, VUB,
              UCLouvain, KU Leuven, UGent, UNamur et ULiège.
            </p>
          </article>
          <article className="info-card">
            <h3>🏗️ React + 2 Micro-Services Spring Boot</h3>
            <p>
              Interface React + TypeScript découplée de deux micro-services Java Spring Boot indépendants (
              <code>auth-service</code> et <code>jobs-service</code>) avec migrations Flyway et indépendance SGBD.
            </p>
          </article>
        </div>
      </section>
    </>
  );
}

export function ContactView() {
  const [submitted, setSubmitted] = useState(false);

  return (
    <>
      <section className="page-hero">
        <div className="container">
          <div className="hero-badge">✉️ Support Étudiants &amp; Entreprises</div>
          <h1 className="hero-title">Contactez l'équipe StudentGo</h1>
          <p className="hero-subtitle">
            Une question sur votre contingent Dimona 650h ou le recrutement étudiant ? Notre équipe vous répond sous
            24h.
          </p>
        </div>
      </section>

      <section className="container page-section">
        <div className="tool-grid">
          <div className="info-card">
            <h3>📍 Coordonnées Officielles</h3>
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
              <li>🏢 <strong>Siège :</strong> Boulevard du Triomphe 1, 1050 Bruxelles</li>
              <li>📧 <strong>Support Étudiants :</strong> support@studentgo.be</li>
              <li>🤝 <strong>Entreprises :</strong> entreprises@studentgo.be</li>
              <li>🔒 <strong>RGPD (DPO) :</strong> dpo@studentgo.be</li>
              <li>🏛️ <strong>BCE :</strong> BE 0842.193.582</li>
            </ul>
          </div>

          <div className="info-card">
            <h3>📨 Envoyer un Message</h3>
            {submitted ? (
              <div className="success-box" style={{ marginTop: '1rem' }}>
                <h4 style={{ color: 'var(--accent-emerald)', fontWeight: 800 }}>
                  ✓ Message envoyé avec succès !
                </h4>
                <p style={{ fontSize: '0.88rem', color: 'var(--text-muted)', marginTop: '0.25rem' }}>
                  Notre équipe vous répondra sous 24h ouvrables.
                </p>
              </div>
            ) : (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  setSubmitted(true);
                }}
                style={{ display: 'flex', flexDirection: 'column', gap: '1rem', marginTop: '1rem' }}
              >
                <div>
                  <label className="form-label" htmlFor="c-name">Nom complet *</label>
                  <input id="c-name" type="text" required className="custom-input no-icon" placeholder="Marie Janssens" />
                </div>
                <div>
                  <label className="form-label" htmlFor="c-email">Adresse e-mail *</label>
                  <input id="c-email" type="email" required className="custom-input no-icon" placeholder="marie@student.be" />
                </div>
                <div>
                  <label className="form-label" htmlFor="c-msg">Votre message *</label>
                  <textarea id="c-msg" rows={4} required className="custom-input no-icon" placeholder="Détaillez votre demande..." />
                </div>
                <button type="submit" className="btn-primary" style={{ width: '100%' }}>
                  Envoyer le message
                </button>
              </form>
            )}
          </div>
        </div>
      </section>
    </>
  );
}
