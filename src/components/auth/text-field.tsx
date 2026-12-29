"use client";

import { useState } from "react";
import { Icon } from "@/components/ui/icon";
import { cn } from "@/lib/cn";

type TextFieldProps = Omit<React.ComponentProps<"input">, "className" | "id"> & {
  id: string;
  label: string;
  /** 입력 아래 도움말 */
  helper?: React.ReactNode;
  /** 있으면 오류 상태로 표시한다 */
  error?: string;
  mono?: boolean;
  /** 비밀번호 표시 버튼을 붙인다 */
  revealable?: boolean;
  /** 입력값 바로 뒤에 연하게 표시할 접미사 */
  inlineSuffix?: string;
};

export function TextField({
  id,
  label,
  helper,
  error,
  mono,
  revealable,
  inlineSuffix,
  type = "text",
  ...props
}: TextFieldProps) {
  const [revealed, setRevealed] = useState(false);
  const errorId = `${id}-error`;
  const helperId = `${id}-helper`;

  const input = (
    <input
      id={id}
      type={revealed ? "text" : type}
      aria-invalid={error ? true : undefined}
      aria-describedby={cn(error && errorId, helper ? helperId : undefined) || undefined}
      className={cn(
        "w-full min-h-12 py-gutter-sm rounded-md border bg-surface-container-lowest md:bg-surface-container-low text-on-surface transition-colors duration-state-change",
        "placeholder:text-outline md:placeholder:text-on-surface-variant/60",
        "focus:outline-hidden focus:ring-2",
        revealable ? "pl-gutter-md pr-12" : "px-gutter-md",
        mono ? "font-mono text-body-md tabular-nums" : "font-body text-body-md md:text-body-lg",
        error
          ? "border-error focus:border-error focus:ring-error/20"
          : "border-outline-variant md:border-outline-variant/50 focus:border-primary focus:ring-primary/20",
      )}
      {...props}
    />
  );

  return (
    <div className="flex flex-col gap-gutter-xs">
      <label
        htmlFor={id}
        className="font-label text-label-lg md:text-label-md text-on-surface self-start"
      >
        {label}
      </label>
      {revealable ? (
        <div className="relative flex items-center">
          {input}
          <button
            type="button"
            aria-label={`${label} 표시`}
            aria-pressed={revealed}
            onClick={() => setRevealed((value) => !value)}
            className="absolute right-1.5 inline-flex items-center justify-center w-9 h-9 rounded-md text-on-surface-variant hover:bg-surface-container transition-colors duration-state-change focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-primary"
          >
            <Icon name={revealed ? "visibility_off" : "visibility"} className="text-[20px]" />
          </button>
        </div>
      ) : inlineSuffix && typeof props.value === "string" && props.value.length > 0 ? (
        <div className="relative flex items-center">
          {input}
          <div
            aria-hidden="true"
            className={cn(
              "pointer-events-none absolute inset-0 flex items-center overflow-hidden border border-transparent px-gutter-md py-gutter-sm",
              mono ? "font-mono text-body-md tabular-nums" : "font-body text-body-md md:text-body-lg",
            )}
          >
            <span className="invisible whitespace-pre">{props.value}</span>
            <span className="whitespace-nowrap text-on-surface-variant/50">{inlineSuffix}</span>
          </div>
        </div>
      ) : (
        input
      )}
      {error ? (
        <p
          id={errorId}
          role="alert"
          className="flex items-center gap-gutter-xs pt-gutter-xs font-body text-body-sm text-error tabular-nums"
        >
          <Icon name="error" className="text-[16px] shrink-0" />
          {error}
        </p>
      ) : null}
      {helper ? (
        <div id={helperId} className="font-body text-body-sm text-on-surface-variant">
          {helper}
        </div>
      ) : null}
    </div>
  );
}
