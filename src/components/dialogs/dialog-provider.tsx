"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { useAuth } from "@/lib/api/auth-store";
import { ApiError } from "@/lib/api/client";
import { dialogRegistry, type DialogId } from "./registry";

type OpenOptions = {
  /** 다이얼로그에 보일 대상. 다이얼로그 쪽에서 useDialogData로 읽는다. */
  data?: unknown;
  /**
   * 다이얼로그 안의 폼 제출 처리기.
   * Promise를 반환하면 완료될 때까지 다이얼로그를 열고 대기하며,
   * 거부(reject) 시 오류 메시지를 폼 내부에 표시하고 닫지 않는다.
   */
  onSubmit?: (form: FormData) => void | Promise<void>;
};

export type DialogSubmitState = {
  isSubmitting: boolean;
  submitError: string | null;
  clearSubmitError: () => void;
};

type DialogContextValue = {
  open: (id: DialogId, options?: OpenOptions) => void;
  close: () => void;
  /** `open`에 넘긴 onSubmit을 실행한다. 비동기면 성공 시에만 다이얼로그를 닫는다. */
  submit: (form: FormData) => void | Promise<void>;
  data?: unknown;
  isSubmitting: boolean;
  submitError: string | null;
  clearSubmitError: () => void;
};

const DialogContext = createContext<DialogContextValue | null>(null);

export function useDialog() {
  const value = useContext(DialogContext);
  if (!value) throw new Error("useDialog는 DialogProvider 안에서만 쓸 수 있습니다.");
  return value;
}

/** 비동기 폼 제출 상태(로딩/오류 메시지)만 구독할 때 사용한다. */
export function useDialogSubmitState(): DialogSubmitState {
  const { isSubmitting, submitError, clearSubmitError } = useDialog();
  return useMemo(
    () => ({ isSubmitting, submitError, clearSubmitError }),
    [isSubmitting, submitError, clearSubmitError],
  );
}

/** 다이얼로그를 열 때 넘긴 대상. 넘기지 않았으면 기본값을 쓴다. */
export function useDialogData<T>(fallback: T): T {
  return (useDialog().data as T | undefined) ?? fallback;
}

function isPromiseLike(value: unknown): value is Promise<void> {
  return (
    value !== null &&
    (typeof value === "object" || typeof value === "function") &&
    "then" in value &&
    typeof (value as { then?: unknown }).then === "function"
  );
}

function toErrorMessage(err: unknown): string {
  if (err instanceof ApiError) return err.message;
  if (err instanceof Error && err.message.trim()) return err.message;
  return "요청 처리 중 오류가 발생했습니다. 잠시 후 다시 시도해 주세요.";
}

function SessionExpiredWatcher({
  currentId,
  open,
}: {
  currentId: DialogId | null;
  open: (id: DialogId, options?: OpenOptions) => void;
}) {
  const { sessionExpired } = useAuth();
  useEffect(() => {
    if (sessionExpired && currentId !== "session-expired") {
      open("session-expired");
    }
  }, [sessionExpired, currentId, open]);
  return null;
}

export function DialogProvider({ children }: { children: React.ReactNode }) {
  const [current, setCurrent] = useState<({ id: DialogId } & OpenOptions) | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const activeIdRef = useRef<DialogId | null>(null);

  const clearSubmitError = useCallback(() => setSubmitError(null), []);

  const open = useCallback((id: DialogId, options?: OpenOptions) => {
    activeIdRef.current = id;
    setIsSubmitting(false);
    setSubmitError(null);
    setCurrent({ id, ...options });
  }, []);

  const close = useCallback(() => {
    activeIdRef.current = null;
    setIsSubmitting(false);
    setSubmitError(null);
    setCurrent(null);
  }, []);

  const submit = useCallback(
    (form: FormData) => {
      const handler = current?.onSubmit;
      const submittedId = current?.id ?? null;

      if (!handler) {
        close();
        return;
      }

      setSubmitError(null);
      try {
        const result = handler(form);
        if (isPromiseLike(result)) {
          setIsSubmitting(true);
          return result
            .then(() => {
              if (activeIdRef.current === submittedId) {
                close();
              }
            })
            .catch((err: unknown) => {
              if (activeIdRef.current === submittedId) {
                setIsSubmitting(false);
                setSubmitError(toErrorMessage(err));
              }
            });
        }
        close();
      } catch (err: unknown) {
        setIsSubmitting(false);
        setSubmitError(toErrorMessage(err));
      }
    },
    [current, close],
  );

  const data = current?.data;
  const value = useMemo<DialogContextValue>(
    () => ({
      open,
      close,
      submit,
      data,
      isSubmitting,
      submitError,
      clearSubmitError,
    }),
    [open, close, submit, data, isSubmitting, submitError, clearSubmitError],
  );

  const Current = current ? dialogRegistry[current.id] : null;

  return (
    <DialogContext value={value}>
      <SessionExpiredWatcher currentId={current?.id ?? null} open={open} />
      {children}
      {Current ? <Current key={current?.id} /> : null}
    </DialogContext>
  );
}
