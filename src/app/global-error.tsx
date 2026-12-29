"use client";

/** 최상위 레이아웃까지 실패했을 때 보인다. 전역 스타일을 쓸 수 없어 직접 꾸민다. */
export default function GlobalError({ retry }: { error: unknown; retry: () => void }) {
  return (
    <html lang="ko">
      <body
        style={{
          margin: 0,
          minHeight: "100dvh",
          display: "grid",
          placeItems: "center",
          padding: 24,
          boxSizing: "border-box",
          textAlign: "center",
          fontFamily: "system-ui, sans-serif",
          color: "#1b1b1f",
          background: "#f5f3f7",
        }}
      >
        <title>화면을 표시하지 못했습니다 | aram</title>
        <main>
          <h1 style={{ fontSize: 24, margin: "0 0 8px" }}>화면을 표시하지 못했습니다</h1>
          <p style={{ margin: "0 0 24px" }}>잠시 후 다시 시도해 주세요.</p>
          <button
            type="button"
            // 화면 전체가 실패한 상태라 라우터 대신 새로 불러온다.
            // eslint-disable-next-line @next/next/no-location-assign-relative-destination
            onClick={() => window.location.assign("/")}
            style={{
              minHeight: 44,
              marginRight: 8,
              padding: "0 24px",
              border: "1px solid #c5c6d0",
              borderRadius: 12,
              font: "inherit",
              fontWeight: 600,
              color: "inherit",
              background: "#fff",
              cursor: "pointer",
            }}
          >
            처음 화면으로
          </button>
          <button
            type="button"
            onClick={() => retry()}
            style={{
              minHeight: 44,
              padding: "0 24px",
              border: 0,
              borderRadius: 12,
              font: "inherit",
              fontWeight: 600,
              color: "#fff",
              background: "#4a5f87",
              cursor: "pointer",
            }}
          >
            다시 시도
          </button>
        </main>
      </body>
    </html>
  );
}
