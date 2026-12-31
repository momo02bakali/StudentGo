import { useState } from 'react';
import type { JobOffer, JobWritePayload } from '../../types';
import { CONTRACT_TYPES, SECTORS } from '../../utils/domain';
import { ModalDialog } from './ModalDialog';

export function AdminJobEditorModal({
  existingJob,
  onSave,
  onClose
}: {
  existingJob: JobOffer | null;
  onSave: (id: string | null, payload: JobWritePayload) => Promise<void>;
  onClose: () => void;
}) {
  const isEdit = Boolean(existingJob);
  const [title, setTitle] = useState(existingJob?.title ?? '');
  const [employer, setEmployer] = useState(existingJob?.employer ?? '');
  const [city, setCity] = useState(existingJob?.city ?? 'Brussels');
  const [sector, setSector] = useState(existingJob?.sector ?? 'Horeca');
  const [contractType, setContractType] = useState(existingJob?.contractType ?? 'Dimona 650h');
  const [wage, setWage] = useState(String(existingJob?.wage ?? 14.5));
  const [bilingual, setBilingual] = useState(Boolean(existingJob?.bilingual ?? true));
  const [description, setDescription] = useState(existingJob?.description ?? '');
  const [requirements, setRequirements] = useState(
    (existingJob?.requirements ?? ['Statut étudiant en règle', 'Ponctualité']).join(', ')
  );
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSaving(true);
    try {
      const wageVal = parseFloat(wage.replace(',', '.')) || 14.0;
      const reqList = requirements
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);

      await onSave(existingJob?.id ?? null, {
        title: title.trim(),
        employer: employer.trim(),
        city: city.trim(),
        sector,
        contractType,
        wage: wageVal,
        bilingual,
        description: description.trim(),
        requirements: reqList,
        verified: true,
        status: 'approved'
      });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur lors de la sauvegarde.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <ModalDialog
      maxWidth="640px"
      ariaLabel={isEdit ? "Éditer une offre d'emploi" : "Créer une offre d'emploi"}
      onClose={onClose}
    >
      <div
        style={{
          marginBottom: '1.25rem',
          borderBottom: '1px solid var(--border-color)',
          paddingBottom: '0.85rem'
        }}
      >
        <h3 style={{ fontSize: '1.25rem', fontWeight: 800 }}>
          {isEdit ? "✏️ Éditeur Maître — Offre d'Emploi" : "➕ Créer une Nouvelle Offre d'Emploi"}
        </h3>
        <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
          {isEdit && existingJob ? `Identifiant : ${existingJob.id}` : 'Publication directe via jobs-service'}
        </span>
      </div>

      <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
        <div>
          <label className="form-label" htmlFor="admin-job-title">Intitulé du Poste</label>
          <input
            id="admin-job-title"
            name="title"
            type="text"
            required
            minLength={3}
            className="admin-input"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />
        </div>

        <div className="form-row-2">
          <div>
            <label className="form-label" htmlFor="admin-job-employer">Employeur / Entreprise</label>
            <input
              id="admin-job-employer"
              name="employer"
              type="text"
              required
              className="admin-input"
              value={employer}
              onChange={(e) => setEmployer(e.target.value)}
            />
          </div>
          <div>
            <label className="form-label" htmlFor="admin-job-city">Ville / Commune (Belgique)</label>
            <input
              id="admin-job-city"
              name="city"
              type="text"
              required
              className="admin-input"
              value={city}
              onChange={(e) => setCity(e.target.value)}
            />
          </div>
        </div>

        <div className="form-row-2">
          <div>
            <label className="form-label" htmlFor="admin-job-wage">Salaire Brut (€/h)</label>
            <input
              id="admin-job-wage"
              name="wage"
              type="text"
              required
              className="admin-input"
              value={wage}
              onChange={(e) => setWage(e.target.value)}
            />
          </div>
          <div>
            <label className="form-label" htmlFor="admin-job-sector">Secteur</label>
            <select id="admin-job-sector" name="sector" className="admin-input" value={sector} onChange={(e) => setSector(e.target.value)}>
              {SECTORS.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label className="form-label" htmlFor="admin-job-contract">Contrat</label>
          <select
            id="admin-job-contract"
            name="contractType"
            className="admin-input"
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

        <div>
          <label className="form-label" htmlFor="admin-job-desc">Description Complète</label>
          <textarea
            id="admin-job-desc"
            name="description"
            rows={3}
            required
            minLength={5}
            className="admin-input"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />
        </div>

        <div>
          <label className="form-label" htmlFor="admin-job-reqs">Prérequis (séparés par des virgules)</label>
          <input
            id="admin-job-reqs"
            name="requirements"
            type="text"
            className="admin-input"
            value={requirements}
            onChange={(e) => setRequirements(e.target.value)}
          />
        </div>

        <label className="checkbox-label" htmlFor="admin-job-bilingual">
          <input
            id="admin-job-bilingual"
            name="bilingual"
            type="checkbox"
            className="checkbox-input"
            checked={bilingual}
            onChange={(e) => setBilingual(e.target.checked)}
          />
          <span>Bilingue FR/NL requis</span>
        </label>

        {error && <div style={{ color: 'var(--accent-red)', fontSize: '0.84rem' }}>{error}</div>}

        <div
          style={{
            display: 'flex',
            justifyContent: 'flex-end',
            gap: '0.65rem',
            borderTop: '1px solid var(--border-color)',
            paddingTop: '1rem'
          }}
        >
          <button type="button" className="btn-secondary" onClick={onClose}>
            Annuler
          </button>
          <button type="submit" disabled={saving} className="btn-primary">
            {isEdit ? '💾 Enregistrer Modifications' : '➕ Publier Immédiatement'}
          </button>
        </div>
      </form>
    </ModalDialog>
  );
}
