/**
 * Shared paginated reference-data table with consistent result counts and accessible
 * captions.
 */
import { useId } from 'react';
import { Table as DsfrTable, Pagination } from '../design-system/components';
import {
  flexRender,
  getCoreRowModel,
  useReactTable,
} from '@tanstack/react-table';
import type { ColumnDef } from '@tanstack/react-table';
import { Paper, Typography } from '@mui/material';

interface Props<T> {
  caption: string;
  rows: T[];
  columns: ColumnDef<T>[];
  total: number;
  page: number;
  onPage: (page: number) => void;
}
export function DataTable<T>({
  caption,
  rows,
  columns,
  total,
  page,
  onPage,
}: Props<T>) {
  const resultsId = useId();
  const table = useReactTable({
    data: rows,
    columns,
    getCoreRowModel: getCoreRowModel(),
  });
  return (
    <Paper variant="outlined">
      <DsfrTable caption={caption} resultsId={resultsId}>
        <thead>
          {table.getHeaderGroups().map((group) => (
            <tr key={group.id}>
              {group.headers.map((header) => (
                <th scope="col" key={header.id}>
                  {flexRender(
                    header.column.columnDef.header,
                    header.getContext(),
                  )}
                </th>
              ))}
            </tr>
          ))}
        </thead>
        <tbody>
          {table.getRowModel().rows.map((row) => (
            <tr key={row.id}>
              {row.getVisibleCells().map((cell) => (
                <td key={cell.id}>
                  {flexRender(cell.column.columnDef.cell, cell.getContext())}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </DsfrTable>

      {!rows.length && <Typography sx={{ p: 3 }}>Aucun élément.</Typography>}
      <Pagination
        label={`Pagination — ${caption}`}
        resultsId={resultsId}
        count={total}
        page={page}
        pageSize={50}
        onPage={onPage}
      />
    </Paper>
  );
}
