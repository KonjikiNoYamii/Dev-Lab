import { GLOSSARY } from '../data/glossary'

const TERM_PATTERN = /\{g:([a-zA-Z0-9 _/-]+?)\}/g

export function processGlossary(text: string): string {
  return text.replace(TERM_PATTERN, (match, term: string) => {
    const key = term.toLowerCase().trim()
    const def = GLOSSARY[key]
    if (!def) return match
    return `<span class="glossary-term" tabindex="0" role="button" aria-label="Klik untuk penjelasan">${term}<span class="glossary-popup">${def}</span></span>`
  })
}
