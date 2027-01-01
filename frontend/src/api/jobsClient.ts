import type {
  AlertAdminRecord,
  ApplicationAdminRecord,
  ContactMessageAdminRecord,
  JobOffer,
  JobWritePayload
} from '../types';
import { getAdminToken, setAdminToken } from './authClient';

// Base URL resolved at build/proxy time so `jobs-service` can run on a separate host.
const JOBS_BASE_URL = (import.meta.env.VITE_JOBS_API_URL as string | undefined)?.replace(/\/+$/, '') || '/api/jobs';

interface ApiErrorPayload {
  error?: string;
}

/**
 * Shared HTTP wrapper for `jobs-service` calls.
 * Attaches the admin Bearer token when requested and clears it automatically on HTTP 401.
 */
async function jobsFetch<T>(
  path = '',
  options: { method?: string; body?: unknown; auth?: boolean } = {}
): Promise<T> {
  const headers: Record<string, string> = {};
  if (options.body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }
  if (options.auth) {
    const token = getAdminToken();
    if (token) headers.Authorization = `Bearer ${token}`;
  }

  const init: RequestInit = {
    method: options.method ?? 'GET',
    headers
  };
  if (options.body !== undefined && init.method !== 'GET') {
    init.body = JSON.stringify(options.body);
  }

  const res = await fetch(`${JOBS_BASE_URL}${path}`, init);
  let payload: unknown = null;
  try {
    payload = await res.json();
  } catch {
    payload = null;
  }

  if (res.status === 401 && options.auth) {
    setAdminToken(null);
  }

  if (!res.ok) {
    const errMsg = (payload as ApiErrorPayload | null)?.error ?? "Erreur du service d'offres.";
    throw new Error(errMsg);
  }

  return payload as T;
}

/** REST client for `jobs-service` (public offers, applications, alerts, contact, and admin moderation). */
export const jobsClient = {
  async listApprovedJobs(): Promise<JobOffer[]> {
    return await jobsFetch<JobOffer[]>('');
  },

  async submitEnterpriseJob(payload: JobWritePayload): Promise<JobOffer> {
    return await jobsFetch<JobOffer>('/submit', { method: 'POST', body: payload });
  },

  async applyToJob(
    jobId: string,
    input: { name: string; email: string; cvFilename?: string; phone?: string; message?: string }
  ): Promise<{ success: boolean; id: string }> {
    return await jobsFetch<{ success: boolean; id: string }>(`/${encodeURIComponent(jobId)}/apply`, {
      method: 'POST',
      body: input
    });
  },

  async subscribeAlert(email: string, filters: Record<string, string>): Promise<{ success: boolean; id: string }> {
    return await jobsFetch<{ success: boolean; id: string }>('/alerts', {
      method: 'POST',
      body: { email, filters }
    });
  },

  async sendContactMessage(input: {
    name: string;
    email: string;
    message: string;
  }): Promise<{ success: boolean; id: string }> {
    return await jobsFetch<{ success: boolean; id: string }>('/contact', {
      method: 'POST',
      body: input
    });
  },

  async listAllJobsAdmin(): Promise<JobOffer[]> {
    return await jobsFetch<JobOffer[]>('/admin/all', { auth: true });
  },

  async listApplicationsAdmin(): Promise<ApplicationAdminRecord[]> {
    return await jobsFetch<ApplicationAdminRecord[]>('/admin/applications', { auth: true });
  },

  async listContactMessagesAdmin(): Promise<ContactMessageAdminRecord[]> {
    return await jobsFetch<ContactMessageAdminRecord[]>('/admin/contacts', { auth: true });
  },

  async deleteContactMessageAdmin(id: string): Promise<void> {
    await jobsFetch(`/admin/contacts/${encodeURIComponent(id)}`, { method: 'DELETE', auth: true });
  },

  async listAlertsAdmin(): Promise<AlertAdminRecord[]> {
    return await jobsFetch<AlertAdminRecord[]>('/admin/alerts', { auth: true });
  },

  async deleteAlertAdmin(id: string): Promise<void> {
    await jobsFetch(`/admin/alerts/${encodeURIComponent(id)}`, { method: 'DELETE', auth: true });
  },

  async adminCreateJob(payload: JobWritePayload): Promise<JobOffer> {
    return await jobsFetch<JobOffer>('/admin', { method: 'POST', body: payload, auth: true });
  },

  async adminUpdateJob(id: string, payload: JobWritePayload): Promise<JobOffer> {
    return await jobsFetch<JobOffer>(`/admin/${encodeURIComponent(id)}`, {
      method: 'PUT',
      body: payload,
      auth: true
    });
  },

  async adminDeleteJob(id: string): Promise<void> {
    await jobsFetch(`/admin/${encodeURIComponent(id)}`, { method: 'DELETE', auth: true });
  }
};
