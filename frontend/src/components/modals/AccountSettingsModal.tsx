import { useState } from 'react';
import { authClient } from '../../api/authClient';
import type { UserSession } from '../../types';
import { BELGIAN_UNIVERSITY_CITIES, CAMPUSES, SECTORS } from '../../utils/domain';
import { ModalDialog } from './ModalDialog';

type SettingsTab = 'profile' | 'password' | 'danger';

export function AccountSettingsModal({
  user,
  onUserUpdated,
  onAccountDeleted,
  onClose
}: {
  user: UserSession;
  onUserUpdated: (updated: UserSession) => void;
  onAccountDeleted: () => void;
  onClose: () => void;
}) {
  const isStudent = user.role === 'student';
  const [tab, setTab] = useState<SettingsTab>('profile');

  // Profile fields
  const [name, setName] = useState(user.name ?? '');
  const [birthDate, setBirthDate] = useState(user.birthDate ?? '');
  const [university, setUniversity] = useState(user.university || CAMPUSES[0].name);
  const [dimonaHours, setDimonaHours] = useState(String(user.dimonaHoursLogged ?? 0));
  const [cvFilename, setCvFilename] = useState(user.cvFilename ?? '');
  const [companyName, setCompanyName] = useState(user.companyName ?? user.name ?? '');
  const [sector, setSector] = useState(user.sector || 'Horeca');
  const [contactName, setContactName] = useState(user.contactName ?? '');
  const [phone, setPhone] = useState(user.phone ?? '');
  const [city, setCity] = useState(user.city || 'Brussels');
  const [website, setWebsite] = useState(user.website ?? '');
  const [profileSaving, setProfileSaving] = useState(false);
  const [profileMsg, setProfileMsg] = useState<string | null>(null);
  const [profileErr, setProfileErr] = useState<string | null>(null);

  // Password fields
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [passSaving, setPassSaving] = useState(false);
  const [passMsg, setPassMsg] = useState<string | null>(null);
  const [passErr, setPassErr] = useState<string | null>(null);

  // Delete account fields
  const [deletePassword, setDeletePassword] = useState('');
  const [deleting, setDeleting] = useState(false);
  const [deleteErr, setDeleteErr] = useState<string | null>(null);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setProfileMsg(null);
    setProfileErr(null);
    setProfileSaving(true);
    try {
      const updated = isStudent
        ? await authClient.updateAccountProfile({
            name: name.trim(),
            birthDate: birthDate || null,
            university,
            dimonaHoursLogged: Math.max(0, Math.min(1000, Number(dimonaHours) || 0)),
            cvFilename: cvFilename.trim()
          })
        : await authClient.updateAccountProfile({
            companyName: companyName.trim(),
            sector,
            contactName: contactName.trim(),
            phone: phone.trim(),
            city,
            website: website.trim()
          });
      onUserUpdated(updated);
      setProfileMsg('Paramètres enregistrés dans votre compte.');
    } catch (err) {
      setProfileErr(err instanceof Error ? err.message : 'Erreur lors de la sauvegarde.');
    } finally {
      setProfileSaving(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPassMsg(null);
    setPassErr(null);
    if (newPassword !== confirmPassword) {
      setPassErr('Les deux nouveaux mots de passe ne correspondent pas.');
      return;
    }
    setPassSaving(true);
    try {
      await authClient.changeOwnPassword(currentPassword, newPassword);
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setPassMsg('Mot de passe mis à jour avec succès (BCrypt).');
    } catch (err) {
      setPassErr(err instanceof Error ? err.message : 'Impossible de modifier le mot de passe.');
    } finally {
      setPassSaving(false);
    }
  };

  const handleDeleteAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    setDeleteErr(null);
    if (!window.confirm('Supprimer définitivement votre compte ? Cette action est irréversible.')) {
      return;
    }
    setDeleting(true);
    try {
      await authClient.deleteOwnAccount(deletePassword);
      onAccountDeleted();
      onClose();
    } catch (err) {
      setDeleteErr(err instanceof Error ? err.message : 'Impossible de supprimer le compte.');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <ModalDialog maxWidth="560px" ariaLabel="Paramètres du compte" onClose={onClose}>
      <div style={{ marginBottom: '1rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap', marginBottom: '0.35rem' }}>
          <span className="badge badge-dimona">
            {isStudent ? '🎓 Compte Étudiant' : '🏢 Compte Entreprise'}
          </span>
          <span style={{ fontSize: '0.84rem', color: 'var(--text-muted)' }}>{user.email}</span>
        </div>
        <h2 style={{ fontSize: '1.45rem', fontWeight: 800 }}>Paramètres du compte</h2>
      </div>

      <div
        style={{
          display: 'flex',
          gap: '0.45rem',
          marginBottom: '1.25rem',
          borderBottom: '1px solid var(--border-color)',
          paddingBottom: '0.6rem',
          flexWrap: 'wrap'
        }}
      >
        <button
          type="button"
          className={`capsule-item ${tab === 'profile' ? 'active' : ''}`}
          onClick={() => setTab('profile')}
        >
          {isStudent ? '📄 Profil & CV (PDF)' : '🏢 Profil Entreprise'}
        </button>
        <button
          type="button"
          className={`capsule-item ${tab === 'password' ? 'active' : ''}`}
          onClick={() => setTab('password')}
        >
          🔑 Mot de passe
        </button>
        <button
          type="button"
          className={`capsule-item ${tab === 'danger' ? 'active' : ''}`}
          style={tab === 'danger' ? { color: 'var(--accent-red)' } : undefined}
          onClick={() => setTab('danger')}
        >
          🗑️ Supprimer le compte
        </button>
      </div>

      {tab === 'profile' && (
        <form onSubmit={handleSaveProfile} style={{ display: 'flex', flexDirection: 'column', gap: '0.95rem' }}>
          {isStudent ? (
            <>
              <div className="form-row-2">
                <div>
                  <label className="form-label" htmlFor="settings-name">Nom complet *</label>
                  <input
                    id="settings-name"
                    name="name"
                    type="text"
                    required
                    minLength={2}
                    className="custom-input no-icon"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                  />
                </div>
                <div>
                  <label className="form-label" htmlFor="settings-birthdate">Date de naissance</label>
                  <input
                    id="settings-birthdate"
                    name="birthDate"
                    type="date"
                    autoComplete="bday"
                    className="custom-input no-icon"
                    value={birthDate}
                    onChange={(e) => setBirthDate(e.target.value)}
                  />
                </div>
              </div>

              <div className="form-row-2">
                <div>
                  <label className="form-label" htmlFor="settings-university">Université / Campus</label>
                  <select
                    id="settings-university"
                    name="university"
                    className="custom-select no-icon"
                    value={university}
                    onChange={(e) => setUniversity(e.target.value)}
                  >
                    {CAMPUSES.map((c) => (
                      <option key={c.name} value={c.name}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="form-label" htmlFor="settings-dimona">Heures Dimona déjà prestées</label>
                  <input
                    id="settings-dimona"
                    name="dimonaHoursLogged"
                    type="number"
                    min={0}
                    max={1000}
                    className="custom-input no-icon"
                    value={dimonaHours}
                    onChange={(e) => setDimonaHours(e.target.value)}
                  />
                </div>
              </div>

              <div className="stat-panel" style={{ padding: '1rem' }}>
                <label className="form-label" htmlFor="settings-cv-file">
                  CV par défaut (PDF) — réutilisé automatiquement lors de vos candidatures
                </label>
                {cvFilename && (
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: '0.5rem',
                      marginBottom: '0.6rem',
                      padding: '0.5rem 0.75rem',
                      background: '#ffffff',
                      border: '1px solid var(--border-color)',
                      borderRadius: '8px',
                      fontSize: '0.86rem'
                    }}
                  >
                    <span>📄 <strong>{cvFilename}</strong></span>
                    <button
                      type="button"
                      className="btn-secondary"
                      style={{ height: '30px', padding: '0 0.65rem', fontSize: '0.78rem' }}
                      onClick={() => setCvFilename('')}
                    >
                      Retirer
                    </button>
                  </div>
                )}
                <input
                  id="settings-cv-file"
                  name="cvFile"
                  type="file"
                  accept=".pdf,.doc,.docx"
                  className="custom-input no-icon"
                  style={{ paddingTop: '0.55rem' }}
                  onChange={(e) => {
                    const picked = e.target.files?.[0]?.name;
                    if (picked) setCvFilename(picked);
                  }}
                />
              </div>
            </>
          ) : (
            <>
              <div className="form-row-2">
                <div>
                  <label className="form-label" htmlFor="settings-company">Nom de l'entreprise *</label>
                  <input
                    id="settings-company"
                    name="companyName"
                    type="text"
                    required
                    minLength={2}
                    className="custom-input no-icon"
                    value={companyName}
                    onChange={(e) => setCompanyName(e.target.value)}
                  />
                </div>
                <div>
                  <label className="form-label" htmlFor="settings-contact-name">Contact RH / Responsable</label>
                  <input
                    id="settings-contact-name"
                    name="contactName"
                    type="text"
                    className="custom-input no-icon"
                    value={contactName}
                    onChange={(e) => setContactName(e.target.value)}
                    placeholder="Sophie Laurent"
                  />
                </div>
              </div>
              <div className="form-row-2">
                <div>
                  <label className="form-label" htmlFor="settings-phone">Téléphone</label>
                  <input
                    id="settings-phone"
                    name="phone"
                    type="tel"
                    className="custom-input no-icon"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+32 2 123 45 67"
                  />
                </div>
                <div>
                  <label className="form-label" htmlFor="settings-city">Ville (Belgique)</label>
                  <select
                    id="settings-city"
                    name="city"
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
              </div>
              <div className="form-row-2">
                <div>
                  <label className="form-label" htmlFor="settings-sector">Secteur</label>
                  <select
                    id="settings-sector"
                    name="sector"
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
                  <label className="form-label" htmlFor="settings-vat">N° TVA / BCE</label>
                  <input
                    id="settings-vat"
                    type="text"
                    disabled
                    className="custom-input no-icon"
                    value={user.vatNumber || ''}
                  />
                </div>
              </div>
              <div>
                <label className="form-label" htmlFor="settings-website">Site web (optionnel)</label>
                <input
                  id="settings-website"
                  name="website"
                  type="url"
                  className="custom-input no-icon"
                  value={website}
                  onChange={(e) => setWebsite(e.target.value)}
                  placeholder="https://votre-entreprise.be"
                />
              </div>
            </>
          )}

          {profileErr && <div style={{ color: 'var(--accent-red)', fontSize: '0.85rem' }}>{profileErr}</div>}
          {profileMsg && <div style={{ color: 'var(--accent-emerald)', fontSize: '0.86rem', fontWeight: 600 }}>✓ {profileMsg}</div>}

          <button type="submit" disabled={profileSaving} className="btn-primary" style={{ width: '100%' }}>
            {profileSaving ? 'Enregistrement...' : '💾 Enregistrer les modifications'}
          </button>
        </form>
      )}

      {tab === 'password' && (
        <form onSubmit={handleChangePassword} style={{ display: 'flex', flexDirection: 'column', gap: '0.95rem' }}>
          <div>
            <label className="form-label" htmlFor="settings-curr-pass">Mot de passe actuel *</label>
            <input
              id="settings-curr-pass"
              name="currentPassword"
              type="password"
              autoComplete="current-password"
              required
              className="custom-input no-icon"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              placeholder="••••••••"
            />
          </div>
          <div>
            <label className="form-label" htmlFor="settings-new-pass">Nouveau mot de passe (min. 4 caractères) *</label>
            <input
              id="settings-new-pass"
              name="newPassword"
              type="password"
              autoComplete="new-password"
              required
              minLength={4}
              className="custom-input no-icon"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="••••••••"
            />
          </div>
          <div>
            <label className="form-label" htmlFor="settings-confirm-pass">Confirmer le nouveau mot de passe *</label>
            <input
              id="settings-confirm-pass"
              name="confirmPassword"
              type="password"
              autoComplete="new-password"
              required
              minLength={4}
              className="custom-input no-icon"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="••••••••"
            />
          </div>

          {passErr && <div style={{ color: 'var(--accent-red)', fontSize: '0.85rem' }}>{passErr}</div>}
          {passMsg && <div style={{ color: 'var(--accent-emerald)', fontSize: '0.86rem', fontWeight: 600 }}>✓ {passMsg}</div>}

          <button type="submit" disabled={passSaving} className="btn-primary" style={{ width: '100%' }}>
            {passSaving ? 'Mise à jour...' : '🔑 Mettre à jour le mot de passe'}
          </button>
        </form>
      )}

      {tab === 'danger' && (
        <form onSubmit={handleDeleteAccount} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          <div className="stat-panel warn" style={{ fontSize: '0.88rem' }}>
            <strong>⚠️ Suppression définitive du compte</strong>
            <p style={{ marginTop: '0.35rem' }}>
              Votre compte ({user.email}) ainsi que vos sessions actives seront supprimés définitivement de la base de
              données.
            </p>
          </div>
          <div>
            <label className="form-label" htmlFor="settings-delete-pass">
              Confirmez votre mot de passe actuel *
            </label>
            <input
              id="settings-delete-pass"
              name="currentPassword"
              type="password"
              autoComplete="current-password"
              required
              className="custom-input no-icon"
              value={deletePassword}
              onChange={(e) => setDeletePassword(e.target.value)}
              placeholder="••••••••"
            />
          </div>
          {deleteErr && <div style={{ color: 'var(--accent-red)', fontSize: '0.85rem' }}>{deleteErr}</div>}
          <button
            type="submit"
            disabled={deleting}
            className="btn-primary"
            style={{ width: '100%', background: 'var(--accent-red)' }}
          >
            {deleting ? 'Suppression...' : '🗑️ Supprimer définitivement mon compte'}
          </button>
        </form>
      )}
    </ModalDialog>
  );
}
