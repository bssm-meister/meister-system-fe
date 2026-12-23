import dynamic from "next/dynamic";

export const dialogRegistry = {
  "delete-confirm": dynamic(() => import("./delete-confirm-dialog")),
  "email-change": dynamic(() => import("./email-change-dialog")),
  "email-otp": dynamic(() => import("./email-otp-dialog")),
  "password-change": dynamic(() => import("./password-change-dialog")),
  "session-expired": dynamic(() => import("./session-expired-dialog")),
  "terms-view": dynamic(() => import("./terms-view-dialog")),
};

export type DialogId = keyof typeof dialogRegistry;
