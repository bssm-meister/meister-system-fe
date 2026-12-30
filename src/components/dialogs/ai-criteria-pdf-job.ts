import { aiApi } from "@/lib/api";
import type { GeneratedCriteriaDraft, PdfCriteriaJobStatus } from "@/lib/api/endpoints/ai";

const RETRY_MS = 1000;
const MAX_WS_ATTEMPTS = 10;
const MAX_POLLS = 300;

type WaitOptions = {
  /** 처음 연결할 때 쓸 표. 없으면 새로 받는다. */
  ticket: string | null;
  /** 창을 닫거나 분석을 중단하면 더 기다리지 않는다. */
  signal: AbortSignal;
  onStatus: (status: PdfCriteriaJobStatus) => void;
};

/** 끝났으면 초안을, 아직이면 null을 돌려준다. 실패했거나 취소된 분석이면 오류를 던진다. */
function draftOf(status: PdfCriteriaJobStatus): GeneratedCriteriaDraft | null {
  if (status.stage === "COMPLETED" && status.result) return status.result;
  if (status.stage === "CANCELLED") throw new Error("AI 분석을 중단했습니다.");
  if (status.stage === "FAILED") {
    throw new Error(status.error || status.message || "AI 세부 기준 생성 호출에 실패했습니다.");
  }
  return null;
}

function wait(signal: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    const timer = window.setTimeout(resolve, RETRY_MS);
    signal.addEventListener(
      "abort",
      () => {
        window.clearTimeout(timer);
        reject(signal.reason);
      },
      { once: true },
    );
  });
}

/** 연결이 끊기면 null. 다시 연결하거나 상태를 직접 물어보면 된다. */
function listen(
  jobId: string,
  ticket: string,
  { signal, onStatus }: Omit<WaitOptions, "ticket">,
): Promise<GeneratedCriteriaDraft | null> {
  return new Promise((resolve, reject) => {
    const ws = new WebSocket(aiApi.criteriaPdfWsUrl(jobId, ticket));
    const stop = () => {
      ws.close();
      reject(signal.reason);
    };
    signal.addEventListener("abort", stop, { once: true });
    const finish = (settle: () => void) => {
      signal.removeEventListener("abort", stop);
      settle();
      ws.close();
    };

    ws.onmessage = (event) => {
      let status: PdfCriteriaJobStatus;
      try {
        status = JSON.parse(String(event.data)) as PdfCriteriaJobStatus;
      } catch {
        return;
      }
      if (signal.aborted) return;
      onStatus(status);
      try {
        const draft = draftOf(status);
        if (draft) finish(() => resolve(draft));
      } catch (err) {
        finish(() => reject(err));
      }
    };
    ws.onerror = () => finish(() => resolve(null));
    ws.onclose = () => finish(() => resolve(null));
  });
}

async function poll(
  jobId: string,
  { signal, onStatus }: Omit<WaitOptions, "ticket">,
): Promise<GeneratedCriteriaDraft> {
  for (let i = 0; i < MAX_POLLS; i += 1) {
    const status = await aiApi.getCriteriaPdfJob(jobId);
    signal.throwIfAborted();
    onStatus(status);
    const draft = draftOf(status);
    if (draft) return draft;
    await wait(signal);
  }
  throw new Error("AI 분석 시간이 초과되었습니다. 다시 시도해 주세요.");
}

/** 서버에서 돌고 있는 분석이 끝날 때까지 기다린다. 실시간 연결이 안 되면 상태를 직접 물어본다. */
export async function waitForPdfJob(
  jobId: string,
  { ticket, signal, onStatus }: WaitOptions,
): Promise<GeneratedCriteriaDraft> {
  signal.throwIfAborted();
  if (typeof WebSocket !== "undefined") {
    let nextTicket = ticket;
    for (let attempt = 0; attempt < MAX_WS_ATTEMPTS; attempt += 1) {
      if (attempt > 0) await wait(signal);
      try {
        nextTicket ??= (await aiApi.issueCriteriaPdfWsTicket(jobId)).ws_ticket;
      } catch {
        break;
      }
      signal.throwIfAborted();
      const draft = await listen(jobId, nextTicket, { signal, onStatus });
      if (draft) return draft;
      nextTicket = null;
    }
  }
  return poll(jobId, { signal, onStatus });
}
