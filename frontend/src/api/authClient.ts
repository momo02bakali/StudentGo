import type {
  AccountType,
  EnterpriseAdminProfile,
  StudentAdminProfile,
  UserSession
} from '../types';
import { isValidBelgianVAT, isValidEmail } from '../utils/domain';

const ADMIN_TOKEN_STORAGE_KEY = 'studentgo_admin_token';
const USER_TOKEN_STORAGE_KEY = 'studentgo_user_token';
const AUTH_BASE_URL = (import.meta.env.VITE_AUTH_API_URL as string | undefined)?.replace(/\/+$/, '') || '/api/auth';

interface ApiErrorPayload {
  error?: string;
}

export function getAdminToken(): string | null {
  try {
    return localStorage.getItem(ADMIN_TOKEN_STORAGE_KEY);
  } catch {
    return null;
  }
}

export function setAdminToken(token: string | null): void {
  try {
    if (token) localStorage.setItem(ADMIN_TOKEN_STORAGE_KEY, token);
    else localStorage.removeItem(ADMIN_TOKEN_STORAGE_KEY);
  } catch {
    // ignore storage errors
  }
}

export function getUserToken(): string | null {
  try {
    return localStorage.getItem(USER_TOKEN_STORAGE_KEY);
  } catch {
    return null;
  }
}

export function setUserToken(token: string | null): void {
  try {
    if (token) localStorage.setItem(USER_TOKEN_STORAGE_KEY, token);
    else localStorage.removeItem(USER_TOKEN_STORAGE_KEY);
  } catch {
    // ignore storage errors
  }
}

async function authFetch<T>(
  path: string,
  options: { method?: string; body?: unknown; auth?: boolean | 'admin' | 'user' } = {}
): Promise<T> {
  const headers: Record<string, string> = {};
  if (options.body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }
  const authMode = options.auth === true ? 'admin' : options.auth || null;
  if (authMode === 'admin') {
    const token = getAdminToken();
    if (token) headers.Authorization = `Bearer ${token}`;
  } else if (authMode === 'user') {
    const token = getUserToken();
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

  if (res.status === 401) {
    if (authMode === 'admin') {
      setAdminToken(null);
    } else if (authMode === 'user' && path === '/account/me') {
      setUserToken(null);
    }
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
    birthDate?: string;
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
    const data = await authFetch<{ success: boolean; user: UserSession; token?: string }>('/students/register', {
      method: 'POST',
      body: { ...input, birthDate: input.birthDate || null }
    });
    if (data.token) setUserToken(data.token);
    return data.user;
  },

  async loginStudent(email: string, password: string): Promise<UserSession> {
    if (!isValidEmail(email)) {
      throw new Error('Format d’adresse e-mail étudiant invalide.');
    }
    const data = await authFetch<{ success: boolean; user: UserSession; token?: string }>('/students/login', {
      method: 'POST',
      body: { email, password }
    });
    if (data.token) setUserToken(data.token);
    return data.user;
  },

  async registerEnterprise(input: {
    companyName: string;
    email: string;
    password: string;
    vatNumber: string;
    sector?: string;
    contactName?: string;
    phone?: string;
    city?: string;
    website?: string;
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
    const data = await authFetch<{ success: boolean; user: UserSession; token?: string }>('/enterprises/register', {
      method: 'POST',
      body: { ...input, sector: input.sector ?? 'Horeca' }
    });
    if (data.token) setUserToken(data.token);
    return data.user;
  },

  async loginEnterprise(email: string, password: string): Promise<UserSession> {
    if (!isValidEmail(email)) {
      throw new Error('Format d’adresse e-mail entreprise invalide.');
    }
    const data = await authFetch<{ success: boolean; user: UserSession; token?: string }>('/enterprises/login', {
      method: 'POST',
      body: { email, password }
    });
    if (data.token) setUserToken(data.token);
    return data.user;
  },

  async getCurrentUser(): Promise<UserSession | null> {
    if (!getUserToken()) return null;
    try {
      const data = await authFetch<{ user: UserSession }>('/account/me', { auth: 'user' });
      return data.user;
    } catch {
      return null;
    }
  },

  async logoutUser(): Promise<void> {
    try {
      if (getUserToken()) {
        await authFetch('/account/logout', { method: 'POST', auth: 'user' });
      }
    } catch {
      // ignore network error on logout
    }
    setUserToken(null);
  },

  async updateAccountProfile(input: {
    name?: string;
    university?: string;
    dimonaHoursLogged?: number;
    cvFilename?: string;
    birthDate?: string | null;
    companyName?: string;
    sector?: string;
    contactName?: string;
    phone?: string;
    city?: string;
    website?: string;
  }): Promise<UserSession> {
    const data = await authFetch<{ success: boolean; user: UserSession }>('/account/profile', {
      method: 'PUT',
      body: input,
      auth: 'user'
    });
    return data.user;
  },

  async changeOwnPassword(currentPassword: string, newPassword: string): Promise<void> {
    if (newPassword.length < 4) {
      throw new Error('Le nouveau mot de passe doit contenir au moins 4 caractères.');
    }
    await authFetch('/account/change-password', {
      method: 'POST',
      body: { currentPassword, newPassword },
      auth: 'user'
    });
  },

  async deleteOwnAccount(currentPassword: string): Promise<void> {
    await authFetch('/account', {
      method: 'DELETE',
      body: { currentPassword },
      auth: 'user'
    });
    setUserToken(null);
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
