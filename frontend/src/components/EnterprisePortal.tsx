import { useEffect, useState } from 'react';
import type { EnterpriseSubTab, JobLanguage, JobOffer, JobWritePayload, UserSession } from '../types';
import { BELGIAN_UNIVERSITY_CITIES, CONTRACT_TYPES, JOB_LANGUAGES, SECTORS } from '../utils/domain';

interface EnterprisePortalProps {
  t: Record<string, string>;
  activeApprovedCount: number;
  currentUser: UserSession | null;
  onOpenSettings?: () => void;
  onSubmitJob: (payload: JobWritePayload) => Promise<JobOffer>;
}

/**
 * Enterprise recruitment portal: lets employers submit Dimona 650h offers into the
 * `jobs-service` moderation queue and auto-fills company details when signed in.
 */
export function EnterprisePortal({
  t,
  activeApprovedCount,
  currentUser,
  onOpenSettings,
  onSubmitJob
}: EnterprisePortalProps) {
  const isConnectedEnterprise = currentUser?.role === 'enterprise';
  const [subTab, setSubTab] = useState<EnterpriseSubTab>('post_job');
  const [title, setTitle] = useState('');
  const [employer, setEmployer] = useState(
    isConnectedEnterprise ? (currentUser.companyName || currentUser.name || '') : ''
  );
  const [city, setCity] = useState(
    isConnectedEnterprise && currentUser.city && BELGIAN_UNIVERSITY_CITIES.some((c) => c.value === currentUser.city)
      ? currentUser.city
      : 'Brussels'
  );
  const [sector, setSector] = useState(
    isConnectedEnterprise && currentUser.sector && SECTORS.includes(currentUser.sector)
      ? currentUser.sector
      : 'Horeca'
  );
  const [contractType, setContractType] = useState('Dimona 650h');
  const [wage, setWage] = useState('14.5');
  const [languages, setLanguages] = useState<JobLanguage[]>(['FR']);
  const [description, setDescription] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    if (currentUser?.role === 'enterprise') {
      if (currentUser.companyName || currentUser.name) {
        setEmployer(currentUser.companyName || currentUser.name);
      }
      if (currentUser.city && BELGIAN_UNIVERSITY_CITIES.some((c) => c.value === currentUser.city)) {
        setCity(currentUser.city);
      }
      if (currentUser.sector && SECTORS.includes(currentUser.sector)) {
        setSector(currentUser.sector);
      }
    }
  }, [currentUser]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const chosenLangs: JobLanguage[] = languages.length > 0 ? languages : ['FR'];
      await onSubmitJob({
        title: title.trim(),
        employer: employer.trim() || 'Votre Entreprise',
        city,
        sector,
        contractType,
        wage: Number(wage) || 14.5,
        bilingual: chosenLangs.includes('FR') && chosenLangs.includes('NL'),
        languages: chosenLangs,
        description: description.trim(),
        requirements: [`Langues : ${chosenLangs.join(' / ')}`, 'Contingent Dimona 650h disponible']
      });
      setTitle('');
      // Keep the connected enterprise name pre-filled for subsequent job submissions.
      setEmployer(isConnectedEnterprise ? (currentUser.companyName || currentUser.name || '') : '');
      setDescription('');
      setSubmitted(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Impossible d'enregistrer l'offre.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="container tool-page">
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'flex-end',
          flexWrap: 'wrap',
          gap: '1rem',
          marginBottom: '1.5rem'
        }}
      >
        <div>
          <h1 style={{ fontSize: '1.6rem', fontWeight: 800 }}>{t.postJobTitle}</h1>
          <p style={{ color: 'var(--text-muted)', maxWidth: '640px' }}>{t.employerSubtitle}</p>
        </div>
        <div className="kpi-card" style={{ padding: '0.75rem 1.25rem' }}>
          <div className="kpi-label">📢 Offres actives</div>
          <div className="kpi-value" style={{ fontSize: '1.3rem' }}>
            {activeApprovedCount} Offres
          </div>
        </div>
      </div>

      <div className="tab-switch-group" style={{ marginBottom: '1.25rem' }}>
        <button
          type="button"
          className={`lang-btn ${subTab === 'post_job' ? 'active' : ''}`}
          onClick={() => setSubTab('post_job')}
        >
          📝 Publier une offre
        </button>
        <button
          type="button"
          className={`lang-btn ${subTab === 'pricing' ? 'active' : ''}`}
          onClick={() => setSubTab('pricing')}
        >
          💶 Tarifs
        </button>
      </div>

      {subTab === 'post_job' ? (
        <div className="tool-box-card">
          {submitted ? (
            <div className="success-box">
              <h3 style={{ fontWeight: 800, color: 'var(--accent-emerald)' }}>
                ✓ Offre enregistrée avec succès !
              </h3>
              <p style={{ color: 'var(--text-muted)', margin: '0.4rem 0 1rem' }}>
                Votre offre a été sauvegardée en base de données et est en attente de validation par un
                administrateur.
              </p>
              <button type="button" className="btn-secondary" onClick={() => setSubmitted(false)}>
                Publier une autre offre
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              {isConnectedEnterprise && currentUser && (
                <div
                  className="stat-panel"
                  style={{
                    padding: '0.75rem 0.95rem',
                    fontSize: '0.88rem',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '0.5rem',
                    flexWrap: 'wrap'
                  }}
                >
                  <div>
                    <span style={{ color: 'var(--accent-emerald)', fontWeight: 700 }}>✓ Entreprise connectée : </span>
                    <strong>{currentUser.companyName || currentUser.name}</strong>
                    {currentUser.vatNumber ? ` (${currentUser.vatNumber})` : ''}
                    {currentUser.contactName ? ` • Contact : ${currentUser.contactName}` : ''}
                  </div>
                  {onOpenSettings && (
                    <button
                      type="button"
                      className="btn-secondary"
                      style={{ height: '30px', padding: '0 0.65rem', fontSize: '0.78rem' }}
                      onClick={onOpenSettings}
                    >
                      ⚙️ Paramètres
                    </button>
                  )}
                </div>
              )}
              <div className="form-row-2">
                <div>
                  <label className="form-label" htmlFor="ent-title">
                    Intitulé du poste *
                  </label>
                  <input
                    id="ent-title"
                    type="text"
                    required
                    minLength={3}
                    className="custom-input no-icon"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="Ex : Étudiant Serveur Weekend"
                  />
                </div>
                <div>
                  <label className="form-label" htmlFor="ent-employer">
                    Entreprise
                  </label>
                  <input
                    id="ent-employer"
                    type="text"
                    className="custom-input no-icon"
                    value={employer}
                    onChange={(e) => setEmployer(e.target.value)}
                    placeholder="Nom de votre entreprise"
                  />
                </div>
              </div>

              <div className="form-row-3">
                <div>
                  <label className="form-label" htmlFor="ent-city">
                    Ville
                  </label>
                  <select
                    id="ent-city"
                    className="custom-select no-icon"
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                  >
                    {BELGIAN_UNIVERSITY_CITIES.map((c) => (
                      <option key={c.value} value={c.value}>
                        {c.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="form-label" htmlFor="ent-sector">
                    Secteur
                  </label>
                  <select
                    id="ent-sector"
                    className="custom-select no-icon"
                    value={sector}
                    onChange={(e) => setSector(e.target.value)}
                  >
                    {SECTORS.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="form-label" htmlFor="ent-contract">
                    Contrat
                  </label>
                  <select
                    id="ent-contract"
                    className="custom-select no-icon"
                    value={contractType}
                    onChange={(e) => setContractType(e.target.value)}
                  >
                    {CONTRACT_TYPES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="form-row-2">
                <div>
                  <label className="form-label" htmlFor="ent-wage">
                    Salaire brut (€/h — min. légal belge 10,00 €/h)
                  </label>
                  <input
                    id="ent-wage"
                    type="number"
                    min={10}
                    step={0.5}
                    required
                    className="custom-input no-icon"
                    value={wage}
                    onChange={(e) => setWage(e.target.value)}
                  />
                </div>
                <div>
                  <span className="form-label">Langues requises (FR / NL / EN)</span>
                  <div className="filter-chips-grid" style={{ marginTop: '0.35rem' }}>
                    {JOB_LANGUAGES.map((lang) => {
                      const active = languages.includes(lang);
                      return (
                        <button
                          key={lang}
                          type="button"
                          aria-pressed={active}
                          className={`filter-chip ${active ? 'active' : ''}`}
                          onClick={() =>
                            setLanguages((prev) =>
                              prev.includes(lang)
                                ? prev.length > 1
                                  ? prev.filter((l) => l !== lang)
                                  : prev
                                : [...prev, lang]
                            )
                          }
                        >
                          {active ? '✓ ' : ''}
                          {lang}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              <div>
                <label className="form-label" htmlFor="ent-desc">
                  Description de la mission *
                </label>
                <textarea
                  id="ent-desc"
                  rows={4}
                  required
                  minLength={5}
                  className="custom-input no-icon"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Décrivez la mission, les horaires, le profil recherché..."
                />
              </div>

              {error && <div style={{ color: 'var(--accent-red)', fontSize: '0.86rem' }}>{error}</div>}

              <div>
                <button type="submit" disabled={submitting} className="btn-primary">
                  {submitting ? 'Enregistrement...' : "➕ Publier l'offre"}
                </button>
              </div>
            </form>
          )}
        </div>
      ) : (
        <div className="tool-box-card">
          <div className="info-grid" style={{ marginTop: 0 }}>
            <article className="info-card">
              <h3>🆓 Découverte</h3>
              <p>
                <strong>0 €</strong> — 1 offre active, vérification Dimona automatique.
              </p>
            </article>
            <article className="info-card">
              <h3>🚀 Pro</h3>
              <p>
                <strong>49 € / mois</strong> — Offres illimitées, mise en avant et suivi des candidatures.
              </p>
            </article>
            <article className="info-card">
              <h3>🏢 Entreprise</h3>
              <p>
                <strong>Sur devis</strong> — Intégration API, multi-sites et accompagnement dédié.
              </p>
            </article>
          </div>
          <div style={{ marginTop: '1.25rem' }}>
            <button type="button" className="btn-primary" onClick={() => setSubTab('post_job')}>
              Commencer à publier
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
