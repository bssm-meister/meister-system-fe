import dynamic from "next/dynamic";

export const dialogRegistry = {
  "appeal-create": dynamic(() => import("./appeal-create-dialog")),
  "certificate-print": dynamic(() => import("./certificate-print-dialog")),
  "delete-confirm": dynamic(() => import("./delete-confirm-dialog")),
  "email-change": dynamic(() => import("./email-change-dialog")),
  "email-otp": dynamic(() => import("./email-otp-dialog")),
  "evidence-detail": dynamic(() => import("./evidence-detail-dialog")),
  "evidence-resubmit": dynamic(() => import("./evidence-resubmit-dialog")),
  "evidence-submit": dynamic(() => import("./evidence-submit-dialog")),
  "password-change": dynamic(() => import("./password-change-dialog")),
  "session-expired": dynamic(() => import("./session-expired-dialog")),
  "terms-view": dynamic(() => import("./terms-view-dialog")),
};

export type DialogId = keyof typeof dialogRegistry;
