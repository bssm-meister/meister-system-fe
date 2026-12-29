import { cn } from "@/lib/cn";

/** 로고 옆에 쓰는 서비스 이름. 글꼴은 주아(Jua, SIL OFL)다. */
export function Wordmark({ className }: { className?: string }) {
  // 주아는 글자가 줄 가운데보다 살짝 위에 놓여 그만큼 내린다.
  return (
    <span
      className={cn("block pt-[0.1em] font-brand leading-none whitespace-nowrap", className)}
    >
      아람
    </span>
  );
}
