import { Button } from "@/components/ui/button";

type PaginationProps = {
  page: number;
  totalPages: number;
  onChange: (page: number) => void;
};

export function Pagination({ page, totalPages, onChange }: PaginationProps) {
  if (totalPages <= 1) return null;
  return (
    <nav
      aria-label="페이지 이동"
      className="flex items-center justify-end gap-gutter-sm tabular-nums"
    >
      <Button
        variant="secondary"
        size="compact"
        disabled={page <= 1}
        onClick={() => onChange(page - 1)}
      >
        이전
      </Button>
      <span className="font-label text-label-md text-on-surface-variant">
        {page} / {totalPages}
      </span>
      <Button
        variant="secondary"
        size="compact"
        disabled={page >= totalPages}
        onClick={() => onChange(page + 1)}
      >
        다음
      </Button>
    </nav>
  );
}
