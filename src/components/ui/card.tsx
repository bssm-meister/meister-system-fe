import { cn } from "@/lib/cn";

/** 내용을 묶는 흰 카드. 모바일에서는 테두리를 두르고 여백을 줄인다. */
export function Card({ className, ...props }: React.ComponentProps<"section">) {
  return (
    <section
      className={cn(
        "bg-surface-container-lowest rounded-md lg:rounded-lg max-lg:border max-lg:border-outline-variant/60 p-gutter-md lg:p-gutter-lg flex flex-col",
        className,
      )}
      {...props}
    />
  );
}
