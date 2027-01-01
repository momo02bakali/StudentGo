interface CookieConsentBannerProps {
  t: Record<string, string>;
  onSelect: (choice: 'all' | 'essential') => void;
}

/** GDPR cookie notice banner persisted in browser localStorage (FR / NL / EN). */
export function CookieConsentBanner({ t, onSelect }: CookieConsentBannerProps) {
  return (
    <div className="cookie-banner" role="region" aria-label={t.cookieAria || 'Préférences de cookies'}>
      <p style={{ fontSize: '0.88rem', color: 'var(--text-muted)', marginBottom: '0.85rem' }}>
        🍪 {t.cookieMessage || 'Nous utilisons uniquement des cookies techniques essentiels au fonctionnement du site.'}
      </p>
      <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
        <button
          type="button"
          className="btn-primary"
          style={{ height: '38px' }}
          onClick={() => onSelect('all')}
        >
          {t.cookieAcceptAll || 'Tout accepter'}
        </button>
        <button type="button" className="btn-secondary" onClick={() => onSelect('essential')}>
          {t.cookieEssentialOnly || 'Essentiels uniquement'}
        </button>
      </div>
    </div>
  );
}
