import { useState } from 'react';
import { ModalDialog } from './ModalDialog';

export function LegalInfoModal({
  initialTab,
  onClose
}: {
  initialTab: 'mentions' | 'rgpd' | 'cgu';
  onClose: () => void;
}) {
  const [tab, setTab] = useState<'mentions' | 'rgpd' | 'cgu'>(initialTab);

  return (
    <ModalDialog maxWidth="720px" ariaLabel="Informations Légales et RGPD" onClose={onClose}>
      <h2 style={{ fontSize: '1.45rem', fontWeight: 800, marginBottom: '1rem' }}>
        Informations Légales &amp; RGPD
      </h2>
      <div
        style={{
          display: 'flex',
          gap: '0.5rem',
          marginBottom: '1.25rem',
          borderBottom: '1px solid var(--border-color)',
          paddingBottom: '0.5rem',
          flexWrap: 'wrap'
        }}
      >
        <button
          type="button"
          className={`capsule-item ${tab === 'mentions' ? 'active' : ''}`}
          onClick={() => setTab('mentions')}
        >
          Mentions Légales
        </button>
        <button
          type="button"
          className={`capsule-item ${tab === 'rgpd' ? 'active' : ''}`}
          onClick={() => setTab('rgpd')}
        >
          Politique RGPD
        </button>
        <button
          type="button"
          className={`capsule-item ${tab === 'cgu' ? 'active' : ''}`}
          onClick={() => setTab('cgu')}
        >
          CGU &amp; Dimona 650h
        </button>
      </div>

      <div style={{ color: 'var(--text-muted)', fontSize: '0.92rem', lineHeight: 1.65 }}>
        {tab === 'rgpd' && (
          <>
            <h3 style={{ color: 'var(--text-main)', marginBottom: '0.5rem' }}>
              1. Conformité RGPD (UE 2016/679) &amp; APD Belgique
            </h3>
            <p style={{ marginBottom: '1rem' }}>
              Les mots de passe sont chiffrés via BCrypt et les jetons administrateur sont hachés via SHA-256.
              Vos données ne sont jamais revendues.
            </p>
            <h3 style={{ color: 'var(--text-main)', marginBottom: '0.5rem' }}>2. Conservation &amp; Droits</h3>
            <p>Droit d'accès, de rectification et d'effacement sur simple demande à dpo@studentgo.be.</p>
          </>
        )}
        {tab === 'cgu' && (
          <>
            <h3 style={{ color: 'var(--text-main)', marginBottom: '0.5rem' }}>
              1. Contingent Légal Dimona 650 Heures
            </h3>
            <p style={{ marginBottom: '1rem' }}>
              Les offres publiées respectent la réglementation du SPF Emploi et de l'ONSS relative au contingent
              annuel de 650 heures à cotisation réduite (2,71%).
            </p>
            <h3 style={{ color: 'var(--text-main)', marginBottom: '0.5rem' }}>2. Salaire Minimum</h3>
            <p>Le barème minimum légal belge (≥ 10,00 €/h) est contrôlé côté client et côté serveur.</p>
          </>
        )}
        {tab === 'mentions' && (
          <>
            <h3 style={{ color: 'var(--text-main)', marginBottom: '0.5rem' }}>1. Projet Académique (Fins d'Études)</h3>
            <p style={{ marginBottom: '0.75rem' }}>
              <strong>StudentGo.be</strong> est un prototype pédagogique développé dans le cadre du cours{' '}
              <em>Projet d'intégration de développement</em> (EAFC Namur-Cadets). Toutes les offres, sociétés et
              données présentées sont fictives et publiées uniquement à titre de démonstration technique.
            </p>
            <h3 style={{ color: 'var(--text-main)', marginBottom: '0.5rem' }}>2. Architecture</h3>
            <p>
              Interface React + TypeScript connectée à deux micro-services Java Spring Boot (Flyway + SQL)
              déployés en conteneurs Docker versionnés.
            </p>
          </>
        )}
      </div>
    </ModalDialog>
  );
}
