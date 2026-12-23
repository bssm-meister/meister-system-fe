import type { BadgeTone } from "@/components/ui/badge";

export type StudentStatus = "인증 가능" | "검토중" | "보완 필요";

export type Student = {
  no: string;
  id: string;
  name: string;
  total: number;
  threeYearTotal: number;
  volunteer: number;
  merit: number;
  demerit: number;
  status: StudentStatus;
  /** firstYear는 1학년, score는 당해(2학년) 점수 */
  areas: Array<{ name: string; firstYear: number; score: number; grade: string }>;
};

export const statusTone: Record<StudentStatus, BadgeTone> = {
  "인증 가능": "success",
  검토중: "info",
  "보완 필요": "warning",
};

/** 영역별 3년 만점 */
export const threeYearMax: Record<string, number> = {
  직업기초능력: 180,
  전문기술역량: 540,
  "인성/직업의식": 360,
  "인문학적 소양": 360,
  "외국어 능력": 360,
};

export function findStudent(id: string) {
  return students.find((student) => student.id === id);
}

export const students: Student[] = [
  {
    no: "02",
    id: "2102",
    name: "강민서",
    total: 798,
    threeYearTotal: 1612,
    volunteer: 79,
    merit: 5,
    demerit: 2,
    status: "검토중",
    areas: [
      { name: "직업기초능력", firstYear: 86, score: 84, grade: "A" },
      { name: "전문기술역량", firstYear: 268, score: 262, grade: "S" },
      { name: "인성/직업의식", firstYear: 167, score: 164, grade: "A" },
      { name: "인문학적 소양", firstYear: 175, score: 172, grade: "S" },
      { name: "외국어 능력", firstYear: 118, score: 116, grade: "B" },
    ],
  },
  {
    no: "04",
    id: "2104",
    name: "정우진",
    total: 642,
    threeYearTotal: 1290,
    volunteer: 48,
    merit: 2,
    demerit: 21,
    status: "보완 필요",
    areas: [
      { name: "직업기초능력", firstYear: 71, score: 70, grade: "B" },
      { name: "전문기술역량", firstYear: 220, score: 218, grade: "A" },
      { name: "인성/직업의식", firstYear: 139, score: 138, grade: "B" },
      { name: "인문학적 소양", firstYear: 153, score: 152, grade: "A" },
      { name: "외국어 능력", firstYear: 65, score: 64, grade: "미달" },
    ],
  },
  {
    no: "07",
    id: "2107",
    name: "김민준",
    total: 714,
    threeYearTotal: 1448,
    volunteer: 62,
    merit: 9,
    demerit: 8,
    status: "보완 필요",
    areas: [
      { name: "직업기초능력", firstYear: 82, score: 76, grade: "A" },
      { name: "전문기술역량", firstYear: 252, score: 248, grade: "S" },
      { name: "인성/직업의식", firstYear: 142, score: 150, grade: "A" },
      { name: "인문학적 소양", firstYear: 160, score: 168, grade: "S" },
      { name: "외국어 능력", firstYear: 98, score: 72, grade: "미달" },
    ],
  },
  {
    no: "08",
    id: "2108",
    name: "박서준",
    total: 756,
    threeYearTotal: 1520,
    volunteer: 55,
    merit: 4,
    demerit: 3,
    status: "검토중",
    areas: [
      { name: "직업기초능력", firstYear: 81, score: 80, grade: "A" },
      { name: "전문기술역량", firstYear: 252, score: 250, grade: "S" },
      { name: "인성/직업의식", firstYear: 160, score: 158, grade: "A" },
      { name: "인문학적 소양", firstYear: 162, score: 160, grade: "A" },
      { name: "외국어 능력", firstYear: 109, score: 108, grade: "B" },
    ],
  },
  {
    no: "12",
    id: "2112",
    name: "한소희",
    total: 824,
    threeYearTotal: 1690,
    volunteer: 90,
    merit: 7,
    demerit: 12,
    status: "인증 가능",
    areas: [
      { name: "직업기초능력", firstYear: 92, score: 88, grade: "S" },
      { name: "전문기술역량", firstYear: 268, score: 272, grade: "S" },
      { name: "인성/직업의식", firstYear: 185, score: 168, grade: "A" },
      { name: "인문학적 소양", firstYear: 186, score: 174, grade: "S" },
      { name: "외국어 능력", firstYear: 135, score: 122, grade: "A" },
    ],
  },
  {
    no: "14",
    id: "2114",
    name: "김서연",
    total: 842,
    threeYearTotal: 1734,
    volunteer: 92,
    merit: 11,
    demerit: 0,
    status: "인증 가능",
    areas: [
      { name: "직업기초능력", firstYear: 88, score: 92, grade: "S" },
      { name: "전문기술역량", firstYear: 260, score: 280, grade: "S" },
      { name: "인성/직업의식", firstYear: 190, score: 170, grade: "A" },
      { name: "인문학적 소양", firstYear: 184, score: 176, grade: "S" },
      { name: "외국어 능력", firstYear: 170, score: 124, grade: "A" },
    ],
  },
  {
    no: "15",
    id: "2115",
    name: "최유진",
    total: 868,
    threeYearTotal: 1786,
    volunteer: 104,
    merit: 12,
    demerit: 0,
    status: "인증 가능",
    areas: [
      { name: "직업기초능력", firstYear: 86, score: 94, grade: "S" },
      { name: "전문기술역량", firstYear: 254, score: 286, grade: "S" },
      { name: "인성/직업의식", firstYear: 184, score: 176, grade: "S" },
      { name: "인문학적 소양", firstYear: 180, score: 180, grade: "S" },
      { name: "외국어 능력", firstYear: 214, score: 132, grade: "A" },
    ],
  },
  {
    no: "19",
    id: "2119",
    name: "오태민",
    total: 690,
    threeYearTotal: 1396,
    volunteer: 86,
    merit: 3,
    demerit: 6,
    status: "보완 필요",
    areas: [
      { name: "직업기초능력", firstYear: 76, score: 74, grade: "B" },
      { name: "전문기술역량", firstYear: 242, score: 236, grade: "A" },
      { name: "인성/직업의식", firstYear: 147, score: 144, grade: "B" },
      { name: "인문학적 소양", firstYear: 151, score: 148, grade: "A" },
      { name: "외국어 능력", firstYear: 90, score: 88, grade: "미달" },
    ],
  },
];
