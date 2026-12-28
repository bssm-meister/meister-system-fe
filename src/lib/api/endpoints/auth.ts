import { apiGet, apiPatch, apiPost, apiRequest } from "../client";
import type {
  AuthTokens,
  NotificationCategory,
  NotificationItem,
  NotificationPage,
  NotificationsRead,
  PageQuery,
  RefreshTokens,
  SseTicket,
  UnreadCountResponse,
  UploadFileResponse,
  DownloadTicket,
  UserProfile,
} from "../types";

export type LoginInput = {
  username: string;
  password: string;
};

export type OtpPurpose = "forgot_password" | "email_change" | "register";

export type RosterRole = "student" | "teacher";

export type SendOtpInput = {
  email: string;
  purpose: OtpPurpose;
  invitation_code?: string;
  admin_registration_code?: string;
  name?: string;
  student_number?: string;
  grade?: number;
  class_no?: number;
  number?: number;
  roster_role?: RosterRole;
};

export type VerifyOtpInput = {
  email: string;
  code: string;
  purpose: OtpPurpose;
};

export type VerifyOtpResult = {
  reset_token?: string;
  email_change_token?: string;
  register_token?: string;
  expires_in?: number;
  [key: string]: unknown;
};

export type ForgotPasswordInput = {
  email: string;
  reset_token: string;
  new_password: string;
};

export type RegisterInput = {
  invitation_code?: string;
  id?: string;
  password: string;
  name: string;
  email: string;
  register_token: string;
  terms_agreed: true;
  terms_version: string;
  privacy_agreed: true;
  privacy_version: string;
  admin_registration_code?: string;
  student_number?: string;
  grade?: number;
  class_no?: number;
  number?: number;
  roster_role?: RosterRole;
};

export type ForceChangePasswordInput = {
  current_password: string;
  new_password: string;
};

export type ChangePasswordInput = {
  current_password: string;
  new_password: string;
};

export type ChangeEmailInput = {
  new_email: string;
  password: string;
  email_change_token: string;
};

export type UploadTicketInput = {
  file_path: string;
  reason?: string;
};

export const authApi = {
  login: (body: LoginInput) =>
    apiPost<AuthTokens>("/auth/login", body, { skipAuth: true }),

  refresh: (refresh_token: string) =>
    apiPost<RefreshTokens>("/auth/refresh", { refresh_token }, { skipAuth: true }),

  logout: (refresh_token?: string | null) =>
    apiPost<null>("/auth/logout", refresh_token ? { refresh_token } : undefined),

  me: () => apiGet<UserProfile>("/auth/me"),

  sendOtp: (body: SendOtpInput) =>
    apiPost<unknown>("/auth/send-otp", body, { skipAuth: true }),

  verifyOtp: (body: VerifyOtpInput) =>
    apiPost<VerifyOtpResult>("/auth/verify-otp", body, { skipAuth: true }),

  forgotPassword: (body: ForgotPasswordInput) =>
    apiPost<unknown>("/auth/forgot-password", body, { skipAuth: true }),

  register: (body: RegisterInput) =>
    apiPost<unknown>("/auth/register", body, { skipAuth: true }),

  forceChangePassword: (body: ForceChangePasswordInput) =>
    apiPatch<unknown>("/auth/force-change-password", body),

  changePassword: (body: ChangePasswordInput) =>
    apiPatch<unknown>("/auth/password", body),

  changeEmail: (body: ChangeEmailInput) =>
    apiPatch<unknown>("/auth/email", body),

  uploadFile: (file: File, extra?: Record<string, string>) => {
    const form = new FormData();
    form.append("file", file);
    if (extra) {
      for (const [k, v] of Object.entries(extra)) {
        form.append(k, v);
      }
    }
    return apiPost<UploadFileResponse>("/uploads", form);
  },

  issueUploadTicket: (body: UploadTicketInput) =>
    apiPost<DownloadTicket>("/uploads/ticket", body),
};

export const notificationsApi = {
  list: (query?: PageQuery & { unread_only?: boolean; category?: NotificationCategory }) =>
    apiRequest<NotificationPage>("/notifications", { method: "GET", query }),

  unreadCount: () => apiGet<UnreadCountResponse>("/notifications/unread-count"),

  markRead: (notificationId: number) =>
    apiPatch<NotificationItem>(`/notifications/${notificationId}/read`),

  markAllRead: () => apiPatch<NotificationsRead>("/notifications/read-all"),

  issueStreamTicket: () => apiPost<SseTicket>("/notifications/stream-ticket"),
};
