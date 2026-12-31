import { useState } from 'react';
import { jobsClient } from '../../api/jobsClient';
import { ModalDialog } from './ModalDialog';

export function JobAlertSubscriptionModal({
  t,
  selectedCity,
  selectedSector,
  onClose
}: {
  t: Record<string, string>;
  selectedCity: string;
  selectedSector: string;
  onClose: () => void;
}) {
  const [email, setEmail] = useState('');
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      await jobsClient.subscribeAlert(email.trim(), { city: selectedCity, sector: selectedSector });
      setDone(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erreur lors de l'abonnement.");
    }
  };

  return (
    <ModalDialog maxWidth="480px" ariaLabel={t.createAlert} onClose={onClose}>
      <div style={{ textAlign: 'center', marginBottom: '1.25rem' }}>
        <div className="icon-bubble">🔔</div>
        <h2 style={{ fontSize: '1.45rem', fontWeight: 800 }}>{t.createAlert}</h2>
        <p style={{ fontSize: '0.9rem', color: 'var(--text-muted)' }}>
          Recevez les nouveaux jobs étudiants correspondant à votre campus.
        </p>
      </div>

      {done ? (
        <div className="success-box">
          <h4 style={{ fontWeight: 800, color: 'var(--accent-emerald)' }}>✓ Abonnement Confirmé !</h4>
          <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginTop: '0.25rem' }}>
            Les alertes seront envoyées à <strong>{email}</strong>.
          </p>
        </div>
      ) : (
        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          <div>
            <label className="form-label" htmlFor="alert-email">Votre Adresse E-mail :</label>
            <input
              id="alert-email"
              name="email"
              type="email"
              autoComplete="email"
              required
              className="custom-input no-icon"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder={t.emailPlaceholder}
            />
          </div>
          {error && <div style={{ color: 'var(--accent-red)', fontSize: '0.85rem' }}>{error}</div>}
          <button type="submit" className="btn-primary" style={{ width: '100%' }}>
            {t.subscribe}
          </button>
        </form>
      )}
    </ModalDialog>
  );
}
