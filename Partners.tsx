import { useCallback, useEffect, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { ArrowRight, CreditCard, ExternalLink, MessageCircle, Search, ShieldCheck } from 'lucide-react'
import { PARTNER_PRICE_EUR, photoUrl, safeExternalUrl } from '../lib/partners'
import { useAuth } from '../lib/auth'
import { ConfigNotice, PageHead } from '../components/Layout'
import { supabase } from '../lib/supabase'
import { countryNames, partnerPlural, partnerRoles, roleLabels, type PublicPartner } from '../lib/types'

export default function PartnersPage() {
  const nav = useNavigate()
  const { user } = useAuth()
  const [params, setParams] = useSearchParams()
  const tipo = params.get('tipo') ?? ''
  const [partners, setPartners] = useState<PublicPartner[]>([])
  const [loading, setLoading] = useState(Boolean(supabase))
  const [error, setError] = useState('')
  const [query, setQuery] = useState('')
  const [startingId, setStartingId] = useState('')

  const load = useCallback(async () => {
    if (!supabase) { setLoading(false); return }
    setLoading(true); setError('')
    const { data, error: err } = await supabase
      .from('public_partners')
      .select('id,partner_type,business_name,country,description,photo_path,sales_url')
      .order('business_name')
    if (err) setError('Não foi possível carregar os parceiros. Tenta novamente.')
    setPartners((data ?? []) as PublicPartner[])
    setLoading(false)
  }, [])

  useEffect(() => { void load() }, [load])

  async function startChat(partnerId: string) {
    if (!user) {
      nav('/entrar?next=/parceiros')
      return
    }
    if (!supabase) { setError('A base de dados ainda não está ligada.'); return }
    setStartingId(partnerId); setError('')
    const { data, error: err } = await supabase.rpc('start_chat', { p_partner_application_id: partnerId })
    setStartingId('')
    if (err || !data) {
      setError(err?.message || 'Não foi possível abrir a conversa. Confirma que a migração 0006 foi executada.')
      return
    }
    nav(`/painel/conversas/${data}`)
  }

  const q = query.trim().toLowerCase()
  const shown = partners.filter(p =>
    (!tipo || p.partner_type === tipo) &&
    (!q || [p.business_name, p.description, p.country, roleLabels[p.partner_type]]
      .some(v => v?.toLowerCase().includes(q)))
  )

  return (
    <main className="page">
      <PageHead eyebrow="PARCEIROS" title={<>Profissionais e serviços <em>aprovados.</em></>}>
        <p>Só aparecem aqui parceiros aprovados pela equipa e com a mensalidade ativa. O contacto é feito pelo chat interno, para mensagens e documentos ficarem registados.</p>
      </PageHead>
      <ConfigNotice />

      <section className="partner-payment-banner" aria-label="Setor de pagamento para parceiros">
        <div>
          <span className="eyebrow"><CreditCard size={14} /> SETOR DE PAGAMENTO</span>
          <h2>És profissional ou empresa? Convenia-te ao site.</h2>
          <p>Candidatura analisada pela equipa. Só depois de aprovado ativas a parceria por <b>{PARTNER_PRICE_EUR} €/mês</b> e o teu perfil passa a aparecer aqui.</p>
          <p className="banner-secure"><ShieldCheck size={15} /> Pagamento seguro via Stripe · sem cobrança antes da aprovação · cancela quando quiseres</p>
        </div>
        <Link className="button button-light" to="/parceiros/pagamento">Ir ao setor de pagamento <ArrowRight size={16} /></Link>
      </section>

      <div className="directory-tools">
        <div className="chips" style={{ margin: 0 }}>
          <button aria-pressed={tipo === ''} className={tipo === '' ? 'chip active' : 'chip'} onClick={() => setParams({})}>Todos</button>
          {partnerRoles.map(r => (
            <button key={r} aria-pressed={tipo === r} className={tipo === r ? 'chip active' : 'chip'} onClick={() => setParams({ tipo: r })}>{partnerPlural[r]}</button>
          ))}
        </div>
        <label className="search-box">
          <Search size={16} />
          <input value={query} onChange={e => setQuery(e.target.value)} placeholder="Pesquisar parceiro ou serviço" aria-label="Pesquisar parceiros" />
        </label>
      </div>

      {error && <div className="notice notice-wide">{error} <button className="linklike" onClick={() => void load()}>Tentar novamente</button></div>}
      {loading ? <p className="muted">A carregar…</p> : shown.length === 0 ? (
        <div className="empty-state">
          Ainda não há parceiros visíveis nesta categoria{query ? ' para essa pesquisa' : ''}.{' '}
          <Link to="/parceiros/pagamento">Candidata-te e convenia-te como parceiro</Link>.
        </div>
      ) : (
        <div className="card-grid">
          {shown.map(p => (
            <article className="card partner-card" key={p.id}>
              {photoUrl(p.photo_path) && <img className="avatar big" src={photoUrl(p.photo_path)!} alt={p.business_name ?? 'Parceiro'} loading="lazy" />}
              <span className="tag">{roleLabels[p.partner_type]}{p.country ? ` · ${countryNames[p.country] ?? p.country}` : ''}</span>
              <span className="partner-verified"><ShieldCheck size={14} /> Parceiro verificado</span>
              <h3>{p.business_name || 'Parceiro'}</h3>
              <p>{p.description}</p>
              <div className="card-actions partner-chat-action">
                <button className="button button-small" disabled={startingId === p.id} onClick={() => void startChat(p.id)}>
                  <MessageCircle size={16} /> {startingId === p.id ? 'A abrir…' : 'Conversar'}
                </button>
                {safeExternalUrl(p.sales_url) && (p.partner_type === 'commercial' || p.partner_type === 'car_dealer') && (
                  <a className="button button-small button-outline" href={safeExternalUrl(p.sales_url)!} target="_blank" rel="noopener noreferrer">
                    <ExternalLink size={16} /> {p.partner_type === 'car_dealer' ? 'Ver stand de carros' : 'Ver produtos e planos'}
                  </a>
                )}
                <small>Chat registado · documentos dentro da plataforma. Confirma o preço total no chat antes de pagar; nunca pagues fora da plataforma.</small>
              </div>
            </article>
          ))}
        </div>
      )}
    </main>
  )
}
