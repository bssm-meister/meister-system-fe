import dynamic from "next/dynamic";

export const dialogRegistry = {
  "delete-confirm": dynamic(() => import("./delete-confirm-dialog")),
};

export type DialogId = keyof typeof dialogRegistry;
