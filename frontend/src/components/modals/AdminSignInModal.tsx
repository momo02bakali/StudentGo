import { useState } from 'react';
import { authClient } from '../../api/authClient';
import { ModalDialog } from './ModalDialog';

export function AdminSignInModal({
  onAdminAuthenticated,
  onClose
}: {
  onAdminAuthenticated: (admin: { username: string; name: string }) => void;
  onClose: () => void;
}) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const admin = await authClient.adminLogin(username.trim(), password);
      onAdminAuthenticated(admin);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Identifiant ou mot de passe erroné.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <ModalDialog maxWidth="440px" ariaLabel="Console d'Administration" onClose={onClose}>
      <div style={{ textAlign: 'center', marginBottom: '1.5rem' }}>
        <div
          className="icon-bubble"
          style={{ background: '#fef3c7', borderColor: '#fde68a', color: '#d97706' }}
        >
          🛡️
        </div>
        <h3 style={{ fontSize: '1.35rem', fontWeight: 800 }}>Console d'Administration</h3>
        <p style={{ fontSize: '0.84rem', color: 'var(--text-muted)', marginTop: '0.25rem' }}>
          Portail sécurisé réservé aux administrateurs de StudentGo.be
        </p>
      </div>

      <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
        <div>
          <label className="form-label" htmlFor="admin-username">Nom d'utilisateur</label>
          <input
            id="admin-username"
            name="username"
            type="text"
            autoComplete="username"
            required
            autoFocus
            className="admin-input"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            placeholder="Nom d'utilisateur"
          />
        </div>
        <div>
          <label className="form-label" htmlFor="admin-password">Mot de passe</label>
          <input
            id="admin-password"
            name="password"
            type="password"
            autoComplete="current-password"
            required
            className="admin-input"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="••••••••••••"
          />
        </div>
        {error && <div style={{ color: 'var(--accent-red)', fontSize: '0.82rem' }}>{error}</div>}
        <button
          type="submit"
          disabled={loading}
          className="action-pill action-pill-cta"
          style={{ width: '100%', height: '44px', justifyContent: 'center' }}
        >
          {loading ? 'Vérification...' : '⌨️ Valider & Déverrouiller'}
        </button>
      </form>
    </ModalDialog>
  );
}
