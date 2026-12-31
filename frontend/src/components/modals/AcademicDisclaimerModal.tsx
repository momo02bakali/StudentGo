import type { Language } from '../../types';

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

export function AcademicDisclaimerModal({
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
