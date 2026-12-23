import { DialogButton } from "@/components/dialogs/dialog-button";
import type { DialogId } from "@/components/dialogs/registry";
import { Icon } from "./icon";

type FabProps = { icon: string; label: string; dialog: DialogId; dialogData?: unknown };

/** 모바일에서 하단 탭 위에 떠 있는 주 버튼 */
export function Fab({ icon, label, dialog, dialogData }: FabProps) {
  return (
    <DialogButton
      dialog={dialog}
      dialogData={dialogData}
      className="fixed bottom-20 right-4 z-30 inline-flex items-center gap-gutter-sm px-gutter-md h-12 rounded-md bg-primary text-on-primary shadow-lg hover:bg-primary/90 active:scale-[0.98] transition duration-state-change focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 lg:hidden"
    >
      <Icon name={icon} className="text-[20px]" />
      <span className="font-label text-label-lg">{label}</span>
    </DialogButton>
  );
}
