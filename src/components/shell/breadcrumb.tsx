import { Fragment } from "react";

/** 현재 화면까지의 경로. 상단바와 하단 탭으로 위치를 알 수 있는 모바일에서는 감춘다. */
export function Breadcrumb({ items }: { items: string[] }) {
  return (
    <nav
      aria-label="경로"
      className="flex items-center gap-gutter-xs font-label text-label-md text-on-surface-variant max-lg:hidden"
    >
      {items.slice(0, -1).map((item) => (
        <Fragment key={item}>
          <span>{item}</span>
          <span aria-hidden="true">›</span>
        </Fragment>
      ))}
      <span aria-current="page" className="text-on-surface">
        {items.at(-1)}
      </span>
    </nav>
  );
}
