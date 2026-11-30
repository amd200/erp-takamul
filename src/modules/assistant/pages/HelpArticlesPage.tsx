import { useEffect, useRef, useState, type ChangeEvent, type KeyboardEvent } from "react"
import { AudioLines, BookOpen, FileAudio, Plus, PlayCircle, Trash2, X } from "lucide-react"
import { useTranslation } from "react-i18next"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Dialog, DialogBody, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Field, FieldDescription, FieldGroup, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"
import { ConfirmDialog } from "@/components/ConfirmDialog"
import { DataTable, type Column } from "@/components/DataTable"
import { EmptyState } from "@/components/EmptyState"
import { PageHeader } from "@/components/PageHeader"
import { RowActions } from "@/components/RowActions"
import { SectionCard } from "@/components/SectionCard"
import { HELP_CATEGORIES, type HelpArticle, type HelpCategory } from "../types"
import { HELP_SCREENS } from "../mock"
import { useHelpArticles } from "../store"
import { walkthroughById, WALKTHROUGHS } from "../walkthrough"

const NO_SCREEN = "none"
const NO_WALKTHROUGH = "none"
type Draft = { title: string; category: HelpCategory; answer: string; keywords: string[]; screen: string; audioUrl?: string; audioName?: string; walkthrough: string }
const emptyDraft: Draft = { title: "", category: "sales", answer: "", keywords: [], screen: NO_SCREEN, walkthrough: NO_WALKTHROUGH }

const AUDIO_ACCEPT = "audio/*,.mp3,.wav,.m4a"

/**
 * The article's recorded answer: pick an audio file, then see its name, a small player and a remove button.
 * Design only: the file stays in the browser as an object URL; no endpoint stores help audio yet.
 */
function AudioField({ url, name, onChange }: { url?: string; name?: string; onChange: (url?: string, name?: string) => void }) {
  const { t } = useTranslation()
  const input = useRef<HTMLInputElement>(null)
  const pick = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    e.target.value = ""
    if (file) onChange(URL.createObjectURL(file), file.name)
  }
  return (
    <Field>
      <FieldLabel htmlFor="ha-audio">{t("assistant.articles.audio")}</FieldLabel>
      <input ref={input} id="ha-audio" type="file" accept={AUDIO_ACCEPT} className="sr-only" onChange={pick} />
      {url ? (
        <div className="flex flex-wrap items-center gap-3 rounded-lg border bg-muted/40 p-2">
          <span className="grid size-8 shrink-0 place-items-center rounded-md bg-secondary text-secondary-foreground"><FileAudio className="size-4" /></span>
          <span className="min-w-0 flex-1 truncate text-sm font-medium" dir="auto">{name}</span>
          <audio controls preload="metadata" src={url} className="h-9 max-w-full" />
          <Button type="button" variant="ghost" size="icon-sm" className="text-destructive hover:bg-destructive-soft hover:text-destructive" aria-label={t("assistant.articles.removeAudio")} title={t("assistant.articles.removeAudio")} onClick={() => onChange(undefined, undefined)}><Trash2 /></Button>
        </div>
      ) : (
        <button type="button" onClick={() => input.current?.click()} className="flex h-10 items-center justify-center gap-2 rounded-lg border border-dashed bg-muted/40 px-3 text-muted-foreground hover:bg-muted">
          <FileAudio className="size-4" /><span className="truncate text-xs">{t("assistant.articles.audioUpload")}</span>
        </button>
      )}
      <FieldDescription>{t("assistant.articles.audioHint")}</FieldDescription>
    </Field>
  )
}

/** Add / edit one article. Design stage: saving only changes the in-memory list (see `store.ts`). */
function ArticleDialog({ open, onOpenChange, article, onSave }: { open: boolean; onOpenChange: (o: boolean) => void; article: HelpArticle | null; onSave: (d: Draft) => void }) {
  const { t } = useTranslation()
  const [draft, setDraft] = useState<Draft>(emptyDraft)
  const [word, setWord] = useState("")
  useEffect(() => {
    if (!open) return
    setWord("")
    setDraft(article ? { title: article.title, category: article.category, answer: article.answer, keywords: article.keywords, screen: article.screen ?? NO_SCREEN, audioUrl: article.audioUrl, audioName: article.audioName, walkthrough: article.walkthrough ?? NO_WALKTHROUGH } : emptyDraft)
  }, [open, article])
  const set = <K extends keyof Draft>(k: K, v: Draft[K]) => setDraft((d) => ({ ...d, [k]: v }))
  const addWord = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key !== "Enter") return
    e.preventDefault()
    const w = word.trim()
    if (w && !draft.keywords.includes(w)) set("keywords", [...draft.keywords, w])
    setWord("")
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[900px]">
        <DialogHeader><DialogTitle>{article ? t("assistant.articles.edit") : t("assistant.articles.add")}</DialogTitle></DialogHeader>
        <DialogBody>
        <form id="help-article-form" noValidate onSubmit={(e) => { e.preventDefault(); onSave(draft) }}>
          <FieldGroup className="gap-4">
            <div className="grid gap-3 sm:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
              <Field>
                <FieldLabel htmlFor="ha-title">{t("assistant.articles.question")}<span className="text-destructive">*</span></FieldLabel>
                <Input id="ha-title" className="h-10" value={draft.title} onChange={(e) => set("title", e.target.value)} />
              </Field>
              <Field>
                <FieldLabel htmlFor="ha-category">{t("assistant.articles.category")}</FieldLabel>
                <Select value={draft.category} onValueChange={(v) => set("category", v as HelpCategory)}>
                  <SelectTrigger id="ha-category" className="h-10 w-full"><SelectValue /></SelectTrigger>
                  <SelectContent>{HELP_CATEGORIES.map((c) => <SelectItem key={c} value={c}>{t(`assistant.categories.${c}`)}</SelectItem>)}</SelectContent>
                </Select>
              </Field>
            </div>
            <Field>
              <FieldLabel htmlFor="ha-answer">{t("assistant.articles.answer")}<span className="text-destructive">*</span></FieldLabel>
              <Textarea id="ha-answer" rows={5} value={draft.answer} onChange={(e) => set("answer", e.target.value)} />
            </Field>
            <AudioField url={draft.audioUrl} name={draft.audioName}
              onChange={(audioUrl, audioName) => setDraft((d) => ({ ...d, audioUrl, audioName }))} />
            <Field>
              <FieldLabel htmlFor="ha-walkthrough">{t("assistant.articles.walkthrough")}</FieldLabel>
              <Select value={draft.walkthrough} onValueChange={(v) => set("walkthrough", v)}>
                <SelectTrigger id="ha-walkthrough" className="h-10 w-full"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value={NO_WALKTHROUGH}>{t("assistant.articles.noWalkthrough")}</SelectItem>
                  {WALKTHROUGHS.map((w) => <SelectItem key={w.id} value={w.id}>{t(w.title)}</SelectItem>)}
                </SelectContent>
              </Select>
              <FieldDescription>{t("assistant.articles.walkthroughHint")}</FieldDescription>
            </Field>
            <Field>
              <FieldLabel htmlFor="ha-keywords">{t("assistant.articles.keywords")}</FieldLabel>
              <div className="flex min-h-10 flex-wrap items-center gap-1.5 rounded-lg border border-input bg-card px-2 py-1.5 focus-within:border-ring focus-within:ring-3 focus-within:ring-ring/50">
                {draft.keywords.map((k) => (
                  <Badge key={k} variant="secondary" className="gap-1 pe-1">
                    {k}
                    <button type="button" aria-label={t("assistant.articles.removeKeyword")} className="grid size-4 place-items-center rounded-full hover:bg-background/60" onClick={() => set("keywords", draft.keywords.filter((x) => x !== k))}><X className="size-3" /></button>
                  </Badge>
                ))}
                <input id="ha-keywords" value={word} onChange={(e) => setWord(e.target.value)} onKeyDown={addWord} placeholder={t("assistant.articles.keywordPlaceholder")} className="min-w-32 flex-1 bg-transparent px-1 text-sm outline-none placeholder:text-muted-foreground" />
              </div>
              <FieldDescription>{t("assistant.articles.keywordsHint")}</FieldDescription>
            </Field>
            <Field>
              <FieldLabel htmlFor="ha-screen">{t("assistant.articles.screen")}</FieldLabel>
              <Select value={draft.screen} onValueChange={(v) => set("screen", v)}>
                <SelectTrigger id="ha-screen" className="h-10 w-full"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value={NO_SCREEN}>{t("assistant.articles.noScreen")}</SelectItem>
                  {HELP_SCREENS.map((s) => <SelectItem key={s.path} value={s.path}>{t(s.label)}</SelectItem>)}
                </SelectContent>
              </Select>
            </Field>
          </FieldGroup>
        </form>
        </DialogBody>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>{t("common.cancel")}</Button>
          <Button type="submit" form="help-article-form" disabled={!draft.title.trim() || !draft.answer.trim()}>{t("common.save")}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

export default function HelpArticlesPage() {
  const { t } = useTranslation()
  const { articles: rows, save: saveArticle, remove } = useHelpArticles()
  const [editing, setEditing] = useState<HelpArticle | null>(null)
  const [open, setOpen] = useState(false)
  const [toDelete, setToDelete] = useState<HelpArticle | null>(null)
  const screenLabel = (path?: string) => { const s = HELP_SCREENS.find((x) => x.path === path); return s ? t(s.label) : null }

  const save = (d: Draft) => {
    const data = { title: d.title.trim(), category: d.category, answer: d.answer.trim(), keywords: d.keywords, screen: d.screen === NO_SCREEN ? undefined : d.screen, audioUrl: d.audioUrl, audioName: d.audioName, walkthrough: d.walkthrough === NO_WALKTHROUGH ? undefined : d.walkthrough, updatedAt: new Date().toISOString().slice(0, 10) }
    saveArticle(editing ? { ...editing, ...data } : { id: Math.max(0, ...rows.map((a) => a.id)) + 1, ...data })
    setOpen(false)
  }

  const columns: Column<HelpArticle>[] = [
    { id: "title", header: t("assistant.articles.question"), cell: (a) => <span className="font-semibold">{a.title}</span> },
    { id: "category", header: t("assistant.articles.category"), cell: (a) => <Badge variant="secondary">{t(`assistant.categories.${a.category}`)}</Badge> },
    { id: "keywords", header: t("assistant.articles.keywords"), cell: (a) => (
      <div className="flex max-w-72 flex-wrap gap-1">
        {a.keywords.slice(0, 3).map((k) => <Badge key={k} variant="muted">{k}</Badge>)}
        {a.keywords.length > 3 && <Badge variant="outline" dir="ltr">+{a.keywords.length - 3}</Badge>}
      </div>
    ) },
    { id: "screen", header: t("assistant.articles.screen"), cell: (a) => screenLabel(a.screen) ?? <span className="text-faint">—</span> },
    { id: "audio", header: t("assistant.articles.audio"), cell: (a) => a.audioUrl ? <Badge variant="success"><AudioLines />{t("assistant.articles.hasAudio")}</Badge> : <span className="text-faint">{t("assistant.articles.noAudio")}</span> },
    { id: "walkthrough", header: t("assistant.articles.walkthrough"), cell: (a) => { const w = walkthroughById(a.walkthrough); return w ? <Badge variant="success"><PlayCircle />{t(w.title)}</Badge> : <span className="text-faint">{t("assistant.articles.noWalkthrough")}</span> } },
    { id: "updated", header: t("assistant.articles.updated"), cell: (a) => <span dir="ltr" className="text-muted-foreground">{a.updatedAt}</span> },
    { id: "actions", header: "", align: "end", cell: (a) => <RowActions onEdit={() => { setEditing(a); setOpen(true) }} onDelete={() => setToDelete(a)} /> },
  ]

  return (
    <>
      <PageHeader title={t("assistant.articles.title")} description={t("assistant.articles.description")}
        actions={<Button size="lg" onClick={() => { setEditing(null); setOpen(true) }}><Plus />{t("assistant.articles.add")}</Button>} />
      <SectionCard>
        <DataTable rows={rows} columns={columns} rowKey={(a) => a.id} searchText={(a) => [a.title, ...a.keywords].join(" ")} searchPlaceholder={t("assistant.articles.search")}
          empty={<EmptyState icon={<BookOpen />} title={t("assistant.articles.empty")} hint={t("assistant.articles.emptyHint")} />} />
      </SectionCard>
      <ArticleDialog open={open} onOpenChange={setOpen} article={editing} onSave={save} />
      <ConfirmDialog open={!!toDelete} onOpenChange={(o) => !o && setToDelete(null)}
        title={t("assistant.articles.deleteTitle")} description={t("assistant.articles.deleteBody", { name: toDelete?.title ?? "" })}
        onConfirm={() => { if (toDelete) remove(toDelete.id); setToDelete(null) }} />
    </>
  )
}
