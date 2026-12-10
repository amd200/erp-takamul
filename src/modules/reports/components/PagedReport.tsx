import { useState, type ReactNode } from "react";
import { useQuery } from "@tanstack/react-query";
import { Search } from "lucide-react";
import { useTranslation } from "react-i18next";
import type { Column } from "@/components/DataTable";
import { EmptyState } from "@/components/EmptyState";
import { useAppSettings } from "@/modules/settings";
import { excelReport, pdfReport, printReport, type OutputColumn, type ReportOutput } from "../output";
import type { SummaryCard } from "./SummaryCards";
import { ReportTable } from "./ReportTable";
import { ReportCard, ReportFilterCard, ReportHeader, ReportSummary } from "./ModernReport";
import { useFiscalFilters, type Fiscal } from "../useFiscalFilters";
import { reportKeys } from "../keys";
import { useReportExport } from "../useReportExport";

export type Sort = { key?: string; desc: boolean };

/** One page of rows the server sent whole (reports that are not paged on the server). */
export const slice = <T,>(items: T[], page: number, size: number) => items.slice((page - 1) * size, page * size);

/**
 * A report read from the server one page at a time: header, the filters (fiscal year/quarter, dates and the report's own `extra` ones), the table, and print / PDF / Excel
 * (which cover every row, read by `readAll`). Nothing loads before the first search.
 */
export function PagedReport<T extends object, R>({
  id,
  title,
  extra,
  withFiscal = false,
  dates = true,
  dep,
  filterText,
  enabled = true,
  defaultSort,
  read,
  rowsOf,
  totalOf,
  cards,
  columns,
  outColumns,
  rowKey,
  onSearch,
  onClear,
  readAll,
}: {
  id: string;
  title: string;
  extra?: ReactNode;
  withFiscal?: boolean;
  /** False for a report with no date range. */
  dates?: boolean;
  /** The report's own applied filters, in the query key. */
  dep?: unknown;
  filterText: (applied: Fiscal) => string;
  enabled?: boolean;
  defaultSort?: Sort;
  read: (applied: Fiscal, page: number, size: number, sort: Sort) => Promise<R>;
  rowsOf: (r: R) => T[];
  totalOf: (r: R) => number;
  cards: (r: R | undefined) => SummaryCard[];
  columns: Column<T>[];
  outColumns: OutputColumn<T>[];
  rowKey: (row: T, index: number) => string | number;
  onSearch?: () => void;
  onClear?: () => void;
  /** Every row, for print / PDF / Excel. Leave out only when the screen already holds every row. */
  readAll?: (applied: Fiscal, sort: Sort) => Promise<T[]>;
}) {
  const { t } = useTranslation();
  const size = Number(useAppSettings().generalTab?.rowsPerPage) || 10;
  const f = useFiscalFilters();
  const [sort, setSort] = useState<Sort>(defaultSort ?? { desc: false });
  const [page, setPage] = useState(0);
  const { busy, withAll } = useReportExport();
  const { data, isFetching } = useQuery({
    queryKey: reportKeys.report(id, f.applied, dep, sort, page, size),
    queryFn: () => read(f.applied, page + 1, size, sort),
    enabled: f.searched && enabled,
    placeholderData: (p) => p,
  });
  const shown = f.searched && enabled ? data : undefined;
  const rows = shown ? rowsOf(shown) : [];

  const out: Omit<ReportOutput<T>, "rows"> = {
    title,
    cards: cards(shown),
    filters: filterText(f.applied),
    columns: [{ header: t("reports.serial"), value: (_, i) => i + 1 }, ...outColumns],
  };
  const exportWith = (fn: (o: ReportOutput<T>) => unknown) => () => {
    if (!rows.length) return;
    return withAll(
      async () => (readAll ? readAll(f.applied, sort) : rows),
      (all) => fn({ ...out, rows: all }),
    );
  };

  const reset = () => {
    setPage(0);
  };

  const filters = {
    ...f,
    search: () => {
      onSearch?.();
      f.search();
      reset();
    },
    clear: () => {
      onClear?.();
      f.clear();
      reset();
    },
  };
  const searched = f.searched && enabled;
  const table = (
    <ReportTable
      rows={rows}
      columns={columns}
      loading={isFetching}
      searched={searched}
      rowKey={(r) => rowKey(r, rows.indexOf(r))}
      pageSize={size}
      server={{
        total: shown ? totalOf(shown) : 0,
        page,
        pageSize: size,
        onPage: setPage,
        sort: {
          key: sort.key,
          desc: sort.desc,
          onSort: (key, desc) => {
            setSort({ key, desc });
            reset();
          },
        },
      }}
    />
  );

  return (
    <>
      <ReportHeader id={id} title={title} onPrint={exportWith(printReport)} onExcel={exportWith(excelReport)} pdfBusy={busy} onPdf={exportWith(pdfReport)} disabled={!rows.length} />
      <ReportFilterCard f={filters} withFiscal={withFiscal} dates={dates} extra={extra} loading={isFetching} />
      {!searched ? (
        <ReportCard>
          <EmptyState icon={<Search />} title={t("reports.click_search_to_view")} />
        </ReportCard>
      ) : (
        <>
          {shown ? <ReportSummary cards={out.cards} /> : isFetching && !!out.cards.length && <div className="h-24 animate-pulse rounded-xl bg-muted" />}
          <ReportCard>{table}</ReportCard>
        </>
      )}
    </>
  );
}
