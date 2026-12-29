import { cn } from "@/lib/cn";

/** 로고 옆에 쓰는 서비스 이름. 글꼴은 Poppins(SIL OFL)다. */
export function Wordmark({ className }: { className?: string }) {
  // 소문자는 줄 가운데보다 살짝 아래에 놓여 그만큼 올린다.
  return (
    <span
      className={cn("block pb-[0.08em] font-brand font-semibold leading-none whitespace-nowrap", className)}
    >
      aram
    </span>
  );
}
