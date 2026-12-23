import Link from "next/link";
import { buttonClass } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";

type AuthActionsProps = {
  submit: { label: string; icon: string; disabled?: boolean; describedBy?: string };
  back: { label: string; icon?: string; href: string };
};

/** 이전으로 돌아가기와 제출 버튼. 모바일에서는 제출이 위로 오고 돌아가기는 글자 버튼이 된다. */
export function AuthActions({ submit, back }: AuthActionsProps) {
  return (
    <div className="flex flex-col-reverse gap-gutter-sm md:flex-row md:items-center md:pt-gutter-sm">
      <Link
        href={back.href}
        className={buttonClass({
          variant: "secondary",
          size: "lg",
          className:
            "gap-gutter-xs max-md:border-0 max-md:bg-transparent max-md:text-primary max-md:rounded-full max-md:min-h-10",
        })}
      >
        {back.icon ? <Icon name={back.icon} className="text-[18px]" /> : null}
        {back.label}
      </Link>
      <button
        type="submit"
        disabled={submit.disabled}
        aria-describedby={submit.describedBy}
        className={buttonClass({
          variant: "primary",
          size: "lg",
          className:
            "gap-gutter-sm max-md:rounded-full md:flex-1 md:disabled:bg-surface-container-highest md:disabled:text-on-surface-variant md:disabled:opacity-100",
        })}
      >
        <Icon name={submit.icon} className="text-[18px]" />
        {submit.label}
      </button>
    </div>
  );
}
