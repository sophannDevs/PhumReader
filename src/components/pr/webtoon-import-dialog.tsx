"use client"

import { useRef, useState, type Ref } from "react"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { useTranslations } from "@/i18n/translations"
import { useRestoreFocus } from "@/lib/use-restore-focus"
import { MAX_EPISODE_BYTES } from "@/lib/use-panel-uploads"
import { MAX_HTML_BYTES, MAX_IMPORT_PANELS, parseWebtoonHtml } from "@/lib/webtoon-import"
import type { OverlayMeta, PanelOverlay } from "@/lib/webtoon-overlay"

/** What an import hands the upload page: the images in reading order, each panel's text layer, and the shared parts. */
export type ImportedEpisode = { files: File[]; overlays: PanelOverlay[]; meta: OverlayMeta; title: string }

type ErrorKey =
  | "importErrNoHtml"
  | "importErrManyHtml"
  | "importErrBad"
  | "importErrNoPanels"
  | "importErrTooMany"
  | "importErrTooBig"
  | "importErrTooLarge"

type State =
  | { step: "idle" }
  | { step: "reading" }
  | { step: "error"; error: ErrorKey }
  | { step: "ready"; total: number; found: (File | undefined)[]; missing: string[]; extra: string[]; episode: Omit<ImportedEpisode, "files"> }

const isHtml = (f: File) => /\.html?$/i.test(f.name)
const isImage = (f: File) => f.type === "image/png" || f.type === "image/jpeg" || /\.(png|jpe?g)$/i.test(f.name)

/**
 * Pairs the panels' file names with the chosen images: the exact name first, then the same name in any case. Missing
 * names block the import; images the file does not name are listed and left out.
 */
export function matchPanels(names: string[], images: File[]) {
  const exact = new Map<string, File>()
  const loose = new Map<string, File>()
  for (const f of images) {
    if (!exact.has(f.name)) exact.set(f.name, f)
    if (!loose.has(f.name.toLowerCase())) loose.set(f.name.toLowerCase(), f)
  }
  const found = names.map((n) => exact.get(n) ?? loose.get(n.toLowerCase()))
  const used = new Set(found.filter(Boolean))
  return {
    found,
    missing: names.filter((_, i) => !found[i]),
    extra: images.filter((f) => !used.has(f)).map((f) => f.name),
  }
}

/** Reads the chosen files (one .html and the images; anything else, as a whole folder brings, is skipped). */
async function readPick(list: File[]): Promise<State> {
  const htmls = list.filter(isHtml)
  const images = list.filter((f) => !isHtml(f) && isImage(f))
  if (!htmls.length) return { step: "error", error: "importErrNoHtml" }
  if (htmls.length > 1) return { step: "error", error: "importErrManyHtml" }
  if (htmls[0].size > MAX_HTML_BYTES) return { step: "error", error: "importErrTooBig" }
  const result = parseWebtoonHtml(await htmls[0].text())
  if (!result.ok) {
    return {
      step: "error",
      error: result.error === "too_many_panels" ? "importErrTooMany" : result.error === "no_panels" ? "importErrNoPanels" : "importErrBad",
    }
  }
  const { found, missing, extra } = matchPanels(result.files, images)
  if (found.reduce((sum, f) => sum + (f?.size ?? 0), 0) > MAX_EPISODE_BYTES) return { step: "error", error: "importErrTooLarge" }
  const { names, bubbleSize, shapes, panels } = result.overlay
  return {
    step: "ready",
    total: result.files.length,
    found,
    missing,
    extra,
    episode: { overlays: panels, meta: { names, bubbleSize, shapes }, title: result.meta.title },
  }
}

/**
 * Import from webtoon HTML (T47, comics only): one .html file from the webtoon tool plus its panel images, picked as
 * files or as a folder. It reports how many panels were found, names the missing images (they block the import) and
 * the unused ones, and asks before replacing images already in the list.
 */
export function WebtoonImportDialog({
  open,
  onOpenChange,
  existing,
  onImport,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  /** Images already in the list (they are replaced) */
  existing: number
  onImport: (episode: ImportedEpisode) => void
}) {
  const t = useTranslations("episodeForm")
  const tc = useTranslations("creator")
  const restoreFocus = useRestoreFocus()
  const [state, setState] = useState<State>({ step: "idle" })
  const filesRef = useRef<HTMLInputElement>(null)
  const folderRef = useRef<HTMLInputElement | null>(null)
  const run = useRef(0)

  // The folder picker's attribute is not in React's types; set it on the element itself.
  const setFolder = (el: HTMLInputElement | null) => {
    folderRef.current = el
    el?.setAttribute("webkitdirectory", "")
    el?.setAttribute("directory", "")
  }

  async function pick(list: FileList | null) {
    if (!list?.length) return
    const id = ++run.current
    setState({ step: "reading" })
    let next: State
    try {
      next = await readPick(Array.from(list))
    } catch {
      next = { step: "error", error: "importErrBad" }
    }
    if (id === run.current) setState(next)
  }

  function close(next: boolean) {
    if (!next) {
      run.current++
      setState({ step: "idle" })
    }
    onOpenChange(next)
  }

  const ready = state.step === "ready" ? state : null
  const canImport = !!ready && ready.missing.length === 0

  function submit() {
    if (!ready || !canImport) return
    onImport({ ...ready.episode, files: ready.found as File[] })
    close(false)
  }

  const input = (props: { ref: Ref<HTMLInputElement>; testId: string }) => (
    <input
      ref={props.ref}
      type="file"
      multiple
      accept=".html,.htm,text/html,image/png,image/jpeg"
      className="sr-only"
      tabIndex={-1}
      aria-hidden
      data-testid={props.testId}
      onChange={(e) => {
        void pick(e.target.files)
        e.target.value = ""
      }}
    />
  )

  return (
    <Dialog open={open} onOpenChange={close}>
      <DialogContent className="max-h-[calc(100dvh-40px)] overflow-y-auto sm:max-w-[520px]" {...restoreFocus}>
        <DialogHeader>
          <DialogTitle className="type-h3">{t("importTitle")}</DialogTitle>
          <DialogDescription>{t("importIntro")}</DialogDescription>
        </DialogHeader>

        {input({ ref: filesRef, testId: "webtoon-files" })}
        {input({ ref: setFolder, testId: "webtoon-folder" })}
        <div className="flex flex-wrap gap-2">
          <Button type="button" variant="outline" onClick={() => filesRef.current?.click()} disabled={state.step === "reading"}>
            {t("pickFiles")}
          </Button>
          <Button type="button" variant="outline" onClick={() => folderRef.current?.click()} disabled={state.step === "reading"}>
            {t("pickFolder")}
          </Button>
        </div>

        <div className="flex min-w-0 flex-col gap-2 text-[13px] leading-[19px]">
          <p role="status" className={ready ? "font-semibold" : "text-muted-foreground"}>
            {state.step === "reading" ? t("importReading") : ready ? t("importFound", { found: ready.total - ready.missing.length, total: ready.total }) : ""}
          </p>
          {state.step === "error" ? (
            <p role="alert" className="font-medium text-destructive">
              {state.error === "importErrTooMany" ? t("importErrTooMany", { max: MAX_IMPORT_PANELS }) : t(state.error)}
            </p>
          ) : null}
          {ready?.missing.length ? (
            <p role="alert" className="font-medium break-words text-destructive">
              {t("importMissing", { names: ready.missing.join(", ") })}
            </p>
          ) : null}
          {ready?.extra.length ? <p className="break-words text-muted-foreground">{t("importExtra", { names: ready.extra.join(", ") })}</p> : null}
          {canImport && existing > 0 ? (
            <p className="rounded-lg border bg-subtle px-3 py-2 text-muted-foreground dark:bg-muted">{t("importReplace", { count: existing })}</p>
          ) : null}
        </div>

        <DialogFooter>
          <Button type="button" variant="ghost" onClick={() => close(false)}>
            {tc("cancel")}
          </Button>
          <Button type="button" variant="brand" disabled={!canImport} onClick={submit}>
            {t("importDo", { count: ready?.total ?? 0 })}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
