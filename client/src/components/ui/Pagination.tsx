import { Button } from "./Button";

interface PaginationProps {
  page: number;
  pages: number;
  loading: boolean;
  onChange: (page: number) => void;
}

export function Pagination({ page, pages, loading, onChange }: PaginationProps) {
  if (pages <= 1 && page === 1) return null;
  return (
    <div className="flex items-center justify-between gap-2 border-t border-structural-line p-3 text-sm">
      <Button size="sm" variant="outline" disabled={loading || page === 1} onClick={() => onChange(page - 1)}>Previous</Button>
      <span aria-live="polite">Page {page} of {Math.max(page, pages)}</span>
      <Button size="sm" variant="outline" disabled={loading || page >= pages} onClick={() => onChange(page + 1)}>Next</Button>
    </div>
  );
}
