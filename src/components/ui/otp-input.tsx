"use client";

import { useRef } from "react";
import { cn } from "@/lib/cn";

const LENGTH = 6;

/** 숫자를 넣으면 다음 칸으로, 빈 칸에서 지우면 이전 칸으로 이동하는 인증번호 입력 */
export function OtpInput({
  defaultValue = "",
  large = false,
}: {
  defaultValue?: string;
  large?: boolean;
}) {
  const inputs = useRef<Array<HTMLInputElement | null>>([]);

  function focusAt(index: number) {
    inputs.current[index]?.focus();
    inputs.current[index]?.select();
  }

  function handlePaste(event: React.ClipboardEvent) {
    const digits = event.clipboardData.getData("text").replace(/\D/g, "").slice(0, LENGTH);
    if (!digits) return;
    event.preventDefault();
    inputs.current.forEach((input, index) => {
      if (input) input.value = digits[index] ?? "";
    });
    focusAt(Math.min(digits.length, LENGTH - 1));
  }

  return (
    <div className="grid grid-cols-6 gap-gutter-sm" onPaste={handlePaste}>
      {Array.from({ length: LENGTH }, (_, index) => (
        <input
          key={index}
          ref={(element) => {
            inputs.current[index] = element;
          }}
          type="text"
          inputMode="numeric"
          autoComplete={index === 0 ? "one-time-code" : "off"}
          maxLength={1}
          defaultValue={defaultValue[index]}
          aria-label={`인증번호 ${index + 1}번째 자리`}
          onChange={(event) => {
            const digit = event.target.value.replace(/\D/g, "").slice(-1);
            event.target.value = digit;
            if (digit && index < LENGTH - 1) focusAt(index + 1);
          }}
          onKeyDown={(event) => {
            if (event.key === "Backspace" && !event.currentTarget.value && index > 0) {
              event.preventDefault();
              focusAt(index - 1);
            }
          }}
          className={cn(
            "w-full rounded-md border border-outline-variant bg-surface-container-lowest px-0 text-center font-headline text-on-surface tabular-nums transition-colors duration-state-change",
            "focus:outline-hidden focus:border-primary focus:ring-2 focus:ring-primary/20",
            large ? "min-h-[60px] text-headline-lg" : "h-12 text-headline-md",
          )}
        />
      ))}
    </div>
  );
}
