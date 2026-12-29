"use client";

import { useId, useState } from "react";
import { Icon } from "@/components/ui/icon";
import { cn } from "@/lib/cn";

/**
 * 2026학년도 학년별 세부 기준에서 세 학년에 똑같이 적용되는 내용만 옮겼다.
 * 학년마다 다른 항목과 배점은 `public/criteria`의 PDF에 있다. 기준이 바뀌면 함께 고친다.
 */
const areas = [
  {
    name: "직업기초능력",
    points: 40,
    percent: 10,
    items: ["의사소통능력(국어·영어)", "수리활용능력", "문제해결능력"],
  },
  {
    name: "전문기술역량",
    points: 120,
    percent: 30,
    items: ["전공 포트폴리오", "전공 관련 대회", "정보처리산업기사와 그 밖의 전공 자격증"],
  },
  {
    name: "인성·직업의식",
    points: 80,
    percent: 20,
    items: ["상벌점과 출결", "봉사활동과 표창", "체육 활동"],
  },
  {
    name: "인문학적 소양",
    points: 80,
    percent: 20,
    items: ["권장도서 독후활동", "인문 교과 대회", "한국사·한자 자격증"],
  },
  {
    name: "외국어 능력",
    points: 80,
    percent: 20,
    items: ["영어 읽기 활동", "TOEIC·HSK·JLPT 같은 공인 시험", "영어과 행사"],
  },
];

const totalPoints = areas.reduce((sum, { points }) => sum + points, 0);

/** 인증 영역 이름. 누르면 배점과 평가 항목이 아래에 펼쳐지고, 한 번에 하나만 열린다. */
export function AreaList() {
  const [openName, setOpenName] = useState<string | null>(null);
  const panelId = useId();
  const open = areas.find(({ name }) => name === openName);

  return (
    <div className="lg:-mt-2">
      <ul className="flex flex-wrap gap-x-gutter-lg gap-y-gutter-xs">
        {areas.map(({ name }) => {
          const isOpen = name === openName;
          return (
            <li key={name}>
              <button
                type="button"
                aria-expanded={isOpen}
                aria-controls={isOpen ? panelId : undefined}
                onClick={() => setOpenName(isOpen ? null : name)}
                className={cn(
                  "inline-flex items-center gap-0.5 min-h-11 font-title text-title-lg whitespace-nowrap hover:text-primary transition-colors duration-state-change rounded-xs",
                  "focus-visible:outline-2 focus-visible:outline-offset-4 outline-primary",
                  isOpen && "text-primary",
                )}
              >
                {name}
                <Icon
                  name="expand_more"
                  className={cn(
                    "text-[20px] text-on-surface-variant transition-transform duration-state-change",
                    isOpen && "rotate-180",
                  )}
                />
              </button>
            </li>
          );
        })}
      </ul>
      {open ? (
        <div
          key={open.name}
          id={panelId}
          role="region"
          aria-label={`${open.name} 세부 사항`}
          className="mt-gutter-xs font-body text-[1rem] leading-relaxed break-keep transition-[opacity,translate] duration-surface-enter ease-surface-enter starting:opacity-0 starting:-translate-y-1"
        >
          <p className="tabular-nums">
            <strong className="font-title font-semibold">{open.name}</strong>{" "}
            {totalPoints}점 중 {open.points}점 ({open.percent}%)
          </p>
          <ul className="list-disc pl-5 text-on-surface-variant marker:text-outline">
            {open.items.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </div>
      ) : null}
    </div>
  );
}
