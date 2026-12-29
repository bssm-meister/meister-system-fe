import { DialogProvider } from "@/components/dialogs/dialog-provider";
import { Landing } from "./landing";

export default function HomePage() {
  return (
    <DialogProvider>
      <Landing />
    </DialogProvider>
  );
}
