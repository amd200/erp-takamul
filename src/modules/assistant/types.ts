/** Help-assistant shapes. Design stage: no back-end endpoint exists yet, so these are local types for the mock data only. */

export const HELP_CATEGORIES = ["sales", "inventory", "einvoice", "customers", "reports", "settings"] as const
export type HelpCategory = (typeof HELP_CATEGORIES)[number]

export type HelpArticle = {
  id: number
  category: HelpCategory
  title: string
  answer: string
  /** The recorded answer, played as soon as the answer opens; the admin attached it (an object URL in the mock, or a file under `public/`; no upload endpoint exists yet) and its file name. */
  audioUrl?: string
  audioName?: string
  /** The animated walkthrough opened by «مشاهدة الفيديو» (an id from `walkthrough/index.ts`). */
  walkthrough?: string
  keywords: string[]
  /** The screen the answer points to (an app route), if any. */
  screen?: string
  updatedAt: string
}

export type UnansweredQuestion = { id: number; question: string; count: number; lastAsked: string }

export type SearchStat = { id: number; question: string; searches: number; helpful: number; notHelpful: number }
