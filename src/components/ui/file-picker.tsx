"use client";

import { useRef } from "react";
import { Icon } from "@/components/ui/icon";
import { cn } from "@/lib/cn";

type FilePickerProps = {
  id?: string;
  accept?: string;
  file: File | null;
  onChange: (file: File | null) => void;
  placeholder?: string;
  hint?: string;
  disabled?: boolean;
  surface?: "low" | "lowest";
  /** 잘못된 까닭을 적은 요소의 id. 넘기면 잘못된 칸으로 표시한다. */
  errorId?: string;
};

function formatFileSize(bytes: number): string {
  if (bytes >= 1024 * 1024) {
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  }
  return `${Math.max(1, Math.ceil(bytes / 1024))} KB`;
}

export function FilePicker({
  id,
  accept,
  file,
  onChange,
  placeholder = "업로드할 파일을 선택해 주세요",
  hint,
  disabled = false,
  surface = "low",
  errorId,
}: FilePickerProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const isSpreadsheet = accept?.toLowerCase().includes(".xlsx") ?? false;

  function handleClear(event: React.MouseEvent<HTMLButtonElement>) {
    event.preventDefault();
    event.stopPropagation();
    if (inputRef.current) {
      inputRef.current.value = "";
    }
    onChange(null);
  }

  return (
    <div
      className={cn(
        "rounded-md px-gutter-md py-gutter-sm flex items-center justify-between gap-gutter-md transition-colors",
        surface === "lowest" ? "bg-surface-container-lowest" : "bg-surface-container-low",
        disabled
          ? "opacity-50 cursor-not-allowed"
          : "focus-within:ring-2 focus-within:ring-primary/30",
        errorId && "ring-1 ring-error",
      )}
    >
      <label
        className={cn(
          "flex flex-1 items-center gap-gutter-sm min-w-0",
          disabled ? "cursor-not-allowed" : "cursor-pointer",
        )}
      >
        <input
          ref={inputRef}
          id={id}
          type="file"
          accept={accept}
          disabled={disabled}
          aria-invalid={errorId ? true : undefined}
          aria-describedby={errorId}
          // 비워 두어야 같은 파일을 고쳐서 다시 골라도 change가 일어난다.
          onClick={(event) => {
            event.currentTarget.value = "";
          }}
          onChange={(event) => onChange(event.target.files?.[0] ?? null)}
          className="sr-only"
        />
        <span
          className={cn(
            "w-9 h-9 rounded-sm flex items-center justify-center shrink-0",
            isSpreadsheet
              ? "bg-success-container text-on-success-container"
              : "bg-primary-soft text-primary",
          )}
        >
          <Icon name={isSpreadsheet ? "table_view" : "upload_file"} className="text-[18px]" />
        </span>
        <span className="flex flex-col min-w-0">
          <span className="font-title text-title-md text-on-surface tabular-nums truncate">
            {file ? `${file.name} · ${formatFileSize(file.size)}` : placeholder}
          </span>
          {!file && hint ? (
            <span className="font-body text-body-sm text-on-surface-variant tabular-nums">
              {hint}
            </span>
          ) : null}
        </span>
      </label>

      <div className="flex items-center gap-gutter-xs shrink-0">
        {file && !disabled ? (
          <button
            type="button"
            aria-label="선택한 파일 지우기"
            onClick={handleClear}
            className="inline-flex h-10 w-10 items-center justify-center rounded-full text-on-surface-variant hover:bg-surface-container hover:text-on-surface transition-colors focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-primary"
          >
            <Icon name="close" className="text-[16px]" />
          </button>
        ) : null}
        <button
          type="button"
          disabled={disabled}
          onClick={() => inputRef.current?.click()}
          className="min-h-10 px-gutter-xs font-label text-label-md text-primary hover:underline shrink-0 whitespace-nowrap disabled:pointer-events-none focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-primary rounded-xs"
        >
          {file ? "파일 변경" : "파일 선택"}
        </button>
      </div>
    </div>
  );
}
