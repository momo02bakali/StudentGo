import { useCallback, useEffect, useState } from 'react';
import { authClient } from './api/authClient';
import { jobsClient } from './api/jobsClient';
import { AdminConsole } from './components/AdminConsole';
import { EnterprisePortal } from './components/EnterprisePortal';
import { JobsView } from './components/JobsView';
import {
  AdminJobModal,
  AdminLoginModal,
  AdminResetPasswordModal,
  AlertModal,
  AuthModal,
  JobDetailModal,
  LegalModal,
  StudyDisclaimerModal
} from './components/Modals';
import { Navbar } from './components/Navbar';
import {
  AboutView,
  CommuteEstimatorView,
  ContactView,
  DimonaCalculatorView
} from './components/ToolsViews';
import { fallbackJobs } from './data/fallbackJobs';
import { translations } from './data/translations';
import type {
  AccountType,
  ActiveTab,
  ApplicationAdminRecord,
  EnterpriseAdminProfile,
  JobOffer,
  JobWritePayload,
  Language,
  PortalMode,
  SortOption,
  StudentAdminProfile,
  UserSession
} from './types';

const SAVED_JOBS_KEY = 'studentgo_saved_jobs';
const COOKIE_CONSENT_KEY = 'studentgo_cookie_consent';
const STUDY_DISCLAIMER_KEY = 'studentgo_study_disclaimer_ack';

type ModalState =
  | { kind: 'none' }
  | { kind: 'job_detail'; job: JobOffer }
  | { kind: 'alert' }
  | { kind: 'auth' }
  | { kind: 'admin_login' }
  | { kind: 'admin_job'; job: JobOffer | null }
  | {
      kind: 'admin_reset_pass';
      accountType: AccountType;
      account: EnterpriseAdminProfile | StudentAdminProfile;
    }
  | { kind: 'legal'; tab: 'mentions' | 'rgpd' | 'cgu' };

function readSavedIds(): string[] {
  try {
    const raw = localStorage.getItem(SAVED_JOBS_KEY);
    return raw ? (JSON.parse(raw) as string[]) : [];
  } catch {
    return [];
  }
}

/**
 * Root application shell for StudentGo.be.
 * Coordinates the three portals (Student, Enterprise, Super Admin), trilingual UI (FR/NL/EN),
 * and REST synchronization with the independent `auth-service` and `jobs-service` microservices.
 */
export function App() {
  const [lang, setLang] = useState<Language>('FR');
  const [mode, setMode] = useState<PortalMode>('student');
  const [activeTab, setActiveTab] = useState<ActiveTab>('jobs');
  const [jobs, setJobs] = useState<JobOffer[]>(fallbackJobs);
  const [savedJobIds, setSavedJobIds] = useState<string[]>(readSavedIds);
  const [currentUser, setCurrentUser] = useState<UserSession | null>(null);

  const [isAdmin, setIsAdmin] = useState(false);
  const [isLiveEditActive, setIsLiveEditActive] = useState(false);
  const [enterprises, setEnterprises] = useState<EnterpriseAdminProfile[]>([]);
  const [students, setStudents] = useState<StudentAdminProfile[]>([]);
  const [applications, setApplications] = useState<ApplicationAdminRecord[]>([]);

  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCity, setSelectedCity] = useState('');
  const [selectedSector, setSelectedSector] = useState('');
  const [bilingualOnly, setBilingualOnly] = useState(false);
  const [maxCommute, setMaxCommute] = useState(0);
  const [sortBy, setSortBy] = useState<SortOption>('newest');

  const [modal, setModal] = useState<ModalState>({ kind: 'none' });
  const [showCookieBanner, setShowCookieBanner] = useState(false);
  const [showStudyDisclaimer, setShowStudyDisclaimer] = useState<boolean>(() => {
    try {
      return sessionStorage.getItem(STUDY_DISCLAIMER_KEY) !== '1';
    } catch {
      return true;
    }
  });

  const t = translations[lang] ?? translations.FR;

  // Synchronize the <html lang> attribute and document title when the user switches language.
  useEffect(() => {
    document.documentElement.lang = lang.toLowerCase();
    document.title = t.pageTitle;
  }, [lang, t.pageTitle]);

  /**
   * Loads privileged dashboard datasets in parallel across both microservices
   * (`jobs-service` for offers/applications and `auth-service` for enterprise/student accounts).
   */
  const loadAdminData = useCallback(async () => {
    try {
      const [allJobs, apps, ents, stus] = await Promise.all([
        jobsClient.listAllJobsAdmin(),
        jobsClient.listApplicationsAdmin(),
        authClient.listEnterprisesAdmin(),
        authClient.listStudentsAdmin()
      ]);
      setJobs(allJobs);
      setApplications(apps);
      setEnterprises(ents);
      setStudents(stus);
    } catch {
      // keep existing state if transient error
    }
  }, []);

  useEffect(() => {
    if (showStudyDisclaimer) return undefined;
    try {
      if (!localStorage.getItem(COOKIE_CONSENT_KEY)) {
        const timer = window.setTimeout(() => setShowCookieBanner(true), 600);
        return () => window.clearTimeout(timer);
      }
    } catch {
      // ignore storage errors
    }
    return undefined;
  }, [showStudyDisclaimer]);

  // Hydrate public approved jobs (with offline sample fallback) and restore any active admin Bearer session.
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const approved = await jobsClient.listApprovedJobs();
        if (!cancelled && approved.length > 0) {
          setJobs(approved);
        }
      } catch {
        // offline fallback keeps initial sample jobs
      }

      const admin = await authClient.getCurrentAdmin();
      if (!cancelled && admin) {
        setIsAdmin(true);
        setIsLiveEditActive(true);
        setMode('student');
        setActiveTab('admin');
        setCurrentUser({ role: 'admin', name: admin.name || admin.username, email: '' });
        await loadAdminData();
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [loadAdminData]);

  // Hidden keyboard shortcut (Ctrl/Cmd + Shift + A) to open the Super Admin login modal.
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.shiftKey && (e.key === 'A' || e.key === 'a')) {
        e.preventDefault();
        setModal({ kind: 'admin_login' });
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  // Persists student job favorites in browser localStorage.
  const handleToggleSave = (jobId: string) => {
    setSavedJobIds((prev) => {
      const next = prev.includes(jobId) ? prev.filter((id) => id !== jobId) : [...prev, jobId];
      try {
        localStorage.setItem(SAVED_JOBS_KEY, JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  };

  const handleAdminAuthenticated = (admin: { username: string; name: string }) => {
    setIsAdmin(true);
    setIsLiveEditActive(true);
    setMode('student');
    setActiveTab('admin');
    setCurrentUser({ role: 'admin', name: admin.name || admin.username, email: '' });
    void loadAdminData();
  };

  const handleAdminLogout = () => {
    setIsAdmin(false);
    setIsLiveEditActive(false);
    setMode('student');
    setActiveTab('jobs');
    setEnterprises([]);
    setStudents([]);
    setApplications([]);
    setJobs((prev) => prev.filter((j) => j.status === 'approved'));
    void authClient.adminLogout();
    setCurrentUser((prev) => (prev?.role === 'admin' ? null : prev));
  };

  // Creates or updates a job offer through the admin-protected jobs-service endpoint.
  const handleAdminSaveJob = async (id: string | null, payload: JobWritePayload) => {
    if (id) {
      const updated = await jobsClient.adminUpdateJob(id, payload);
      setJobs((prev) => prev.map((j) => (j.id === id ? updated : j)));
    } else {
      const created = await jobsClient.adminCreateJob(payload);
      setJobs((prev) => [created, ...prev]);
    }
  };

  // Approves a pending enterprise job submission so it becomes publicly visible to students.
  const handleAdminApproveJob = async (job: JobOffer) => {
    try {
      const updated = await jobsClient.adminUpdateJob(job.id, {
        title: job.title,
        employer: job.employer,
        city: job.city,
        sector: job.sector,
        contractType: job.contractType,
        wage: job.wage,
        commuteMinutes: job.commuteMinutes,
        bilingual: job.bilingual,
        description: job.description,
        requirements: job.requirements,
        languages: job.languages,
        verified: true,
        status: 'approved'
      });
      setJobs((prev) => prev.map((j) => (j.id === job.id ? updated : j)));
    } catch (err) {
      window.alert(err instanceof Error ? err.message : "Erreur lors de l'approbation.");
    }
  };

  const handleAdminDeleteJob = async (job: JobOffer) => {
    if (!window.confirm(`Supprimer définitivement l'offre "${job.title}" ?`)) return;
    try {
      await jobsClient.adminDeleteJob(job.id);
      setJobs((prev) => prev.filter((j) => j.id !== job.id));
    } catch (err) {
      window.alert(err instanceof Error ? err.message : 'Erreur lors de la suppression.');
    }
  };

  const handleDeleteAccount = async (accountType: AccountType, id: number, label: string) => {
    if (!window.confirm(`Supprimer définitivement le compte "${label}" ?`)) return;
    try {
      await authClient.deleteAccount(accountType, id);
      if (accountType === 'enterprise') {
        setEnterprises((prev) => prev.filter((item) => item.id !== id));
      } else {
        setStudents((prev) => prev.filter((item) => item.id !== id));
      }
    } catch (err) {
      window.alert(err instanceof Error ? err.message : 'Erreur lors de la suppression du compte.');
    }
  };

  const saveCookieConsent = (choice: 'all' | 'essential') => {
    try {
      localStorage.setItem(COOKIE_CONSENT_KEY, choice);
    } catch {
      // ignore
    }
    setShowCookieBanner(false);
  };

  const approvedCount = jobs.filter((j) => j.status === 'approved').length;

  return (
    <div className="app-shell">
      <Navbar
        t={t}
        lang={lang}
        mode={mode}
        activeTab={activeTab}
        isAdmin={isAdmin}
        isLiveEditActive={isLiveEditActive}
        savedCount={savedJobIds.length}
        currentUser={currentUser}
        onSelectTab={(tab) => {
          setMode('student');
          setActiveTab(tab);
        }}
        onSwitchMode={() => {
          if (mode === 'student') {
            setMode('enterprise');
          } else {
            setMode('student');
            setActiveTab('jobs');
          }
        }}
        onChangeLang={setLang}
        onOpenAlert={() => setModal({ kind: 'alert' })}
        onOpenAuth={() => setModal({ kind: 'auth' })}
        onSignOutUser={() => setCurrentUser(null)}
        onOpenAdminLogin={() => setModal({ kind: 'admin_login' })}
        onOpenAdminConsole={() => {
          setMode('student');
          setActiveTab('admin');
        }}
        onToggleLiveEdit={() => {
          setMode('student');
          if (activeTab !== 'jobs') {
            setActiveTab('jobs');
            setIsLiveEditActive(true);
          } else if (isLiveEditActive) {
            setIsLiveEditActive(false);
            setActiveTab('admin');
          } else {
            setIsLiveEditActive(true);
          }
        }}
        onOpenCreateJob={() => setModal({ kind: 'admin_job', job: null })}
        onLogoutAdmin={handleAdminLogout}
      />

      <main style={{ flex: 1 }}>
        {mode === 'enterprise' && !isAdmin ? (
          <EnterprisePortal
            t={t}
            activeApprovedCount={approvedCount}
            onSubmitJob={async (payload) => {
              const created = await jobsClient.submitEnterpriseJob(payload);
              if (isAdmin) setJobs((prev) => [created, ...prev]);
              return created;
            }}
          />
        ) : activeTab === 'admin' && isAdmin ? (
          <AdminConsole
            t={t}
            jobs={jobs}
            enterprises={enterprises}
            students={students}
            applications={applications}
            onApproveJob={handleAdminApproveJob}
            onEditJob={(job) => setModal({ kind: 'admin_job', job })}
            onDeleteJob={handleAdminDeleteJob}
            onOpenResetPassword={(accountType, account) =>
              setModal({ kind: 'admin_reset_pass', accountType, account })
            }
            onDeleteAccount={handleDeleteAccount}
          />
        ) : activeTab === 'dimona' ? (
          <DimonaCalculatorView t={t} />
        ) : activeTab === 'commute' ? (
          <CommuteEstimatorView t={t} jobs={jobs} />
        ) : activeTab === 'about' ? (
          <AboutView />
        ) : activeTab === 'contact' ? (
          <ContactView />
        ) : (
          <JobsView
            t={t}
            jobs={jobs}
            activeTab={activeTab}
            savedJobIds={savedJobIds}
            searchTerm={searchTerm}
            selectedCity={selectedCity}
            selectedSector={selectedSector}
            bilingualOnly={bilingualOnly}
            maxCommute={maxCommute}
            sortBy={sortBy}
            showLiveAdmin={isAdmin && isLiveEditActive}
            onSearchChange={setSearchTerm}
            onCityChange={setSelectedCity}
            onSectorChange={setSelectedSector}
            onBilingualChange={setBilingualOnly}
            onMaxCommuteChange={setMaxCommute}
            onSortChange={setSortBy}
            onToggleSave={handleToggleSave}
            onOpenJob={(job) => setModal({ kind: 'job_detail', job })}
            onAdminEdit={(job) => setModal({ kind: 'admin_job', job })}
            onAdminDelete={(job) => void handleAdminDeleteJob(job)}
          />
        )}
      </main>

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
                    setModal({ kind: 'legal', tab: 'mentions' });
                  }}
                >
                  Mentions Légales
                </a>
              </li>
              <li>
                <a
                  href="#rgpd"
                  onClick={(e) => {
                    e.preventDefault();
                    setModal({ kind: 'legal', tab: 'rgpd' });
                  }}
                >
                  Politique RGPD
                </a>
              </li>
              <li>
                <a
                  href="#cgu"
                  onClick={(e) => {
                    e.preventDefault();
                    setModal({ kind: 'legal', tab: 'cgu' });
                  }}
                >
                  CGU &amp; Dimona 650h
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
                    setMode('student');
                    setActiveTab('about');
                  }}
                >
                  À propos
                </a>
              </li>
              <li>
                <a
                  href="#contact"
                  onClick={(e) => {
                    e.preventDefault();
                    setMode('student');
                    setActiveTab('contact');
                  }}
                >
                  Contact
                </a>
              </li>
            </ul>
          </div>
        </div>
      </footer>

      {showStudyDisclaimer && (
        <StudyDisclaimerModal
          lang={lang}
          onChangeLang={setLang}
          onAccept={() => {
            try {
              sessionStorage.setItem(STUDY_DISCLAIMER_KEY, '1');
            } catch {
              // ignore storage errors
            }
            setShowStudyDisclaimer(false);
          }}
        />
      )}

      {showCookieBanner && !showStudyDisclaimer && (
        <div className="cookie-banner">
          <p style={{ fontSize: '0.88rem', color: 'var(--text-muted)', marginBottom: '0.85rem' }}>
            🍪 Nous utilisons uniquement des cookies techniques essentiels au fonctionnement du site.
          </p>
          <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
            <button
              type="button"
              className="btn-primary"
              style={{ height: '38px' }}
              onClick={() => saveCookieConsent('all')}
            >
              Tout accepter
            </button>
            <button type="button" className="btn-secondary" onClick={() => saveCookieConsent('essential')}>
              Essentiels uniquement
            </button>
          </div>
        </div>
      )}

      {modal.kind === 'job_detail' && (
        <JobDetailModal t={t} job={modal.job} onClose={() => setModal({ kind: 'none' })} />
      )}
      {modal.kind === 'alert' && (
        <AlertModal
          t={t}
          selectedCity={selectedCity}
          selectedSector={selectedSector}
          onClose={() => setModal({ kind: 'none' })}
        />
      )}
      {modal.kind === 'auth' && (
        <AuthModal
          t={t}
          initialMode={mode}
          onAuthenticated={(user, targetMode) => {
            setCurrentUser(user);
            setMode(targetMode);
          }}
          onAdminAuthenticated={handleAdminAuthenticated}
          onClose={() => setModal({ kind: 'none' })}
        />
      )}
      {modal.kind === 'admin_login' && (
        <AdminLoginModal
          onAdminAuthenticated={handleAdminAuthenticated}
          onClose={() => setModal({ kind: 'none' })}
        />
      )}
      {modal.kind === 'admin_job' && (
        <AdminJobModal
          existingJob={modal.job}
          onSave={handleAdminSaveJob}
          onClose={() => setModal({ kind: 'none' })}
        />
      )}
      {modal.kind === 'admin_reset_pass' && (
        <AdminResetPasswordModal
          accountType={modal.accountType}
          account={modal.account}
          onClose={() => setModal({ kind: 'none' })}
        />
      )}
      {modal.kind === 'legal' && (
        <LegalModal initialTab={modal.tab} onClose={() => setModal({ kind: 'none' })} />
      )}
    </div>
  );
}
