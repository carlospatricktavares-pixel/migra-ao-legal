import { supabase } from './supabase'
import type { AppRole, PartnerStatus } from './types'

export const PARTNER_PRICE_EUR = 20
export const PARTNER_TERMS_VERSION = 'parceria-v2'

export type SubscriptionStatus = 'inactive' | 'active' | 'past_due' | 'canceled'

export const subscriptionLabels: Record<SubscriptionStatus, string> = {
  inactive: 'Por ativar',
  active: 'Ativa',
  past_due: 'Pagamento em atraso',
  canceled: 'Cancelada'
}

export interface PartnerApplication {
  id: string
  partner_type: AppRole
  business_name: string | null
  status: PartnerStatus
  rejection_reason: string | null
  instagram_handle: string | null
  photo_path: string | null
  subscription_status: SubscriptionStatus
  subscription_current_period_end: string | null
  subscription_cancel_at_period_end: boolean | null
  partner_terms_accepted_at: string | null
  partner_terms_version: string | null
  created_at?: string
}

export const PARTNER_APPLICATION_COLS =
  'id,partner_type,business_name,status,rejection_reason,instagram_handle,photo_path,subscription_status,subscription_current_period_end,subscription_cancel_at_period_end,partner_terms_accepted_at,partner_terms_version,created_at'

/** Aceita "@nome", "nome" ou o link do perfil e devolve só o utilizador (ou null se inválido). */
export function cleanHandle(input: string): string | null {
  let v = input.trim()
  v = v.replace(/^https?:\/\/(www\.)?instagram\.com\//i, '').replace(/[/?#].*$/, '').replace(/^@/, '')
  return /^[A-Za-z0-9._]{1,30}$/.test(v) ? v : null
}

export const instagramUrl = (handle: string) => `https://www.instagram.com/${encodeURIComponent(handle)}/`

export function photoUrl(path: string | null | undefined, version?: number) {
  if (!path || !supabase) return null
  const url = supabase.storage.from('partner-photos').getPublicUrl(path).data.publicUrl
  return version ? `${url}?v=${version}` : url
}

/** URL externa segura para mostrar no diretório (sem credenciais embutidas). */
export function safeExternalUrl(input: string | null | undefined): string | null {
  if (!input) return null
  try {
    const url = new URL(/^https?:\/\//i.test(input.trim()) ? input.trim() : `https://${input.trim()}`)
    if (url.protocol !== 'http:' && url.protocol !== 'https:') return null
    url.username = ''
    url.password = ''
    return url.href
  } catch {
    return null
  }
}

export async function fetchOwnPartnerApplication(userId: string) {
  if (!supabase) return { application: null as PartnerApplication | null, error: 'A base de dados ainda não está ligada.' }
  const { data, error } = await supabase
    .from('partner_applications')
    .select(PARTNER_APPLICATION_COLS)
    .eq('user_id', userId)
    .order('created_at', { ascending: true })
    .limit(1)
    .maybeSingle()
  return {
    application: (data ?? null) as PartnerApplication | null,
    error: error ? 'Não foi possível carregar o estado da parceria. Confirma que a migração 0005 foi executada.' : ''
  }
}

export function hasAcceptedPartnerTerms(app: PartnerApplication | null) {
  return Boolean(app?.partner_terms_accepted_at && app.partner_terms_version === PARTNER_TERMS_VERSION)
}

export async function acceptPartnerTerms() {
  if (!supabase) throw new Error('A base de dados ainda não está ligada.')
  const { error } = await supabase.rpc('accept_partner_terms', { p_version: PARTNER_TERMS_VERSION })
  if (error) throw new Error('Não foi possível registar a aceitação das condições. Confirma que a migração 0005 foi executada.')
}

async function functionErrorMessage(error: unknown, data: unknown) {
  const fromData = (data as { error?: string } | null)?.error
  if (fromData) return fromData
  const context = (error as { context?: Response } | null)?.context
  if (context && typeof context.clone === 'function') {
    try {
      const body = await context.clone().json() as { error?: string }
      if (body?.error) return body.error
    } catch { /* resposta sem JSON */ }
    if (context.status === 404) return 'O setor de pagamento ainda não foi publicado no servidor. Publica as funções do Supabase indicadas no README.'
  }
  return 'Não foi possível abrir o pagamento. Tenta novamente dentro de instantes.'
}

/**
 * Abre o Stripe Checkout (nova mensalidade) ou o portal do cliente
 * (cartão, faturas e cancelamento). Os dados do cartão nunca passam pelo site.
 */
export async function openPartnerStripe(fn: 'create-checkout' | 'customer-portal') {
  if (!supabase) throw new Error('A base de dados ainda não está ligada.')
  const { data, error } = await supabase.functions.invoke(fn)
  const url = (data as { url?: string } | null)?.url
  if (error || !url) throw new Error(await functionErrorMessage(error, data))
  let parsed: URL
  try { parsed = new URL(url) } catch { throw new Error('O servidor de pagamento devolveu uma ligação inválida.') }
  if (parsed.protocol !== 'https:' || !/(^|\.)stripe\.com$/i.test(parsed.hostname)) {
    throw new Error('O servidor de pagamento devolveu uma ligação inesperada.')
  }
  window.location.href = parsed.href
}
