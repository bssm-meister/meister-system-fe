"use client";

import { LoginModal } from "@/components/auth/login-modal";
import { useDialog, useDialogData } from "@/components/dialogs/dialog-provider";
import type { LoginRequest } from "@/lib/login-redirect";

const NO_REQUEST: LoginRequest = {};

export default function LoginDialog() {
  const { close } = useDialog();
  return <LoginModal {...useDialogData(NO_REQUEST)} onClose={close} />;
}
