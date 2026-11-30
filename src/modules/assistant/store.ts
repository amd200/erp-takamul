import { create } from "zustand"
import type { HelpArticle } from "./types"
import { MOCK_ARTICLES } from "./mock"

/**
 * Design stage only: the articles live in memory so an article saved (or an audio file attached) on the articles page shows
 * in the assistant panel straight away. Nothing is sent to a server; a reload brings back the mock list.
 */
type HelpArticlesState = {
  articles: HelpArticle[]
  save: (article: HelpArticle) => void
  remove: (id: number) => void
}

export const useHelpArticles = create<HelpArticlesState>((set) => ({
  articles: MOCK_ARTICLES,
  save: (article) => set((s) => ({
    articles: s.articles.some((a) => a.id === article.id) ? s.articles.map((a) => (a.id === article.id ? article : a)) : [article, ...s.articles],
  })),
  remove: (id) => set((s) => ({ articles: s.articles.filter((a) => a.id !== id) })),
}))
