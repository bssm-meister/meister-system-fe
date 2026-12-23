"use client";

import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/cn";

export type TocItem = { id: string; label: string };

/** 목차. 지금 읽는 항목을 강조한다. */
export function TableOfContents({ items }: { items: TocItem[] }) {
  const [active, setActive] = useState(items[0]?.id);
  // 목차를 눌러 이동하는 동안에는 관찰 결과로 강조를 바꾸지 않는다
  const jumping = useRef(false);

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        if (jumping.current) return;
        const visible = entries.find((entry) => entry.isIntersecting);
        if (visible) setActive(visible.target.id);
      },
      // 상단바 바로 아래의 좁은 띠를 지나는 항목을 현재 위치로 본다
      { rootMargin: "-96px 0px -75% 0px" },
    );
    for (const { id } of items) {
      const section = document.getElementById(id);
      if (section) observer.observe(section);
    }
    // 관찰 결과는 scrollend보다 늦게 오므로 조금 뒤에 다시 받는다
    const endJump = () => {
      setTimeout(() => {
        jumping.current = false;
      }, 100);
    };
    document.addEventListener("scrollend", endJump);
    return () => {
      observer.disconnect();
      document.removeEventListener("scrollend", endJump);
    };
  }, [items]);

  return (
    <nav aria-label="목차" className="flex flex-col gap-gutter-xs">
      {items.map(({ id, label }) => (
        <a
          key={id}
          href={`#${id}`}
          onClick={() => {
            jumping.current = true;
            setActive(id);
          }}
          aria-current={id === active ? "location" : undefined}
          className={cn(
            "font-body text-body-md px-2.5 py-1.5 rounded-sm transition-colors duration-state-change",
            "focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-primary",
            id === active
              ? "bg-primary-soft text-on-primary-soft"
              : "text-on-surface-variant hover:bg-surface-container",
          )}
        >
          {label}
        </a>
      ))}
    </nav>
  );
}
