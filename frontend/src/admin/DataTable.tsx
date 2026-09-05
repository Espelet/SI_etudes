import {
  flexRender,
  getCoreRowModel,
  useReactTable,
} from '@tanstack/react-table';
import type { ColumnDef } from '@tanstack/react-table';
import {
  Paper,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TablePagination,
  Typography,
} from '@mui/material';

interface Props<T> {
  rows: T[];
  columns: ColumnDef<T>[];
  total: number;
  page: number;
  onPage: (page: number) => void;
}
export function DataTable<T>({ rows, columns, total, page, onPage }: Props<T>) {
  const table = useReactTable({
    data: rows,
    columns,
    getCoreRowModel: getCoreRowModel(),
  });
  return (
    <Paper variant="outlined">
      <TableContainer>
        <Table>
          <TableHead>
            {table.getHeaderGroups().map((group) => (
              <TableRow key={group.id}>
                {group.headers.map((header) => (
                  <TableCell key={header.id}>
                    {flexRender(
                      header.column.columnDef.header,
                      header.getContext(),
                    )}
                  </TableCell>
                ))}
              </TableRow>
            ))}
          </TableHead>
          <TableBody>
            {table.getRowModel().rows.map((row) => (
              <TableRow key={row.id}>
                {row.getVisibleCells().map((cell) => (
                  <TableCell key={cell.id}>
                    {flexRender(cell.column.columnDef.cell, cell.getContext())}
                  </TableCell>
                ))}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TableContainer>
      {!rows.length && <Typography sx={{ p: 3 }}>Aucun élément.</Typography>}
      <TablePagination
        component="div"
        count={total}
        page={page}
        rowsPerPage={50}
        rowsPerPageOptions={[50]}
        onPageChange={(_, next) => onPage(next)}
        labelDisplayedRows={({ from, to, count }) =>
          `${from}–${to} sur ${count}`
        }
        getItemAriaLabel={(type) =>
          type === 'next' ? 'Page suivante' : 'Page précédente'
        }
      />
    </Paper>
  );
}
