import { cn } from "@/lib/cn";
import { LOGO } from "@/lib/logo";

/** 링과 점으로 된 서비스 로고. 옆에 이름을 함께 쓰므로 장식으로 다룬다. */
export function LogoMark({ className, ...props }: React.ComponentProps<"svg">) {
  const { outer, dot } = LOGO;
  return (
    <svg
      {...props}
      aria-hidden="true"
      viewBox={`${-outer} ${-outer} ${outer * 2} ${outer * 2}`}
      className={cn("shrink-0", className)}
    >
      <path d={LOGO.ring} fill={LOGO.blue} />
      <circle cx={dot.x} cy={dot.y} r={dot.r} fill={LOGO.gold} />
    </svg>
  );
}
