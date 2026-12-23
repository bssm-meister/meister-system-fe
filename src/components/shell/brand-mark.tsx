import { Icon } from "@/components/ui/icon";
import { cn } from "@/lib/cn";

const sizes = {
  sm: "w-8 h-8 rounded-sm text-[18px]",
  md: "w-9 h-9 rounded-sm text-[20px]",
  lg: "w-10 h-10 rounded-md text-[22px]",
};

/** 서비스 로고. 옆에 이름을 함께 쓰므로 장식으로 다룬다. */
export function BrandMark({ size = "md" }: { size?: keyof typeof sizes }) {
  return (
    <span
      className={cn(
        "bg-primary-container text-on-primary-container inline-flex items-center justify-center shrink-0",
        sizes[size],
      )}
    >
      <Icon name="verified" className="text-[1em]" />
    </span>
  );
}
