import { describe, expect, it } from 'vitest';
import type { JobFilterOptions, JobOffer } from '../types';
import {
  calculateDimonaQuota,
  detectScamKeywords,
  filterAndSortJobs,
  formatHourlyWage,
  getJobLanguages,
  isValidBelgianVAT,
  isValidEmail,
  isValidWage,
  normalizeCityKey
} from '../utils/domain';

const defaultFilters: JobFilterOptions = {
  activeTab: 'jobs',
  savedJobIds: [],
  searchTerm: '',
  selectedCities: [],
  selectedSector: '',
  selectedLanguages: [],
  sortBy: 'newest'
};

function makeJob(overrides: Partial<JobOffer> & { id: string }): JobOffer {
  return {
    title: 'Student Barista',
    employer: 'Belga',
    city: 'Brussels',
    sector: 'Horeca',
    contractType: 'Dimona 650h',
    wage: 14.0,
    bilingual: false,
    languages: ['FR'],
    description: 'Service en salle',
    requirements: [],
    source: 'Direct',
    verified: true,
    scamScore: 0,
    status: 'approved',
    createdAt: '2026-12-01T10:00:00',
    ...overrides
  };
}

describe('StudentGo Frontend Domain Logic', () => {
  it('normalizes Belgian bilingual city names across FR, NL, and EN spellings', () => {
    expect(normalizeCityKey('Bruxelles (Ixelles)')).toBe('brussels');
    expect(normalizeCityKey('Brussels Center')).toBe('brussels');
    expect(normalizeCityKey('Anvers / Antwerpen')).toBe('antwerp');
    expect(normalizeCityKey('Gent-Zeehaven')).toBe('ghent');
    expect(normalizeCityKey('Gand Centre')).toBe('ghent');
    expect(normalizeCityKey('Louvain-la-Neuve')).toBe('louvain');
    expect(normalizeCityKey('Leuven')).toBe('leuven');
    expect(normalizeCityKey('Liège')).toBe('liege');
    expect(normalizeCityKey('Luik')).toBe('liege');
    expect(normalizeCityKey('Namur')).toBe('namur');
    expect(normalizeCityKey('Namen')).toBe('namur');
    expect(normalizeCityKey('Mons')).toBe('mons');
    expect(normalizeCityKey('Bergen')).toBe('mons');
    expect(normalizeCityKey('Charleroi')).toBe('charleroi');
    expect(normalizeCityKey('Hasselt')).toBe('hasselt');
    expect(normalizeCityKey('Bruges')).toBe('brugge');
    expect(normalizeCityKey('Brugge')).toBe('brugge');
    expect(normalizeCityKey('  Tournai  ')).toBe('tournai');
  });

  it('resolves normalized job language lists with bilingual fallback', () => {
    expect(getJobLanguages({ languages: ['fr', ' EN ', 'fr', 'DE'], bilingual: false })).toEqual(['FR', 'EN']);
    expect(getJobLanguages({ languages: [], bilingual: true })).toEqual(['FR', 'NL']);
    expect(getJobLanguages({ languages: [], bilingual: false })).toEqual(['FR']);
  });

  it('computes Dimona 650h quota, boundary, clamping, and ONSS savings accurately', () => {
    const quota = calculateDimonaQuota(130, 650);
    expect(quota.loggedHours).toBe(130);
    expect(quota.remainingHours).toBe(520);
    expect(quota.percentageUsed).toBe(20);
    expect(quota.isExceeded).toBe(false);
    expect(Number(quota.estimatedTaxSavings)).toBeGreaterThan(0);

    const exactLimit = calculateDimonaQuota(650, 650);
    expect(exactLimit.isExceeded).toBe(false);
    expect(exactLimit.remainingHours).toBe(0);
    expect(exactLimit.percentageUsed).toBe(100);

    const exceeded = calculateDimonaQuota(700, 650);
    expect(exceeded.isExceeded).toBe(true);
    expect(exceeded.remainingHours).toBe(0);
    expect(exceeded.estimatedTaxSavings).toBe(exactLimit.estimatedTaxSavings);

    expect(calculateDimonaQuota(-25, 650).loggedHours).toBe(0);
    expect(calculateDimonaQuota('not-a-number', 650).loggedHours).toBe(0);
    expect(calculateDimonaQuota(1500, 650).loggedHours).toBe(1000);
  });

  it('validates hourly wage formatting, Belgian VAT, email, minimum wage, and scam keywords', () => {
    expect(formatHourlyWage(14.5)).toBe('€14.50');
    expect(formatHourlyWage(Number.NaN)).toBe('€0.00');

    expect(isValidBelgianVAT('BE 0123.456.789')).toBe(true);
    expect(isValidBelgianVAT('0477472701')).toBe(true);
    expect(isValidBelgianVAT('12345')).toBe(false);

    expect(isValidEmail('student@ulb.be')).toBe(true);
    expect(isValidEmail('invalid')).toBe(false);

    expect(isValidWage(10.0)).toBe(true);
    expect(isValidWage(9.99)).toBe(false);
    expect(isValidWage(Number.NaN)).toBe(false);

    const clean = detectScamKeywords('Student Job', 'Service au café');
    expect(clean).toEqual({ isScam: false, scamScore: 0, flaggedKeyword: null });

    const scam = detectScamKeywords('Fast Money', 'Avance de frais via Telegram');
    expect(scam.isScam).toBe(true);
    expect(scam.scamScore).toBe(90);
    expect(scam.flaggedKeyword).toBeTruthy();
  });

  it('filters out pending moderation offers and filters by saved job IDs', () => {
    const sample = [
      makeJob({ id: '1', status: 'approved' }),
      makeJob({ id: '2', status: 'approved' }),
      makeJob({ id: '3', status: 'pending_moderation' })
    ];

    const publicJobs = filterAndSortJobs(sample, defaultFilters);
    expect(publicJobs.map((j) => j.id)).toEqual(['1', '2']);

    const savedJobs = filterAndSortJobs(sample, {
      ...defaultFilters,
      activeTab: 'saved',
      savedJobIds: ['2', '3']
    });
    expect(savedJobs.map((j) => j.id)).toEqual(['2']);
  });

  it('matches search terms across title, employer, city, and description', () => {
    const sample = [
      makeJob({ id: '1', title: 'Barista', employer: 'Café Belga', city: 'Brussels', description: 'Terrasse' }),
      makeJob({ id: '2', title: 'Dev Junior', employer: 'Odoo', city: 'Louvain-la-Neuve', description: 'React TypeScript' }),
      makeJob({ id: '3', title: 'Hôte Accueil', employer: 'Namur Expo', city: 'Namur', description: 'Salon étudiant' })
    ];

    expect(filterAndSortJobs(sample, { ...defaultFilters, searchTerm: 'barista' }).map((j) => j.id)).toEqual(['1']);
    expect(filterAndSortJobs(sample, { ...defaultFilters, searchTerm: 'ODOO' }).map((j) => j.id)).toEqual(['2']);
    expect(filterAndSortJobs(sample, { ...defaultFilters, searchTerm: '  namur ' }).map((j) => j.id)).toEqual(['3']);
    expect(filterAndSortJobs(sample, { ...defaultFilters, searchTerm: 'typescript' }).map((j) => j.id)).toEqual(['2']);
  });

  it('filters by sector, multi-select Belgian cities (including bilingual aliases), and spoken languages', () => {
    const sample = [
      makeJob({
        id: '1',
        city: 'Bruxelles (Ixelles)',
        sector: 'Horeca',
        bilingual: true,
        languages: ['FR', 'NL'],
        createdAt: '2026-12-03T10:00:00'
      }),
      makeJob({
        id: '2',
        city: 'Louvain-la-Neuve',
        sector: 'Tech',
        languages: ['FR', 'EN'],
        createdAt: '2026-12-02T10:00:00'
      }),
      makeJob({
        id: '3',
        city: 'Namur',
        sector: 'Event',
        languages: ['FR'],
        createdAt: '2026-12-01T10:00:00'
      }),
      makeJob({
        id: '4',
        city: 'Anvers',
        sector: 'Retail',
        bilingual: true,
        languages: [],
        createdAt: '2026-12-04T10:00:00'
      })
    ];

    // Sector filter
    expect(filterAndSortJobs(sample, { ...defaultFilters, selectedSector: 'Tech' }).map((j) => j.id)).toEqual(['2']);

    // Multi-city filter matching bilingual city names (Brussels -> Bruxelles, Antwerp -> Anvers)
    expect(
      filterAndSortJobs(sample, { ...defaultFilters, selectedCities: ['Brussels', 'Antwerp'] }).map((j) => j.id)
    ).toEqual(['4', '1']);

    // Spoken languages: FR only sees FR-only offers
    expect(filterAndSortJobs(sample, { ...defaultFilters, selectedLanguages: ['FR'] }).map((j) => j.id)).toEqual(['3']);

    // Spoken languages: FR + EN sees FR-only and FR+EN offers (excludes FR+NL)
    expect(
      filterAndSortJobs(sample, { ...defaultFilters, selectedLanguages: ['FR', 'EN'] }).map((j) => j.id)
    ).toEqual(['2', '3']);

    // Spoken languages: FR + NL matches explicit FR+NL and bilingual fallback with empty languages[]
    expect(
      filterAndSortJobs(sample, { ...defaultFilters, selectedLanguages: ['FR', 'NL'] }).map((j) => j.id)
    ).toEqual(['4', '1', '3']);

    // Combined filters: city + sector + languages
    expect(
      filterAndSortJobs(sample, {
        ...defaultFilters,
        selectedCities: ['Brussels', 'Louvain-la-Neuve'],
        selectedSector: 'Tech',
        selectedLanguages: ['FR', 'EN']
      }).map((j) => j.id)
    ).toEqual(['2']);
  });

  it('sorts all 4 ways (newest, oldest, pay_desc, pay_asc) including fallback index ordering', () => {
    const sample = [
      makeJob({ id: '1', wage: 14.0, createdAt: '2026-12-03T10:00:00' }),
      makeJob({ id: '2', wage: 16.5, createdAt: '2026-12-02T10:00:00' }),
      makeJob({ id: '3', wage: 12.5, createdAt: '2026-12-01T10:00:00' })
    ];

    expect(filterAndSortJobs(sample, { ...defaultFilters, sortBy: 'newest' }).map((j) => j.id)).toEqual(['1', '2', '3']);
    expect(filterAndSortJobs(sample, { ...defaultFilters, sortBy: 'oldest' }).map((j) => j.id)).toEqual(['3', '2', '1']);
    expect(filterAndSortJobs(sample, { ...defaultFilters, sortBy: 'pay_desc' }).map((j) => j.id)).toEqual(['2', '1', '3']);
    expect(filterAndSortJobs(sample, { ...defaultFilters, sortBy: 'pay_asc' }).map((j) => j.id)).toEqual(['3', '1', '2']);

    // Without createdAt timestamps, newest preserves source order and oldest reverses it
    const undated = [
      makeJob({ id: 'a', wage: 15, createdAt: undefined }),
      makeJob({ id: 'b', wage: 15, createdAt: undefined })
    ];
    expect(filterAndSortJobs(undated, { ...defaultFilters, sortBy: 'newest' }).map((j) => j.id)).toEqual(['a', 'b']);
    expect(filterAndSortJobs(undated, { ...defaultFilters, sortBy: 'oldest' }).map((j) => j.id)).toEqual(['b', 'a']);
  });
});
