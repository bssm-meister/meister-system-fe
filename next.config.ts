import type { NextConfig } from "next";

// 주소는 빌드할 때 고정된다. 배포용 빌드에서는 BE_API_ORIGIN을 꼭 넘긴다.
const beApiOrigin = (process.env.BE_API_ORIGIN || "http://127.0.0.1:8000").replace(/\/+$/, "");

const isDev = process.env.NODE_ENV === "development";

/** 브라우저가 프록시를 거치지 않고 API 서버를 직접 부르도록 빌드했을 때만 그 주소를 허용한다. */
function directApiOrigin() {
  const baseUrl = process.env.NEXT_PUBLIC_API_BASE_URL;
  return baseUrl && /^https?:\/\//.test(baseUrl) ? new URL(baseUrl).origin : "";
}

// 화면을 미리 만들어 두므로 요청마다 바뀌는 nonce를 쓸 수 없어 인라인 스크립트를 허용한다.
const contentSecurityPolicy = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
  "font-src 'self' https://fonts.gstatic.com",
  "img-src 'self' blob: data:",
  // 첨부한 PDF를 화면에서 미리 볼 때 쓴다.
  "frame-src 'self' blob:",
  `connect-src 'self' ${directApiOrigin()}${isDev ? " ws: wss:" : ""}`.trim(),
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
].join("; ");

const nextConfig: NextConfig = {
  output: "standalone",
  cacheComponents: true,
  partialPrefetching: true,
  poweredByHeader: false,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          { key: "Content-Security-Policy", value: contentSecurityPolicy },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
        ],
      },
      // 메인 화면의 미리 보기 창에 띄우는 PDF라 이 사이트 안에서는 끼워 넣을 수 있게 한다.
      {
        source: "/criteria/:file*",
        headers: [{ key: "Content-Security-Policy", value: "frame-ancestors 'self'" }],
      },
    ];
  },
  // 로그인은 화면이 아니라 처음 화면에 뜨는 창이다. 예전 주소로 와도 창을 띄운다.
  async redirects() {
    return [{ source: "/login", destination: "/?login=1", permanent: false }];
  },
  async rewrites() {
    return [
      {
        source: "/api/v2/:path*",
        destination: `${beApiOrigin}/api/v2/:path*`,
      },
    ];
  },
};

export default nextConfig;
