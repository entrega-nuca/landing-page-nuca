import type {
  AdminRole,
  AuditLogEntry,
  AuthSession,
  FaqItemAdmin,
  InstitutionalData,
  InstitutionalPayload,
  MediaUploadResult,
  PartnerItemAdmin,
  PublishHistoryEntry,
  PublishStatusResponse,
  PublicAdminUser,
  UniversityItemAdmin,
} from './types';

export class ApiClientError extends Error {
  readonly status: number;
  readonly code: string;
  readonly details?: unknown;

  constructor(status: number, code: string, message: string, details?: unknown) {
    super(message);
    this.name = 'ApiClientError';
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

// Token CSRF mantido exclusivamente em memória (nunca em localStorage/sessionStorage).
let inMemoryCsrfToken: string | null = null;
let unauthorizedHandler: (() => void) | null = null;

export function setCsrfToken(token: string | null): void {
  inMemoryCsrfToken = token;
}

export function setUnauthorizedHandler(handler: (() => void) | null): void {
  unauthorizedHandler = handler;
}

const MUTATING_METHODS = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);

interface ApiRequestOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  body?: unknown;
  skipUnauthorizedRedirect?: boolean;
}

async function parseErrorResponse(response: Response): Promise<ApiClientError> {
  try {
    const json = (await response.json()) as {
      error?: { code?: string; message?: string; details?: unknown };
    };
    const code = json.error?.code ?? 'HTTP_ERROR';
    const message = json.error?.message ?? `Erro na requisição (${response.status}).`;
    return new ApiClientError(response.status, code, message, json.error?.details);
  } catch {
    return new ApiClientError(
      response.status,
      'HTTP_ERROR',
      `Erro inesperado do servidor (${response.status}).`,
    );
  }
}

export async function apiRequest<T>(path: string, options: ApiRequestOptions = {}): Promise<T> {
  const method = options.method ?? 'GET';
  const headers: Record<string, string> = {};

  if (options.body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }

  if (MUTATING_METHODS.has(method) && inMemoryCsrfToken) {
    headers['X-CSRF-Token'] = inMemoryCsrfToken;
  }

  const response = await fetch(path, {
    method,
    credentials: 'include',
    headers,
    ...(options.body !== undefined ? { body: JSON.stringify(options.body) } : {}),
  });

  if (!response.ok) {
    if (response.status === 401 && !options.skipUnauthorizedRedirect) {
      inMemoryCsrfToken = null;
      unauthorizedHandler?.();
    }
    throw await parseErrorResponse(response);
  }

  return (await response.json()) as T;
}

export async function uploadLogoFile(
  file: File,
  folder: 'universities' | 'partners',
): Promise<MediaUploadResult> {
  const formData = new FormData();
  formData.append('folder', folder);
  formData.append('file', file);

  const headers: Record<string, string> = {};
  if (inMemoryCsrfToken) {
    headers['X-CSRF-Token'] = inMemoryCsrfToken;
  }

  const response = await fetch('/api/media/upload', {
    method: 'POST',
    credentials: 'include',
    headers,
    body: formData,
  });

  if (!response.ok) {
    if (response.status === 401) {
      inMemoryCsrfToken = null;
      unauthorizedHandler?.();
    }
    throw await parseErrorResponse(response);
  }

  return (await response.json()) as MediaUploadResult;
}

export const authApi = {
  login: (email: string, password: string) =>
    apiRequest<AuthSession>('/api/auth/login', {
      method: 'POST',
      body: { email, password },
      skipUnauthorizedRedirect: true,
    }),
  logout: () => apiRequest<{ ok: true }>('/api/auth/logout', { method: 'POST' }),
  me: () =>
    apiRequest<AuthSession>('/api/auth/me', {
      method: 'GET',
      skipUnauthorizedRedirect: true,
    }),
  changePassword: (currentPassword: string, newPassword: string) =>
    apiRequest<AuthSession>('/api/auth/password', {
      method: 'PUT',
      body: { currentPassword, newPassword },
    }),
};

export const institutionalApi = {
  get: () => apiRequest<{ data: InstitutionalData }>('/api/institutional'),
  update: (payload: InstitutionalPayload) =>
    apiRequest<{ data: InstitutionalData }>('/api/institutional', {
      method: 'PUT',
      body: payload,
    }),
};

export const universitiesApi = {
  list: () =>
    apiRequest<{ items: UniversityItemAdmin[]; institutionsCount: number }>('/api/universities'),
  create: (payload: {
    slug: string;
    shortName: string;
    fullName: string;
    logoUrl: string;
    logoAlt: string;
    displayOrder: number;
    isActive: boolean;
  }) =>
    apiRequest<{ item: UniversityItemAdmin; institutionsCount: number }>('/api/universities', {
      method: 'POST',
      body: payload,
    }),
  update: (
    id: string,
    payload: Partial<{
      slug: string;
      shortName: string;
      fullName: string;
      logoUrl: string;
      logoAlt: string;
      displayOrder: number;
      isActive: boolean;
    }>,
  ) =>
    apiRequest<{ item: UniversityItemAdmin; institutionsCount: number }>(
      `/api/universities/${id}`,
      {
        method: 'PUT',
        body: payload,
      },
    ),
  delete: (id: string) =>
    apiRequest<{ ok: true; institutionsCount: number }>(`/api/universities/${id}`, {
      method: 'DELETE',
    }),
  reorder: (ids: string[]) =>
    apiRequest<{ items: UniversityItemAdmin[] }>('/api/universities/reorder', {
      method: 'PATCH',
      body: { ids },
    }),
};

export const partnersApi = {
  list: () => apiRequest<{ items: PartnerItemAdmin[] }>('/api/partners'),
  create: (payload: {
    name: string;
    logoUrl: string;
    logoAlt: string;
    websiteUrl: string | null;
    displayOrder: number;
    isActive: boolean;
  }) =>
    apiRequest<{ item: PartnerItemAdmin }>('/api/partners', {
      method: 'POST',
      body: payload,
    }),
  update: (
    id: string,
    payload: Partial<{
      name: string;
      logoUrl: string;
      logoAlt: string;
      websiteUrl: string | null;
      displayOrder: number;
      isActive: boolean;
    }>,
  ) =>
    apiRequest<{ item: PartnerItemAdmin }>(`/api/partners/${id}`, {
      method: 'PUT',
      body: payload,
    }),
  delete: (id: string) =>
    apiRequest<{ ok: true }>(`/api/partners/${id}`, { method: 'DELETE' }),
  reorder: (ids: string[]) =>
    apiRequest<{ items: PartnerItemAdmin[] }>('/api/partners/reorder', {
      method: 'PATCH',
      body: { ids },
    }),
};

export const faqApi = {
  list: () => apiRequest<{ items: FaqItemAdmin[] }>('/api/faq'),
  create: (payload: {
    question: string;
    answer: string;
    displayOrder: number;
    isActive: boolean;
  }) =>
    apiRequest<{ item: FaqItemAdmin }>('/api/faq', {
      method: 'POST',
      body: payload,
    }),
  update: (
    id: string,
    payload: Partial<{
      question: string;
      answer: string;
      displayOrder: number;
      isActive: boolean;
    }>,
  ) =>
    apiRequest<{ item: FaqItemAdmin }>(`/api/faq/${id}`, {
      method: 'PUT',
      body: payload,
    }),
  delete: (id: string) => apiRequest<{ ok: true }>(`/api/faq/${id}`, { method: 'DELETE' }),
  reorder: (ids: string[]) =>
    apiRequest<{ items: FaqItemAdmin[] }>('/api/faq/reorder', {
      method: 'PATCH',
      body: { ids },
    }),
};

export const usersApi = {
  list: () => apiRequest<{ items: PublicAdminUser[] }>('/api/users'),
  create: (payload: { name: string; email: string; password: string; role: AdminRole }) =>
    apiRequest<{ item: PublicAdminUser }>('/api/users', {
      method: 'POST',
      body: payload,
    }),
  update: (
    id: string,
    payload: Partial<{ name: string; role: AdminRole; isActive: boolean }>,
  ) =>
    apiRequest<{ item: PublicAdminUser }>(`/api/users/${id}`, {
      method: 'PUT',
      body: payload,
    }),
  unlock: (id: string) =>
    apiRequest<{ item: PublicAdminUser }>(`/api/users/${id}/unlock`, {
      method: 'POST',
    }),
  delete: (id: string) => apiRequest<{ ok: true }>(`/api/users/${id}`, { method: 'DELETE' }),
};

export const auditApi = {
  list: (params: { limit?: number; offset?: number; entity?: string }) => {
    const search = new URLSearchParams();
    if (params.limit !== undefined) search.set('limit', String(params.limit));
    if (params.offset !== undefined) search.set('offset', String(params.offset));
    if (params.entity) search.set('entity', params.entity);
    const qs = search.toString();
    return apiRequest<{ items: AuditLogEntry[] }>(`/api/audit-logs${qs ? `?${qs}` : ''}`);
  },
};

export const publishApi = {
  status: () => apiRequest<PublishStatusResponse>('/api/publish/status'),
  trigger: () =>
    apiRequest<{ record: PublishHistoryEntry; changesCount: number }>('/api/publish', {
      method: 'POST',
    }),
};
