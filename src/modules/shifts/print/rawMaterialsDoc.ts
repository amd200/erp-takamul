import i18n from "@/shared/i18n"
import { esc, type Paper, type PrintDoc } from "@/shared/print"
import type { ShiftReport } from "../types"

const CSS = `body{padding:3mm}
.meta{margin:0 0 10px;text-align:center;font-size:11px;font-weight:700}
.table-wrap{overflow:hidden;border:1px solid #d4d4d4;border-radius:8px}.table-wrap tr{break-inside:avoid;page-break-inside:avoid}.table-wrap thead{display:table-header-group}
table{table-layout:fixed}.table-wrap th,.table-wrap td{padding:8px 4px;text-align:center;white-space:normal;word-break:break-word;vertical-align:middle}
.table-wrap th{background:#f5f5f5;border-bottom:1px solid #d4d4d4;font-size:10px;line-height:1.4}
.table-wrap td{border-bottom:1px solid #d4d4d4;font-size:11px;font-weight:500}.table-wrap tr:last-child td{border-bottom:0}`
const A4_CSS = `body{padding:8mm 12mm;font-size:13px}.table-wrap th{font-size:12px}.table-wrap td{font-size:13px}`

/** The raw materials consumed during a shift (name, quantity, unit), laid out for a roll or an A4 sheet. */
export function rawMaterialsDoc(r: ShiftReport, paper: Extract<Paper, "roll80" | "a4">): PrintDoc {
  const t = (k: string) => i18n.t(`shiftStatement.${k}`)
  const rows = (r.rawMaterials ?? []).map((x) => `<tr><td>${esc(x.rawMaterialName)}</td><td>${esc(x.totalQuantityConsumed)}</td><td>${esc(x.unitName)}</td></tr>`).join("")
  const body = `<h1>${t("rawMaterials")}</h1><p class="meta">${t("shiftNumber")} #${esc(r.shiftId)}</p>
<div class="table-wrap"><table><colgroup><col style="width:38%"><col style="width:38%"><col style="width:24%"></colgroup><thead><tr><th>${t("rawMaterialName")}</th><th>${t("consumedQuantity")}</th><th>${t("unit")}</th></tr></thead><tbody>${rows}</tbody></table></div>`
  return { title: t("rawMaterials"), paper, css: CSS + (paper === "a4" ? A4_CSS : ""), body }
}
