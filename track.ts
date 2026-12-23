import { supabase } from './supabase'

const KEY = 'ml_visitor'
const rand = () => (typeof crypto !== 'undefined' && 'randomUUID' in crypto ? crypto.randomUUID() : `${Math.random().toString(36).slice(2)}${Date.now().toString(36)}`)

/** Identificador anónimo e aleatório (não contém IP nem dados pessoais). */
function visitorId() {
  try {
    let v = localStorage.getItem(KEY)
    if (!v) { v = rand(); localStorage.setItem(KEY, v) }
    return v
  } catch {
    return rand()
  }
}

export function trackVisit(path: string) {
  if (!supabase || navigator.webdriver) return
  supabase.rpc('track_visit', { p_visitor: visitorId(), p_path: path.slice(0, 200), p_referrer: (document.referrer || '').slice(0, 300) })
    .then(() => undefined, () => undefined)
}
