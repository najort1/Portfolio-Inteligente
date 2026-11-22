import {
  AuthUser,
  ContactMessage,
  ContactResponse,
  GraphData,
  ProjectAdmin,
  ProjectCemetery,
  ProjectCreateInput,
  ProjectPublic,
  ProjectUpdateInput,
  ReferenceAdmin,
  ReferenceCreate,
  ReferencePublic,
  ReferenceStatus,
  SiteSettings,
  SiteSettingsAdmin,
  SyncRun,
} from "./types";

function getBaseUrl(): string {
  // On server, check internal docker/backend URL first
  if (typeof window === "undefined") {
    return (
      process.env.BACKEND_INTERNAL_URL ||
      process.env.NEXT_PUBLIC_API_URL ||
      "http://localhost:8000"
    );
  }
  return process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";
}

/**
 * Universal safe fetcher with error isolation and cache tags
 */
async function safeFetch<T>(
  endpoint: string,
  options: RequestInit & { nextTags?: string[] } = {}
): Promise<{ data: T | null; error: string | null; status: number }> {
  const baseUrl = getBaseUrl();
  const url = `${baseUrl}${endpoint.startsWith("/") ? endpoint : `/${endpoint}`}`;

  const { nextTags, headers, ...restOptions } = options;

  const defaultHeaders: Record<string, string> = {
    "Content-Type": "application/json",
  };

  try {
    const fetchOptions: RequestInit = {
      ...restOptions,
      headers: {
        ...defaultHeaders,
        ...(headers as Record<string, string>),
      },
    };

    if (nextTags && nextTags.length > 0) {
      delete fetchOptions.cache;
      (fetchOptions as any).next = { tags: nextTags, revalidate: 60 };
    }

    const res = await fetch(url, fetchOptions);

    if (!res.ok) {
      let errorMsg = `HTTP Error ${res.status}`;
      try {
        const errorJson = await res.json();
        if (errorJson?.detail) {
          errorMsg =
            typeof errorJson.detail === "string"
              ? errorJson.detail
              : JSON.stringify(errorJson.detail);
        }
      } catch {
        // Ignored, fallback to HTTP status
      }
      return { data: null, error: errorMsg, status: res.status };
    }

    // Handle 204 No Content
    if (res.status === 204) {
      return { data: null as unknown as T, error: null, status: 204 };
    }

    const data = await res.json();
    return { data, error: null, status: res.status };
  } catch (err: any) {
    return {
      data: null,
      error: err?.message || "Erro de rede ao conectar com o backend",
      status: 0,
    };
  }
}

// -------------------------------------------------------------
// PUBLIC API METHODS
// -------------------------------------------------------------

export async function getPublicSiteSettings(): Promise<SiteSettings | null> {
  const res = await safeFetch<SiteSettings>("/api/public/site-settings", {
    nextTags: ["site-settings"],
  });
  return res.data;
}

export async function getPublicProjects(
  statusFilter = "APPROVED"
): Promise<ProjectPublic[]> {
  const query = statusFilter ? `?status=${encodeURIComponent(statusFilter)}` : "";
  const res = await safeFetch<ProjectPublic[]>(`/api/public/projects${query}`, {
    nextTags: ["projects"],
  });
  return res.data || [];
}

export async function getPublicProjectBySlug(
  slug: string
): Promise<ProjectPublic | null> {
  const res = await safeFetch<ProjectPublic>(`/api/public/projects/${encodeURIComponent(slug)}`, {
    nextTags: ["projects", `project-${slug}`],
  });
  return res.data;
}

export async function getPublicCemetery(): Promise<ProjectCemetery[]> {
  const res = await safeFetch<ProjectCemetery[]>("/api/public/cemetery", {
    nextTags: ["cemetery"],
  });
  return res.data || [];
}

export async function getPublicGraphData(): Promise<GraphData> {
  const res = await safeFetch<GraphData>("/api/public/graph", {
    nextTags: ["graph"],
  });
  return res.data || { nodes: [], links: [] };
}

export async function getPublicReferences(
  projectId?: string
): Promise<ReferencePublic[]> {
  const query = projectId ? `?project_id=${encodeURIComponent(projectId)}` : "";
  const res = await safeFetch<ReferencePublic[]>(`/api/public/references${query}`, {
    nextTags: ["references"],
  });
  return res.data || [];
}

export async function submitPublicReference(
  payload: ReferenceCreate,
  token?: string
): Promise<{ success: boolean; data?: ReferencePublic; error?: string; status: number }> {
  const headers: Record<string, string> = {};
  if (token) {
    headers["Authorization"] = `Bearer ${token}`;
  }

  const res = await safeFetch<ReferencePublic>("/api/public/references", {
    method: "POST",
    headers,
    body: JSON.stringify(payload),
    cache: "no-store",
  });

  return {
    success: res.status === 201 || res.status === 200,
    data: res.data || undefined,
    error: res.error || undefined,
    status: res.status,
  };
}

export async function submitContact(
  payload: ContactMessage
): Promise<{ success: boolean; data?: ContactResponse; error?: string; status: number }> {
  const res = await safeFetch<ContactResponse>("/api/public/contact", {
    method: "POST",
    body: JSON.stringify(payload),
    cache: "no-store",
  });
  return {
    success: res.status >= 200 && res.status < 300,
    data: res.data || undefined,
    error: res.error || undefined,
    status: res.status,
  };
}

// -------------------------------------------------------------
// AUTH METHODS
// -------------------------------------------------------------

export async function getCurrentUser(token?: string): Promise<AuthUser | null> {
  const headers: Record<string, string> = {};
  if (token) {
    headers["Authorization"] = `Bearer ${token}`;
  }

  const res = await safeFetch<AuthUser>("/api/auth/me", {
    headers,
    cache: "no-store",
  });
  return res.data;
}

export async function devLogin(
  username = "admin_developer",
  role: "admin" | "guest" = "admin"
): Promise<{ token: string; user: AuthUser } | null> {
  const res = await safeFetch<{ access_token: string; user: AuthUser }>("/api/auth/dev-login", {
    method: "POST",
    body: JSON.stringify({ username, role }),
  });

  if (res.data?.access_token) {
    return { token: res.data.access_token, user: res.data.user };
  }
  return null;
}

export async function exchangeAuthCode(
  code: string
): Promise<{ token: string; user: AuthUser } | null> {
  const res = await safeFetch<{ access_token: string; user: AuthUser }>("/api/auth/exchange", {
    method: "POST",
    body: JSON.stringify({ code }),
    cache: "no-store",
  });

  if (res.data?.access_token) {
    return { token: res.data.access_token, user: res.data.user };
  }
  return null;
}

// -------------------------------------------------------------
// ADMIN API METHODS
// -------------------------------------------------------------

function authHeader(token?: string): Record<string, string> {
  return token ? { Authorization: `Bearer ${token}` } : {};
}

export async function getAdminProjects(token?: string): Promise<ProjectAdmin[]> {
  const res = await safeFetch<ProjectAdmin[]>("/api/admin/projects", {
    headers: authHeader(token),
    cache: "no-store",
  });
  return res.data || [];
}

export async function createAdminProject(
  payload: ProjectCreateInput,
  token?: string
): Promise<{ data: ProjectAdmin | null; error: string | null }> {
  const res = await safeFetch<ProjectAdmin>("/api/admin/projects", {
    method: "POST",
    headers: authHeader(token),
    body: JSON.stringify(payload),
  });
  return { data: res.data, error: res.error };
}

export async function updateAdminProject(
  id: string,
  payload: ProjectUpdateInput,
  token?: string
): Promise<{ data: ProjectAdmin | null; error: string | null }> {
  const res = await safeFetch<ProjectAdmin>(`/api/admin/projects/${id}`, {
    method: "PUT",
    headers: authHeader(token),
    body: JSON.stringify(payload),
  });
  return { data: res.data, error: res.error };
}

export async function deleteAdminProject(
  id: string,
  token?: string
): Promise<{ success: boolean; error: string | null }> {
  const res = await safeFetch<void>(`/api/admin/projects/${id}`, {
    method: "DELETE",
    headers: authHeader(token),
  });
  return { success: res.status === 200 || res.status === 204, error: res.error };
}

export async function resetAdminProjectOverrides(
  id: string,
  token?: string
): Promise<{ data: ProjectAdmin | null; error: string | null }> {
  const res = await safeFetch<ProjectAdmin>(`/api/admin/projects/${id}/reset-overrides`, {
    method: "POST",
    headers: authHeader(token),
  });
  return { data: res.data, error: res.error };
}

export async function getAdminSiteSettings(
  token?: string
): Promise<SiteSettingsAdmin | null> {
  const res = await safeFetch<SiteSettingsAdmin>("/api/admin/site-settings", {
    headers: authHeader(token),
    cache: "no-store",
  });
  return res.data;
}

export async function updateAdminSiteSettings(
  payload: Partial<SiteSettingsAdmin>,
  token?: string
): Promise<{ data: SiteSettingsAdmin | null; error: string | null }> {
  const res = await safeFetch<SiteSettingsAdmin>("/api/admin/site-settings", {
    method: "PUT",
    headers: authHeader(token),
    body: JSON.stringify(payload),
  });
  return { data: res.data, error: res.error };
}

export async function getAdminReferences(
  token?: string,
  statusFilter?: string
): Promise<ReferenceAdmin[]> {
  const query = statusFilter ? `?status=${encodeURIComponent(statusFilter)}` : "";
  const res = await safeFetch<ReferenceAdmin[]>(`/api/admin/references${query}`, {
    headers: authHeader(token),
    cache: "no-store",
  });
  return res.data || [];
}

export async function updateAdminReference(
  id: string,
  payload: { status?: ReferenceStatus; is_featured?: boolean },
  token?: string
): Promise<{ data: ReferenceAdmin | null; error: string | null }> {
  const res = await safeFetch<ReferenceAdmin>(`/api/admin/references/${id}`, {
    method: "PATCH",
    headers: authHeader(token),
    body: JSON.stringify(payload),
  });
  return { data: res.data, error: res.error };
}

export async function deleteAdminReference(
  id: string,
  token?: string
): Promise<{ success: boolean; error: string | null }> {
  const res = await safeFetch<void>(`/api/admin/references/${id}`, {
    method: "DELETE",
    headers: authHeader(token),
  });
  return { success: res.status === 200 || res.status === 204, error: res.error };
}

export async function triggerAdminSync(
  payload: { full_rescan?: boolean } = {},
  token?: string
): Promise<{ success: boolean; data?: SyncRun; error?: string | null }> {
  const res = await safeFetch<SyncRun>("/api/admin/sync", {
    method: "POST",
    headers: authHeader(token),
    body: JSON.stringify(payload),
  });
  return { success: res.status === 200 || res.status === 201 || res.status === 202, data: res.data || undefined, error: res.error };
}

export async function getAdminSyncRuns(token?: string): Promise<SyncRun[]> {
  const res = await safeFetch<SyncRun[]>("/api/admin/sync/runs", {
    headers: authHeader(token),
    cache: "no-store",
  });
  return res.data || [];
}
