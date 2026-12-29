import { Button } from "@/components/ui/button";
import { Icon } from "./icon";

/** 실패를 알리는 상자. 불러오기에 실패했으면 빈 목록이나 0 대신 이것을 보이고 onRetry를 넘긴다. */
export function ErrorNotice({
  children,
  onRetry,
}: {
  children: React.ReactNode;
  onRetry?: () => void;
}) {
  return (
    <div
      role="alert"
      className="flex items-start gap-gutter-sm px-gutter-md py-gutter-sm rounded-md bg-error-container text-error font-body text-body-sm"
    >
      <Icon name="error" className="text-[18px] shrink-0 mt-0.5" />
      <span className="flex-1 min-w-0 break-words">{children}</span>
      {onRetry ? (
        <Button variant="dangerText" size="sm" onClick={onRetry} className="-my-gutter-xs shrink-0">
          다시 시도
        </Button>
      ) : null}
    </div>
  );
}
