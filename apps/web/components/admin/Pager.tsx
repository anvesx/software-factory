/** Client-side paging, 50 rows a page. The free DataGrid is not installed, so tables use MUI Table. */
'use client';
import TablePagination from '@mui/material/TablePagination';
import { useState } from 'react';

const PAGE_SIZE = 50;

export function usePage<T>(rows: T[]) {
  const [page, setPage] = useState(0);
  const last = Math.max(0, Math.ceil(rows.length / PAGE_SIZE) - 1);
  const safe = Math.min(page, last);
  const shown = rows.slice(safe * PAGE_SIZE, (safe + 1) * PAGE_SIZE);
  const pager = <Pager count={rows.length} onPage={setPage} page={safe} />;
  return { shown, pager };
}

function Pager({
  count,
  page,
  onPage,
}: {
  count: number;
  page: number;
  onPage: (page: number) => void;
}) {
  return (
    <TablePagination
      component="div"
      count={count}
      onPageChange={(_, next) => onPage(next)}
      page={page}
      rowsPerPage={PAGE_SIZE}
      rowsPerPageOptions={[PAGE_SIZE]}
    />
  );
}
