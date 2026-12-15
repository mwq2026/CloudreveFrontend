import { AppDispatch } from "../redux/store.ts";
import { send } from "./request.ts";

export interface PublicPaymentProvider {
  id: string;
  name: string;
  type: string;
}

export interface StorageProduct {
  id: string;
  name: string;
  size: number;
  time: number;
  price: number;
  score: number;
}

export interface GroupProduct {
  id: string;
  name: string;
  group_id: number;
  time: number;
  price: number;
  score: number;
  des?: string[];
  highlight?: boolean;
  chip?: string;
}

export interface VASProductsResponse {
  enabled: boolean;
  currency: string;
  currency_symbol: string;
  currency_unit: number;
  credit_price: number;
  share_score_rate: number;
  providers: PublicPaymentProvider[];
  storage_products: StorageProduct[];
  group_products: GroupProduct[];
  user_score: number;
  group_expires?: string;
}

export interface VASOrder {
  id: number;
  order_no: string;
  type: "storage_pack" | "group" | "score" | "share";
  method: string;
  product_id?: string;
  name: string;
  num: number;
  price: number;
  currency: string;
  status: "unpaid" | "paid" | "fulfilled" | "canceled" | "failed";
  user_id: number;
  paid_at?: string;
  created_at: string;
  edges?: {
    user?: { id: number; email: string; nick: string };
  };
}

export interface StoragePackItem {
  id: number;
  name: string;
  active_time: string;
  expired_time: string;
  size: number;
}

export interface GiftCodeItem {
  id: number;
  code: string;
  type: "storage_pack" | "group" | "score";
  product_id?: string;
  name?: string;
  q: number;
  used: boolean;
  used_by?: number;
  used_at?: string;
  expires?: string;
  created_at: string;
}

export interface AuditEventItem {
  id: number;
  event_type: number;
  user_id?: number;
  user_email?: string;
  ip?: string;
  user_agent?: string;
  target_id?: string;
  target_name?: string;
  details?: Record<string, unknown>;
  created_at: string;
}

export interface AbuseReportItem {
  id: number;
  category: number;
  description?: string;
  target_type: "share" | "file" | "user";
  target_id: number;
  target_name?: string;
  reporter_id?: number;
  reporter_ip?: string;
  status: "pending" | "resolved" | "dismissed";
  admin_note?: string;
  created_at: string;
}

export interface PublicSSOProvider {
  provider: string;
  display_name: string;
  icon?: string;
  direct_sign_in: boolean;
}

export interface LinkedSSOAccount {
  id: number;
  provider: string;
  open_id: string;
  display_name?: string;
  avatar?: string;
}

// ==================== User VAS APIs ====================

export function getVASProducts() {
  return async (dispatch: AppDispatch) => {
    return await dispatch(send<VASProductsResponse>("/vas/products", { method: "GET" }));
  };
}

export function listMyOrders() {
  return async (dispatch: AppDispatch) => {
    return await dispatch(send<VASOrder[]>("/vas/orders", { method: "GET" }));
  };
}

export function listMyStoragePacks() {
  return async (dispatch: AppDispatch) => {
    return await dispatch(send<StoragePackItem[]>("/vas/storage-packs", { method: "GET" }));
  };
}

export function createVASOrder(data: { type: "storage_pack" | "group" | "score"; product_id?: string; num: number; method: string }) {
  return async (dispatch: AppDispatch) => {
    return await dispatch(send<{ order: VASOrder; payment_url?: string; qr_code?: string }>("/vas/order", { method: "POST", data }));
  };
}

export function redeemGiftCode(code: string) {
  return async (dispatch: AppDispatch) => {
    return await dispatch(send<GiftCodeItem>("/vas/redeem", { method: "POST", data: { code } }));
  };
}

export function unlockPaidShare(shareId: string) {
  return async (dispatch: AppDispatch) => {
    return await dispatch(send<{ unlocked: boolean; remaining_score: number }>(`/share/unlock/${shareId}`, { method: "POST" }));
  };
}

// ==================== Explorer Pro APIs ====================

export function relocateStoragePolicy(fileIds: string[], targetPolicyId: string) {
  return async (dispatch: AppDispatch) => {
    return await dispatch(send<{ migrated_count: number; target_policy_id: number }>("/workflow/relocate", {
      method: "POST",
      data: { file_ids: fileIds, target_policy_id: targetPolicyId },
    }));
  };
}

export function submitAbuseReport(data: {
  category: number;
  description: string;
  target_type: "share" | "file" | "user";
  target_id: string;
  target_name?: string;
}) {
  return async (dispatch: AppDispatch) => {
    return await dispatch(send<AbuseReportItem>("/site/abuse", { method: "POST", data }));
  };
}

// ==================== SSO APIs ====================

export function getSSOProviders() {
  return async (dispatch: AppDispatch) => {
    return await dispatch(send<PublicSSOProvider[]>("/session/sso/providers", { method: "GET" }));
  };
}

export function prepareSSO(provider: string) {
  return async (dispatch: AppDispatch) => {
    return await dispatch(send<{ url: string; state: string }>(`/session/sso/prepare/${provider}`, { method: "POST" }));
  };
}

export function callbackSSO(provider: string, code: string, state: string) {
  return async (dispatch: AppDispatch) => {
    return await dispatch(send<any>(`/session/sso/callback/${provider}`, { method: "POST", data: { code, state } }));
  };
}

export function listMySSO() {
  return async (dispatch: AppDispatch) => {
    return await dispatch(send<LinkedSSOAccount[]>("/user/sso", { method: "GET" }));
  };
}

export function unbindSSO(provider: string) {
  return async (dispatch: AppDispatch) => {
    return await dispatch(send<void>(`/user/sso/${provider}`, { method: "DELETE" }));
  };
}

// ==================== Admin Pro APIs ====================

export function adminListOrders(params: { page: number; page_size: number; status?: string; type?: string; keyword?: string }) {
  return async (dispatch: AppDispatch) => {
    return await dispatch(send<{ orders: VASOrder[]; total: number }>("/admin/payment/list", { method: "POST", data: params }));
  };
}

export function adminFulfillOrder(id: number) {
  return async (dispatch: AppDispatch) => {
    return await dispatch(send<VASOrder>(`/admin/payment/${id}/fulfill`, { method: "POST" }));
  };
}

export function adminDeleteOrders(ids: number[]) {
  return async (dispatch: AppDispatch) => {
    return await dispatch(send<void>("/admin/payment/batch", { method: "DELETE", data: { ids } }));
  };
}

export function adminListGiftCodes(params: { page: number; page_size: number; type?: string; used?: boolean }) {
  return async (dispatch: AppDispatch) => {
    return await dispatch(send<{ codes: GiftCodeItem[]; total: number }>("/admin/giftcode/list", { method: "POST", data: params }));
  };
}

export function adminCreateGiftCodes(data: {
  type: "storage_pack" | "group" | "score";
  product_id?: string;
  name?: string;
  q: number;
  count: number;
  expires?: string;
}) {
  return async (dispatch: AppDispatch) => {
    return await dispatch(send<GiftCodeItem[]>("/admin/giftcode", { method: "POST", data }));
  };
}

export function adminDeleteGiftCodes(ids: number[]) {
  return async (dispatch: AppDispatch) => {
    return await dispatch(send<void>("/admin/giftcode/batch", { method: "DELETE", data: { ids } }));
  };
}

export function adminListAuditEvents(params: {
  page: number;
  page_size: number;
  event_type?: number;
  user_id?: number;
  ip?: string;
  keyword?: string;
}) {
  return async (dispatch: AppDispatch) => {
    return await dispatch(send<{ events: AuditEventItem[]; total: number }>("/admin/event/list", { method: "POST", data: params }));
  };
}

export function adminDeleteAuditEvents(ids: number[]) {
  return async (dispatch: AppDispatch) => {
    return await dispatch(send<void>("/admin/event/batch", { method: "DELETE", data: { ids } }));
  };
}

export function adminListAbuseReports(params: { page: number; page_size: number; status?: string; category?: number }) {
  return async (dispatch: AppDispatch) => {
    return await dispatch(send<{ reports: AbuseReportItem[]; total: number }>("/admin/abuse/list", { method: "POST", data: params }));
  };
}

export function adminUpdateAbuseReport(
  id: number,
  data: { status: "pending" | "resolved" | "dismissed"; admin_note?: string; delete_target?: boolean },
) {
  return async (dispatch: AppDispatch) => {
    return await dispatch(send<AbuseReportItem>(`/admin/abuse/${id}`, { method: "PATCH", data }));
  };
}

export function adminDeleteAbuseReports(ids: number[]) {
  return async (dispatch: AppDispatch) => {
    return await dispatch(send<void>("/admin/abuse/batch", { method: "DELETE", data: { ids } }));
  };
}
