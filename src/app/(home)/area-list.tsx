import { Icon } from "@/components/ui/icon";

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

export const totalPoints = areas.reduce((sum, { points }) => sum + points, 0);

/** 인증 영역과 배점. 영역을 누르면 평가 항목이 바로 아래에 펼쳐진다. */
export function AreaList() {
  return (
    <ul className="lg:-mt-3 divide-y divide-outline-variant/40">
      {areas.map(({ name, points, percent, items }) => (
        <li key={name}>
          <details className="group details-content:opacity-0 open:details-content:opacity-100 details-content:transition-opacity details-content:duration-surface-enter">
            <summary className="list-none [&::-webkit-details-marker]:hidden cursor-pointer grid grid-cols-[1.5rem_8.5rem_1fr] items-center gap-x-gutter-xs min-h-13 rounded-xs hover:text-primary group-open:text-primary transition-colors duration-state-change focus-visible:outline-2 focus-visible:outline-offset-2 outline-primary">
              <Icon
                name="chevron_right"
                className="text-[22px] text-on-surface-variant transition-transform duration-state-change group-open:rotate-90"
              />
              <span className="font-title text-title-lg whitespace-nowrap">{name}</span>
              <span className="font-body text-[1rem] text-on-surface-variant tabular-nums">
                {points}점 ({percent}%)
              </span>
            </summary>
            <ul className="flex flex-col gap-1.5 pt-gutter-xs pb-gutter-lg pl-[calc(1.75rem+1.25em)] list-disc font-body text-[1.0625rem] leading-relaxed text-on-surface break-keep marker:text-outline">
              {items.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </details>
        </li>
      ))}
    </ul>
  );
}
