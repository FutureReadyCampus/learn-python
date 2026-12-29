export type AnatomyCase = {
  trace?: { line: number; values: string; output: string }[];
  stdin?: string;
  files?: Record<string, string>;
  label: string;
  code: string;
  output: string;
  why: string;
  parts: string[];
  active: number;
};
export type AnatomyFigure = {
  simulation?: boolean;
  kind: string;
  title: string;
  intro: string;
  action: string;
  cases: AnatomyCase[];
};
