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
    expect(normalizeCityKey('Gent-Zeehaven')).toBe('ghent');
    expect(normalizeCityKey('Louvain-la-Neuve')).toBe('louvain');
    expect(normalizeCityKey('Liège')).toBe('liege');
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

  it('filters and sorts approved jobs accurately', () => {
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
        status: 'approved'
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
        languages: ['FR'],
        description: 'Web dev',
        requirements: [],
        source: 'Direct',
        verified: true,
        scamScore: 0,
        status: 'approved'
      },
      {
        id: '3',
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

    const byPay = filterAndSortJobs(sample, {
      activeTab: 'jobs',
      savedJobIds: [],
      searchTerm: '',
      selectedCity: '',
      selectedSector: '',
      bilingualOnly: false,
      maxCommute: 0,
      sortBy: 'pay'
    });
    expect(byPay.map((j) => j.id)).toEqual(['2', '1']);

    const brusselsBilingual = filterAndSortJobs(sample, {
      activeTab: 'jobs',
      savedJobIds: [],
      searchTerm: '',
      selectedCity: 'Brussels',
      selectedSector: '',
      bilingualOnly: true,
      maxCommute: 20,
      sortBy: 'newest'
    });
    expect(brusselsBilingual.map((j) => j.id)).toEqual(['1']);
  });
});
