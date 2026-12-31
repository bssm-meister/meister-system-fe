export type CriteriaPdf = { grade: number; year: number; url: string };

/** 학년별 세부 기준 PDF. 기준이 바뀌면 `public/criteria`에 새 파일을 넣고 여기를 고친다. */
export const criteriaPdfs: CriteriaPdf[] = [
  { grade: 1, year: 2026, url: "/criteria/2026-grade-1.pdf" },
  { grade: 2, year: 2026, url: "/criteria/2026-grade-2.pdf" },
  { grade: 3, year: 2026, url: "/criteria/2026-grade-3.pdf" },
];

export function findCriteriaPdf(year: number, grade: number): CriteriaPdf | null {
  return criteriaPdfs.find((pdf) => pdf.year === year && pdf.grade === grade) ?? null;
}

/** 내려받을 때 붙이는 파일 이름 */
export function criteriaPdfName({ year, grade }: CriteriaPdf): string {
  return `${year}학년도 마이스터 역량 인증제 세부 기준(${grade}학년).pdf`;
}
