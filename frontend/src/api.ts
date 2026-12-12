import type {
  AuthResponse,
  DocumentDetail,
  DocumentListItem,
  DocumentVersion,
  Permission,
  Share,
  User,
} from "./types";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:8000";
const TOKEN_KEY = "papertrail_token";

export class ApiError extends Error {
  status: number;

  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

export function getStoredToken(): string | null {
  return localStorage.getItem(TOKEN_KEY);
}

export function setStoredToken(token: string | null) {
  if (token) localStorage.setItem(TOKEN_KEY, token);
  else localStorage.removeItem(TOKEN_KEY);
}

type AuthListener = (status: number) => void;
const authListeners = new Set<AuthListener>();

export function onUnauthorized(listener: AuthListener) {
  authListeners.add(listener);
  return () => authListeners.delete(listener);
}

async function request<T>(path: string, options: RequestInit = {}, auth = true): Promise<T> {
  const headers = new Headers(options.headers);
  if (auth) {
    const token = getStoredToken();
    if (token) headers.set("Authorization", `Bearer ${token}`);
  }
  if (options.body && !(options.body instanceof FormData) && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }

  const res = await fetch(`${API_URL}${path}`, { ...options, headers });
  if (!res.ok) {
    if (res.status === 401 && auth) {
      authListeners.forEach((l) => l(401));
    }
    let detail = res.statusText;
    try {
      const data = await res.json();
      if (typeof data.detail === "string") detail = data.detail;
      else if (Array.isArray(data.detail)) {
        detail = data.detail.map((d: { msg?: string }) => d.msg || JSON.stringify(d)).join("; ");
      } else if (data.detail) detail = JSON.stringify(data.detail);
    } catch {
      /* ignore */
    }
    throw new ApiError(res.status, detail);
  }
  if (res.status === 204) return undefined as T;
  return res.json() as Promise<T>;
}

export const api = {
  signup: (body: {
    full_name: string;
    email: string;
    password: string;
    confirm_password: string;
  }) =>
    request<AuthResponse>("/api/auth/signup", { method: "POST", body: JSON.stringify(body) }, false),
  signin: (body: { email: string; password: string }) =>
    request<AuthResponse>("/api/auth/signin", { method: "POST", body: JSON.stringify(body) }, false),
  demoLogin: (account: "alice" | "bob" | "carol") =>
    request<AuthResponse>(
      "/api/auth/demo",
      { method: "POST", body: JSON.stringify({ account }) },
      false,
    ),
  me: () => request<User>("/api/auth/me"),
  listUsers: () => request<User[]>("/api/users"),
  listDocuments: () => request<DocumentListItem[]>("/api/documents"),
  getDocument: (id: string) => request<DocumentDetail>(`/api/documents/${id}`),
  createDocument: (title?: string) =>
    request<DocumentDetail>("/api/documents", {
      method: "POST",
      body: JSON.stringify({ title: title ?? "Untitled" }),
    }),
  updateDocument: (id: string, body: { title?: string; content?: Record<string, unknown> }) =>
    request<DocumentDetail>(`/api/documents/${id}`, {
      method: "PATCH",
      body: JSON.stringify(body),
    }),
  deleteDocument: (id: string) =>
    request<void>(`/api/documents/${id}`, { method: "DELETE" }),
  importDocument: (file: File) => {
    const form = new FormData();
    form.append("file", file);
    return request<DocumentDetail>("/api/documents/import", { method: "POST", body: form });
  },
  listShares: (docId: string) => request<Share[]>(`/api/documents/${docId}/shares`),
  createShare: (docId: string, targetUserId: string, permission: Permission) =>
    request<Share>(`/api/documents/${docId}/shares`, {
      method: "POST",
      body: JSON.stringify({ user_id: targetUserId, permission }),
    }),
  deleteShare: (docId: string, shareId: string) =>
    request<void>(`/api/documents/${docId}/shares/${shareId}`, { method: "DELETE" }),
  listVersions: (docId: string) =>
    request<DocumentVersion[]>(`/api/documents/${docId}/versions`),
  createVersion: (docId: string, label?: string) =>
    request<DocumentVersion>(`/api/documents/${docId}/versions`, {
      method: "POST",
      body: JSON.stringify({ label: label ?? "Snapshot" }),
    }),
  restoreVersion: (docId: string, versionId: string) =>
    request<DocumentVersion>(`/api/documents/${docId}/versions/${versionId}/restore`, {
      method: "POST",
      body: JSON.stringify({}),
    }),
};
