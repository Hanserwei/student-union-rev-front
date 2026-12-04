import { Button } from "@student-union/ui";
import { ChevronLeft, ChevronRight } from "lucide-react";
import type { ReactElement } from "react";
import { limitPage } from "./paging";

interface PaginationProps {
  page: number;
  size: number;
  total: number;
  onPage: (page: number) => void;
}

export function Pagination({ page, size, total, onPage }: PaginationProps): ReactElement | null {
  const last = limitPage(Math.max(0, Math.ceil(total / size) - 1), size);
  if (!last && !page) return null;
  return (
    <nav aria-label="分页" className="flex items-center justify-center gap-2 py-4">
      <Button variant="outline" disabled={page === 0} onClick={() => onPage(Math.max(0, page - 1))}>
        <ChevronLeft size={16} aria-hidden="true" />
        上一页
      </Button>
      <span className="px-1 text-xs text-muted-foreground tabular-nums">
        第 {page + 1} / {last + 1} 页
      </span>
      <Button variant="outline" disabled={page >= last} onClick={() => onPage(page + 1)}>
        下一页
        <ChevronRight size={16} aria-hidden="true" />
      </Button>
    </nav>
  );
}
