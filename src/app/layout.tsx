import type { Metadata, Viewport } from "next";
import { Google_Sans_Code, Google_Sans_Flex, IBM_Plex_Sans_KR, Poppins } from "next/font/google";
import { NumberWheelGuard, SkipLink } from "@/components/shell/page-helpers";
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
const poppins = Poppins({
  variable: "--font-poppins",
  subsets: ["latin"],
  weight: "600",
});

export const metadata: Metadata = {
  title: {
    default: "aram",
    template: "%s | aram",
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
      className={`${googleSansFlex.variable} ${plexSansKr.variable} ${googleSansCode.variable} ${poppins.variable}`}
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
        <SkipLink />
        <NumberWheelGuard />
        <ShellProviders>{children}</ShellProviders>
      </body>
    </html>
  );
}
