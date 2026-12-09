import { useEffect, useState, type FormEvent } from "react"
import { Link } from "react-router-dom"
import {
  ArrowLeft, ArrowRight, ChartColumn, Headset, MessageCircleQuestionMark, Package, Search, SearchX, Settings, ShieldCheck,
  PlayCircle, ShoppingCart, Users, X, type LucideIcon,
} from "lucide-react"
import { useTranslation } from "react-i18next"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { cn } from "@/lib/utils"
import { HELP_CATEGORIES, type HelpArticle, type HelpCategory } from "../types"
import { articlesById, articlesOf, MOCK_SUGGESTIONS } from "../mock"
import { useAudioPlayer } from "../useAudioPlayer"
import { useTypewriter } from "../useTypewriter"
import { useHelpArticles } from "../store"
import { walkthroughById, WalkthroughPlayer, type Walkthrough } from "../walkthrough"

/** One icon per help section, shown beside its name on the welcome screen. */
const CATEGORY_ICONS: Record<HelpCategory, LucideIcon> = {
  sales: ShoppingCart, inventory: Package, einvoice: ShieldCheck, customers: Users, reports: ChartColumn, settings: Settings,
}

/**
 * What the panel shows. Design stage: there is no search yet. A quick suggestion opens its mock answers, a section button lists
 * that section's mock articles, and any other typed text shows the no-answer state.
 */
type View =
  | { kind: "welcome" }
  | { kind: "results"; query: string; articles: HelpArticle[] }
  | { kind: "category"; category: HelpCategory }
  | { kind: "none"; query: string }

/** The help assistant: a side panel from `sm` up, a bottom drawer on phones (the shared Dialog does that). */
export function AssistantPanel({ open, onOpenChange }: { open: boolean; onOpenChange: (o: boolean) => void }) {
  const { t } = useTranslation()
  const [query, setQuery] = useState("")
  const [view, setView] = useState<View>({ kind: "welcome" })
  const articles = useHelpArticles((s) => s.articles)
  const player = useAudioPlayer()
  const { stop } = player
  // The answer's audio stops when the panel closes.
  useEffect(() => { if (!open) stop() }, [open, stop])

  /**
   * Opens the answers for a question. The top answer's audio starts here, inside the click or submit, so the browser allows
   * it to play; a refused play() is ignored (see `useAudioPlayer`). Any audio already playing stops first.
   */
  const ask = (text: string) => {
    const q = text.trim()
    stop()
    if (!q) return setView({ kind: "welcome" })
    setQuery(q)
    const hit = MOCK_SUGGESTIONS.find((s) => t(`assistant.suggestions.${s.key}`) === q)
    const found = hit ? articlesById(articles, hit.articleIds) : []
    setView(hit ? { kind: "results", query: q, articles: found } : { kind: "none", query: q })
    const top = found[0]
    if (top?.audioUrl) player.play(top.id, top.audioUrl)
  }
  const submit = (e: FormEvent) => { e.preventDefault(); ask(query) }
  const reset = () => { stop(); setQuery(""); setView({ kind: "welcome" }) }
  const openCategory = (c: HelpCategory) => { stop(); setView({ kind: "category", category: c }) }
  const close = () => onOpenChange(false)

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        showCloseButton={false}
        className={cn(
          "sm:start-auto sm:end-0 sm:top-0 sm:flex sm:h-dvh sm:max-w-md sm:translate-x-0 sm:translate-y-0 sm:flex-col sm:gap-0 sm:rounded-none sm:p-0 sm:rtl:translate-x-0",
          "sm:data-open:zoom-in-100 sm:data-open:slide-in-from-end sm:data-closed:zoom-out-100 sm:data-closed:slide-out-to-end",
        )}
      >
        {/* Header */}
        <div className="flex items-start gap-3 sm:border-b sm:p-4">
          <span className="grid size-10 shrink-0 place-items-center rounded-full bg-secondary text-secondary-foreground"><MessageCircleQuestionMark className="size-5" /></span>
          <div className="min-w-0 flex-1">
            <DialogTitle className="text-base font-bold">{t("assistant.title")}</DialogTitle>
            <DialogDescription className="mt-1">{t("assistant.subtitle")}</DialogDescription>
          </div>
          <Button variant="ghost" size="icon-sm" className="max-sm:hidden" aria-label={t("common.close")} onClick={close}><X /></Button>
        </div>

        {/* Search */}
        <form onSubmit={submit} className="flex gap-2 sm:border-b sm:p-4" role="search">
          {/* Back to the start, only while answers are shown; saves a row above them. */}
          {view.kind !== "welcome" && (
            <Button type="button" variant="outline" size="icon" className="size-10 shrink-0" aria-label={t("assistant.back")} title={t("assistant.back")} onClick={reset}><ArrowRight className="ltr:rotate-180" /></Button>
          )}
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-faint" />
            <Input value={query} onChange={(e) => setQuery(e.target.value)} placeholder={t("assistant.placeholder")} aria-label={t("assistant.placeholder")} className="h-10 ps-9 pe-9" />
            {query && (
              <button type="button" onClick={reset} aria-label={t("common.clear")} className="absolute end-2 top-1/2 grid size-6 -translate-y-1/2 place-items-center rounded-full text-faint hover:bg-muted hover:text-foreground">
                <X className="size-3.5" />
              </button>
            )}
          </div>
          <Button type="submit">{t("assistant.ask")}</Button>
        </form>

        {/* Body */}
        <div className="flex min-h-0 flex-1 flex-col gap-4 sm:overflow-y-auto sm:p-4">
          {view.kind === "welcome" && <Welcome onAsk={(q) => { setQuery(q); ask(q) }} onCategory={openCategory} />}
          {view.kind === "results" && <Results articles={view.articles} typeKey={`q:${view.query}`} onVideo={stop} onNavigate={close} />}
          {view.kind === "category" && (
            <Results title={t("assistant.categoryTitle", { name: t(`assistant.categories.${view.category}`) })} articles={articlesOf(articles, view.category)} typeKey={`c:${view.category}`} onVideo={stop} onNavigate={close} />
          )}
          {view.kind === "none" && <NoAnswer onBack={reset} />}
        </div>
      </DialogContent>
    </Dialog>
  )
}

function Welcome({ onAsk, onCategory }: { onAsk: (q: string) => void; onCategory: (c: HelpCategory) => void }) {
  const { t } = useTranslation()
  return (
    <>
      <div>
        <div className="font-bold">{t("assistant.welcomeTitle")}</div>
        <p className="mt-1 text-muted-foreground">{t("assistant.welcomeHint")}</p>
      </div>
      <section className="flex flex-col gap-2">
        <h3 className="text-xs font-semibold text-muted-foreground">{t("assistant.categoriesLabel")}</h3>
        {/* Two columns, each section an icon beside its name. */}
        <div className="grid grid-cols-2 gap-2">
          {HELP_CATEGORIES.map((c) => {
            const Icon = CATEGORY_ICONS[c]
            return (
              <button key={c} type="button" onClick={() => onCategory(c)}
                className="group flex min-h-12 items-center gap-2.5 rounded-md border bg-card px-2.5 py-2 text-start transition-all outline-none hover:border-primary hover:bg-secondary/60 focus-visible:ring-3 focus-visible:ring-ring/50 active:scale-[0.98]">
                <span className="grid size-8 shrink-0 place-items-center rounded-sm bg-secondary text-secondary-foreground transition-colors group-hover:bg-primary group-hover:text-primary-foreground">
                  <Icon className="size-4" />
                </span>
                <span className="text-[13px] leading-snug font-semibold">{t(`assistant.categories.${c}`)}</span>
              </button>
            )
          })}
        </div>
      </section>
      <section className="flex flex-col gap-2">
        <h3 className="text-xs font-semibold text-muted-foreground">{t("assistant.suggestionsLabel")}</h3>
        <div className="flex flex-col gap-2">
          {MOCK_SUGGESTIONS.map((s) => (
            <button key={s.key} type="button" onClick={() => onAsk(t(`assistant.suggestions.${s.key}`))}
              className="flex items-center justify-between gap-3 rounded-lg border bg-card px-3 py-2.5 text-start transition-colors outline-none hover:border-primary hover:bg-secondary/60 focus-visible:ring-3 focus-visible:ring-ring/50">
              <span className="font-medium">{t(`assistant.suggestions.${s.key}`)}</span>
              <ArrowLeft className="size-4 shrink-0 text-faint ltr:rotate-180" />
            </button>
          ))}
        </div>
      </section>
    </>
  )
}

/** The answers; a section's list shows its title above them (search answers have no heading). «العودة» sits in the search row. */
function Results({ title, articles, typeKey, onVideo, onNavigate }: {
  title?: string; articles: HelpArticle[]; /** Names this list for the typing effect on its first answer. */ typeKey: string
  /** Called when a video opens (the answer's audio stops). */ onVideo: () => void; onNavigate: () => void
}) {
  return (
    <>
      {title && <div className="font-bold">{title}</div>}
      <div className="flex flex-col gap-3">
        {articles.map((a, i) => <AnswerCard key={a.id} article={a} typeKey={i === 0 ? `${typeKey}:${a.id}` : undefined} onVideo={onVideo} onNavigate={onNavigate} />)}
      </div>
    </>
  )
}

function AnswerCard({ article, typeKey, onVideo, onNavigate }: { article: HelpArticle; typeKey?: string; onVideo: () => void; onNavigate: () => void }) {
  const { t } = useTranslation()
  const [video, setVideo] = useState(false)
  const walkthrough = walkthroughById(article.walkthrough)
  return (
    <article className="flex flex-col gap-3 rounded-xl border bg-card p-4">
      <div className="flex flex-col items-start gap-1.5">
        <div className="flex w-full items-center justify-between gap-2">
          <Badge variant="secondary">{t(`assistant.categories.${article.category}`)}</Badge>
          {walkthrough && <Button type="button" variant="outline" size="xs" onClick={() => { onVideo(); setVideo(true) }}><PlayCircle />{t("assistant.watchVideo")}</Button>}
        </div>
        <h4 className="leading-relaxed font-semibold">{article.title}</h4>
      </div>
      <AnswerText text={article.answer} typeKey={typeKey} />
      {article.screen && (
        <Button asChild variant="outline" className="self-start"><Link to={article.screen} onClick={onNavigate}>{t("assistant.goToScreen")}<ArrowLeft className="ltr:rotate-180" /></Link></Button>
      )}
      {walkthrough && <VideoDialog open={video} onOpenChange={setVideo} walkthrough={walkthrough} />}
    </article>
  )
}

/** The answer's walkthrough in a dialog; it plays on open, and closing the dialog removes the player, which stops it. */
function VideoDialog({ open, onOpenChange, walkthrough }: { open: boolean; onOpenChange: (o: boolean) => void; walkthrough: Walkthrough }) {
  const { t } = useTranslation()
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[min(860px,calc(100%-4rem))]">
        {open && (
          <WalkthroughPlayer walkthrough={walkthrough} header={(step) => (
            // One line: the title at the start, the current step at the other end beside the close button (cut short when narrow).
            <DialogHeader className="flex-row items-baseline gap-3 pe-8">
              <DialogTitle className="shrink-0">{t(walkthrough.title)}</DialogTitle>
              <span className="ms-auto min-w-0 truncate text-end text-xs text-muted-foreground">{step}</span>
            </DialogHeader>
          )} />
        )}
      </DialogContent>
    </Dialog>
  )
}

/**
 * The answer text; with a `typeKey` it types itself out once (see `useTypewriter`), with a thin blinking caret.
 * A click shows the rest at once. Screen readers get the whole text, not the typing.
 */
function AnswerText({ text, typeKey }: { text: string; typeKey?: string }) {
  const { t } = useTranslation()
  const { shown, done, skip } = useTypewriter(text, typeKey)
  if (done) return <p className="leading-relaxed text-muted-foreground">{text}</p>
  return (
    <p className="cursor-pointer leading-relaxed text-muted-foreground" title={t("assistant.showAll")} onClick={skip}>
      <span className="sr-only">{text}</span>
      <span aria-hidden="true">{shown}<span className="ms-0.5 inline-block h-[1.1em] w-0.5 translate-y-[0.15em] animate-pulse rounded-full bg-primary" /></span>
    </p>
  )
}

function NoAnswer({ onBack }: { onBack: () => void }) {
  const { t } = useTranslation()
  return (
    <div className="flex flex-col items-center gap-3 rounded-xl border border-dashed px-6 py-10 text-center">
      <div className="grid size-12 place-items-center rounded-full bg-secondary text-secondary-foreground"><SearchX className="size-6" /></div>
      <p className="max-w-xs leading-relaxed font-semibold">{t("assistant.noResult")}</p>
      <div className="mt-1 flex flex-wrap justify-center gap-2">
        {/* No support channel is defined yet (phone, WhatsApp or tickets): the button is design only. */}
        <Button type="button"><Headset />{t("assistant.contactSupport")}</Button>
        <Button type="button" variant="outline" onClick={onBack}>{t("assistant.back")}</Button>
      </div>
    </div>
  )
}
