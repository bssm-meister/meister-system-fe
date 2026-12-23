"use client";

/** 서버 연결 전까지 제출해도 페이지를 이동하지 않는 폼 */
export function StaticForm(props: Omit<React.ComponentProps<"form">, "onSubmit">) {
  return <form onSubmit={(event) => event.preventDefault()} {...props} />;
}
