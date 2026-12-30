import type { DimonaQuotaSummary, JobFilterOptions, JobLanguage, JobOffer } from '../types';

const SCAM_KEYWORDS: readonly string[] = [
  'crypto',
  'telegram',
  'whatsapp only',
  'avance de frais',
  'pay before',
  'easy money',
  'travail domicile sans diplome',
  'gagnez 5000€',
  'invest',
  'argent facile',
  'virement urgent',
  'cheque de banque'
];

export const SECTORS: readonly string[] = [
  'Horeca',
  'Retail',
  'Office/Admin',
  'Tech',
  'Event',
  'Tutoring',
  'Healthcare',
  'Logistics'
];

export const CONTRACT_TYPES: readonly string[] = [
  'Dimona 650h',
  'Dimona 475h',
  'Flexi-job',
  'Student Internship',
  'Weekend Job',
  'Summer Job'
];

export const JOB_LANGUAGES: readonly JobLanguage[] = ['FR', 'NL', 'EN'];

export const BELGIAN_UNIVERSITY_CITIES: ReadonlyArray<{ key: string; label: string; value: string }> = [
  { key: 'brussels', label: 'Bruxelles', value: 'Brussels' },
  { key: 'antwerp', label: 'Anvers', value: 'Antwerp' },
  { key: 'ghent', label: 'Gent', value: 'Ghent' },
  { key: 'leuven', label: 'Leuven', value: 'Leuven' },
  { key: 'louvain', label: 'Louvain-la-Neuve', value: 'Louvain-la-Neuve' },
  { key: 'liege', label: 'Liège', value: 'Liège' },
  { key: 'namur', label: 'Namur', value: 'Namur' },
  { key: 'mons', label: 'Mons', value: 'Mons' },
  { key: 'charleroi', label: 'Charleroi', value: 'Charleroi' },
  { key: 'hasselt', label: 'Hasselt', value: 'Hasselt' },
  { key: 'brugge', label: 'Brugge', value: 'Brugge' }
];

export const CAMPUSES: ReadonlyArray<{ name: string; key: string }> = [
  { name: 'ULB Solbosch / VUB (Bruxelles)', key: 'brussels' },
  { name: 'UCLouvain (Louvain-la-Neuve)', key: 'louvain' },
  { name: 'KU Leuven Campus (Leuven)', key: 'leuven' },
  { name: 'UGent Campus (Gent)', key: 'ghent' },
  { name: 'UAntwerpen Campus (Anvers)', key: 'antwerp' },
  { name: 'UNamur / EAFC Namur-Cadets (Namur)', key: 'namur' },
  { name: 'ULiège Place 20-Août (Liège)', key: 'liege' },
  { name: 'UMONS Campus (Mons)', key: 'mons' },
  { name: 'Charleroi Campus (ULB / UMONS)', key: 'charleroi' },
  { name: 'UHasselt Campus (Hasselt)', key: 'hasselt' }
];

export function normalizeCityKey(cityStr = ''): string {
  const c = cityStr.toLowerCase().trim();
  if (c.includes('brussel') || c.includes('bruxelles')) return 'brussels';
  if (c.includes('antwerp') || c.includes('anvers')) return 'antwerp';
  if (c.includes('louvain')) return 'louvain';
  if (c.includes('leuven')) return 'leuven';
  if (c.includes('ghent') || c.includes('gent') || c.includes('gand')) return 'ghent';
  if (c.includes('namur') || c.includes('namen')) return 'namur';
  if (c.includes('liège') || c.includes('liege') || c.includes('luik')) return 'liege';
  if (c.includes('mons') || c.includes('bergen')) return 'mons';
  if (c.includes('charleroi')) return 'charleroi';
  if (c.includes('hasselt')) return 'hasselt';
  if (c.includes('brugge') || c.includes('bruges')) return 'brugge';
  return c;
}

/**
 * Returns normalized uppercase language codes required by a job offer.
 */
export function getJobLanguages(job: Pick<JobOffer, 'languages' | 'bilingual'>): JobLanguage[] {
  if (job.languages && job.languages.length > 0) {
    const valid = job.languages
      .map((l) => l.trim().toUpperCase())
      .filter((l): l is JobLanguage => l === 'FR' || l === 'NL' || l === 'EN');
    if (valid.length > 0) return Array.from(new Set(valid));
  }
  return job.bilingual ? ['FR', 'NL'] : ['FR'];
}

export function formatHourlyWage(wage: number): string {
  const num = Number.isFinite(wage) ? wage : 0;
  return `€${num.toFixed(2)}`;
}

export function calculateDimonaQuota(loggedInput: number | string = 0, maxQuota = 650): DimonaQuotaSummary {
  const parsed = Number(loggedInput);
  const hours = Math.max(0, Math.min(1000, Number.isFinite(parsed) ? parsed : 0));
  const remaining = Math.max(0, maxQuota - hours);
  const percentage = Math.min(100, Math.round((hours / maxQuota) * 100));
  const savings = (Math.min(hours, maxQuota) * 14.5 * (0.1307 - 0.0271)).toFixed(2);

  return {
    loggedHours: hours,
    remainingHours: remaining,
    percentageUsed: percentage,
    isExceeded: hours > maxQuota,
    estimatedTaxSavings: savings
  };
}

export function detectScamKeywords(
  title = '',
  description = ''
): { isScam: boolean; scamScore: number; flaggedKeyword: string | null } {
  const combined = `${title} ${description}`.toLowerCase();
  for (const kw of SCAM_KEYWORDS) {
    if (combined.includes(kw)) {
      return { isScam: true, scamScore: 90, flaggedKeyword: kw };
    }
  }
  return { isScam: false, scamScore: 0, flaggedKeyword: null };
}

export function isValidEmail(email = ''): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
}

export function isValidBelgianVAT(vatNumber = ''): boolean {
  const digits = vatNumber.replace(/[^0-9]/g, '');
  return digits.length === 10;
}

export function isValidWage(wage: number): boolean {
  return Number.isFinite(wage) && wage >= 10.0;
}

export function filterAndSortJobs(jobs: readonly JobOffer[], filters: JobFilterOptions): JobOffer[] {
  const indexed = jobs
    .map((job, idx) => ({ job, idx }))
    .filter(({ job }) => job.status === 'approved');

  let result = indexed;

  if (filters.activeTab === 'saved') {
    result = result.filter(({ job }) => filters.savedJobIds.includes(job.id));
  }

  const q = filters.searchTerm.toLowerCase().trim();
  if (q) {
    result = result.filter(
      ({ job }) =>
        job.title.toLowerCase().includes(q) ||
        job.employer.toLowerCase().includes(q) ||
        job.city.toLowerCase().includes(q) ||
        job.description.toLowerCase().includes(q)
    );
  }

  // Multi-select city filter: matches any selected Belgian university city.
  if (filters.selectedCities.length > 0) {
    const allowedKeys = new Set(filters.selectedCities.map((c) => normalizeCityKey(c)));
    result = result.filter(({ job }) => allowedKeys.has(normalizeCityKey(job.city)));
  }

  if (filters.selectedSector) {
    result = result.filter(({ job }) => job.sector === filters.selectedSector);
  }

  // Spoken-language filter: keeps jobs whose required languages are all covered by the user's selected languages.
  if (filters.selectedLanguages.length > 0) {
    const spoken = new Set(filters.selectedLanguages);
    result = result.filter(({ job }) => getJobLanguages(job).every((lang) => spoken.has(lang)));
  }

  const getTimestamp = (job: JobOffer): number | null => {
    if (!job.createdAt) return null;
    const ts = Date.parse(job.createdAt);
    return Number.isFinite(ts) ? ts : null;
  };

  if (filters.sortBy === 'pay_desc') {
    return [...result]
      .sort((a, b) => b.job.wage - a.job.wage || a.idx - b.idx)
      .map(({ job }) => job);
  }
  if (filters.sortBy === 'pay_asc') {
    return [...result]
      .sort((a, b) => a.job.wage - b.job.wage || a.idx - b.idx)
      .map(({ job }) => job);
  }
  if (filters.sortBy === 'oldest') {
    return [...result]
      .sort((a, b) => {
        const ta = getTimestamp(a.job);
        const tb = getTimestamp(b.job);
        if (ta !== null && tb !== null && ta !== tb) return ta - tb;
        return b.idx - a.idx;
      })
      .map(({ job }) => job);
  }

  // Default: 'newest'
  return [...result]
    .sort((a, b) => {
      const ta = getTimestamp(a.job);
      const tb = getTimestamp(b.job);
      if (ta !== null && tb !== null && ta !== tb) return tb - ta;
      return a.idx - b.idx;
    })
    .map(({ job }) => job);
}
