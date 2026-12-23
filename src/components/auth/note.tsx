import { Icon } from "@/components/ui/icon";
import { cn } from "@/lib/cn";

const tones = {
  info: { box: "bg-info-container/60 text-on-info-container", icon: "info", mark: "text-info" },
  warning: {
    box: "bg-warning-container/70 text-on-warning-container",
    icon: "warning",
    mark: "text-warning",
  },
};

export function Note({ tone, children }: { tone: keyof typeof tones; children: React.ReactNode }) {
  const { box, icon, mark } = tones[tone];
  return (
    <div
      role="note"
      className={cn("rounded-md md:rounded-lg p-gutter-md flex items-start gap-gutter-sm", box)}
    >
      <Icon name={icon} className={cn("text-[18px] shrink-0 mt-0.5", mark)} />
      <p className="font-body text-body-sm text-pretty md:text-balance tabular-nums">{children}</p>
    </div>
  );
}
