const cleanups = new Set<() => void>();

/** 이 탭에 남겨 둔 그 사람의 선택이나 입력을 지우는 일을 등록한다. */
export function onSessionEnd(cleanup: () => void) {
  cleanups.add(cleanup);
}

/** 로그아웃하거나 다른 사람이 로그인했을 때 부른다. 시간이 지나 로그인이 끝난 것만으로는 지우지 않는다. */
export function endSession() {
  for (const cleanup of cleanups) cleanup();
}
