/** Finds an element inside the demo: a CSS selector, or a function for what a selector cannot say. */
export type Target = string | ((root: HTMLElement) => Element | null | undefined)

/**
 * One timed action of a walkthrough, done on the real screens running inside the demo.
 * - `move`: the cursor travels to the target.
 * - `click`: the cursor clicks the target for real (a link or a button of the screen).
 * - `tap`: the cursor clicks the target, but nothing is dispatched (for «save», which would reach the server); `toast` then shows.
 * - `type`: the cursor rests on the field while `value` is typed into it.
 * - `select`: the cursor clicks a select and picks the option starting with `value`, without opening the list.
 */
export type WalkAction = {
  action: "move" | "click" | "tap" | "type" | "select"
  target: Target
  ms: number
  value?: string
  /** i18n key of a message shown like the app's toast after a `tap`. */
  toast?: string
  /** Index (0-based) of the caption this action belongs to; captions are the numbered steps shown under the demo. */
  step: number
}

/** A numbered step under the demo: an i18n key, and i18n keys of interface labels it names (so they match every language). */
export type WalkStep = { key: string; labels?: Record<string, string> }

/** Starts the real screens inside `container` at `path`, from the app's own query cache; returns the clean-up. */
export type MountScene = (container: HTMLElement, source: import("@tanstack/react-query").QueryClient, path: string) => () => void

export type Walkthrough = {
  id: string
  /** i18n key of its name (shown in the article form and the dialog title). */
  title: string
  steps: WalkStep[]
  actions: WalkAction[]
  /** The screen it starts on, and the code that runs the screens (loaded only when the demo opens). */
  path: string
  load: () => Promise<{ mount: MountScene }>
  /** Narration played with the demo, if any. */
  audioUrl?: string
}
