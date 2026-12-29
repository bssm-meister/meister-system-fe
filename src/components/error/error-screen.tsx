import { Badge } from "@/components/ui/badge";
import { Icon } from "@/components/ui/icon";
import { PlainBar } from "@/components/shell/plain-bar";
import { cn } from "@/lib/cn";

const tones = {
  denied: {
    icon: "lock",
    blob: "text-primary-soft",
    tile: "bg-error-container/70 text-error rotate-3",
    badge: "error",
  },
  missing: {
    icon: "explore",
    blob: "text-secondary-container",
    tile: "bg-primary-soft text-primary -rotate-3",
    badge: "secondary",
  },
  failed: {
    icon: "error",
    blob: "text-error-container/70",
    tile: "bg-error-container/70 text-error -rotate-3",
    badge: "error",
  },
} as const;

type ErrorScreenProps = {
  tone: keyof typeof tones;
  /** 모바일에서 제목 위에 보이는 상태 표시 */
  status: string;
  title: string;
  description: string;
  children: React.ReactNode;
};

export function ErrorScreen({ tone, status, title, description, children }: ErrorScreenProps) {
  const { icon, blob, tile, badge } = tones[tone];

  return (
    <div className="min-h-dvh flex flex-col bg-surface md:bg-surface-container-low">
      <PlainBar className="md:hidden" />
      <main className="flex-1 w-full p-gutter-lg flex items-center justify-center">
        <section
          aria-labelledby="error-title"
          className="max-w-md w-full text-center flex flex-col items-center gap-gutter-lg"
        >
          <div className="relative w-36 h-36 flex items-center justify-center max-md:hidden">
            <svg viewBox="0 0 200 200" className={cn("w-full h-full", blob)} aria-hidden="true">
              <path
                fill="currentColor"
                d="M44.7,-67.3C58.2,-59.8,69.6,-47.9,76.3,-33.7C83,-19.5,85,-3.1,81.4,12.1C77.8,27.3,68.6,41.2,56.7,52.4C44.8,63.6,30.2,72.1,14.2,76.5C-1.8,80.9,-19.2,81.2,-34.4,74.8C-49.6,68.4,-62.6,55.3,-70.7,39.9C-78.8,24.5,-82,6.8,-78.7,-9.7C-75.4,-26.2,-65.6,-41.5,-52.7,-49.4C-39.8,-57.3,-23.8,-57.8,-8.8,-62.9C6.2,-68,31.2,-74.8,44.7,-67.3Z"
                transform="translate(100 100)"
              />
            </svg>
            <Icon name={icon} className="text-[48px] text-primary absolute" />
          </div>
          <div
            className={cn("w-24 h-24 rounded-xl flex items-center justify-center md:hidden", tile)}
          >
            <Icon name={icon} className="text-[44px]" />
          </div>
          <div className="flex flex-col items-center gap-gutter-sm">
            <Badge tone={badge} className="rounded-full! tabular-nums md:hidden">
              {status}
            </Badge>
            <h1
              id="error-title"
              className="font-headline text-headline-lg text-on-surface text-balance"
            >
              {title}
            </h1>
            <p className="font-body text-body-md text-on-surface-variant text-pretty">
              {description}
            </p>
          </div>
          {children}
        </section>
      </main>
    </div>
  );
}
