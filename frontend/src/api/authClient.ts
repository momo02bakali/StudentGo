import type {
  AccountType,
  EnterpriseAdminProfile,
  StudentAdminProfile,
  UserSession
} from '../types';
import { isValidBelgianVAT, isValidEmail } from '../utils/domain';

const TOKEN_STORAGE_KEY = 'studentgo_admin_token';
const AUTH_BASE_URL = (import.meta.env.VITE_AUTH_API_URL as string | undefined)?.replace(/\/+$/, '') || '/api/auth';

interface ApiErrorPayload {
  error?: string;
}

export function getAdminToken(): string | null {
  try {
    return localStorage.getItem(TOKEN_STORAGE_KEY);
  } catch {
    return null;
  }
}

export function setAdminToken(token: string | null): void {
  try {
    if (token) localStorage.setItem(TOKEN_STORAGE_KEY, token);
    else localStorage.removeItem(TOKEN_STORAGE_KEY);
  } catch {
    // ignore storage errors
  }
}

async function authFetch<T>(
  path: string,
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

  const res = await fetch(`${AUTH_BASE_URL}${path}`, init);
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
    const errMsg = (payload as ApiErrorPayload | null)?.error ?? 'Erreur du service d’authentification.';
    throw new Error(errMsg);
  }

  return payload as T;
}

export const authClient = {
  async registerStudent(input: {
    name: string;
    email: string;
    password: string;
    university: string;
  }): Promise<UserSession> {
    if (!input.name.trim() || input.name.trim().length < 2) {
      throw new Error('Le nom complet doit contenir au moins 2 caractères.');
    }
    if (!isValidEmail(input.email)) {
      throw new Error('Format d’adresse e-mail étudiant invalide.');
    }
    if (input.password.length < 4) {
      throw new Error('Le mot de passe doit contenir au moins 4 caractères.');
    }
    const data = await authFetch<{ success: boolean; user: UserSession }>('/students/register', {
      method: 'POST',
      body: input
    });
    return data.user;
  },

  async loginStudent(email: string, password: string): Promise<UserSession> {
    if (!isValidEmail(email)) {
      throw new Error('Format d’adresse e-mail étudiant invalide.');
    }
    const data = await authFetch<{ success: boolean; user: UserSession }>('/students/login', {
      method: 'POST',
      body: { email, password }
    });
    return data.user;
  },

  async registerEnterprise(input: {
    companyName: string;
    email: string;
    password: string;
    vatNumber: string;
    sector?: string;
  }): Promise<UserSession> {
    if (!input.companyName.trim() || input.companyName.trim().length < 2) {
      throw new Error("Le nom de l'entreprise est requis.");
    }
    if (!isValidEmail(input.email)) {
      throw new Error('Format d’adresse e-mail entreprise invalide.');
    }
    if (!isValidBelgianVAT(input.vatNumber)) {
      throw new Error('Format du numéro TVA/BCE belge invalide (10 chiffres requis, ex: BE 0123.456.789).');
    }
    if (input.password.length < 4) {
      throw new Error('Le mot de passe doit contenir au moins 4 caractères.');
    }
    const data = await authFetch<{ success: boolean; user: UserSession }>('/enterprises/register', {
      method: 'POST',
      body: { ...input, sector: input.sector ?? 'Horeca' }
    });
    return data.user;
  },

  async loginEnterprise(email: string, password: string): Promise<UserSession> {
    if (!isValidEmail(email)) {
      throw new Error('Format d’adresse e-mail entreprise invalide.');
    }
    const data = await authFetch<{ success: boolean; user: UserSession }>('/enterprises/login', {
      method: 'POST',
      body: { email, password }
    });
    return data.user;
  },

  async adminLogin(username: string, password: string): Promise<{ username: string; name: string }> {
    const data = await authFetch<{
      success: boolean;
      token: string;
      admin: { username: string; name: string };
    }>('/admin/login', {
      method: 'POST',
      body: { username, password }
    });
    setAdminToken(data.token);
    return data.admin;
  },

  async adminLogout(): Promise<void> {
    try {
      await authFetch('/admin/logout', { method: 'POST', auth: true });
    } catch {
      // ignore network error on logout
    }
    setAdminToken(null);
  },

  async getCurrentAdmin(): Promise<{ username: string; name: string } | null> {
    if (!getAdminToken()) return null;
    try {
      const data = await authFetch<{ admin: { username: string; name: string } }>('/admin/me', { auth: true });
      return data.admin;
    } catch {
      return null;
    }
  },

  async listStudentsAdmin(): Promise<StudentAdminProfile[]> {
    return await authFetch<StudentAdminProfile[]>('/admin/students', { auth: true });
  },

  async listEnterprisesAdmin(): Promise<EnterpriseAdminProfile[]> {
    return await authFetch<EnterpriseAdminProfile[]>('/admin/enterprises', { auth: true });
  },

  async resetAccountPassword(accountType: AccountType, id: number, newPassword: string): Promise<void> {
    await authFetch('/admin/reset-password', {
      method: 'POST',
      body: { accountType, id, newPassword },
      auth: true
    });
  },

  async deleteAccount(accountType: AccountType, id: number): Promise<void> {
    await authFetch(`/admin/accounts/${encodeURIComponent(accountType)}/${id}`, {
      method: 'DELETE',
      auth: true
    });
  }
};
