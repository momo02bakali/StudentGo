import type { DimonaQuotaSummary, JobFilterOptions, JobOffer } from '../types';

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

export const CAMPUSES: ReadonlyArray<{ name: string; key: string }> = [
  { name: 'ULB Solbosch / VUB (Bruxelles)', key: 'brussels' },
  { name: 'UCLouvain (Louvain-la-Neuve)', key: 'louvain' },
  { name: 'KU Leuven Campus (Leuven)', key: 'leuven' },
  { name: 'UGent Campus (Gent)', key: 'ghent' },
  { name: 'UNamur Campus (Namur)', key: 'namur' },
  { name: 'ULiège Place 20-Août (Liège)', key: 'liege' }
];

export function normalizeCityKey(cityStr = ''): string {
  const c = cityStr.toLowerCase().trim();
  if (c.includes('brussel') || c.includes('bruxelles')) return 'brussels';
  if (c.includes('louvain')) return 'louvain';
  if (c.includes('leuven')) return 'leuven';
  if (c.includes('ghent') || c.includes('gent')) return 'ghent';
  if (c.includes('namur')) return 'namur';
  if (c.includes('liège') || c.includes('liege')) return 'liege';
  return c;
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
  let result = jobs.filter((j) => j.status === 'approved');

  if (filters.activeTab === 'saved') {
    result = result.filter((j) => filters.savedJobIds.includes(j.id));
  }

  const q = filters.searchTerm.toLowerCase().trim();
  if (q) {
    result = result.filter(
      (j) =>
        j.title.toLowerCase().includes(q) ||
        j.employer.toLowerCase().includes(q) ||
        j.description.toLowerCase().includes(q)
    );
  }

  if (filters.selectedCity) {
    const cityQ = filters.selectedCity.toLowerCase();
    result = result.filter((j) => j.city.toLowerCase().includes(cityQ));
  }

  if (filters.selectedSector) {
    result = result.filter((j) => j.sector === filters.selectedSector);
  }

  if (filters.bilingualOnly) {
    result = result.filter((j) => j.bilingual);
  }

  if (filters.maxCommute > 0) {
    result = result.filter((j) => j.commuteMinutes <= filters.maxCommute);
  }

  if (filters.sortBy === 'pay') {
    return [...result].sort((a, b) => b.wage - a.wage);
  }
  if (filters.sortBy === 'commute') {
    return [...result].sort((a, b) => a.commuteMinutes - b.commuteMinutes);
  }
  return result;
}
