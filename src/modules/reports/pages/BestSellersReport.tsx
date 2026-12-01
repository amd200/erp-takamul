import { TrendingUp } from "lucide-react";
import { useTranslation } from "react-i18next";
import { currentBranchId } from "@/shared/auth/currentBranchId";
import { topSelling } from "../service";
import type { TopSellingRow } from "../types";
import { money } from "../output";
import { PagedReport, slice } from "../components/PagedReport";

/** The best-selling items between two dates, laid out as in the current system. The server sends them in one list; they are paged here. */
export default function BestSellersReport() {
  const { t } = useTranslation();
  return (
    <PagedReport<TopSellingRow, { rows: TopSellingRow[]; total: number }>
      id="best-sellers"
      title={t("reports.top_selling_product_report")}
      icon={TrendingUp}
      filterText={(a) => `${t("reports.from")}: ${a.from} | ${t("reports.to")}: ${a.to}`}
      read={async (a, page, size) => {
        const all = await topSelling({ branchid: currentBranchId(), from: a.from, to: a.to });
        return { rows: slice(all, page, size), total: all.length };
      }}
      rowsOf={(r) => r.rows}
      totalOf={(r) => r.total}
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
