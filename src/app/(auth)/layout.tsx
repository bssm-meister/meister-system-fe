import { DialogProvider } from "@/components/dialogs/dialog-provider";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return <DialogProvider>{children}</DialogProvider>;
}
