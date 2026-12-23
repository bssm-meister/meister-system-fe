"use client";

import { useDialog } from "./dialog-provider";

/** 제출하면 다이얼로그를 닫는 폼. 필수 입력은 브라우저 검증을 따른다. */
export function DialogForm(props: Omit<React.ComponentProps<"form">, "onSubmit">) {
  const { submit } = useDialog();
  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        submit(new FormData(event.currentTarget));
      }}
      {...props}
    />
  );
}
