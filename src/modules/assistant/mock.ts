import type { HelpArticle, HelpCategory, SearchStat, UnansweredQuestion } from "./types"

/**
 * Static mock data for the help-assistant design. Nothing here is searched: there is no back end for it yet.
 * Article texts are content (they would come from the server), so they are not i18n keys.
 */
export const MOCK_ARTICLES: HelpArticle[] = [
  { id: 1, category: "inventory", title: "كيف أضيف صنفاً جديداً؟", screen: "/products/create", updatedAt: "2026-11-20",
    audioUrl: "/assistant/audio/add-item.wav", audioName: "add-item.wav", walkthrough: "addItem",
    keywords: ["صنف", "منتج", "إضافة صنف", "سلعة", "باركود"],
    answer: "افتح قائمة «الأصناف» ثم اختر «إضافة صنف». أدخل اسم الصنف بالعربية والإنجليزية، واختر التصنيف والوحدة، ثم حدّد سعر البيع وسعر الشراء. يمكنك توليد الباركود تلقائياً أو إدخاله يدوياً، ثم اضغط «حفظ»." },
  { id: 2, category: "sales", title: "كيف أصدر فاتورة مبيعات؟", screen: "/sales/invoices/create", updatedAt: "2026-11-18",
    keywords: ["فاتورة", "بيع", "إصدار فاتورة", "مبيعات", "A4"],
    answer: "من الشريط العلوي اضغط «فاتورة A4» أو افتح «المبيعات» ثم «فواتير A4». اختر العميل والمخزن، وأضف الأصناف بالبحث أو بقراءة الباركود، ثم سجّل الدفعات واضغط «حفظ» لإصدار الفاتورة وطباعتها." },
  { id: 3, category: "reports", title: "كيف أطبع تقرير المبيعات؟", screen: "/reports/category/sales", updatedAt: "2026-11-15",
    keywords: ["تقرير", "طباعة", "طباعة التقرير", "مبيعات"],
    answer: "افتح «التقارير» ثم «تقارير المبيعات» واختر التقرير المطلوب. حدّد الفترة والفرع ثم اضغط «بحث»، وبعد ظهور النتائج اضغط زر «طباعة» أعلى التقرير." },
  { id: 4, category: "einvoice", title: "كيف أربط جهاز الفوترة بهيئة الزكاة والضريبة والجمارك؟", screen: "/pos-devices", updatedAt: "2026-11-10",
    keywords: ["زكاة", "هيئة", "ربط", "فاتورة إلكترونية", "OTP", "جهاز"],
    answer: "افتح «المستخدمين» ثم «أجهزة إصدار الفواتير» وأضف الجهاز. اضغط «تسجيل» لبدء الخطوات، وأدخل رمز التحقق (OTP) الذي تحصل عليه من بوابة فاتورة، ثم أكمل الترقية حتى تصبح حالة الجهاز «نشط»." },
  { id: 5, category: "einvoice", title: "كيف أجدّد شهادة جهاز الفوترة؟", screen: "/certificates", updatedAt: "2026-11-02",
    keywords: ["شهادة", "تجديد", "انتهاء الشهادة", "زكاة"],
    answer: "افتح «الشهادات» وابحث عن شهادة الجهاز المنتهية أو القريبة من الانتهاء. احذف الشهادة القديمة ثم أعد تسجيل الجهاز برمز تحقق جديد." },
  { id: 6, category: "customers", title: "كيف أضيف عميلاً جديداً؟", screen: "/customers", updatedAt: "2026-10-28",
    keywords: ["عميل", "إضافة عميل", "زبون", "رقم ضريبي"],
    answer: "افتح «العملاء» ثم اضغط «إضافة عميل». أدخل الاسم ورقم الجوال، وأضف الرقم الضريبي والعنوان الوطني إذا كان العميل منشأة، ثم اضغط «حفظ»." },
  { id: 7, category: "inventory", title: "كيف أعدّل كمية صنف في المخزن؟", screen: "/products/quantity-adjustments", updatedAt: "2026-10-25",
    keywords: ["كمية", "تعديل كمية", "جرد", "مخزون"],
    answer: "افتح «الأصناف» ثم «تعديلات الكمية» واضغط «إضافة». اختر المخزن والأصناف، وحدّد لكل صنف الزيادة أو النقص والكمية، ثم احفظ التعديل." },
  { id: 8, category: "settings", title: "كيف أغيّر بيانات الشركة التي تظهر في الفاتورة؟", screen: "/settings/system", updatedAt: "2026-10-20",
    keywords: ["بيانات الشركة", "شعار", "اسم الشركة", "إعدادات"],
    answer: "افتح «الإعدادات» ثم «إعدادات الموقع». عدّل اسم الشركة والشعار والرقم الضريبي والعنوان، ثم اضغط «حفظ» في القسم نفسه." },
  { id: 9, category: "sales", title: "كيف أسجّل مرتجع مبيعات؟", screen: "/sales/returns", updatedAt: "2026-10-18",
    keywords: ["مرتجع", "إرجاع", "استرجاع", "إشعار دائن"],
    answer: "افتح «المبيعات» ثم «المرتجعات» واضغط «إضافة». ابحث برقم الفاتورة الأصلية، واختر الأصناف والكميات المرتجعة وطريقة رد المبلغ، ثم احفظ." },
  { id: 10, category: "reports", title: "كيف أصدّر التقرير إلى ملف إكسل؟", screen: "/reports/category/sales", updatedAt: "2026-10-12",
    keywords: ["إكسل", "تصدير", "Excel", "ملف"],
    answer: "بعد عرض نتائج التقرير اضغط زر «Excel» أعلى التقرير، فيُحفظ ملف يحتوي على جميع صفوف التقرير." },
  { id: 11, category: "customers", title: "كيف أعرض كشف حساب عميل؟", screen: "/reports/category/customers", updatedAt: "2026-10-05",
    keywords: ["كشف حساب", "رصيد عميل", "مديونية"],
    answer: "افتح «التقارير» ثم «تقارير العملاء» واختر «كشف حساب عميل». حدّد العميل والفترة ثم اضغط «بحث»." },
  { id: 12, category: "settings", title: "كيف أغيّر حجم ورق الطباعة؟", screen: "/settings/sales", updatedAt: "2026-09-30",
    keywords: ["طباعة", "ورق", "A4", "رول", "حجم الطباعة"],
    answer: "افتح «الإعدادات» ثم «الإعدادات العامة»، ومن تبويب الطباعة اختر حجم الورق (A4 أو رول) لكل نوع من المستندات، ثم اضغط «حفظ»." },
]

/** The three quick suggestions on the welcome screen (i18n keys under `assistant.suggestions`); each opens its own article only. */
export const MOCK_SUGGESTIONS: { key: string; articleIds: number[] }[] = [
  { key: "addItem", articleIds: [1] },
  { key: "invoice", articleIds: [2] },
  { key: "printReport", articleIds: [3] },
]

/** Screens an article may point to; labels reuse the menu's own texts (`nav.*`). */
export const HELP_SCREENS: { path: string; label: string }[] = [
  { path: "/products/create", label: "nav.addItem" },
  { path: "/products/quantity-adjustments", label: "nav.adjustments" },
  { path: "/sales/invoices/create", label: "nav.invoicesA4" },
  { path: "/sales/returns", label: "nav.returns" },
  { path: "/customers", label: "nav.customersList" },
  { path: "/pos-devices", label: "nav.posDevices" },
  { path: "/certificates", label: "nav.certificates" },
  { path: "/reports/category/sales", label: "nav.repSales" },
  { path: "/reports/category/customers", label: "nav.repCustomers" },
  { path: "/settings/system", label: "nav.siteSettings" },
  { path: "/settings/sales", label: "nav.salesSettings" },
]

export const articlesById = (list: HelpArticle[], ids: number[]) => ids.map((id) => list.find((a) => a.id === id)).filter((a): a is HelpArticle => !!a)
export const articlesOf = (list: HelpArticle[], category: HelpCategory) => list.filter((a) => a.category === category)

export const MOCK_UNANSWERED: UnansweredQuestion[] = [
  { id: 1, question: "كيف أربط الميزان الإلكتروني بالكاشير؟", count: 27, lastAsked: "2026-11-29" },
  { id: 2, question: "هل يمكن تقسيط الفاتورة على العميل؟", count: 19, lastAsked: "2026-11-28" },
  { id: 3, question: "كيف أنقل الأصناف بين فرعين؟", count: 14, lastAsked: "2026-11-27" },
  { id: 4, question: "كيف أضيف خصم الولاء للعميل؟", count: 9, lastAsked: "2026-11-25" },
  { id: 5, question: "طريقة تغيير كلمة المرور", count: 6, lastAsked: "2026-11-22" },
  { id: 6, question: "ما سعر الاشتراك السنوي؟", count: 4, lastAsked: "2026-11-19" },
]

export const MOCK_TOP_SEARCHES: SearchStat[] = [
  { id: 1, question: "كيف أصدر فاتورة مبيعات؟", searches: 412, helpful: 318, notHelpful: 41 },
  { id: 2, question: "كيف أضيف صنفاً جديداً؟", searches: 356, helpful: 290, notHelpful: 22 },
  { id: 3, question: "كيف أربط جهاز الفوترة بهيئة الزكاة والضريبة والجمارك؟", searches: 241, helpful: 121, notHelpful: 84 },
  { id: 4, question: "كيف أطبع تقرير المبيعات؟", searches: 198, helpful: 160, notHelpful: 12 },
  { id: 5, question: "كيف أسجّل مرتجع مبيعات؟", searches: 143, helpful: 88, notHelpful: 35 },
  { id: 6, question: "كيف أجدّد شهادة جهاز الفوترة؟", searches: 97, helpful: 40, notHelpful: 38 },
]
