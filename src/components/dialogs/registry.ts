import dynamic from "next/dynamic";

export const dialogRegistry = {
  "appeal-create": dynamic(() => import("./appeal-create-dialog")),
  "appeal-review": dynamic(() => import("./appeal-review-dialog")),
  "certificate-print": dynamic(() => import("./certificate-print-dialog")),
  "committee-confirm": dynamic(() => import("./committee-confirm-dialog")),
  "delete-confirm": dynamic(() => import("./delete-confirm-dialog")),
  "email-change": dynamic(() => import("./email-change-dialog")),
  "email-otp": dynamic(() => import("./email-otp-dialog")),
  "evidence-detail": dynamic(() => import("./evidence-detail-dialog")),
  "evidence-resubmit": dynamic(() => import("./evidence-resubmit-dialog")),
  "evidence-review": dynamic(() => import("./evidence-review-dialog")),
  "evidence-submit": dynamic(() => import("./evidence-submit-dialog")),
  "grade-bands": dynamic(() => import("./grade-bands-dialog")),
  "item-edit": dynamic(() => import("./item-edit-dialog")),
  "password-change": dynamic(() => import("./password-change-dialog")),
  "points-edit": dynamic(() => import("./points-edit-dialog")),
  "points-grant": dynamic(() => import("./points-grant-dialog")),
  "record-register": dynamic(() => import("./record-register-dialog")),
  "rule-edit": dynamic(() => import("./rule-edit-dialog")),
  "session-expired": dynamic(() => import("./session-expired-dialog")),
  "temp-item-create": dynamic(() => import("./temp-item-create-dialog")),
  "terms-view": dynamic(() => import("./terms-view-dialog")),
  "volunteer-apply": dynamic(() => import("./volunteer-apply-dialog")),
  "volunteer-criteria": dynamic(() => import("./volunteer-criteria-dialog")),
  "volunteer-discipline": dynamic(() => import("./volunteer-discipline-dialog")),
  "volunteer-grant": dynamic(() => import("./volunteer-grant-dialog")),
  "volunteer-import": dynamic(() => import("./volunteer-import-dialog")),
  "volunteer-review": dynamic(() => import("./volunteer-review-dialog")),
};

export type DialogId = keyof typeof dialogRegistry;
