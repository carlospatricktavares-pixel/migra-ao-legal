import { useEffect, useState, type FormEvent } from 'react'
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom'
import { ArrowRight } from 'lucide-react'
import { ConfigNotice } from '../components/Layout'
import { useAuth } from '../lib/auth'
import { isSupabaseConfigured, supabase } from '../lib/supabase'
import { partnerRoles, roleLabels, type AppRole } from '../lib/types'
import { cleanHandle, PARTNER_PRICE_EUR, PARTNER_TERMS_VERSION } from '../lib/partners'
import { PENDING_PRIVACY_CONSENT_KEY, PRIVACY_CONSENT_VERSION } from '../lib/privacy'
import { DocumentaryPlayer } from '../components/Documentary'

function safeNext(value: string | null) {
  return value && value.startsWith('/') && !value.startsWith('//') ? value : '/painel'
}

function friendly(message: string) {
  const m = message.toLowerCase()
  if (m.includes('invalid login')) return 'Email ou palavra-passe incorretos.'
  if (m.includes('email not confirmed')) return 'Confirma primeiro o teu email através da mensagem que enviámos.'
  if (m.includes('already registered')) return 'Este email já tem conta. Tenta entrar ou reenvia a confirmação abaixo.'
  if (m.includes('rate limit') || m.includes('over_email_send_rate_limit')) return 'Limite de emails atingido. Aguarda até 1 hora e tenta uma só vez; repetir agora só prolonga o bloqueio.'
  if (m.includes('email address not authorized') || m.includes('email_address_not_authorized')) return 'O serviço de email ainda não está configurado para enviar para este endereço. A equipa tem de ativar o SMTP próprio.'
  return message
}

export function AuthPage({ register = false }: { register?: boolean }) {
  const nav = useNavigate()
  const { user } = useAuth()
  const [params] = useSearchParams()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [name, setName] = useState('')
  const [role, setRole] = useState<AppRole>(params.get('tipo') === 'parceiro' ? 'lawyer' : 'immigrant')
  const [destination, setDestination] = useState('')
  const [business, setBusiness] = useState('')
  const [registration, setRegistration] = useState('')
  const [country, setCountry] = useState('PT')
  const [description, setDescription] = useState('')
  const [contact, setContact] = useState('')
  const [website, setWebsite] = useState('')
  const [salesUrl, setSalesUrl] = useState('')
  const [instagram, setInstagram] = useState('')
  const [terms, setTerms] = useState(false)
  const [privacyConsent, setPrivacyConsent] = useState(false)
  const [message, setMessage] = useState('')
  const [ok, setOk] = useState(false)
  const [busy, setBusy] = useState(false)
  const [needsConfirmation, setNeedsConfirmation] = useState(false)
  const [resendCooldown, setResendCooldown] = useState(0)
  const isPartner = register && role !== 'immigrant'
  const next = safeNext(params.get('next'))

  useEffect(() => {
    if (resendCooldown <= 0) return
    const timer = window.setTimeout(() => setResendCooldown(value => Math.max(0, value - 1)), 1000)
    return () => window.clearTimeout(timer)
  }, [resendCooldown])

  if (user && !ok) return <Navigate to={register && params.get('tipo') === 'parceiro' ? '/parceiros/pagamento' : next} replace />

  async function submit(e: FormEvent) {
    e.preventDefault(); setMessage(''); setOk(false); setNeedsConfirmation(false)
    if (!supabase) { setMessage('Liga primeiro o projeto Supabase através das variáveis de ambiente. Consulta o README.'); return }
    let ig = ''
    if (register && !privacyConsent) { setMessage('Para criar a conta, confirma a autorização de tratamento e partilha de dados (LGPD/RGPD).'); return }
    if (register && isPartner) {
      const c = cleanHandle(instagram)
      if (!c) { setMessage('Indica um Instagram válido, por exemplo @migracaolegal.'); return }
      if (!terms) { setMessage('Aceita as condições da parceria para enviar a candidatura.'); return }
      ig = c
    }
    setBusy(true)
    try {
      if (register) {
        const { data, error } = await supabase.auth.signUp({
          email: email.trim(), password,
          options: {
            emailRedirectTo: `${window.location.origin}${next}`,
            data: {
              full_name: name.trim(), requested_role: role, destination_country: destination,
              business_name: business.trim(), professional_registration: registration.trim(),
              country, description: description.trim(), public_contact: contact.trim(), website: website.trim(), sales_url: salesUrl.trim(), instagram_handle: ig,
              partner_terms_version: isPartner ? PARTNER_TERMS_VERSION : '', privacy_consent_version: PRIVACY_CONSENT_VERSION
            }
          }
        })
        if (error) throw error
        if (data.session) { nav(next); return }
        setOk(true); setNeedsConfirmation(true); setResendCooldown(60)
        setMessage(isPartner
          ? 'Conta criada. Confirma o teu email. A tua candidatura de parceiro fica em análise e só é publicada depois de aprovada.'
          : 'Conta criada. Confirma o teu email para entrar.')
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password })
        if (error) throw error
        nav(next)
      }
    } catch (err) {
      const raw = err instanceof Error ? err.message : 'Ocorreu um erro. Tenta novamente.'
      if (/email not confirmed|already registered/i.test(raw)) setNeedsConfirmation(true)
      setMessage(friendly(raw))
    } finally { setBusy(false) }
  }

  async function signInWithGoogle() {
    if (!supabase) { setMessage('Liga primeiro o projeto Supabase através das variáveis de ambiente. Consulta o README.'); return }
    if (register && !privacyConsent) { setMessage('Para criar a conta com Google, confirma primeiro a autorização de tratamento e partilha de dados (LGPD/RGPD).'); return }
    if (register) window.localStorage.setItem(PENDING_PRIVACY_CONSENT_KEY, PRIVACY_CONSENT_VERSION)
    setBusy(true); setMessage(''); setOk(false)
    const destination = register && isPartner ? '/parceiros/pagamento' : next
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: `${window.location.origin}${destination}` }
    })
    if (error) {
      setBusy(false)
      setMessage('Não foi possível abrir a entrada com Google. Tenta novamente ou usa email e palavra-passe.')
    }
  }

  async function resendConfirmation() {
    if (!supabase || !email.trim() || resendCooldown > 0) return
    setBusy(true); setMessage(''); setOk(false)
    const { error } = await supabase.auth.resend({
      type: 'signup',
      email: email.trim(),
      options: { emailRedirectTo: `${window.location.origin}${next}` }
    })
    setBusy(false)
    if (error) { setMessage(friendly(error.message)); return }
    setOk(true); setResendCooldown(60)
    setMessage('Enviámos novamente a confirmação. Verifica a caixa de entrada e o spam.')
  }

  return (
    <div className="auth-wrap"><main className="auth-card">
      <span className="eyebrow">{register ? 'COMEÇA A TUA JORNADA' : 'BEM-VINDO DE VOLTA'}</span>
      <h1>{register ? 'Cria a tua conta.' : 'Entra na tua conta.'}</h1>
      <p>{register ? 'Escolhe como queres utilizar a plataforma.' : 'Acede ao teu espaço MIGRAÇÃO LEGAL.'}</p>
      <ConfigNotice />
      {register && <DocumentaryPlayer compact />}
      {register && <label className="terms-check privacy-consent-check"><input type="checkbox" required checked={privacyConsent} onChange={e => setPrivacyConsent(e.target.checked)} /><span><b>Autorização de dados — LGPD/RGPD.</b> Autorizo a Migração Legal a tratar os meus dados pessoais e a partilhá-los apenas quando necessário para criar e gerir a minha conta, prestar os serviços que eu solicitar, ligar-me aos parceiros que eu escolher e utilizar fornecedores essenciais da plataforma, conforme a <Link to="/privacidade" target="_blank" rel="noopener noreferrer">Política de Privacidade</Link>. Li e aceito também os <Link to="/termos" target="_blank" rel="noopener noreferrer">Termos de Utilização</Link>. Sei que posso pedir acesso, correção, eliminação e revogar o consentimento, sem afetar tratamentos já realizados.</span></label>}
      <button type="button" className="google-button" onClick={() => void signInWithGoogle()} disabled={busy || !isSupabaseConfigured || (register && !privacyConsent)}>
        <svg viewBox="0 0 24 24" aria-hidden="true"><path fill="#4285F4" d="M23.5 12.3c0-.9-.1-1.5-.3-2.2H12v4.3h6.5c-.1 1.1-.8 2.7-2.4 3.8l3.7 2.9c2.3-2.1 3.7-5.1 3.7-8.8z"/><path fill="#34A853" d="M12 24c3.2 0 5.9-1.1 7.9-2.9l-3.7-2.9c-1 .7-2.4 1.2-4.2 1.2-3.2 0-5.9-2.1-6.8-5l-3.9 3C3.3 21.3 7.3 24 12 24z"/><path fill="#FBBC05" d="M5.2 14.4c-.2-.7-.4-1.5-.4-2.4s.1-1.7.4-2.4l-3.9-3C.5 8.2 0 10 0 12s.5 3.8 1.3 5.4l3.9-3z"/><path fill="#EA4335" d="M12 4.7c1.8 0 3 .8 3.7 1.4l3.3-3.2C17.9 1.1 15.2 0 12 0 7.3 0 3.3 2.7 1.3 6.6l3.9 3c.9-2.8 3.6-4.9 6.8-4.9z"/></svg>
        Continuar com Google
      </button>
      {register && isPartner && <p className="google-note">Com Google, a conta é criada primeiro e depois completas a candidatura de parceiro no setor de pagamento.</p>}
      <div className="auth-divider"><span>ou continua com email</span></div>
      <form onSubmit={submit}>
        {register && <>
          <label>Nome completo<input required maxLength={120} value={name} onChange={e => setName(e.target.value)} placeholder="O teu nome" /></label>
          <label>Tipo de conta
            <select value={role} onChange={e => setRole(e.target.value as AppRole)}>
              <option value="immigrant">{roleLabels.immigrant}</option>
              {partnerRoles.map(r => <option key={r} value={r}>{roleLabels[r]} (candidatura a parceiro)</option>)}
            </select>
          </label>
          {!isPartner && <label>Destino principal
            <select value={destination} onChange={e => setDestination(e.target.value)}>
              <option value="">Ainda não decidi</option><option value="PT">Portugal</option><option value="ES">Espanha</option>
            </select>
          </label>}
          {isPartner && <>
            <label>Nome do negócio ou profissional<input required maxLength={200} value={business} onChange={e => setBusiness(e.target.value)} /></label>
            {role === 'lawyer' && <label>Nº de cédula / inscrição profissional<input required maxLength={80} value={registration} onChange={e => setRegistration(e.target.value)} /></label>}
            {role === 'travel_agency' && <label>Licença / registo da agência (opcional)<input maxLength={80} value={registration} onChange={e => setRegistration(e.target.value)} /></label>}
            <label>País de atuação<select value={country} onChange={e => setCountry(e.target.value)}><option value="PT">Portugal</option><option value="ES">Espanha</option><option value="BR">Brasil</option></select></label>
            <label>Descrição do serviço<textarea required rows={3} maxLength={600} value={description} onChange={e => setDescription(e.target.value)} placeholder={role === 'commercial' ? 'Ex.: vendo planos de internet, telemóvel e televisão…' : role === 'car_dealer' ? 'Ex.: carros usados e seminovos, financiamento e garantia…' : ''} /></label>
            {(role === 'commercial' || role === 'car_dealer') && <label>{role === 'car_dealer' ? 'Link público do stand de carros' : 'Link público dos produtos ou planos'}<input type="url" maxLength={300} value={salesUrl} onChange={e => setSalesUrl(e.target.value)} placeholder="https://…" /></label>}
            <label>Contacto interno (não publicado)<input required maxLength={120} value={contact} onChange={e => setContact(e.target.value)} /></label>
            <label>Website interno (opcional, não publicado)<input maxLength={200} value={website} onChange={e => setWebsite(e.target.value)} placeholder="https://" /></label>
            <label>Perfil de Instagram<input required maxLength={60} value={instagram} onChange={e => setInstagram(e.target.value)} placeholder="@o_teu_instagram" /></label>
            <div className="notice">Depois de criares a conta, adicionas a tua <b>foto</b> no painel. Quando a equipa aprovar a candidatura, ativas a mensalidade de <b>{PARTNER_PRICE_EUR} €/mês</b> no <Link to="/parceiros/pagamento">setor de pagamento</Link> e o teu perfil passa a aparecer em Parceiros.</div>
            <label className="terms-check"><input type="checkbox" checked={terms} onChange={e => setTerms(e.target.checked)} /><span>Li e aceito as <Link to="/termos" target="_blank" rel="noopener noreferrer">condições da parceria</Link>, incluindo renovação automática mensal após aprovação e ativação.</span></label>
          </>}
        </>}
        <label>Email<input type="email" required autoComplete="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="nome@email.com" /></label>
        <label>Palavra-passe<input type="password" minLength={8} required autoComplete={register ? 'new-password' : 'current-password'} value={password} onChange={e => setPassword(e.target.value)} placeholder="Mínimo 8 caracteres" /></label>
        <button className="button full" disabled={busy || !isSupabaseConfigured || (register && !privacyConsent)}>{busy ? 'A processar…' : register ? 'Criar conta' : 'Entrar'} <ArrowRight size={17} /></button>
      </form>
      {message && <div className={ok ? 'notice ok' : 'notice'}>{message}</div>}
      {needsConfirmation && <button type="button" className="button button-outline full" disabled={busy || resendCooldown > 0} onClick={resendConfirmation}>{resendCooldown > 0 ? `Reenviar confirmação em ${resendCooldown}s` : 'Reenviar email de confirmação'}</button>}
      {!register && <p className="auth-switch"><Link to="/recuperar">Esqueci-me da palavra-passe</Link></p>}
      <p className="auth-switch">{register ? 'Já tens conta?' : 'Ainda não tens conta?'} <Link to={register ? `/entrar?next=${encodeURIComponent(next)}` : `/registar?next=${encodeURIComponent(next)}`}>{register ? 'Entrar' : 'Registar'}</Link></p>
      <Link className="back-home" to="/">← Voltar à página inicial</Link>
    </main></div>
  )
}

export function ForgotPage() {
  const [email, setEmail] = useState('')
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)
  const [cooldown, setCooldown] = useState(0)
  useEffect(() => {
    if (cooldown <= 0) return
    const timer = window.setTimeout(() => setCooldown(value => Math.max(0, value - 1)), 1000)
    return () => window.clearTimeout(timer)
  }, [cooldown])
  async function submit(e: FormEvent) {
    e.preventDefault()
    if (!supabase) { setMessage('Supabase ainda não configurado.'); return }
    if (cooldown > 0) return
    setBusy(true)
    const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), { redirectTo: `${window.location.origin}/nova-palavra-passe` })
    setBusy(false)
    if (!error) setCooldown(60)
    setMessage(error ? friendly(error.message) : 'Se o email existir, enviámos uma ligação para definires nova palavra-passe. Verifica também o spam.')
  }
  return (
    <div className="auth-wrap"><main className="auth-card">
      <span className="eyebrow">RECUPERAR ACESSO</span><h1>Nova palavra-passe.</h1>
      <p>Indica o teu email e enviamos uma ligação de recuperação.</p>
      <form onSubmit={submit}>
        <label>Email<input type="email" required value={email} onChange={e => setEmail(e.target.value)} /></label>
        <button className="button full" disabled={busy || cooldown > 0}>{busy ? 'A enviar…' : cooldown > 0 ? `Aguarda ${cooldown}s` : 'Enviar ligação'}</button>
      </form>
      {message && <div className="notice">{message}</div>}
      <Link className="back-home" to="/entrar">← Voltar a entrar</Link>
    </main></div>
  )
}

export function ResetPage() {
  const nav = useNavigate()
  const [password, setPassword] = useState('')
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)
  async function submit(e: FormEvent) {
    e.preventDefault()
    if (!supabase) return
    setBusy(true)
    const { error } = await supabase.auth.updateUser({ password })
    setBusy(false)
    if (error) { setMessage(friendly(error.message)); return }
    nav('/painel')
  }
  return (
    <div className="auth-wrap"><main className="auth-card">
      <span className="eyebrow">RECUPERAR ACESSO</span><h1>Define a nova palavra-passe.</h1>
      <form onSubmit={submit}>
        <label>Nova palavra-passe<input type="password" minLength={8} required autoComplete="new-password" value={password} onChange={e => setPassword(e.target.value)} /></label>
        <button className="button full" disabled={busy}>{busy ? 'A guardar…' : 'Guardar'}</button>
      </form>
      {message && <div className="notice">{message}</div>}
    </main></div>
  )
}
