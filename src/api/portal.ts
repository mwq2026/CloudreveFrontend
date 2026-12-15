import { AppThunk } from "../redux/store.ts";
import SessionManager from "../session";
import { send } from "./request.ts";

export interface PortalItem {
  id: number;
  group_id: number;
  file_id: number;
  file_name: string;
  display_name: string;
  description: string;
  tags: string[];
  pinned: boolean;
  views: number;
  size: number;
  ext: string;
  updated_at: string;
  sort_order: number;
  allow_download: boolean;
  preview_url: string;
  download_url?: string;
}

export interface PortalGroup {
  id: number;
  name: string;
  description: string;
  category: string;
  color: string;
  icon: string;
  sort_order: number;
  enabled: boolean;
  item_count: number;
  items: PortalItem[];
  created_at: string;
  updated_at: string;
}

export interface UpsertPortalGroupRequest {
  name: string;
  description?: string;
  category?: string;
  color?: string;
  icon?: string;
  sort_order?: number;
  enabled?: boolean;
}

export interface AddPortalItemsRequest {
  file_ids: number[];
  display_name?: string;
  description?: string;
  tags?: string[];
  pinned?: boolean;
  sort_order?: number;
  allow_download?: boolean;
}

export interface UpdatePortalItemRequest {
  group_id?: number;
  display_name?: string;
  description?: string;
  tags?: string[];
  pinned?: boolean;
  sort_order?: number;
  allow_download?: boolean;
}

export interface BatchPortalItemsRequest {
  item_ids: number[];
  action: "move" | "allow_download" | "pin" | "delete";
  target_group_id?: number;
  allow_download?: boolean;
  pinned?: boolean;
}

export interface AdminPortalFile {
  id: number;
  name: string;
  size: number;
  ext: string;
  owner_id: number;
  owner_nick: string;
  owner_email: string;
  updated_at: string;
}

export interface AdminPortalFileListResponse {
  files: AdminPortalFile[];
  total: number;
  page: number;
  page_size: number;
}

export function getPortalGroups(): AppThunk<Promise<PortalGroup[]>> {
  return async () => send<PortalGroup[]>("/portal/groups", { method: "GET" });
}

export function adminListPortalGroups(): AppThunk<Promise<PortalGroup[]>> {
  return async () => send<PortalGroup[]>("/admin/portal/groups", { method: "GET" });
}

export function adminCreatePortalGroup(req: UpsertPortalGroupRequest): AppThunk<Promise<PortalGroup>> {
  return async () => send<PortalGroup>("/admin/portal/groups", { method: "POST", data: req });
}

export function adminUpdatePortalGroup(id: number, req: UpsertPortalGroupRequest): AppThunk<Promise<PortalGroup>> {
  return async () => send<PortalGroup>(`/admin/portal/groups/${id}`, { method: "PATCH", data: req });
}

export function adminDeletePortalGroup(id: number): AppThunk<Promise<void>> {
  return async () => send<void>(`/admin/portal/groups/${id}`, { method: "DELETE" });
}

export function adminReorderPortalGroups(ids: number[]): AppThunk<Promise<void>> {
  return async () => send<void>("/admin/portal/groups/reorder", { method: "POST", data: { ids } });
}

export function adminAddPortalItems(groupId: number, req: AddPortalItemsRequest): AppThunk<Promise<PortalItem[]>> {
  return async () => send<PortalItem[]>(`/admin/portal/groups/${groupId}/items`, { method: "POST", data: req });
}

export function adminReorderPortalItems(groupId: number, ids: number[]): AppThunk<Promise<void>> {
  return async () => send<void>(`/admin/portal/groups/${groupId}/items/reorder`, { method: "POST", data: { ids } });
}

export function adminUpdatePortalItem(itemId: number, req: UpdatePortalItemRequest): AppThunk<Promise<PortalItem>> {
  return async () => send<PortalItem>(`/admin/portal/items/${itemId}`, { method: "PATCH", data: req });
}

export function adminBatchPortalItems(req: BatchPortalItemsRequest): AppThunk<Promise<void>> {
  return async () => send<void>("/admin/portal/items/batch", { method: "POST", data: req });
}

export function adminDeletePortalItem(itemId: number): AppThunk<Promise<void>> {
  return async () => send<void>(`/admin/portal/items/${itemId}`, { method: "DELETE" });
}

export function adminSearchPortalFiles(
  keyword = "",
  page = 1,
  pageSize = 20,
  category = "",
): AppThunk<Promise<AdminPortalFileListResponse>> {
  return async () =>
    send<AdminPortalFileListResponse>("/admin/portal/files", {
      method: "GET",
      params: { keyword, category, page, page_size: pageSize },
    });
}

function buildAuthHeaders(): HeadersInit {
  const token = SessionManager.currentLoginOrNull()?.token?.access_token;
  return token ? { Authorization: `Bearer ${token}` } : {};
}

/**
 * Fetches a portal item's binary content with Bearer authentication
 * and wraps it into a browser File object for Open File Viewer.
 */
export async function fetchPortalItemFile(item: PortalItem, signal?: AbortSignal): Promise<File> {
  const res = await fetch(item.preview_url, {
    method: "GET",
    headers: buildAuthHeaders(),
    credentials: "include",
    signal,
  });
  if (!res.ok) {
    throw new Error(`加载文件失败 (HTTP ${res.status})`);
  }
  const blob = await res.blob();
  const contentType = res.headers.get("content-type") || blob.type || "application/octet-stream";
  const fileName = item.display_name || item.file_name || `file-${item.id}`;
  return new File([blob], fileName, { type: contentType });
}

/**
 * Triggers an authenticated browser download for a portal item.
 */
export async function downloadPortalItem(item: PortalItem): Promise<void> {
  if (!item.allow_download || !item.download_url) {
    return;
  }
  const res = await fetch(item.download_url, {
    method: "GET",
    headers: buildAuthHeaders(),
    credentials: "include",
  });
  if (!res.ok) {
    throw new Error(`下载文件失败 (HTTP ${res.status})`);
  }
  const blob = await res.blob();
  const blobUrl = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = blobUrl;
  a.download = item.display_name || item.file_name || `file-${item.id}`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(blobUrl), 1000);
}
