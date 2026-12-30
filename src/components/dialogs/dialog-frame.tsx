"use client";

import { useEffect, useLayoutEffect, useRef } from "react";
import { cn } from "@/lib/cn";
import { useRevealAlerts } from "@/lib/hooks/use-reveal-alerts";
import { Icon } from "@/components/ui/icon";
import { DialogCloseButton, DialogFrameContext } from "./dialog-button";
import { useDialog } from "./dialog-provider";

type DismissOptions = {
  onClose: () => void;
  /** 저장이나 업로드가 진행 중이면 켠다. 끝날 때까지 어떤 방법으로도 닫히지 않는다. */
  busy?: boolean;
  /** 바깥을 눌러도 닫히지 않게 한다 */
  requireAction?: boolean;
  /** 입력한 뒤 닫으려 하면 버려도 되는지 묻는다 */
  confirmDiscard?: boolean;
  /** 뒤로 가면 화면을 옮기지 않고 창을 닫는다 */
  closesOnBack?: boolean;
};

/** 뒤로 가기를 가로채는 데 쓰는 Navigation API의 일부. TypeScript에 아직 타입이 없다. */
type TraverseEvent = Event & { navigationType: string };

/** 열려 있는 모달. 겹쳐 있으면 맨 위의 것만 뒤로 가기에 답한다. */
const openModals: HTMLDialogElement[] = [];

/**
 * `<dialog>`를 모달로 열고 Esc·바깥 클릭·닫기 버튼·뒤로 가기로 닫는다.
 * 무언가 입력한 뒤에는 실수로 내용을 잃지 않도록 바깥 클릭을 무시하고, 나머지는 한 번 확인한다.
 */
function useModalDialog({
  onClose,
  busy = false,
  requireAction = false,
  confirmDiscard = true,
  closesOnBack = true,
}: DismissOptions) {
  const ref = useRef<HTMLDialogElement>(null);
  /** 값을 바꾼 입력칸. 결과 화면으로 넘어가 사라진 칸은 잃을 내용이 없다. */
  const changedRef = useRef(new Set<Node>());
  const pressedBackdropRef = useRef(false);

  // 화면에서 사라지기 전에 닫아야 브라우저가 창을 연 버튼으로 초점을 돌려준다.
  useLayoutEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (!dialog.open) dialog.showModal();
    return () => dialog.close();
  }, []);

  const hasUnsavedInput = () =>
    confirmDiscard && [...changedRef.current].some((field) => field.isConnected);

  useEffect(() => {
    if (!confirmDiscard) return;
    const changed = changedRef.current;
    const warn = (event: BeforeUnloadEvent) => {
      if ([...changed].some((field) => field.isConnected)) event.preventDefault();
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [confirmDiscard]);

  useRevealAlerts(ref);

  const requestCloseRef = useRef(requestClose);
  useEffect(() => {
    requestCloseRef.current = requestClose;
  });

  // 뒤로 가면 화면을 옮기는 대신 창을 닫는다. 이 기능이 없는 브라우저에서는 화면이 바뀔 때
  // DialogProvider가 창을 닫는다.
  useEffect(() => {
    const dialog = ref.current;
    const navigation = (window as { navigation?: EventTarget }).navigation;
    if (!closesOnBack || !dialog || !navigation) return;
    openModals.push(dialog);
    const handle = (event: Event) => {
      if (openModals.at(-1) !== dialog) return;
      if ((event as TraverseEvent).navigationType !== "traverse" || !event.cancelable) return;
      event.preventDefault();
      // 확인 창은 이동이 취소된 다음에 띄운다.
      window.setTimeout(() => requestCloseRef.current());
    };
    navigation.addEventListener("navigate", handle);
    return () => {
      navigation.removeEventListener("navigate", handle);
      openModals.splice(openModals.indexOf(dialog), 1);
    };
  }, [closesOnBack]);

  function requestClose() {
    if (busy) return;
    if (hasUnsavedInput() && !window.confirm("입력한 내용을 저장하지 않고 닫을까요?")) return;
    onClose();
  }

  /** 여백도 `<dialog>` 자신이라 target으로는 바깥과 구분되지 않는다. 좌표로 판단한다. */
  const isBackdrop = (event: React.PointerEvent | React.MouseEvent) => {
    const rect = ref.current?.getBoundingClientRect();
    if (!rect || event.target !== ref.current) return false;
    return (
      event.clientX < rect.left ||
      event.clientX > rect.right ||
      event.clientY < rect.top ||
      event.clientY > rect.bottom
    );
  };

  const dialogProps = {
    ref,
    onCancel: (event: React.SyntheticEvent<HTMLDialogElement>) => {
      // 파일 선택 창을 취소해도 cancel 이벤트가 여기까지 올라온다.
      if (event.target !== event.currentTarget) return;
      event.preventDefault();
      requestClose();
    },
    onChange: (event: React.FormEvent<HTMLDialogElement>) => {
      const field = event.target;
      // 검색어는 저장할 내용이 아니다.
      if (field instanceof HTMLInputElement && field.type === "search") return;
      if (field instanceof Node) changedRef.current.add(field);
    },
    onPointerDown: (event: React.PointerEvent<HTMLDialogElement>) => {
      pressedBackdropRef.current = isBackdrop(event);
    },
    onClick: (event: React.MouseEvent<HTMLDialogElement>) => {
      // 글자를 끌어 선택하다 바깥에서 손을 뗀 경우는 닫지 않는다.
      const pressedBackdrop = pressedBackdropRef.current;
      pressedBackdropRef.current = false;
      if (busy || requireAction || hasUnsavedInput()) return;
      if (pressedBackdrop && isBackdrop(event)) onClose();
    },
  };
  return { dialogProps, requestClose };
}

type DialogFrameProps = {
  /** 제목 요소의 id */
  labelledBy: string;
  describedBy?: string;
  role?: "dialog" | "alertdialog";
  /** 저장이나 업로드가 진행 중이면 켠다. 끝날 때까지 닫히지 않는다. */
  busy?: boolean;
  /** `useDialog().open`이 아니라 화면의 상태로 여닫는 다이얼로그에서 닫는 방법 */
  onClose?: () => void;
  /** 조건만 고르는 창처럼 잃을 내용이 없으면 꺼서 바로 닫히게 한다 */
  confirmDiscard?: boolean;
  /** 주소로 여닫는 창은 끈다. 뒤로 가서 주소가 바뀌면 저절로 닫힌다. */
  closesOnBack?: boolean;
  /** 머리글과 본문이 가장자리까지 닿아야 하면 끄고 안쪽에서 여백을 준다 */
  padded?: boolean;
  className?: string;
  children: React.ReactNode;
};

/** 데스크톱에서는 가운데 다이얼로그, 모바일에서는 아래에서 올라오는 시트로 보인다. */
export function DialogFrame({
  labelledBy,
  describedBy,
  role = "dialog",
  busy = false,
  onClose,
  confirmDiscard,
  closesOnBack,
  padded = true,
  className,
  children,
}: DialogFrameProps) {
  const { close, isSubmitting } = useDialog();
  const isBusy = busy || isSubmitting;
  const handleClose = onClose ?? close;
  const { dialogProps, requestClose } = useModalDialog({
    onClose: handleClose,
    busy: isBusy,
    requireAction: role === "alertdialog",
    confirmDiscard,
    closesOnBack,
  });
  const frame = { onClose: requestClose, busy: isBusy };

  return (
    <dialog
      {...dialogProps}
      role={role}
      aria-modal="true"
      aria-labelledby={labelledBy}
      aria-describedby={describedBy}
      className={cn(
        "m-auto w-full max-h-[calc(100dvh-48px)] flex flex-col overflow-y-auto bg-surface-container-high text-on-surface shadow-xl",
        "rounded-[28px] animate-dialog-in backdrop:bg-black/[0.32]",
        "max-md:mb-0 max-md:max-w-none! max-md:max-h-[92dvh] max-md:rounded-t-xl max-md:rounded-b-none max-md:bg-surface-container-low max-md:animate-sheet-in",
        // 시트 위쪽의 손잡이
        "max-md:before:absolute max-md:before:top-3 max-md:before:left-1/2 max-md:before:-translate-x-1/2 max-md:before:w-9 max-md:before:h-1 max-md:before:rounded-full max-md:before:bg-outline-variant",
        padded && "p-gutter-lg gap-gutter-md max-md:px-5 max-md:pb-0",
        className,
      )}
    >
      <DialogFrameContext value={frame}>{children}</DialogFrameContext>
    </dialog>
  );
}

const iconTones = {
  error: "bg-error-container text-error",
  warning: "bg-warning-container text-on-warning-container",
  success: "bg-success-container text-success",
};

type DialogHeaderProps = {
  /** DialogFrame의 labelledBy와 같은 값 */
  titleId: string;
  title: React.ReactNode;
  /** DialogFrame의 describedBy와 같은 값 */
  descriptionId?: string;
  description?: React.ReactNode;
  /** 확인이나 결과를 알리는 다이얼로그에서 제목 앞에 두는 아이콘 */
  icon?: string;
  tone?: keyof typeof iconTones;
  closable?: boolean;
};

export function DialogHeader({
  titleId,
  title,
  descriptionId,
  description,
  icon,
  tone = "warning",
  closable = true,
}: DialogHeaderProps) {
  return (
    <header className="flex items-start justify-between gap-gutter-md max-md:-mx-5 max-md:px-5 max-md:pb-3 max-md:border-b border-outline-variant/40">
      <div className="flex items-center gap-gutter-sm min-w-0">
        {icon ? (
          <div
            className={cn(
              "w-10 h-10 rounded-full flex items-center justify-center shrink-0",
              iconTones[tone],
            )}
          >
            <Icon name={icon} className="text-[20px]" />
          </div>
        ) : null}
        <div className="flex flex-col gap-gutter-xs min-w-0">
          <h1 id={titleId} className="font-headline text-headline-md text-on-surface text-balance">
            {title}
          </h1>
          {description ? (
            <p
              id={descriptionId}
              className="font-body text-body-sm md:text-body-md text-on-surface-variant text-pretty"
            >
              {description}
            </p>
          ) : null}
        </div>
      </div>
      {closable ? (
        <DialogCloseButton
          aria-label="닫기"
          className="inline-flex items-center justify-center w-10 h-10 rounded-full text-on-surface-variant hover:bg-surface-container-highest transition-colors duration-state-change focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-primary shrink-0"
        >
          <Icon name="close" className="text-[20px]" />
        </DialogCloseButton>
      ) : null}
    </header>
  );
}

/** 모바일에서는 버튼들이 폭을 나눠 갖고, 본문이 길어도 시트 아래에 붙어 있다. */
export function DialogFooter({ children }: { children: React.ReactNode }) {
  return (
    <footer
      className={cn(
        "flex items-center justify-end gap-gutter-sm pt-gutter-xs",
        "max-md:sticky max-md:bottom-0 max-md:z-10 max-md:-mx-5 max-md:px-5 max-md:pt-3 max-md:pb-5 max-md:border-t border-outline-variant/40 max-md:bg-surface-container-low",
        "max-md:grid max-md:grid-flow-col max-md:auto-cols-[minmax(max-content,1fr)] max-md:gap-3 max-md:*:min-h-11 max-md:*:px-gutter-sm max-md:*:rounded-sm",
        // 취소 버튼은 모바일에서 바탕을 칠한다
        "max-md:[&>:first-child:not(:last-child)]:bg-secondary-container max-md:[&>:first-child:not(:last-child)]:text-on-secondary-container",
      )}
    >
      {children}
    </footer>
  );
}
