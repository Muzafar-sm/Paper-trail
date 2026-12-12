export type Role = "owner" | "edit" | "view";
export type Permission = "view" | "edit";

export interface User {
  id: string;
  email: string;
  display_name: string;
  is_demo?: boolean;
}

export interface AuthResponse {
  access_token: string;
  token_type: string;
  user: User;
}

export interface DocumentListItem {
  id: string;
  title: string;
  owner_id: string;
  role: Role;
  updated_at: string;
  created_at: string;
}

export interface DocumentDetail extends DocumentListItem {
  content: Record<string, unknown>;
}

export interface Share {
  id: string;
  document_id: string;
  user_id: string;
  permission: Permission;
  created_at: string;
  user?: User | null;
}

export interface DocumentVersion {
  id: string;
  document_id: string;
  author_id: string | null;
  content: Record<string, unknown>;
  label: string;
  created_at: string;
}
