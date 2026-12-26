import { ChevronLeft, ChevronRight } from "lucide-react";

type Props = {
  page: number;
  pageSize: number;
  total: number;
  label: string;
  onPageChange: (page: number) => void;
  onPageSizeChange: (size: number) => void;
};

const PAGE_SIZES = [10, 25, 50];

const FOCUS =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";

const BUTTON = `inline-flex items-center gap-space-xs rounded-control border border-outline-variant/50 px-space-md py-space-xs font-medium text-on-surface hover:bg-surface-container-low disabled:cursor-not-allowed disabled:opacity-50 ${FOCUS}`;

const Pagination = ({ page, pageSize, total, label, onPageChange, onPageSizeChange }: Props) => {
  const pageCount = Math.max(1, Math.ceil(total / pageSize));
  const from = total === 0 ? 0 : (page - 1) * pageSize + 1;
  const to = Math.min(page * pageSize, total);

  return (
    <nav
      aria-label={`${label} pagination`}
      className="flex flex-wrap items-center justify-between gap-space-md rounded-lg border border-outline-variant/40 bg-surface px-space-lg py-space-md text-sm"
    >
      <p aria-live="polite" className="text-on-surface-variant">
        Showing {from}–{to} of {total}
      </p>

      <label className="flex items-center gap-space-sm text-on-surface-variant">
        Rows per page
        <select
          value={pageSize}
          onChange={(e) => onPageSizeChange(Number(e.target.value))}
          className={`rounded-control border border-outline-variant/50 bg-surface px-space-sm py-space-xs text-on-surface ${FOCUS}`}
        >
          {PAGE_SIZES.map((size) => (
            <option key={size} value={size}>{size}</option>
          ))}
        </select>
      </label>

      <div className="flex items-center gap-space-sm">
        <button type="button" className={BUTTON} disabled={page <= 1} onClick={() => onPageChange(page - 1)}>
          <ChevronLeft size={16} aria-hidden="true" />
          Previous
        </button>
        <span className="font-mono text-xs text-on-surface-variant">
          Page {page} of {pageCount}
        </span>
        <button type="button" className={BUTTON} disabled={page >= pageCount} onClick={() => onPageChange(page + 1)}>
          Next
          <ChevronRight size={16} aria-hidden="true" />
        </button>
      </div>
    </nav>
  );
};

export default Pagination;
