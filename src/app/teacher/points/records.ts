import type { PointKind, PointRecord } from "@/lib/points";

export const MY_NAME = "이서연";

export type Rule = { code: string; label: string; item: string; kind: PointKind; points: number };

export const rules: Rule[] = [
  {
    code: "DM-04",
    label: "기숙사 · 점호 불참",
    item: "기숙사 점호 불참",
    kind: "벌점",
    points: 3,
  },
  {
    code: "DM-01",
    label: "기숙사 · 무단 외출",
    item: "기숙사 무단 외출",
    kind: "벌점",
    points: 5,
  },
  {
    code: "CL-02",
    label: "학급 · 환경 정리 우수",
    item: "학급 환경 정리 우수",
    kind: "상점",
    points: 3,
  },
  {
    code: "EV-01",
    label: "교내 · 대회 운영 지원",
    item: "교내 대회 운영 지원",
    kind: "상점",
    points: 6,
  },
];

export const initialRecords: PointRecord[] = [
  {
    id: "r7",
    date: "2026.11.21",
    name: "정우진",
    studentId: "2104",
    kind: "벌점",
    item: "기숙사 무단 외출",
    points: 5,
    grantedBy: "박지훈·일반교사",
  },
  {
    id: "r6",
    date: "2026.11.19",
    name: "김민준",
    studentId: "2107",
    kind: "벌점",
    item: "기숙사 점호 불참",
    points: 3,
    grantedBy: "박지훈·일반교사",
  },
  {
    id: "r5",
    date: "2026.11.14",
    name: "오태민",
    studentId: "2119",
    kind: "벌점",
    item: "수업 중 휴대전화 사용",
    points: 5,
    grantedBy: "최유나·일반교사",
  },
  {
    id: "r4",
    date: "2026.10.30",
    name: "강민서",
    studentId: "2101",
    kind: "상점",
    item: "학급 환경 정리 우수",
    points: 3,
    grantedBy: "이서연·정담임",
  },
  {
    id: "r3",
    date: "2026.10.22",
    name: "박서윤",
    studentId: "2109",
    kind: "상점",
    item: "학급 환경 정리 우수",
    points: 3,
    grantedBy: "이서연·정담임",
  },
  {
    id: "r2",
    date: "2026.10.09",
    name: "윤지호",
    studentId: "2122",
    kind: "상점",
    item: "교내 대회 운영 지원",
    points: 6,
    grantedBy: "김도현·일반교사",
  },
  {
    id: "r1",
    date: "2026.10.02",
    name: "남궁현",
    studentId: "2110",
    kind: "벌점",
    item: "지각 3회 누적",
    points: 2,
    grantedBy: "이서연·정담임",
  },
];
