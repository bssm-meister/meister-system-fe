import { useEffect, useRef } from "react";

/** 한 화면에서 저장한 내용을 다른 화면(목록, 메뉴의 개수 표시)이 알아야 하는 데이터 */
export type DataTopic = "submissions" | "volunteer" | "points" | "notifications";

const EVENT_NAME = "aram:data-changed";

/** 저장·삭제에 성공한 뒤 부른다. 같은 데이터를 보이는 화면이 스스로 다시 불러온다. */
export function notifyDataChanged(topic: DataTopic) {
  window.dispatchEvent(new CustomEvent<DataTopic>(EVENT_NAME, { detail: topic }));
}

/** 해당 데이터가 바뀌면 reload를 부른다. reload는 매번 새로 만들어도 된다. */
export function useDataChanged(topic: DataTopic, reload: () => void) {
  const reloadRef = useRef(reload);
  useEffect(() => {
    reloadRef.current = reload;
  }, [reload]);

  useEffect(() => {
    const handle = (event: Event) => {
      if ((event as CustomEvent<DataTopic>).detail === topic) reloadRef.current();
    };
    window.addEventListener(EVENT_NAME, handle);
    return () => window.removeEventListener(EVENT_NAME, handle);
  }, [topic]);
}
