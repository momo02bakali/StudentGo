interface CookieConsentBannerProps {
  onSelect: (choice: 'all' | 'essential') => void;
}

export function CookieConsentBanner({ onSelect }: CookieConsentBannerProps) {
  return (
    <div className="cookie-banner" role="region" aria-label="Préférences de cookies">
      <p style={{ fontSize: '0.88rem', color: 'var(--text-muted)', marginBottom: '0.85rem' }}>
        🍪 Nous utilisons uniquement des cookies techniques essentiels au fonctionnement du site.
      </p>
      <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
        <button
          type="button"
          className="btn-primary"
          style={{ height: '38px' }}
          onClick={() => onSelect('all')}
        >
          Tout accepter
        </button>
        <button type="button" className="btn-secondary" onClick={() => onSelect('essential')}>
          Essentiels uniquement
        </button>
      </div>
    </div>
  );
}
