import type { Walkthrough } from "./types"
import { addItemWalkthrough } from "./addItem"

/** Every walkthrough an article can point to (`HelpArticle.walkthrough`). Add new ones here. */
export const WALKTHROUGHS: Walkthrough[] = [addItemWalkthrough]

export const walkthroughById = (id?: string) => WALKTHROUGHS.find((w) => w.id === id)

export { WalkthroughPlayer } from "./WalkthroughPlayer"
export type { Walkthrough } from "./types"
