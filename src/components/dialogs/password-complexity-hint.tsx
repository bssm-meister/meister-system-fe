"use client";

import { Icon } from "@/components/ui/icon";
import { cn } from "@/lib/cn";

type PasswordComplexityHintProps = {
  password: string;
  username?: string;
  email?: string;
};

function hasSequentialRun(value: string, runLength = 4): boolean {
  if (value.length < runLength) return false;
  const lower = value.toLowerCase();
  for (let i = 0; i <= lower.length - runLength; i += 1) {
    let inc = true;
    let dec = true;
    for (let j = 0; j < runLength - 1; j += 1) {
      const a = lower.charCodeAt(i + j);
      const b = lower.charCodeAt(i + j + 1);
      const isAlphaNum =
        (a >= 48 && a <= 57 && b >= 48 && b <= 57) ||
        (a >= 97 && a <= 122 && b >= 97 && b <= 122);
      if (!isAlphaNum || b - a !== 1) inc = false;
      if (!isAlphaNum || a - b !== 1) dec = false;
    }
    if (inc || dec) return true;
  }
  return false;
}

export function getPasswordComplexityChecks(
  password: string,
  username?: string,
  email?: string,
) {
  const byteLen = new TextEncoder().encode(password).length;
  const hasLetter = /[A-Za-z]/.test(password);
  const hasDigit = /\d/.test(password);
  const hasSpecial = [...password].some((ch) => !/[A-Za-z0-9\s]/.test(ch));
  const charTypes = Number(hasLetter) + Number(hasDigit) + Number(hasSpecial);

  const lengthAndMix =
    (charTypes >= 3 && password.length >= 8) || (charTypes >= 2 && password.length >= 10);
  const withinMaxBytes = byteLen > 0 && byteLen <= 72;
  const noRepeat = !/(.)\1{3,}/.test(password);
  const noSequence = !hasSequentialRun(password, 4);

  const pwLower = password.toLowerCase();
  const userToken = (username ?? "").trim().toLowerCase();
  const localToken = email && email.includes("@") ? email.split("@", 1)[0].trim().toLowerCase() : "";
  const noPersonalInfo =
    !(userToken.length >= 3 && pwLower.includes(userToken)) &&
    !(localToken.length >= 3 && pwLower.includes(localToken));

  const items = [
    {
      label: "영문·숫자·특수문자 중 3종 8자 이상 또는 2종 10자 이상 (최대 72바이트)",
      ok: lengthAndMix && withinMaxBytes,
    },
    { label: "동일 문자 4회 반복 및 연속 4자(abcd, 1234) 금지", ok: password.length > 0 && noRepeat && noSequence },
    { label: "아이디·이메일 앞부분(3자 이상) 포함 금지", ok: password.length > 0 && noPersonalInfo },
  ];

  return {
    items,
    allValid: items.every((item) => item.ok),
  };
}

export function PasswordComplexityHint({
  password,
  username,
  email,
}: PasswordComplexityHintProps) {
  const { items } = getPasswordComplexityChecks(password, username, email);
  const hasInput = password.length > 0;

  return (
    <ul
      aria-label="비밀번호 복잡도 기준"
      className="flex flex-col gap-0.5 rounded-sm bg-surface-container-low/80 px-gutter-sm py-1.5 font-body text-body-sm"
    >
      {items.map((item) => (
        <li
          key={item.label}
          className={cn(
            "flex items-center gap-1.5",
            !hasInput
              ? "text-on-surface-variant"
              : item.ok
                ? "text-success"
                : "text-error",
          )}
        >
          <Icon
            name={!hasInput ? "info" : item.ok ? "check_circle" : "cancel"}
            className="text-[14px] shrink-0"
          />
          <span>{item.label}</span>
        </li>
      ))}
    </ul>
  );
}
