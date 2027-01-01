export type Language = 'FR' | 'NL' | 'EN';
export type JobLanguage = 'FR' | 'NL' | 'EN';
export type PortalMode = 'student' | 'enterprise';
export type ActiveTab = 'jobs' | 'saved' | 'dimona' | 'about' | 'contact' | 'admin';
export type AdminSubTab = 'moderation' | 'enterprises' | 'students' | 'applications' | 'messages' | 'alerts';
export type AdminStatusFilter = 'all' | 'pending' | 'approved';
export type EnterpriseSubTab = 'post_job' | 'pricing';
export type SortOption = 'newest' | 'oldest' | 'pay_desc' | 'pay_asc';
export type AccountType = 'student' | 'enterprise';

export interface JobOffer {
  id: string;
  title: string;
  employer: string;
  city: string;
  sector: string;
  contractType: string;
  wage: number;
  bilingual: boolean;
  languages: string[];
  description: string;
  requirements: string[];
  source: string;
  sourceUrl?: string | null;
  verified: boolean;
  scamScore: number;
  status: 'approved' | 'pending_moderation';
  createdAt?: string;
  datePosted?: string;
  isDemo?: boolean;
}

export interface JobWritePayload {
  title: string;
  employer: string;
  city: string;
  sector: string;
  contractType: string;
  wage: number;
  bilingual?: boolean;
  description: string;
  requirements?: string[];
  languages?: string[];
  verified?: boolean;
  status?: 'approved' | 'pending_moderation';
}

export interface UserSession {
  id?: number;
  role: 'student' | 'enterprise' | 'admin';
  name: string;
  email: string;
  university?: string | null;
  dimonaHoursLogged?: number | null;
  companyName?: string | null;
  vatNumber?: string | null;
  sector?: string | null;
  verified?: boolean | null;
  cvFilename?: string | null;
  birthDate?: string | null;
  contactName?: string | null;
  phone?: string | null;
  city?: string | null;
  website?: string | null;
}

export interface StudentAdminProfile {
  id: number;
  fullName: string;
  email: string;
  university: string;
  dimonaHoursLogged: number;
  birthDate?: string | null;
  cvFilename?: string | null;
  passwordStatus: string;
  createdAt: string;
}

export interface EnterpriseAdminProfile {
  id: number;
  companyName: string;
  email: string;
  vatNumber: string;
  sector: string;
  contactName?: string | null;
  phone?: string | null;
  city?: string | null;
  website?: string | null;
  verified: boolean;
  passwordStatus: string;
  createdAt: string;
}

export interface ApplicationAdminRecord {
  id: string;
  jobId: string;
  jobTitle: string;
  employer: string;
  candidateName: string;
  candidateEmail: string;
  phone?: string | null;
  cvFilename?: string | null;
  status: string;
  createdAt: string;
}

export interface ContactMessageAdminRecord {
  id: string;
  senderName: string;
  senderEmail: string;
  message: string;
  status: string;
  createdAt: string;
}

export interface AlertAdminRecord {
  id: string;
  email: string;
  filtersJson: string;
  active: boolean;
  createdAt: string;
}

export interface JobFilterOptions {
  activeTab: ActiveTab;
  savedJobIds: string[];
  searchTerm: string;
  selectedCities: string[];
  selectedSector: string;
  selectedLanguages: JobLanguage[];
  sortBy: SortOption;
}

export interface DimonaQuotaSummary {
  loggedHours: number;
  remainingHours: number;
  percentageUsed: number;
  isExceeded: boolean;
  estimatedTaxSavings: string;
}
