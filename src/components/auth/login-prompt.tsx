import { Button } from "@/components/ui/button";

/** 로그인 전 화면 아래에 두는 로그인 버튼. children은 앞에 붙는 물음이다. */
export function LoginPrompt({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex items-center justify-center gap-gutter-xs md:pt-gutter-md md:border-t md:border-outline-variant/40">
      <span className="font-body text-body-md text-on-surface-variant">{children}</span>
      <Button variant="text" size="sm" dialog="login" className="max-md:rounded-full">
        로그인
      </Button>
    </div>
  );
}
