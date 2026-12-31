import { useState } from 'react';
import { authClient } from '../../api/authClient';
import type { AccountType, EnterpriseAdminProfile, StudentAdminProfile } from '../../types';
import { ModalDialog } from './ModalDialog';

export function AdminPasswordResetModal({
  accountType,
  account,
  onClose
}: {
  accountType: AccountType;
  account: EnterpriseAdminProfile | StudentAdminProfile;
  onClose: () => void;
}) {
  const [newPassword, setNewPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const label =
    accountType === 'enterprise'
      ? (account as EnterpriseAdminProfile).companyName
      : (account as StudentAdminProfile).fullName;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSaving(true);
    try {
      await authClient.resetAccountPassword(accountType, account.id, newPassword);
      onClose();
      window.alert(`Mot de passe mis à jour avec succès (BCrypt) pour ${account.email}.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur lors de la mise à jour du mot de passe.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <ModalDialog maxWidth="440px" ariaLabel="Réinitialiser le mot de passe" onClose={onClose}>
      <div style={{ textAlign: 'center', marginBottom: '1.25rem' }}>
        <div className="icon-bubble">🔑</div>
        <h3 style={{ fontSize: '1.25rem', fontWeight: 800 }}>Réinitialiser le mot de passe</h3>
        <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginTop: '0.25rem' }}>
          {label} ({account.email})
        </p>
      </div>

      <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
        <div>
          <label className="form-label" htmlFor="admin-reset-password">Nouveau mot de passe (min. 4 caractères)</label>
          <input
            id="admin-reset-password"
            name="newPassword"
            type="password"
            autoComplete="new-password"
            required
            minLength={4}
            autoFocus
            className="admin-input"
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            placeholder="Nouveau mot de passe"
          />
        </div>
        {error && <div style={{ color: 'var(--accent-red)', fontSize: '0.84rem' }}>{error}</div>}
        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.65rem' }}>
          <button type="button" className="btn-secondary" onClick={onClose}>
            Annuler
          </button>
          <button type="submit" disabled={saving} className="btn-primary">
            💾 Enregistrer (BCrypt)
          </button>
        </div>
      </form>
    </ModalDialog>
  );
}
