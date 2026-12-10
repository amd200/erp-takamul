import { useEffect, useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { cn } from "@/lib/utils";
import i18n from "@/shared/i18n";
import { renderDocument } from "@/shared/print";
import QRCode from "qrcode";
import { invoiceA4Doc } from "@/modules/sales/print/invoiceA4Doc";
import { invoiceRollDoc, rollDesignOf, rollOptionsOf } from "@/modules/sales/print/invoiceRollDoc";
import type { PrintInvoice } from "@/modules/sales/print/printInvoice";
import { useBranch, useBranchList } from "@/modules/branches/queries";
import { useSession } from "@/shared/session/session";
import { headerBranchId } from "@/shared/auth/authStore";
import type { Customer } from "@/modules/customers/types";
import { readScale, scaleRule } from "@/modules/pos/shared/lib/scale";
import { useAppSettings } from "../queries";
import { useCurrency } from "../useCurrency";
import type { Settings, SettingValue } from "../types";

type V = Record<string, SettingValue>;
const n = (v: SettingValue, d = 0) => (typeof v === "number" && !Number.isNaN(v) ? v : d);

/** How amounts will print with the chosen separators and decimals. */
/** A sales-screen tile at the chosen font sizes. */
export function AppearancePreview({ v }: { v: V }) {
  const { t } = useTranslation();
  return (
    <div className="flex flex-wrap items-start gap-3 rounded-lg bg-muted p-4">
      <span className="rounded-full bg-primary px-3 py-1 text-primary-foreground" style={{ fontSize: n(v.categorySize, 14) }}>
        {t("settings.sampleCategory")}
      </span>
      <div className="w-40 rounded-lg border bg-card p-3">
        <div className="font-semibold" style={{ fontSize: n(v.itemNameSize, 14) }}>
          {t("settings.sampleItem")}
        </div>
        <div className="text-muted-foreground" style={{ fontSize: n(v.itemPriceSize, 13) }}>
          35.00
        </div>
        <div className="mt-2 border-t pt-2" style={{ fontSize: n(v.subItemNameSize, 12) }}>
          {t("settings.sampleSub")}{" "}
          <span className="text-muted-foreground" style={{ fontSize: n(v.subItemPriceSize, 12) }}>
            +5.00
          </span>
        </div>
      </div>
    </div>
  );
}

type Segment = "flag" | "code" | "value" | "ignored";
// Soft fills only: three quiet tones and no borders, so the digits stay easy to read.
const TONE: Record<Segment, string> = {
  flag: "bg-background text-muted-foreground",
  code: "bg-primary/10 text-primary",
  value: "bg-success-soft text-success",
  ignored: "text-muted-foreground/60",
};

/**
 * A scale simulator: type or scan a barcode and see which digits are the prefix, the item code and the weight
 * (or price), and what the sales screen would add. It follows the same rule as the sales screen.
 */
export function BarcodePreview({ v }: { v: V }) {
  const { t } = useTranslation();
  const [typed, setTyped] = useState<string | null>(null);
  const rule = scaleRule({ barcodeScale: v } as Settings);
  if (!rule) return null;

  const sample = (() => {
    const digits = Array.from({ length: rule.length }, () => "0");
    const put = (at: number, text: string) =>
      text.split("").forEach((ch, k) => {
        if (at + k < digits.length) digits[at + k] = ch;
      });
    put(0, rule.flag);
    put(rule.codeStart, "12345678".slice(0, rule.codeLength).padEnd(rule.codeLength, "0"));
    put(rule.valueStart, (rule.type === "ByWeight" ? "1250" : "2575").padStart(rule.valueLength, "0").slice(-rule.valueLength));
    return digits.join("");
  })();
  const code = (typed ?? sample).trim();
  const result = readScale(code, rule);

  const segmentOf = (i: number): Segment => (i >= rule.valueStart && i < rule.valueStart + rule.valueLength ? "value" : i >= rule.codeStart && i < rule.codeStart + rule.codeLength ? "code" : i < rule.codeStart ? "flag" : "ignored");
  const overlap = rule.valueStart < rule.codeStart + rule.codeLength && rule.codeStart < rule.valueStart + rule.valueLength;
  const outOfRange = Math.max(rule.codeStart + rule.codeLength, rule.valueStart + rule.valueLength) > rule.length;

  // Why a barcode is not read as a scale label, in the order the sales screen checks.
  const reason = code.length !== rule.length ? t("settings.sim.errLength", { got: code.length, want: rule.length }) : !/^\d+$/.test(code) ? t("settings.sim.errDigits") : code.slice(0, rule.codeStart) !== rule.flag ? t("settings.sim.errFlag", { got: code.slice(0, rule.codeStart), want: rule.flag }) : t("settings.sim.errValue");

  const valueLabel = t(rule.type === "ByPrice" ? "settings.barcodePrice" : "settings.barcodeWeight");
  return (
    <div className="flex flex-col gap-3 rounded-lg bg-muted px-4 py-4">
      <label className="flex flex-col gap-1.5 text-xs text-muted-foreground">
        {t("settings.sim.input")}
        <input dir="ltr" inputMode="numeric" value={typed ?? sample} onChange={(e) => setTyped(e.target.value)} className="h-9 rounded-md border bg-background px-3 font-mono text-sm tracking-widest text-foreground" />
      </label>

      <div dir="ltr" className="flex flex-wrap gap-1 font-mono">
        {code.split("").map((ch, i) => (
          <span key={i} className={cn("flex h-8 w-6 items-center justify-center rounded-md text-sm", TONE[segmentOf(i)])}>
            {ch}
          </span>
        ))}
      </div>
      <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
        <span className="flex items-center gap-1.5">
          <i className="size-2 rounded-full bg-muted-foreground/50" />
          {t("settings.barcodeFlag")}
        </span>
        <span className="flex items-center gap-1.5">
          <i className="size-2 rounded-full bg-primary" />
          {t("settings.barcodeCode")}
        </span>
        <span className="flex items-center gap-1.5">
          <i className="size-2 rounded-full bg-success" />
          {valueLabel}
        </span>
      </div>

      {overlap || outOfRange ? (
        <p className="text-sm text-warning">{t(overlap ? "settings.sim.warnOverlap" : "settings.sim.warnRange")}</p>
      ) : result ? (
        <p className="rounded-md bg-background px-3 py-2 text-sm">{rule.type === "ByWeight" ? t("settings.sim.meansWeight", { code: result.itemCode, qty: result.quantity }) : t("settings.sim.meansPrice", { code: result.itemCode, price: result.price?.toFixed(2) })}</p>
      ) : (
        <p className="text-sm text-muted-foreground">
          {t("settings.sim.notScale")} {reason}
        </p>
      )}
    </div>
  );
}

/** The branch the invoice previews print: the user's own, else the one picked in the header, else the first one (a token without a branch, e.g. the super admin's). */
function usePreviewBranch() {
  const own = useSession().branch.id;
  const list = useBranchList().data;
  return useBranch(own ?? headerBranchId() ?? list?.[0]?.id).data;
}

const SAMPLE_INVOICE: PrintInvoice = {
  id: 0,
  number: "INV-000123",
  date: "2026-10-26T13:05:30",
  customerName: "عميل افتراضي",
  warehouseName: "المخزن الرئيسي",
  employeeName: null,
  createdBy: "admin",
  paid: 120,
  notes: "",
  lines: [
    { productId: 1, unitId: 1, productName: "صنف تجريبي (1)", unitName: "حبة", quantity: 2, unitPrice: 50, taxPercentage: 15, taxCalculation: 3, discountKind: "value", discount: 0, amounts: { discount: 0, tax: 15, total: 115 } },
    { productId: 2, unitId: 1, productName: "صنف تجريبي (2)", unitName: "حبة", quantity: 1, unitPrice: 30, taxPercentage: 15, taxCalculation: 3, discountKind: "value", discount: 0, amounts: { discount: 0, tax: 4.5, total: 34.5 } },
  ],
  totals: { beforeDiscount: 130, afterDiscount: 130, discount: 0, tax: 19.5, grandTotal: 149.5 },
  payments: [{ amount: 120, paymentMethod: "Cash" }],
};
const SAMPLE_CUSTOMER = { phone: "0555555555", taxNumber: "300000000000009", commercialRegister: "1010111111", city: "الرياض", district: "النخيل", street: "طريق الملك عبدالله", postalCode: "12345", buildingNumber: "4321", additionalNumber: "8765", country: "السعودية" } as unknown as Customer;

/** The A4 invoice as the chosen design prints it, on sample data, scaled to fit the card. */
export function A4Preview({ v }: { v: V }) {
  const { t } = useTranslation();
  const box = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(0.5);
  const design = String(v.a4InvoiceType ?? "Design1");
  const branch = usePreviewBranch();
  const settings = useAppSettings();
  const isExempt = settings.taxSetting?.taxSetting === "Exempt";

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const fit = () => setScale(el.clientWidth / 794);
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const html = useMemo(
    () =>
      renderDocument(
        invoiceA4Doc(SAMPLE_INVOICE, {
          branch,
          customer: SAMPLE_CUSTOMER,
          isExempt,
          showPaymentMethods: true,
          showPaidAndRemaining: true,
          showBranchName: true,
          showHeaderAndFooter: v.showHeaderAndFooterInPrint !== false,
          blue: design === "Design2",
          design: design === "Design3" || design === "Design4" ? design : undefined,
          methodLabel: (m) => i18n.t(`sales.methods.${m}`),
        }),
      ),
    [v.showHeaderAndFooterInPrint, design, branch, isExempt],
  );

  return (
    <div className="flex flex-col gap-2">
      <div ref={box} className="relative w-full max-w-lg overflow-hidden rounded-lg border bg-white" style={{ height: 1123 * scale }}>
        <iframe title={t("settings.previewA4")} srcDoc={html} scrolling="no" className="pointer-events-none absolute left-0 top-0 border-0 bg-white" style={{ width: 794, height: 1123, transform: `scale(${scale})`, transformOrigin: "top left" }} />
      </div>
    </div>
  );
}

const ROLL_INVOICE: PrintInvoice = {
  ...SAMPLE_INVOICE,
  employeeName: "أحمد",
  startNumber: 15,
  orderTypeName: "سفري",
  deviceNumber: 7,
  notes: "ملاحظة تجريبية",
  lines: SAMPLE_INVOICE.lines.map((l, i) => (i === 0 ? { ...l, additions: ["إضافة تجريبية"] } : { ...l, notes: "بدون سكر" })),
};

/** The roll invoice as the chosen design prints it, on sample data and the saved print settings, at the roll's own width. */
export function RollPreview({ v }: { v: V }) {
  const { t } = useTranslation();
  const settings = useAppSettings();
  const currency = useCurrency();
  const frame = useRef<HTMLIFrameElement>(null);
  const [qr, setQr] = useState<string | null>(null);
  const [height, setHeight] = useState(600);
  const design = rollDesignOf({ rollInvoiceDesign: String(v.rollInvoiceDesign ?? "") });
  const branch = usePreviewBranch();

  const watcher = useRef<ResizeObserver | null>(null);
  useEffect(() => () => watcher.current?.disconnect(), []);
  /** The frame grows with its content (logo, fonts and QR load after the frame itself), so it never scrolls inside. */
  const follow = () => {
    watcher.current?.disconnect();
    const page = frame.current?.contentDocument?.body;
    if (!page) return;
    const measure = () => setHeight(Math.ceil(page.getBoundingClientRect().height));
    measure();
    watcher.current = new ResizeObserver(measure);
    watcher.current.observe(page);
  };

  useEffect(() => {
    QRCode.toDataURL("Takamul")
      .then(setQr)
      .catch(() => setQr(null));
  }, []);

  const withTable = settings.salesScreenTab?.selectTableNumberDuringSave === true || settings.salesScreenTab?.selectTableNumberDuringSalesOrder === true;
  const invoice = useMemo<PrintInvoice>(() => ({ ...ROLL_INVOICE, tableNumber: withTable ? "5" : undefined }), [withTable]);

  const html = useMemo(
    () =>
      renderDocument(
        invoiceRollDoc(invoice, {
          ...rollOptionsOf(settings, { branch, customer: SAMPLE_CUSTOMER, currency, methodLabel: (m) => i18n.t(`sales.methods.${m}`), qrImage: qr }),
          rollDesign: design,
          showBranchName: v.showBranchNameInPrint === true,
        }),
      ),
    [invoice, settings, currency, qr, design, branch, v.showBranchNameInPrint],
  );

  return (
    <div className="flex flex-col gap-2">
      <iframe ref={frame} title={t("settings.previewRoll")} srcDoc={html} scrolling="no" className="pointer-events-none rounded-lg border bg-white" style={{ width: 302, height }} onLoad={follow} />
    </div>
  );
}
