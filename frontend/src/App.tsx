import { useCallback, useEffect, useState } from 'react';
import { authClient } from './api/authClient';
import { jobsClient } from './api/jobsClient';
import { AdminConsole } from './components/AdminConsole';
import { CookieConsentBanner } from './components/CookieConsentBanner';
import { EnterprisePortal } from './components/EnterprisePortal';
import { Footer } from './components/Footer';
import { JobsView } from './components/JobsView';
import {
  AcademicDisclaimerModal,
  AccountAuthModal,
  AccountSettingsModal,
  AdminJobEditorModal,
  AdminPasswordResetModal,
  AdminSignInModal,
  JobAlertSubscriptionModal,
  JobDetailsAndApplyModal,
  LegalInfoModal
} from './components/modals';
import { Navbar } from './components/Navbar';
import {
  AboutView,
  ContactView,
  DimonaCalculatorView
} from './components/ToolsViews';
import { fallbackJobs } from './data/fallbackJobs';
import { translations } from './data/translations';
import type {
  AccountType,
  ActiveTab,
  AlertAdminRecord,
  ApplicationAdminRecord,
  ContactMessageAdminRecord,
  EnterpriseAdminProfile,
  JobLanguage,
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
  | { kind: 'account_settings' }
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
  const [contactMessages, setContactMessages] = useState<ContactMessageAdminRecord[]>([]);
  const [alerts, setAlerts] = useState<AlertAdminRecord[]>([]);

  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCities, setSelectedCities] = useState<string[]>([]);
  const [selectedSector, setSelectedSector] = useState('');
  const [selectedLanguages, setSelectedLanguages] = useState<JobLanguage[]>([]);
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

  // Synchronize <html lang>, document title, and SEO meta description when the user switches language.
  useEffect(() => {
    document.documentElement.lang = lang.toLowerCase();
    document.title = t.pageTitle;
    const metaDesc = document.querySelector('meta[name="description"]');
    if (metaDesc && t.pageDescription) {
      metaDesc.setAttribute('content', t.pageDescription);
    }
    const ogTitle = document.querySelector('meta[property="og:title"]');
    if (ogTitle) {
      ogTitle.setAttribute('content', t.pageTitle);
    }
    const ogDesc = document.querySelector('meta[property="og:description"]');
    if (ogDesc && t.pageDescription) {
      ogDesc.setAttribute('content', t.pageDescription);
    }
  }, [lang, t.pageTitle, t.pageDescription]);

  /**
   * Loads privileged dashboard datasets in parallel across both microservices
   * (`jobs-service` for offers/applications and `auth-service` for enterprise/student accounts).
   */
  const loadAdminData = useCallback(async () => {
    try {
      const [allJobs, apps, contacts, alertRows, ents, stus] = await Promise.all([
        jobsClient.listAllJobsAdmin(),
        jobsClient.listApplicationsAdmin(),
        jobsClient.listContactMessagesAdmin(),
        jobsClient.listAlertsAdmin(),
        authClient.listEnterprisesAdmin(),
        authClient.listStudentsAdmin()
      ]);
      setJobs(allJobs);
      setApplications(apps);
      setContactMessages(contacts);
      setAlerts(alertRows);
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
        return;
      }

      const restoredUser = await authClient.getCurrentUser();
      if (!cancelled && restoredUser) {
        setCurrentUser(restoredUser);
        if (restoredUser.role === 'enterprise') {
          setMode('enterprise');
        }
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
    setContactMessages([]);
    setAlerts([]);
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

  const handleDeleteContactMessage = async (id: string) => {
    if (!window.confirm('Supprimer définitivement ce message de contact ?')) return;
    try {
      await jobsClient.deleteContactMessageAdmin(id);
      setContactMessages((prev) => prev.filter((item) => item.id !== id));
    } catch (err) {
      window.alert(err instanceof Error ? err.message : 'Erreur lors de la suppression du message.');
    }
  };

  const handleDeleteAlert = async (id: string) => {
    if (!window.confirm('Supprimer définitivement cette alerte e-mail ?')) return;
    try {
      await jobsClient.deleteAlertAdmin(id);
      setAlerts((prev) => prev.filter((item) => item.id !== id));
    } catch (err) {
      window.alert(err instanceof Error ? err.message : "Erreur lors de la suppression de l'alerte.");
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
      <a href="#main-content" className="skip-link">
        {t.skipToContent || 'Aller au contenu principal'}
      </a>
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
        onOpenAccountSettings={() => setModal({ kind: 'account_settings' })}
        onSignOutUser={() => {
          void authClient.logoutUser();
          setCurrentUser(null);
          setMode('student');
        }}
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

      <main id="main-content" tabIndex={-1} style={{ flex: 1 }}>
        {mode === 'enterprise' && !isAdmin ? (
          <EnterprisePortal
            t={t}
            activeApprovedCount={approvedCount}
            currentUser={currentUser}
            onOpenSettings={() => setModal({ kind: 'account_settings' })}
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
            contactMessages={contactMessages}
            alerts={alerts}
            onApproveJob={handleAdminApproveJob}
            onEditJob={(job) => setModal({ kind: 'admin_job', job })}
            onDeleteJob={handleAdminDeleteJob}
            onOpenResetPassword={(accountType, account) =>
              setModal({ kind: 'admin_reset_pass', accountType, account })
            }
            onDeleteAccount={handleDeleteAccount}
            onDeleteContactMessage={handleDeleteContactMessage}
            onDeleteAlert={handleDeleteAlert}
          />
        ) : activeTab === 'dimona' ? (
          <DimonaCalculatorView t={t} initialHours={currentUser?.role === 'student' ? currentUser.dimonaHoursLogged : null} />
        ) : activeTab === 'about' ? (
          <AboutView t={t} />
        ) : activeTab === 'contact' ? (
          <ContactView t={t} />
        ) : (
          <JobsView
            t={t}
            jobs={jobs}
            activeTab={activeTab}
            savedJobIds={savedJobIds}
            searchTerm={searchTerm}
            selectedCities={selectedCities}
            selectedSector={selectedSector}
            selectedLanguages={selectedLanguages}
            sortBy={sortBy}
            showLiveAdmin={isAdmin && isLiveEditActive}
            onSearchChange={setSearchTerm}
            onCitiesChange={setSelectedCities}
            onSectorChange={setSelectedSector}
            onLanguagesChange={setSelectedLanguages}
            onSortChange={setSortBy}
            onToggleSave={handleToggleSave}
            onOpenJob={(job) => setModal({ kind: 'job_detail', job })}
            onAdminEdit={(job) => setModal({ kind: 'admin_job', job })}
            onAdminDelete={(job) => void handleAdminDeleteJob(job)}
          />
        )}
      </main>

      <Footer
        t={t}
        onOpenLegal={(tab) => setModal({ kind: 'legal', tab })}
        onNavigateInfo={(tab) => {
          setMode('student');
          setActiveTab(tab);
        }}
      />

      {showStudyDisclaimer && (
        <AcademicDisclaimerModal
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
        <CookieConsentBanner t={t} onSelect={saveCookieConsent} />
      )}

      {modal.kind === 'job_detail' && (
        <JobDetailsAndApplyModal
          t={t}
          job={modal.job}
          currentUser={currentUser}
          onOpenSettings={() => setModal({ kind: 'account_settings' })}
          onClose={() => setModal({ kind: 'none' })}
        />
      )}
      {modal.kind === 'alert' && (
        <JobAlertSubscriptionModal
          t={t}
          selectedCity={selectedCities.join(', ')}
          selectedSector={selectedSector}
          onClose={() => setModal({ kind: 'none' })}
        />
      )}
      {modal.kind === 'auth' && (
        <AccountAuthModal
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
      {modal.kind === 'account_settings' && currentUser && currentUser.role !== 'admin' && (
        <AccountSettingsModal
          user={currentUser}
          onUserUpdated={(updated) => setCurrentUser(updated)}
          onAccountDeleted={() => {
            setCurrentUser(null);
            setMode('student');
            setActiveTab('jobs');
          }}
          onClose={() => setModal({ kind: 'none' })}
        />
      )}
      {modal.kind === 'admin_login' && (
        <AdminSignInModal
          onAdminAuthenticated={handleAdminAuthenticated}
          onClose={() => setModal({ kind: 'none' })}
        />
      )}
      {modal.kind === 'admin_job' && (
        <AdminJobEditorModal
          existingJob={modal.job}
          onSave={handleAdminSaveJob}
          onClose={() => setModal({ kind: 'none' })}
        />
      )}
      {modal.kind === 'admin_reset_pass' && (
        <AdminPasswordResetModal
          accountType={modal.accountType}
          account={modal.account}
          onClose={() => setModal({ kind: 'none' })}
        />
      )}
      {modal.kind === 'legal' && (
        <LegalInfoModal initialTab={modal.tab} onClose={() => setModal({ kind: 'none' })} />
      )}
    </div>
  );
}
