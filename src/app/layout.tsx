import type { Metadata, Viewport } from "next";
import { Google_Sans_Code, Google_Sans_Flex, IBM_Plex_Sans_KR, Jua } from "next/font/google";
import { ShellProviders } from "@/components/shell/shell-providers";
import { themeScript } from "@/lib/theme";
import "./globals.css";

const googleSansFlex = Google_Sans_Flex({
  variable: "--font-google-sans-flex",
  subsets: ["latin"],
  axes: ["opsz"],
});

const plexSansKr = IBM_Plex_Sans_KR({
  variable: "--font-plex-sans-kr",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

const googleSansCode = Google_Sans_Code({
  variable: "--font-google-sans-code",
  subsets: ["latin"],
});

/** 서비스 이름(Wordmark)에만 쓴다. */
const jua = Jua({
  variable: "--font-jua",
  weight: "400",
  preload: false,
});

export const metadata: Metadata = {
  title: {
    default: "아람",
    template: "%s | 아람",
  },
  description: "부산소프트웨어마이스터고등학교 마이스터 역량인증제 포털",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="ko"
      data-theme="light"
      suppressHydrationWarning
      className={`${googleSansFlex.variable} ${plexSansKr.variable} ${googleSansCode.variable} ${jua.variable}`}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Material+Symbols+Rounded:wght,FILL@100..700,0..1&display=block"
        />
      </head>
      <body className="font-body antialiased">
        <ShellProviders>{children}</ShellProviders>
      </body>
    </html>
  );
}
