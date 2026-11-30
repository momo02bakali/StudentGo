import { useEffect, useRef, useState } from 'react';
import type { ActiveTab, Language, PortalMode, UserSession } from '../types';

interface NavbarProps {
  t: Record<string, string>;
  lang: Language;
  mode: PortalMode;
  activeTab: ActiveTab;
  isAdmin: boolean;
  isLiveEditActive: boolean;
  savedCount: number;
  currentUser: UserSession | null;
  onSelectTab: (tab: ActiveTab) => void;
  onSwitchMode: () => void;
  onChangeLang: (lang: Language) => void;
  onOpenAlert: () => void;
  onOpenAuth: () => void;
  onSignOutUser: () => void;
  onOpenAdminLogin: () => void;
  onOpenAdminConsole: () => void;
  onToggleLiveEdit: () => void;
  onOpenCreateJob: () => void;
  onLogoutAdmin: () => void;
}

export function Navbar({
  t,
  lang,
  mode,
  activeTab,
  isAdmin,
  isLiveEditActive,
  savedCount,
  currentUser,
  onSelectTab,
  onSwitchMode,
  onChangeLang,
  onOpenAlert,
  onOpenAuth,
  onSignOutUser,
  onOpenAdminLogin,
  onOpenAdminConsole,
  onToggleLiveEdit,
  onOpenCreateJob,
  onLogoutAdmin
}: NavbarProps) {
  const [toolsOpen, setToolsOpen] = useState(false);
  const logoClicks = useRef(0);
  const logoTimer = useRef<number | null>(null);
  const dropdownRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const handleDocClick = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setToolsOpen(false);
      }
    };
    document.addEventListener('click', handleDocClick);
    return () => document.removeEventListener('click', handleDocClick);
  }, []);

  const handleLogoClick = () => {
    onSelectTab(isAdmin ? 'admin' : 'jobs');
    if (!isAdmin) {
      logoClicks.current += 1;
      if (logoClicks.current >= 3) {
        logoClicks.current = 0;
        onOpenAdminLogin();
      }
      if (logoTimer.current) window.clearTimeout(logoTimer.current);
      logoTimer.current = window.setTimeout(() => {
        logoClicks.current = 0;
      }, 1200);
    }
  };

  const isLivePreview = activeTab === 'jobs' && isLiveEditActive;

  return (
    <>
      {isAdmin && (
        <div className="admin-master-bar">
          <div className="admin-bar-content">
            <div className="admin-status-badge">
              <span className="admin-status-dot" />
              <span>SUPER ADMIN</span>
            </div>
            <div className="admin-actions-group">
              <button
                type="button"
                onClick={onOpenAdminConsole}
                className={`admin-action-btn ${activeTab === 'admin' ? 'active' : ''}`}
              >
                🛡️ Console
              </button>
              <button
                type="button"
                onClick={onToggleLiveEdit}
                className={`admin-action-btn ${isLivePreview ? 'active' : ''}`}
              >
                ✏️ Édition live offres : <strong>{isLivePreview ? 'ON' : 'OFF'}</strong>
              </button>
              <button type="button" onClick={onOpenCreateJob} className="admin-action-btn">
                ➕ Nouvelle offre
              </button>
              <button type="button" onClick={onLogoutAdmin} className="admin-logout-btn">
                ⏻ Quitter
              </button>
            </div>
          </div>
        </div>
      )}

      <header>
        <nav className="navbar" aria-label={t.mainNavigation || 'Navigation principale'}>
          <div className="container nav-content">
            <button
              type="button"
              onClick={handleLogoClick}
              className="brand-logo"
              aria-label="StudentGo — Accueil"
            >
              <img src="/images/logo.png" alt="StudentGo Logo" className="brand-logo-img" />
            </button>

            {isAdmin ? (
              <div className="recruiter-badge">
                🛡️ <span>{t.adminPanel || 'Tableau de Bord Admin'}</span>
              </div>
            ) : mode === 'enterprise' ? (
              <div className="recruiter-badge">
                🏢 <span>{t.recruitmentPortal || 'Portail Recrutement & Dimona 650h'}</span>
              </div>
            ) : (
              <div className="nav-capsule">
                <button
                  type="button"
                  onClick={() => onSelectTab('jobs')}
                  className={`capsule-item ${activeTab === 'jobs' ? 'active' : ''}`}
                >
                  💼 <span>{t.navJobs}</span>
                </button>

                <div className="tools-dropdown" ref={dropdownRef}>
                  <button
                    type="button"
                    onClick={() => setToolsOpen((prev) => !prev)}
                    className={`capsule-item ${activeTab === 'dimona' || activeTab === 'commute' ? 'active' : ''}`}
                  >
                    🧰 <span>{t.toolsMenu}</span> ▾
                  </button>
                  {toolsOpen && (
                    <div className="tools-menu">
                      <button
                        type="button"
                        className="tools-item"
                        onClick={() => {
                          onSelectTab('dimona');
                          setToolsOpen(false);
                        }}
                      >
                        ⏱️ <span>{t.navDimona}</span>
                      </button>
                      <button
                        type="button"
                        className="tools-item"
                        onClick={() => {
                          onSelectTab('commute');
                          setToolsOpen(false);
                        }}
                      >
                        🚆 <span>{t.navCommute}</span>
                      </button>
                    </div>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => onSelectTab('about')}
                  className={`capsule-item ${activeTab === 'about' ? 'active' : ''}`}
                >
                  ℹ️ À propos
                </button>
                <button
                  type="button"
                  onClick={() => onSelectTab('contact')}
                  className={`capsule-item ${activeTab === 'contact' ? 'active' : ''}`}
                >
                  ✉️ Contact
                </button>
              </div>
            )}

            <div className="nav-actions">
              {!isAdmin && mode === 'student' && (
                <button
                  type="button"
                  onClick={() => onSelectTab(activeTab === 'saved' ? 'jobs' : 'saved')}
                  className="action-icon-btn"
                  title="Jobs sauvegardés"
                  aria-label="Jobs sauvegardés"
                >
                  <span>{savedCount > 0 ? '❤️' : '🤍'}</span>
                  {savedCount > 0 && <span className="badge-count">{savedCount}</span>}
                </button>
              )}

              {!isAdmin && (
                <>
                  <button type="button" onClick={onOpenAlert} className="action-pill action-pill-ghost">
                    🔔 <span className="nav-btn-text">{t.navAlerts}</span>
                  </button>
                  <button type="button" onClick={onSwitchMode} className="action-pill action-pill-ghost">
                    <span>{mode === 'enterprise' ? t.platformStudent : t.platformEnterprise}</span>
                  </button>
                </>
              )}

              <select
                value={lang}
                onChange={(e) => onChangeLang(e.target.value as Language)}
                className="lang-select-modern"
                aria-label="Langue"
              >
                <option value="FR">FR</option>
                <option value="NL">NL</option>
                <option value="EN">EN</option>
              </select>

              {!isAdmin &&
                (currentUser ? (
                  <div className="user-chip-modern">
                    <span>👤</span>
                    <span>{currentUser.name.split(' ')[0]}</span>
                    <button
                      type="button"
                      onClick={onSignOutUser}
                      className="icon-btn-ghost"
                      title={t.logout}
                      aria-label={t.logout}
                    >
                      ⏻
                    </button>
                  </div>
                ) : (
                  <button type="button" onClick={onOpenAuth} className="action-pill action-pill-cta">
                    <span>{t.login}</span>
                  </button>
                ))}
            </div>
          </div>
        </nav>
      </header>
    </>
  );
}
