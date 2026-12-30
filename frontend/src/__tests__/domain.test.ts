import { describe, expect, it } from 'vitest';
import {
  calculateDimonaQuota,
  detectScamKeywords,
  filterAndSortJobs,
  formatHourlyWage,
  isValidBelgianVAT,
  isValidEmail,
  isValidWage,
  normalizeCityKey
} from '../utils/domain';
import type { JobOffer } from '../types';

describe('StudentGo Frontend Domain Logic', () => {
  it('normalizes Belgian bilingual city names', () => {
    expect(normalizeCityKey('Bruxelles (Ixelles)')).toBe('brussels');
    expect(normalizeCityKey('Brussels Center')).toBe('brussels');
    expect(normalizeCityKey('Anvers / Antwerpen')).toBe('antwerp');
    expect(normalizeCityKey('Gent-Zeehaven')).toBe('ghent');
    expect(normalizeCityKey('Louvain-la-Neuve')).toBe('louvain');
    expect(normalizeCityKey('Liège')).toBe('liege');
    expect(normalizeCityKey('Mons')).toBe('mons');
  });

  it('computes Dimona 650h quota and ONSS savings accurately', () => {
    const quota = calculateDimonaQuota(130, 650);
    expect(quota.loggedHours).toBe(130);
    expect(quota.remainingHours).toBe(520);
    expect(quota.percentageUsed).toBe(20);
    expect(quota.isExceeded).toBe(false);
    expect(Number(quota.estimatedTaxSavings)).toBeGreaterThan(0);

    const exceeded = calculateDimonaQuota(700, 650);
    expect(exceeded.isExceeded).toBe(true);
    expect(exceeded.remainingHours).toBe(0);
  });

  it('validates Belgian VAT, email, wage, and scam keywords', () => {
    expect(formatHourlyWage(14.5)).toBe('€14.50');
    expect(isValidBelgianVAT('BE 0123.456.789')).toBe(true);
    expect(isValidBelgianVAT('12345')).toBe(false);
    expect(isValidEmail('student@ulb.be')).toBe(true);
    expect(isValidEmail('invalid')).toBe(false);
    expect(isValidWage(10.0)).toBe(true);
    expect(isValidWage(9.99)).toBe(false);

    expect(detectScamKeywords('Student Job', 'Service au café').isScam).toBe(false);
    expect(detectScamKeywords('Fast Money', 'Avance de frais via Telegram').isScam).toBe(true);
  });

  it('filters by spoken languages, multi-select cities, and sorts all 4 ways', () => {
    const sample: JobOffer[] = [
      {
        id: '1',
        title: 'Barista',
        employer: 'Belga',
        city: 'Brussels',
        sector: 'Horeca',
        contractType: 'Dimona 650h',
        wage: 14.0,
        commuteMinutes: 15,
        bilingual: true,
        languages: ['FR', 'NL'],
        description: 'Bar service',
        requirements: [],
        source: 'Direct',
        verified: true,
        scamScore: 0,
        status: 'approved',
        createdAt: '2026-12-03T10:00:00'
      },
      {
        id: '2',
        title: 'Dev Junior',
        employer: 'Odoo',
        city: 'Louvain-la-Neuve',
        sector: 'Tech',
        contractType: 'Student Internship',
        wage: 16.5,
        commuteMinutes: 6,
        bilingual: false,
        languages: ['FR', 'EN'],
        description: 'Web dev',
        requirements: [],
        source: 'Direct',
        verified: true,
        scamScore: 0,
        status: 'approved',
        createdAt: '2026-12-02T10:00:00'
      },
      {
        id: '3',
        title: 'Hôte Accueil',
        employer: 'Namur Expo',
        city: 'Namur',
        sector: 'Event',
        contractType: 'Dimona 650h',
        wage: 12.5,
        commuteMinutes: 10,
        bilingual: false,
        languages: ['FR'],
        description: 'Accueil salon',
        requirements: [],
        source: 'Direct',
        verified: true,
        scamScore: 0,
        status: 'approved',
        createdAt: '2026-12-01T10:00:00'
      },
      {
        id: '4',
        title: 'Hidden Pending',
        employer: 'Corp',
        city: 'Brussels',
        sector: 'Tech',
        contractType: 'Dimona 650h',
        wage: 20,
        commuteMinutes: 5,
        bilingual: true,
        languages: ['FR'],
        description: 'Pending',
        requirements: [],
        source: 'Direct',
        verified: false,
        scamScore: 0,
        status: 'pending_moderation'
      }
    ];

    // Sort: highest paid vs lowest paid
    const byPayDesc = filterAndSortJobs(sample, {
      activeTab: 'jobs',
      savedJobIds: [],
      searchTerm: '',
      selectedCities: [],
      selectedSector: '',
      selectedLanguages: [],
      sortBy: 'pay_desc'
    });
    expect(byPayDesc.map((j) => j.id)).toEqual(['2', '1', '3']);

    const byPayAsc = filterAndSortJobs(sample, {
      activeTab: 'jobs',
      savedJobIds: [],
      searchTerm: '',
      selectedCities: [],
      selectedSector: '',
      selectedLanguages: [],
      sortBy: 'pay_asc'
    });
    expect(byPayAsc.map((j) => j.id)).toEqual(['3', '1', '2']);

    // Sort: newest vs oldest
    const byOldest = filterAndSortJobs(sample, {
      activeTab: 'jobs',
      savedJobIds: [],
      searchTerm: '',
      selectedCities: [],
      selectedSector: '',
      selectedLanguages: [],
      sortBy: 'oldest'
    });
    expect(byOldest.map((j) => j.id)).toEqual(['3', '2', '1']);

    // Language filter: French-only speaker sees only FR-only jobs
    const frOnly = filterAndSortJobs(sample, {
      activeTab: 'jobs',
      savedJobIds: [],
      searchTerm: '',
      selectedCities: [],
      selectedSector: '',
      selectedLanguages: ['FR'],
      sortBy: 'newest'
    });
    expect(frOnly.map((j) => j.id)).toEqual(['3']);

    // Language filter: FR + EN speaker sees FR-only and FR+EN jobs (excludes FR+NL)
    const frEn = filterAndSortJobs(sample, {
      activeTab: 'jobs',
      savedJobIds: [],
      searchTerm: '',
      selectedCities: [],
      selectedSector: '',
      selectedLanguages: ['FR', 'EN'],
      sortBy: 'newest'
    });
    expect(frEn.map((j) => j.id)).toEqual(['2', '3']);

    // Multi-city filter: Brussels + Namur
    const multiCity = filterAndSortJobs(sample, {
      activeTab: 'jobs',
      savedJobIds: [],
      searchTerm: '',
      selectedCities: ['Brussels', 'Namur'],
      selectedSector: '',
      selectedLanguages: [],
      sortBy: 'newest'
    });
    expect(multiCity.map((j) => j.id)).toEqual(['1', '3']);
  });
});
