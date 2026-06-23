import { LangDict } from './default'

// English-only for now: with no per-locale entries, all locales fall back to the
// default (English) dictionary keys.
const translations: Record<string, LangDict> = {}

export default translations
