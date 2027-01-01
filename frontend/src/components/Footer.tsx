interface FooterProps {
  t: Record<string, string>;
  onOpenLegal: (tab: 'mentions' | 'rgpd' | 'cgu') => void;
  onNavigateInfo: (tab: 'about' | 'contact') => void;
}

/** Semantic site footer exposing Belgian legal/GDPR modals and informational navigation links. */
export function Footer({ t, onOpenLegal, onNavigateInfo }: FooterProps) {
  return (
    <footer className="footer">
      <div className="container footer-content">
        <div>
          <img src="/images/logo.png" alt="StudentGo Logo" className="footer-logo-img" />
          <p
            style={{
              color: 'var(--text-subtle)',
              fontSize: '0.85rem',
              marginTop: '0.6rem',
              maxWidth: '420px'
            }}
          >
            {t.footerLegal}
          </p>
        </div>
        <div>
          <h4>{t.legalRightsBE}</h4>
          <ul className="footer-links">
            <li>
              <a
                href="#mentions"
                onClick={(e) => {
                  e.preventDefault();
                  onOpenLegal('mentions');
                }}
              >
                {t.legalMentions || 'Mentions Légales'}
              </a>
            </li>
            <li>
              <a
                href="#rgpd"
                onClick={(e) => {
                  e.preventDefault();
                  onOpenLegal('rgpd');
                }}
              >
                {t.legalPrivacy || 'Politique RGPD'}
              </a>
            </li>
            <li>
              <a
                href="#cgu"
                onClick={(e) => {
                  e.preventDefault();
                  onOpenLegal('cgu');
                }}
              >
                {t.legalTerms || 'CGU & Dimona 650h'}
              </a>
            </li>
          </ul>
        </div>
        <div>
          <h4>StudentGo</h4>
          <ul className="footer-links">
            <li>
              <a
                href="#about"
                onClick={(e) => {
                  e.preventDefault();
                  onNavigateInfo('about');
                }}
              >
                {t.navAbout || 'À propos'}
              </a>
            </li>
            <li>
              <a
                href="#contact"
                onClick={(e) => {
                  e.preventDefault();
                  onNavigateInfo('contact');
                }}
              >
                {t.navContact || 'Contact'}
              </a>
            </li>
          </ul>
        </div>
      </div>
    </footer>
  );
}
