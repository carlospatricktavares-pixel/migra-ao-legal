import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import {
  ArrowRight, BadgeCheck, Building2, CheckCircle2, CreditCard, FileText,
  Instagram, LockKeyhole, RefreshCcw, ShieldCheck, Sparkles, XCircle
} from 'lucide-react'
import { ConfigNotice, PageHead } from '../components/Layout'
import { useAuth } from '../lib/auth'
import { supabase } from '../lib/supabase'
import {
  acceptPartnerTerms, cleanHandle, fetchOwnPartnerApplication, hasAcceptedPartnerTerms,
  openPartnerStripe, PARTNER_PRICE_EUR, PARTNER_TERMS_VERSION, subscriptionLabels,
  type PartnerApplication
} from '../lib/partners'
import { partnerRoles, roleLabels, statusLabels, type PartnerType } from '../lib/types'

const benefits = [
  'Perfil público no diretório de parceiros aprovados',
  'Chat interno registado para mensagens e documentos',
  'Empresas e recrutadores podem publicar vagas após análise',
  'Gestão de cartão, faturas e cancelamento no portal seguro'
]

export default function PartnerPaymentPage() {
  const { user, loading: authLoading } = useAuth()
  const [params] = useSearchParams()
  const [app, setApp] = useState<PartnerApplication | null>(null)
  const [loadingApp, setLoadingApp] = useState(false)
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState('')
  const [ok, setOk] = useState(false)
  const [terms, setTerms] = useState(false)
  const polls = useRef(0)

  const [form, setForm] = useState({
    partner_type: 'lawyer' as PartnerType,
    business_name: '',
    professional_registration: '',
    country: 'PT',
    description: '',
    public_contact: '',
    website: '',
    sales_url: '',
    instagram_handle: ''
  })
  const set = (k: keyof typeof form, v: string) => setForm(f => ({ ...f, [k]: v }))

  const load = useCallback(async () => {
    if (!user) { setApp(null); return null }
    setLoadingApp(true)
    const result = await fetchOwnPartnerApplication(user.id)
    setApp(result.application)
    if (result.error) setMsg(result.error)
    setLoadingApp(false)
    return result.application
  }, [user])

  useEffect(() => { void load() }, [load])

  // O Stripe confirma por webhook com alguns segundos de atraso.
  useEffect(() => {
    if (params.get('pagamento') !== 'ok' || !user) return
    const timer = window.setInterval(async () => {
      polls.current += 1
      const current = await load()
      if (current?.subscription_status === 'active' || polls.current >= 12) window.clearInterval(timer)
    }, 3000)
    return () => window.clearInterval(timer)
  }, [params, user, load])

  const approved = app?.status === 'approved'
  const paid = app?.subscription_status === 'active'
  const profileReady = Boolean(app?.photo_path && app?.instagram_handle)
  const live = Boolean(approved && paid && profileReady)
  const termsAccepted = hasAcceptedPartnerTerms(app)
  const periodEnd = app?.subscription_current_period_end
    ? new Date(app.subscription_current_period_end).toLocaleDateString('pt-PT')
    : null

  async function submitApplication(e: FormEvent) {
    e.preventDefault()
    if (!supabase || !user) return
    const ig = cleanHandle(form.instagram_handle)
    if (!ig) { setOk(false); setMsg('Indica um Instagram válido, por exemplo @migracaolegal.'); return }
    if (!terms) { setOk(false); setMsg('Aceita as condições da parceria para enviar a candidatura.'); return }
    setBusy(true); setMsg(''); setOk(false)
    const { error } = await supabase.from('partner_applications').insert({
      user_id: user.id,
      partner_type: form.partner_type,
      business_name: form.business_name.trim(),
      professional_registration: form.professional_registration.trim() || null,
      country: form.country,
      description: form.description.trim(),
      public_contact: form.public_contact.trim(),
      website: form.website.trim() || null,
      sales_url: form.sales_url.trim() || null,
      instagram_handle: ig,
      status: 'pending',
      partner_terms_version: PARTNER_TERMS_VERSION,
      partner_terms_accepted_at: new Date().toISOString()
    })
    setBusy(false)
    if (error) {
      setMsg(error.code === '23505'
        ? 'Esta conta já tem uma candidatura de parceiro.'
        : 'Não foi possível enviar a candidatura. Confirma os dados e tenta novamente.')
      return
    }
    setOk(true)
    setMsg('Candidatura enviada. Adiciona a foto no painel; só pagas depois de a equipa aprovar.')
    await load()
  }

  async function pay() {
    if (!termsAccepted && !terms) { setOk(false); setMsg('Aceita as condições da parceria antes de pagar.'); return }
    setBusy(true); setMsg(''); setOk(false)
    try {
      if (!termsAccepted) await acceptPartnerTerms()
      await openPartnerStripe('create-checkout')
    } catch (err) {
      setMsg(err instanceof Error ? err.message : 'Não foi possível abrir o pagamento.')
      setBusy(false)
    }
  }

  async function portal() {
    setBusy(true); setMsg(''); setOk(false)
    try {
      await openPartnerStripe('customer-portal')
    } catch (err) {
      setMsg(err instanceof Error ? err.message : 'Não foi possível abrir o portal de pagamento.')
      setBusy(false)
    }
  }

  async function reanalysis() {
    if (!supabase) return
    setBusy(true); setMsg(''); setOk(false)
    const { error } = await supabase.rpc('request_partner_reanalysis')
    setBusy(false)
    if (error) { setMsg('Não foi possível pedir nova análise. Confirma que a migração 0005 foi executada.'); return }
    setOk(true); setMsg('Pedido de nova análise enviado.')
    await load()
  }

  function statusBox() {
    if (authLoading || loadingApp) return <p className="muted">A carregar o estado da tua parceria…</p>

    if (!user) {
      return (
        <div className="payment-action">
          <h3>Convenia-te como parceiro</h3>
          <p>Cria a conta de parceiro, envia a candidatura e aguarda a aprovação. <b>Não pagas nada antes de seres aprovado.</b></p>
          <div className="row">
            <Link className="button" to="/registar?tipo=parceiro&next=/parceiros/pagamento">Criar conta de parceiro <ArrowRight size={16} /></Link>
            <Link className="button button-outline" to="/entrar?next=/parceiros/pagamento">Já tenho conta</Link>
          </div>
        </div>
      )
    }

    if (!app) {
      return (
        <form className="payment-action" onSubmit={submitApplication}>
          <h3>Pedido de convénio de parceiro</h3>
          <p>A tua conta ainda não tem candidatura de parceiro. Preenche os dados do negócio para análise da equipa.</p>
          <div className="form-grid">
            <label>Tipo de parceiro
              <select value={form.partner_type} onChange={e => set('partner_type', e.target.value)}>
                {partnerRoles.map(r => <option key={r} value={r}>{roleLabels[r]}</option>)}
              </select>
            </label>
            <label>País de atuação
              <select value={form.country} onChange={e => set('country', e.target.value)}>
                <option value="PT">Portugal</option><option value="ES">Espanha</option><option value="BR">Brasil</option>
              </select>
            </label>
            <label className="span2">Nome do negócio ou profissional<input required maxLength={200} value={form.business_name} onChange={e => set('business_name', e.target.value)} /></label>
            {form.partner_type === 'lawyer' && (
              <label className="span2">Nº de cédula / inscrição profissional<input required maxLength={80} value={form.professional_registration} onChange={e => set('professional_registration', e.target.value)} /></label>
            )}
            {form.partner_type === 'travel_agency' && (
              <label className="span2">Licença / registo da agência (opcional)<input maxLength={80} value={form.professional_registration} onChange={e => set('professional_registration', e.target.value)} /></label>
            )}
            <label className="span2">Descrição do serviço<textarea required rows={3} maxLength={600} value={form.description} onChange={e => set('description', e.target.value)} placeholder={form.partner_type === 'commercial' ? 'Ex.: vendo planos de internet, telemóvel e televisão…' : form.partner_type === 'car_dealer' ? 'Ex.: carros usados e seminovos, financiamento e garantia…' : ''} /></label>
            {(form.partner_type === 'commercial' || form.partner_type === 'car_dealer') && (
              <label className="span2">{form.partner_type === 'car_dealer' ? 'Link público do stand de carros' : 'Link público dos produtos ou planos'}<input type="url" maxLength={300} value={form.sales_url} onChange={e => set('sales_url', e.target.value)} placeholder="https://…" /></label>
            )}
            <label>Contacto interno (não publicado)<input required maxLength={120} value={form.public_contact} onChange={e => set('public_contact', e.target.value)} /></label>
            <label>Instagram<input required maxLength={60} value={form.instagram_handle} onChange={e => set('instagram_handle', e.target.value)} placeholder="@o_teu_instagram" /></label>
            <label className="span2">Website interno (opcional, não publicado)<input maxLength={200} value={form.website} onChange={e => set('website', e.target.value)} placeholder="https://" /></label>
          </div>
          <TermsCheckbox checked={terms} onChange={setTerms} />
          <button className="button full" disabled={busy}>{busy ? 'A enviar…' : 'Enviar candidatura de convénio'} <ArrowRight size={16} /></button>
        </form>
      )
    }

    return (
      <div className="payment-action">
        <div className="payment-status-head">
          <div>
            <small>ESTADO DA PARCERIA</small>
            <h3>{app.business_name || roleLabels[app.partner_type]}</h3>
          </div>
          <span className={`tag status-${live ? 'approved' : app.status}`}>{live ? 'Visível no diretório' : statusLabels[app.status]}</span>
        </div>
        <dl className="payment-facts">
          <div><dt>Candidatura</dt><dd>{statusLabels[app.status]}</dd></div>
          <div><dt>Mensalidade</dt><dd>{subscriptionLabels[app.subscription_status]}</dd></div>
          <div><dt>Foto e Instagram</dt><dd>{profileReady ? 'Completos' : 'Por completar'}</dd></div>
          {periodEnd && <div><dt>{app.subscription_cancel_at_period_end ? 'Acesso até' : 'Próxima renovação'}</dt><dd>{periodEnd}</dd></div>}
        </dl>

        {app.status === 'pending' && <p><b>Em análise.</b> O botão de pagamento fica disponível apenas depois da aprovação. Entretanto, completa a foto e o Instagram no painel.</p>}
        {app.status === 'rejected' && (
          <>
            <p><b>Candidatura rejeitada{app.rejection_reason ? `: ${app.rejection_reason}` : '.'}</b> Corrige o que for necessário e pede nova análise.</p>
            <button className="button button-outline" disabled={busy} onClick={reanalysis}><RefreshCcw size={15} /> Pedir nova análise</button>
          </>
        )}
        {app.status === 'suspended' && <p><b>Parceria suspensa.</b> O perfil está oculto. Contacta a equipa antes de fazer qualquer pagamento.</p>}

        {approved && !profileReady && (
          <>
            <p>Falta completar <b>foto e Instagram</b> antes do pagamento, para o perfil poder ser publicado.</p>
            <Link className="button" to="/painel#pagamento-parceiro">Completar perfil no painel <ArrowRight size={16} /></Link>
          </>
        )}

        {approved && profileReady && !paid && app.subscription_status !== 'past_due' && (
          <>
            <p>Está tudo aprovado. Ativa o convénio para o perfil aparecer no diretório.</p>
            {!termsAccepted && <TermsCheckbox checked={terms} onChange={setTerms} />}
            <button className="button full payment-main" disabled={busy} onClick={pay}>
              <CreditCard size={18} /> {busy ? 'A abrir pagamento seguro…' : `Pagar ${PARTNER_PRICE_EUR} €/mês e ativar parceria`}
            </button>
          </>
        )}

        {approved && app.subscription_status === 'past_due' && (
          <>
            <p><b>O último pagamento falhou.</b> Atualiza o método de pagamento no portal para reativar o perfil. Não cries uma segunda subscrição.</p>
            <button className="button full payment-main" disabled={busy} onClick={portal}><CreditCard size={18} /> Atualizar cartão e regularizar</button>
          </>
        )}

        {paid && (
          <>
            <p>{app.subscription_cancel_at_period_end
              ? `Cancelamento agendado. O perfil mantém-se visível até ${periodEnd ?? 'ao fim do período pago'}.`
              : 'Mensalidade ativa. Podes ver faturas, trocar o cartão ou cancelar no portal seguro.'}</p>
            <div className="row">
              <button className="button" disabled={busy} onClick={portal}><FileText size={16} /> Gerir pagamento e faturas</button>
              <Link className="button button-outline" to="/parceiros">Ver diretório</Link>
            </div>
          </>
        )}
      </div>
    )
  }

  return (
    <main className="page payment-page">
      <PageHead eyebrow="SETOR DE PAGAMENTO · PARCERIA" title={<>Convenia-te ao site e ativa a tua <em>parceria.</em></>}>
        <p>Este é o setor oficial para parceiros aderirem à rede MIGRAÇÃO LEGAL: candidatura, aprovação, pagamento da mensalidade e publicação do perfil.</p>
      </PageHead>
      <ConfigNotice />

      {params.get('pagamento') === 'ok' && (
        <div className="notice ok notice-wide">{paid ? 'Pagamento confirmado. A tua parceria está ativa.' : 'Pagamento recebido. A confirmar a ativação com o Stripe… pode demorar alguns segundos.'}</div>
      )}
      {params.get('pagamento') === 'cancelado' && <div className="notice notice-wide">Pagamento cancelado. Nenhuma cobrança foi feita; podes tentar novamente quando quiseres.</div>}

      <section className="payment-layout" aria-label="Pagamento da parceria">
        <article className="plan-card">
          <span className="plan-badge"><Sparkles size={14} /> PLANO PARCEIRO</span>
          <div className="plan-price"><strong>{PARTNER_PRICE_EUR} €</strong><span>/mês</span></div>
          <p>Renovação automática mensal. Cancela quando quiseres no portal; o acesso mantém-se até ao fim do período já pago.</p>
          <ul className="check-list">
            {benefits.map(b => <li key={b}><CheckCircle2 size={17} /> {b}</li>)}
          </ul>
          <div className="secure-note"><LockKeyhole size={18} /><span><b>Pagamento seguro via Stripe.</b> Os dados do cartão são inseridos apenas no Stripe e nunca passam por este site.</span></div>
          <p className="fineprint">Métodos disponíveis: cartão e outros métodos ativados na conta Stripe da plataforma. Impostos e faturação são apresentados no checkout/portal conforme a configuração fiscal da plataforma.</p>
        </article>

        <article className="payment-card">
          {statusBox()}
          {msg && <div className={ok ? 'notice ok' : 'notice'} role="status">{msg}</div>}
        </article>
      </section>

      <section className="payment-steps" aria-label="Como funciona o convénio">
        <h2>Como funciona o convénio</h2>
        <div className="payment-step-grid">
          <article><span>1</span><Building2 /><h3>Candidatura</h3><p>Regista o negócio, contacto, Instagram e foto.</p></article>
          <article><span>2</span><BadgeCheck /><h3>Aprovação</h3><p>A equipa analisa credenciais e adequação à rede.</p></article>
          <article><span>3</span><CreditCard /><h3>Pagamento</h3><p>Só depois de aprovado pagas {PARTNER_PRICE_EUR} €/mês neste setor.</p></article>
          <article><span>4</span><Instagram /><h3>Publicação</h3><p>Com mensalidade ativa, o perfil aparece em Parceiros.</p></article>
        </div>
        <div className="payment-assurance">
          <p><ShieldCheck size={17} /> Se a mensalidade falhar ou for cancelada, o perfil deixa de aparecer automaticamente.</p>
          <p><XCircle size={17} /> Sem aprovação, não há cobrança. Sem pagamento ativo, não há publicação.</p>
        </div>
      </section>
    </main>
  )
}

function TermsCheckbox({ checked, onChange }: { checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className="terms-check">
      <input type="checkbox" checked={checked} onChange={e => onChange(e.target.checked)} />
      <span>
        Li e aceito as <Link to="/termos" target="_blank" rel="noopener noreferrer">condições da parceria</Link>: mensalidade de {PARTNER_PRICE_EUR} € com renovação automática, publicação apenas após aprovação e pagamento ativo, e cancelamento no portal de pagamento.
      </span>
    </label>
  )
}
