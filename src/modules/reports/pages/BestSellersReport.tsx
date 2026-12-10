import { useTranslation } from "react-i18next"
import { formatDay } from "@/lib/format";
import { currentBranchId } from "@/shared/auth/currentBranchId";
import { topSelling, topSellingAll } from "../service";
import type { TopSellingRow } from "../types";
import { money } from "../output";
import { PagedReport } from "../components/PagedReport";

/** The best-selling items between two dates, laid out as in the current system. The server pages (it answers `[]` for an empty page). */
export default function BestSellersReport() {
  const { t, i18n } = useTranslation();
  return (
    <PagedReport<TopSellingRow, Awaited<ReturnType<typeof topSelling>>>
      id="best-sellers"
      title={t("reports.top_selling_product_report")}
      filterText={(a) => `${t("reports.from")}: ${formatDay(a.from, i18n.language)} | ${t("reports.to")}: ${formatDay(a.to, i18n.language)}`}
      read={(a, page, size, s) => topSelling({ branchid: currentBranchId(), from: a.from, to: a.to, Page: page, PageSize: size, SortBy: s.key, SortDescending: s.desc })}
      readAll={(a, s) => topSellingAll({ branchid: currentBranchId(), from: a.from, to: a.to, SortBy: s.key, SortDescending: s.desc })}
      rowsOf={(r) => (Array.isArray(r) ? [] : r.items)}
      totalOf={(r) => (Array.isArray(r) ? 0 : r.totalCount)}
      rowKey={(r) => r.productId}
      cards={() => []}
      columns={[
        { id: "code", header: t("reports.barcode"), cell: (r) => <span className="font-mono text-xs">{r.barcode}</span> },
        { id: "name", header: t("reports.product_name"), cell: (r) => <span className="font-bold">{r.productName}</span> },
        { id: "price", header: t("reports.selling_price"), cell: (r) => (r.sellingPrice == null ? "-" : money(r.sellingPrice)) },
        { id: "qty", header: t("reports.sales_count"), cell: (r) => r.totalQuantitySold },
        { id: "total", header: t("reports.total_sales"), cell: (r) => <span className="font-bold text-primary">{money(r.totalSales)}</span> },
      ]}
      outColumns={[
        { header: t("reports.barcode"), value: (r) => r.barcode ?? "" },
        { header: t("reports.product_name"), value: (r) => r.productName },
        { header: t("reports.selling_price"), value: (r) => (r.sellingPrice == null ? "-" : money(r.sellingPrice)) },
        { header: t("reports.sales_count"), value: (r) => r.totalQuantitySold },
        { header: t("reports.total_sales"), value: (r) => money(r.totalSales) },
      ]}
    />
  );
}
