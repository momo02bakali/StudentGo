import { useRef } from 'react';
import type { ActiveTab, JobOffer, SortOption } from '../types';
import { SECTORS, filterAndSortJobs } from '../utils/domain';

const POPULAR_CITIES: ReadonlyArray<{ label: string; value: string }> = [
  { label: 'Bruxelles', value: 'Brussels' },
  { label: 'Louvain-la-Neuve', value: 'Louvain-la-Neuve' },
  { label: 'Leuven', value: 'Leuven' },
  { label: 'Gent', value: 'Ghent' },
  { label: 'Namur', value: 'Namur' },
  { label: 'Liège', value: 'Liège' }
];

interface JobsViewProps {
  t: Record<string, string>;
  jobs: JobOffer[];
  activeTab: ActiveTab;
  savedJobIds: string[];
  searchTerm: string;
  selectedCity: string;
  selectedSector: string;
  bilingualOnly: boolean;
  maxCommute: number;
  sortBy: SortOption;
  showLiveAdmin: boolean;
  onSearchChange: (val: string) => void;
  onCityChange: (val: string) => void;
  onSectorChange: (val: string) => void;
  onBilingualChange: (val: boolean) => void;
  onMaxCommuteChange: (val: number) => void;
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
  selectedCity,
  selectedSector,
  bilingualOnly,
  maxCommute,
  sortBy,
  showLiveAdmin,
  onSearchChange,
  onCityChange,
  onSectorChange,
  onBilingualChange,
  onMaxCommuteChange,
  onSortChange,
  onToggleSave,
  onOpenJob,
  onAdminEdit,
  onAdminDelete
}: JobsViewProps) {
  const feedRef = useRef<HTMLDivElement | null>(null);

  const filteredJobs = filterAndSortJobs(jobs, {
    activeTab,
    savedJobIds,
    searchTerm,
    selectedCity,
    selectedSector,
    bilingualOnly,
    maxCommute,
    sortBy
  });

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
              feedRef.current?.scrollIntoView({ behavior: 'smooth' });
            }}
          >
            <div className="search-grid">
              <div className="input-wrapper">
                <span className="input-icon">🔍</span>
                <input
                  type="text"
                  className="custom-input"
                  value={searchTerm}
                  onChange={(e) => onSearchChange(e.target.value)}
                  placeholder={t.searchPlaceholder}
                />
              </div>
              <div className="input-wrapper">
                <span className="input-icon">📍</span>
                <select
                  className="custom-select"
                  value={selectedCity}
                  onChange={(e) => onCityChange(e.target.value)}
                >
                  <option value="">{t.allCities}</option>
                  {POPULAR_CITIES.map((c) => (
                    <option key={c.value} value={c.value}>
                      {c.label}
                    </option>
                  ))}
                </select>
              </div>
              <div className="input-wrapper">
                <span className="input-icon">🏷️</span>
                <select
                  className="custom-select"
                  value={selectedSector}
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

          <div className="city-pills">
            <span className="pills-label">{t.popularCities}</span>
            {POPULAR_CITIES.map((c) => (
              <button
                key={c.value}
                type="button"
                className={`pill-btn ${selectedCity === c.value ? 'active' : ''}`}
                onClick={() => onCityChange(selectedCity === c.value ? '' : c.value)}
              >
                {c.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div ref={feedRef} className="container main-layout">
        <aside>
          <div className="sidebar-card">
            <div className="filter-group">
              <div className="filter-title">⚙️ {t.filterTitle}</div>
              <label className="checkbox-label">
                <input
                  type="checkbox"
                  className="checkbox-input"
                  checked={bilingualOnly}
                  onChange={(e) => onBilingualChange(e.target.checked)}
                />
                <span>{t.bilingualOnly}</span>
              </label>
            </div>
            <div className="filter-group">
              <div className="filter-title">🚆 {t.maxCommute}</div>
              <select
                className="custom-select no-icon"
                value={maxCommute}
                onChange={(e) => onMaxCommuteChange(Number(e.target.value))}
              >
                <option value={0}>{t.anyCommute}</option>
                <option value={15}>{t.under15}</option>
                <option value={30}>{t.under30}</option>
                <option value={45}>{t.under45}</option>
              </select>
            </div>
            <div className="filter-group">
              <div className="filter-title">🛡️ {t.dimonaCompliant}</div>
              <p style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>{t.dimonaNotice}</p>
            </div>
          </div>
        </aside>

        <div>
          <div className="jobs-header">
            <div className="jobs-count">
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
                className="custom-select no-icon"
                style={{ width: 'auto', height: '38px' }}
                value={sortBy}
                onChange={(e) => onSortChange(e.target.value as SortOption)}
              >
                <option value="newest">{t.newest}</option>
                <option value="pay">{t.highestPay}</option>
                <option value="commute">{t.shortestCommute}</option>
              </select>
            </div>
          </div>

          {filteredJobs.length === 0 ? (
            <div className="empty-state">
              <div style={{ fontSize: '2rem' }}>🔍</div>
              <h3>{t.noJobsFoundTitle}</h3>
              <p>{t.noJobsFoundDesc}</p>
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
                      <span className="badge badge-commute">🕒 {job.commuteMinutes} min</span>
                      {job.bilingual && <span className="badge badge-lang">FR/NL</span>}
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
                        >
                          {isSaved ? '❤️' : '🤍'}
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
