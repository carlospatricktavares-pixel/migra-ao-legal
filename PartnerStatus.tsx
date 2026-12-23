import { useCallback, useEffect, useRef, useState, type ChangeEvent, type FormEvent, type ReactNode } from 'react'
import { Link, useLocation, useSearchParams } from 'react-router-dom'
import { CheckCircle2, Circle, CreditCard, Instagram } from 'lucide-react'
import { supabase } from '../../lib/supabase'
import {
  acceptPartnerTerms, cleanHandle, fetchOwnPartnerApplication, hasAcceptedPartnerTerms,
  openPartnerStripe, PARTNER_PRICE_EUR, photoUrl, type PartnerApplication
} from '../../lib/partners'
import { squarePhoto } from '../../lib/image'
import { roleLabels, statusLabels } from '../../lib/types'

function Step({ done, title, children }: { done: boolean; title: string; children?: ReactNode }) {
  return (
    <li className={done ? 'step-item done' : 'step-item'}>
      <span className="step-mark">{done ? <CheckCircle2 size={20} /> : <Circle size={20} />}</span>
      <div><b>{title}</b>{children}</div>
    </li>
  )
}

export default function PartnerStatusCard({ userId }: { userId: string }) {
  const [params] = useSearchParams()
  const { hash } = useLocation()
  const [app, setApp] = useState<PartnerApplication | null>(null)
  const [loadError, setLoadError] = useState('')
  const [handle, setHandle] = useState('')
  const [terms, setTerms] = useState(false)
  const [msg, setMsg] = useState('')
  const [busy, setBusy] = useState(false)
  const [ver, setVer] = useState(0)
  const polls = useRef(0)
  const justPaid = params.get('pagamento') === 'ok'

  const load = useCallback(async () => {
    const result = await fetchOwnPartnerApplication(userId)
    setApp(result.application)
    setLoadError(result.error)
    if (result.application?.instagram_handle) setHandle(h => h || result.application!.instagram_handle!)
    return result.application
  }, [userId])

  useEffect(() => { void load() }, [load])

  useEffect(() => {
    if (hash === '#pagamento-parceiro') {
      window.setTimeout(() => document.getElementById('pagamento-parceiro')?.scrollIntoView({ behavior: 'smooth' }), 150)
    }
  }, [hash, app])

  // Depois do pagamento, o Stripe avisa o servidor com ligeiro atraso.
  useEffect(() => {
    if (!justPaid) return
    const timer = window.setInterval(async () => {
      polls.current += 1
      const current = await load()
      if (current?.subscription_status === 'active' || polls.current >= 12) window.clearInterval(timer)
    }, 3000)
    return () => window.clearInterval(timer)
  }, [justPaid, load])

  if (!app) {
    return loadError ? <section className="panel" id="pagamento-parceiro"><div className="notice">{loadError}</div></section> : null
  }

  const a = app
  const hasProfile = Boolean(a.photo_path && a.instagram_handle)
  const approved = a.status === 'approved'
  const paid = a.subscription_status === 'active'
  const live = approved && paid && hasProfile
  const termsAccepted = hasAcceptedPartnerTerms(a)

  async function onPhoto(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file || !supabase) return
    if (file.size > 2 * 1024 * 1024) { setMsg('A foto tem mais de 2 MB. Escolhe uma imagem mais leve.'); return }
    setBusy(true); setMsg('')
    try {
      const blob = await squarePhoto(file)
      const path = `${userId}/profile.jpg`
      const up = await supabase.storage.from('partner-photos').upload(path, blob, { upsert: true, contentType: 'image/jpeg' })
      if (up.error) throw up.error
      const { error } = await supabase.from('partner_applications').update({ photo_path: path }).eq('id', a.id)
      if (error) throw error
      setVer(Date.now()); await load(); setMsg('Foto guardada.')
    } catch { setMsg('Não foi possível enviar a foto. Usa uma imagem JPG, PNG ou WebP até 2 MB.') }
    setBusy(false)
  }

  async function saveHandle(e: FormEvent) {
    e.preventDefault()
    if (!supabase) return
    const clean = cleanHandle(handle)
    if (!clean) { setMsg('Instagram inválido. Usa apenas o nome de utilizador, por exemplo @migracaolegal.'); return }
    setBusy(true); setMsg('')
    const { error } = await supabase.from('partner_applications').update({ instagram_handle: clean }).eq('id', a.id)
    setBusy(false)
    if (error) { setMsg('Não foi possível guardar o Instagram.'); return }
    setHandle(clean); await load(); setMsg('Instagram guardado.')
  }

  async function pay() {
    if (!termsAccepted && !terms) { setMsg('Aceita as condições da parceria antes de pagar.'); return }
    setBusy(true); setMsg('')
    try {
      if (!termsAccepted) await acceptPartnerTerms()
      await openPartnerStripe('create-checkout')
    } catch (err) {
      setMsg(err instanceof Error ? err.message : 'Não foi possível abrir o pagamento.')
      setBusy(false)
    }
  }

  async function portal() {
    setBusy(true); setMsg('')
    try {
      await openPartnerStripe('customer-portal')
    } catch (err) {
      setMsg(err instanceof Error ? err.message : 'Não foi possível abrir o portal de pagamento.')
      setBusy(false)
    }
  }

  const img = photoUrl(a.photo_path, ver || undefined)
  const periodEnd = a.subscription_current_period_end
    ? new Date(a.subscription_current_period_end).toLocaleDateString('pt-PT')
    : null

  return (
    <section className="panel" id="pagamento-parceiro">
      <div className="panel-head">
        <h2>Parceria e pagamento · {a.business_name || roleLabels[a.partner_type]}</h2>
        <span className={`tag status-${live ? 'approved' : a.status}`}>{live ? 'Visível no diretório' : statusLabels[a.status]}</span>
      </div>
      {justPaid && !paid && <div className="notice ok">Pagamento recebido. A confirmar a ativação… (pode demorar alguns segundos)</div>}
      {params.get('pagamento') === 'cancelado' && <div className="notice">Pagamento cancelado. Podes tentar novamente quando quiseres.</div>}

      <ol className="steps-list">
        <Step done={hasProfile} title="1. Foto e perfil de Instagram">
          <div className="partner-profile">
            {img ? <img src={img} alt="A tua foto" className="avatar" /> : <div className="avatar placeholder">Sem foto</div>}
            <div className="grow">
              <label>Foto (JPG, PNG ou WebP, até 2 MB)<input type="file" accept="image/jpeg,image/png,image/webp" onChange={onPhoto} disabled={busy} /></label>
              <form className="row add-task" onSubmit={saveHandle}>
                <input value={handle} maxLength={60} onChange={e => setHandle(e.target.value)} placeholder="@o_teu_instagram" aria-label="Instagram" />
                <button className="button button-small" disabled={busy || !handle.trim()}><Instagram size={14} /> Guardar</button>
              </form>
            </div>
          </div>
        </Step>
        <Step done={approved} title="2. Aprovação da equipa">
          {a.status === 'pending' && <p className="fineprint">A equipa está a analisar a tua candidatura. Ainda não há pagamento.</p>}
          {a.status === 'rejected' && <p className="fineprint">Candidatura rejeitada{a.rejection_reason ? `: ${a.rejection_reason}` : '.'} Podes pedir nova análise no setor de pagamento.</p>}
          {a.status === 'suspended' && <p className="fineprint">A tua parceria está suspensa. Contacta a equipa.</p>}
          {approved && <p className="fineprint">Candidatura aprovada.</p>}
        </Step>
        <Step done={paid} title={`3. Setor de pagamento · ${PARTNER_PRICE_EUR} €/mês`}>
          {paid ? (
            <div>
              <p className="fineprint">
                {a.subscription_cancel_at_period_end
                  ? `Cancelamento agendado. Acesso até ${periodEnd ?? 'ao fim do período pago'}.`
                  : `Mensalidade ativa${periodEnd ? ` · próxima renovação em ${periodEnd}` : ''}.`}
              </p>
              <div className="row">
                <button className="button button-small button-outline" disabled={busy} onClick={portal}>Gerir pagamento, faturas ou cancelar</button>
                <Link className="button button-small button-outline" to="/parceiros/pagamento">Abrir setor de pagamento</Link>
              </div>
            </div>
          ) : approved ? (
            <div>
              {a.subscription_status === 'past_due' && <p className="fineprint">O último pagamento falhou. Atualiza o cartão no portal; não cries uma segunda subscrição.</p>}
              {a.subscription_status === 'canceled' && <p className="fineprint">A mensalidade foi cancelada. Podes reativá-la quando quiseres.</p>}
              {!hasProfile && <p className="fineprint">Completa primeiro o passo 1.</p>}
              {hasProfile && a.subscription_status !== 'past_due' && !termsAccepted && (
                <label className="terms-check">
                  <input type="checkbox" checked={terms} onChange={e => setTerms(e.target.checked)} />
                  <span>Aceito as <Link to="/termos" target="_blank" rel="noopener noreferrer">condições da parceria</Link> e a renovação automática mensal.</span>
                </label>
              )}
              <div className="row">
                {a.subscription_status === 'past_due'
                  ? <button className="button button-small" disabled={busy} onClick={portal}><CreditCard size={15} /> Atualizar cartão</button>
                  : <button className="button button-small" disabled={busy || !hasProfile} onClick={pay}><CreditCard size={15} /> Pagar {PARTNER_PRICE_EUR} €/mês</button>}
                <Link className="button button-small button-outline" to="/parceiros/pagamento">Setor de pagamento</Link>
              </div>
            </div>
          ) : <p className="fineprint">Disponível depois de a candidatura ser aprovada. Só pagas se fores aprovado.</p>}
        </Step>
        <Step done={live} title="4. Apareces no diretório de parceiros">
          <p className="fineprint">{live ? 'O teu perfil está visível para todos em Parceiros.' : 'Fica visível quando aprovação, perfil completo e mensalidade ativa estiverem concluídos.'}</p>
        </Step>
      </ol>
      {msg && <div className="notice">{msg}</div>}
    </section>
  )
}
