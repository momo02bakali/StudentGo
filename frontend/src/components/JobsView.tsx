import { useEffect, useRef, useState } from 'react';
import type { ActiveTab, JobLanguage, JobOffer, SortOption } from '../types';
import {
  BELGIAN_UNIVERSITY_CITIES,
  JOB_LANGUAGES,
  SECTORS,
  filterAndSortJobs,
  getJobLanguages
} from '../utils/domain';

interface JobsViewProps {
  t: Record<string, string>;
  jobs: JobOffer[];
  activeTab: ActiveTab;
  savedJobIds: string[];
  searchTerm: string;
  selectedCities: string[];
  selectedSector: string;
  selectedLanguages: JobLanguage[];
  sortBy: SortOption;
  showLiveAdmin: boolean;
  onSearchChange: (val: string) => void;
  onCitiesChange: (cities: string[]) => void;
  onSectorChange: (val: string) => void;
  onLanguagesChange: (langs: JobLanguage[]) => void;
  onSortChange: (val: SortOption) => void;
  onToggleSave: (jobId: string) => void;
  onOpenJob: (job: JobOffer) => void;
  onAdminEdit: (job: JobOffer) => void;
  onAdminDelete: (job: JobOffer) => void;
}

export function JobsView({
  t,
  jobs,
  activeTab,
  savedJobIds,
  searchTerm,
  selectedCities,
  selectedSector,
  selectedLanguages,
  sortBy,
  showLiveAdmin,
  onSearchChange,
  onCitiesChange,
  onSectorChange,
  onLanguagesChange,
  onSortChange,
  onToggleSave,
  onOpenJob,
  onAdminEdit,
  onAdminDelete
}: JobsViewProps) {
  const feedRef = useRef<HTMLDivElement | null>(null);

  // Local draft selections in the sidebar so users can pick multiple languages/cities and click "Apply".
  const [draftLanguages, setDraftLanguages] = useState<JobLanguage[]>(selectedLanguages);
  const [draftCities, setDraftCities] = useState<string[]>(selectedCities);

  useEffect(() => {
    setDraftLanguages(selectedLanguages);
  }, [selectedLanguages]);

  useEffect(() => {
    setDraftCities(selectedCities);
  }, [selectedCities]);

  const toggleDraftLanguage = (lang: JobLanguage) => {
    setDraftLanguages((prev) =>
      prev.includes(lang) ? prev.filter((item) => item !== lang) : [...prev, lang]
    );
  };

  const toggleDraftCity = (cityValue: string) => {
    setDraftCities((prev) =>
      prev.includes(cityValue) ? prev.filter((item) => item !== cityValue) : [...prev, cityValue]
    );
  };

  // Hero city pills toggle one or multiple Belgian university cities immediately.
  const toggleHeroCity = (cityValue: string) => {
    const next = selectedCities.includes(cityValue)
      ? selectedCities.filter((item) => item !== cityValue)
      : [...selectedCities, cityValue];
    onCitiesChange(next);
  };

  const handleApplySidebarFilters = () => {
    onLanguagesChange(draftLanguages);
    onCitiesChange(draftCities);
  };

  const handleResetFilters = () => {
    setDraftLanguages([]);
    setDraftCities([]);
    onLanguagesChange([]);
    onCitiesChange([]);
    onSearchChange('');
    onSectorChange('');
    onSortChange('newest');
  };

  const hasPendingChanges =
    draftLanguages.slice().sort().join(',') !== selectedLanguages.slice().sort().join(',') ||
    draftCities.slice().sort().join(',') !== selectedCities.slice().sort().join(',');

  const hasAnyActiveFilter =
    selectedLanguages.length > 0 ||
    selectedCities.length > 0 ||
    searchTerm.trim() !== '' ||
    selectedSector !== '' ||
    sortBy !== 'newest';

  const filteredJobs = filterAndSortJobs(jobs, {
    activeTab,
    savedJobIds,
    searchTerm,
    selectedCities,
    selectedSector,
    selectedLanguages,
    sortBy
  });

  const heroCitySelectValue =
    selectedCities.length === 0 ? '' : selectedCities.length === 1 ? selectedCities[0] : '__multi__';

  return (
    <section>
      <div className="hero">
        <div className="container">
          <div className="hero-badge">
            🇧🇪 <span>{t.scamProtected}</span>
          </div>
          <h1 className="hero-title">{t.tagline}</h1>
          <p className="hero-subtitle">{t.subtagline}</p>

          <form
            className="search-box-card"
            onSubmit={(e) => {
              e.preventDefault();
              handleApplySidebarFilters();
              feedRef.current?.scrollIntoView({ behavior: 'smooth' });
            }}
          >
            <div className="search-grid">
              <div className="input-wrapper">
                <span className="input-icon" aria-hidden="true">🔍</span>
                <input
                  id="hero-search"
                  name="search"
                  type="text"
                  className="custom-input"
                  value={searchTerm}
                  onChange={(e) => onSearchChange(e.target.value)}
                  placeholder={t.searchPlaceholder}
                  aria-label={t.searchPlaceholder}
                />
              </div>
              <div className="input-wrapper">
                <span className="input-icon" aria-hidden="true">📍</span>
                <select
                  id="hero-city"
                  name="city"
                  className="custom-select"
                  value={heroCitySelectValue}
                  aria-label={t.allCities}
                  onChange={(e) => {
                    const val = e.target.value;
                    if (val === '') {
                      onCitiesChange([]);
                    } else if (val !== '__multi__') {
                      onCitiesChange([val]);
                    }
                  }}
                >
                  <option value="">{t.allCities}</option>
                  {selectedCities.length > 1 && (
                    <option value="__multi__">
                      {selectedCities.length} {t.citiesSelected || 'villes sélectionnées'}
                    </option>
                  )}
                  {BELGIAN_UNIVERSITY_CITIES.map((c) => (
                    <option key={c.value} value={c.value}>
                      {c.label}
                    </option>
                  ))}
                </select>
              </div>
              <div className="input-wrapper">
                <span className="input-icon" aria-hidden="true">🏷️</span>
                <select
                  id="hero-sector"
                  name="sector"
                  className="custom-select"
                  value={selectedSector}
                  aria-label={t.allSectors}
                  onChange={(e) => onSectorChange(e.target.value)}
                >
                  <option value="">{t.allSectors}</option>
                  {SECTORS.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>
              <button type="submit" className="btn-primary">
                {t.searchBtn}
              </button>
            </div>
          </form>

          <div className="city-pills" role="group" aria-label={t.popularCities}>
            <span className="pills-label">{t.popularCities}</span>
            {BELGIAN_UNIVERSITY_CITIES.map((c) => {
              const active = selectedCities.includes(c.value);
              return (
                <button
                  key={c.value}
                  type="button"
                  className={`pill-btn ${active ? 'active' : ''}`}
                  aria-pressed={active}
                  onClick={() => toggleHeroCity(c.value)}
                >
                  {c.label}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      <div ref={feedRef} className="container main-layout">
        <aside>
          <div className="sidebar-card">
            <div className="filter-group">
              <div className="filter-title">
                🗣️ {t.spokenLanguages || 'Langues parlées'}
                {draftLanguages.length > 0 && (
                  <span className="filter-count-badge">{draftLanguages.length}</span>
                )}
              </div>
              <div className="filter-chips-grid" role="group" aria-label={t.spokenLanguages || 'Langues parlées'}>
                {JOB_LANGUAGES.map((lang) => {
                  const active = draftLanguages.includes(lang);
                  return (
                    <button
                      key={lang}
                      type="button"
                      onClick={() => toggleDraftLanguage(lang)}
                      className={`filter-chip ${active ? 'active' : ''}`}
                      aria-pressed={active}
                    >
                      {active ? '✓ ' : ''}
                      {lang}
                    </button>
                  );
                })}
              </div>
              <p className="filter-hint">
                {t.spokenLanguagesHint ||
                  'Choisissez vos langues (ex. FR seul ou FR + EN) puis appliquez.'}
              </p>
            </div>

            <div className="filter-group">
              <div className="filter-title">
                🎓 {t.universityCities || 'Villes universitaires (1 ou +)'}
                {draftCities.length > 0 && (
                  <span className="filter-count-badge">{draftCities.length}</span>
                )}
              </div>
              <div
                className="filter-chips-grid"
                role="group"
                aria-label={t.universityCities || 'Villes universitaires'}
              >
                {BELGIAN_UNIVERSITY_CITIES.map((c) => {
                  const active = draftCities.includes(c.value);
                  return (
                    <button
                      key={c.value}
                      type="button"
                      onClick={() => toggleDraftCity(c.value)}
                      className={`filter-chip ${active ? 'active' : ''}`}
                      aria-pressed={active}
                    >
                      {active ? '✓ ' : ''}
                      {c.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="filter-group">
              <div className="filter-actions-row">
                <button
                  type="button"
                  onClick={handleApplySidebarFilters}
                  className={`btn-primary filter-apply-btn ${hasPendingChanges ? 'pending' : ''}`}
                >
                  ✓ {t.applyFilters || 'Appliquer les filtres'}
                </button>
                {(hasAnyActiveFilter || draftLanguages.length > 0 || draftCities.length > 0) && (
                  <button
                    type="button"
                    onClick={handleResetFilters}
                    className="btn-secondary filter-reset-btn"
                  >
                    ↺ {t.resetFilters || 'Réinitialiser'}
                  </button>
                )}
              </div>
            </div>

            <div className="filter-group">
              <div className="filter-title">🛡️ {t.dimonaCompliant}</div>
              <p style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>{t.dimonaNotice}</p>
            </div>
          </div>
        </aside>

        <div>
          <div className="jobs-header">
            <div className="jobs-count" aria-live="polite">
              {activeTab === 'saved' ? (
                <span className="saved-title">
                  ❤️ {t.savedJobsHeader} ({filteredJobs.length})
                </span>
              ) : (
                <span>
                  <strong>{filteredJobs.length}</strong> {t.jobsFound}
                </span>
              )}
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
              <label htmlFor="sort-select" className="pills-label">
                {t.sortBy}
              </label>
              <select
                id="sort-select"
                name="sort"
                className="custom-select no-icon"
                style={{ width: 'auto', height: '38px' }}
                value={sortBy}
                onChange={(e) => onSortChange(e.target.value as SortOption)}
              >
                <option value="newest">{t.newest}</option>
                <option value="oldest">{t.oldest || 'Plus anciens'}</option>
                <option value="pay_desc">{t.highestPay}</option>
                <option value="pay_asc">{t.lowestPay || 'Salaire le moins élevé (€/h)'}</option>
              </select>
            </div>
          </div>

          {filteredJobs.length === 0 ? (
            <div className="empty-state">
              <div style={{ fontSize: '2rem' }}>🔍</div>
              <h3>{t.noJobsFoundTitle}</h3>
              <p>{t.noJobsFoundDesc}</p>
              {hasAnyActiveFilter && (
                <button
                  type="button"
                  onClick={handleResetFilters}
                  className="btn-secondary"
                  style={{ marginTop: '1rem' }}
                >
                  ↺ {t.resetFilters || 'Réinitialiser'}
                </button>
              )}
            </div>
          ) : (
            <div className="jobs-list">
              {filteredJobs.map((job) => {
                const initials = (job.employer || 'SG')
                  .split(' ')
                  .filter(Boolean)
                  .slice(0, 2)
                  .map((w) => w[0])
                  .join('')
                  .toUpperCase();
                const isSaved = savedJobIds.includes(job.id);
                const jobLangs = getJobLanguages(job);

                return (
                  <article key={job.id} className="job-card">
                    {showLiveAdmin && (
                      <div className="card-admin-bar">
                        <div className="card-admin-badge">
                          <span>✏️ ID: {job.id}</span>
                        </div>
                        <div style={{ display: 'flex', gap: '0.4rem' }}>
                          <button type="button" className="card-admin-btn" onClick={() => onAdminEdit(job)}>
                            ✏️ Modifier
                          </button>
                          <button
                            type="button"
                            className="card-admin-btn delete"
                            onClick={() => onAdminDelete(job)}
                          >
                            🗑️ Supprimer
                          </button>
                        </div>
                      </div>
                    )}

                    <div className="job-card-top">
                      <div className="job-identity">
                        <div className="employer-mark" aria-hidden="true">
                          {initials}
                        </div>
                        <div className="job-title-group">
                          <h3 className="job-title">{job.title}</h3>
                          <div className="employer-name">
                            <span>{job.employer}</span>
                            <span>•</span>
                            <span style={{ color: 'var(--accent-cyan)' }}>📍 {job.city}</span>
                          </div>
                        </div>
                      </div>

                      <div className="wage-tag">
                        €{Number(job.wage).toFixed(2)}
                        <span>{t.perHour || '/h'}</span>
                      </div>
                    </div>

                    <p className="job-excerpt">{job.description}</p>

                    <div className="job-tags-row">
                      <span className="badge badge-dimona">✓ {job.contractType || 'Dimona 650h'}</span>
                      <span className="badge badge-lang">🗣️ {jobLangs.join(' / ')}</span>
                    </div>

                    <div className="job-card-footer">
                      <span className="posted-date">
                        {t.postedOn || 'Publié :'}{' '}
                        {job.datePosted || (job.createdAt ? job.createdAt.slice(0, 10) : "Aujourd'hui")}
                      </span>
                      <div className="card-action-btns">
                        <button
                          type="button"
                          className={`btn-secondary btn-icon ${isSaved ? 'heart-btn saved' : ''}`}
                          onClick={() => onToggleSave(job.id)}
                          title={isSaved ? t.unsaveJob : t.saveJob}
                          aria-label={`${isSaved ? t.unsaveJob : t.saveJob} : ${job.title}`}
                          aria-pressed={isSaved}
                        >
                          <span aria-hidden="true">{isSaved ? '❤️' : '🤍'}</span>
                        </button>
                        <button type="button" className="btn-secondary" onClick={() => onOpenJob(job)}>
                          <span>{t.viewDetails}</span>
                          <span>↗</span>
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
