import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { supabase } from '../../lib/supabase'
import { instagramUrl, photoUrl, subscriptionLabels, type SubscriptionStatus } from '../../lib/partners'
import Visits from './Visits'
import Admins from './Admins'
import AdminPeople from './AdminPeople'
import AdminJobs from './AdminJobs'
import AdminGuides from './AdminGuides'
import { countryNames, roleLabels, statusLabels, type AppRole, type PartnerStatus } from '../../lib/types'

interface PartnerApp {
  id: string; user_id: string; partner_type: AppRole; business_name: string | null
  professional_registration: string | null; country: string | null; description: string | null
  public_contact: string | null; website: string | null; sales_url: string | null; instagram_handle: string | null
  photo_path: string | null; status: PartnerStatus; subscription_status: SubscriptionStatus
  rejection_reason: string | null; created_at: string; profiles: { full_name: string | null } | null
}

function Partners() {
  const [apps, setApps] = useState<PartnerApp[]>([])
  const [reasons, setReasons] = useState<Record<string, string>>({})
  const [filter, setFilter] = useState<'all' | PartnerStatus>('pending')
  const [query, setQuery] = useState('')
  const [msg, setMsg] = useState('')

  async function load() {
    if (!supabase) return
    const { data, error } = await supabase.from('partner_applications')
      .select('id,user_id,partner_type,business_name,professional_registration,country,description,public_contact,website,sales_url,instagram_handle,photo_path,status,subscription_status,rejection_reason,created_at,profiles(full_name)')
      .order('created_at', { ascending: false })
    if (error) setMsg('Não foi possível carregar os parceiros.')
    setApps((data ?? []) as unknown as PartnerApp[])
  }
  useEffect(() => { void load() }, [])

  async function review(app: PartnerApp, status: PartnerStatus) {
    if (!supabase) return
    const reason = reasons[app.id]?.trim()
    if (status === 'rejected' && !reason) { setMsg('Indica o motivo da rejeição.'); return }
    if (status === 'suspended' && !window.confirm(`Suspender ${app.business_name || 'este parceiro'}? O perfil fica oculto, mas a mensalidade no Stripe não é cancelada automaticamente.`)) return
    const { error } = await supabase.from('partner_applications').update({
      status,
      rejection_reason: status === 'rejected' ? reason : null
    }).eq('id', app.id)
    if (error) { setMsg(error.message); return }
    setMsg(status === 'approved' ? 'Parceiro aprovado/reativado.' : status === 'suspended' ? 'Parceiro suspenso e oculto.' : 'Candidatura rejeitada.')
    await load()
  }

  async function remove(app: PartnerApp) {
    if (!supabase) return
    const typed = window.prompt(
      `Excluir definitivamente o parceiro ${app.business_name || app.profiles?.full_name || ''}?\n\nA conta da pessoa continua a existir, mas a parceria, o perfil público e as conversas ligadas são apagados. Não cancela automaticamente uma mensalidade no Stripe.\n\nEscreve EXCLUIR para confirmar:`
    )
    if (typed !== 'EXCLUIR') return
    const { error } = await supabase.from('partner_applications').delete().eq('id', app.id)
    if (error) { setMsg('Não foi possível excluir o parceiro. Confirma que executaste a migração 0007.'); return }
    setMsg('Parceiro excluído.')
    await load()
  }

  const q = query.trim().toLowerCase()
  const shown = apps.filter(app =>
    (filter === 'all' || app.status === filter) &&
    (!q || [app.business_name, app.profiles?.full_name, app.description, app.public_contact, app.instagram_handle]
      .some(value => value?.toLowerCase().includes(q)))
  )

  return (
    <div>
      <p className="muted">Controla todas as candidaturas e perfis de parceiros: aprovar, rejeitar, suspender, reativar ou excluir.</p>
      <div className="stat-grid">
        <div className="stat"><b>{apps.filter(a => a.status === 'pending').length}</b><small>Por analisar</small></div>
        <div className="stat"><b>{apps.filter(a => a.status === 'approved').length}</b><small>Aprovados</small></div>
        <div className="stat"><b>{apps.filter(a => a.status === 'suspended').length}</b><small>Suspensos</small></div>
        <div className="stat"><b>{apps.length}</b><small>Total</small></div>
      </div>
      <div className="chips">
        {([
          ['pending', 'Por analisar'], ['approved', 'Aprovados'], ['suspended', 'Suspensos'],
          ['rejected', 'Rejeitados'], ['all', 'Todos']
        ] as const).map(([value, label]) => (
          <button key={value} className={filter === value ? 'chip active' : 'chip'} onClick={() => setFilter(value)}>{label}</button>
        ))}
      </div>
      <label className="search-box">
        <input value={query} onChange={e => setQuery(e.target.value)} placeholder="Pesquisar parceiro, pessoa ou serviço" aria-label="Pesquisar parceiros" />
      </label>
      {msg && <div className="notice">{msg}</div>}
      {shown.length === 0 ? <div className="empty-state">Nenhum parceiro neste estado.</div> : shown.map(a => (
        <article className="review-card" key={a.id}>
          <div className="review-body">
            <b>{a.business_name || a.profiles?.full_name || 'Parceiro'}</b>
            <small>{roleLabels[a.partner_type]} · {a.profiles?.full_name} · {a.country ? countryNames[a.country] ?? a.country : ''} · {new Date(a.created_at).toLocaleDateString('pt-PT')}</small>
            <small>Estado: <b>{statusLabels[a.status]}</b> · Mensalidade: <b>{subscriptionLabels[a.subscription_status]}</b></small>
            {a.professional_registration && <small>Registo profissional: {a.professional_registration}</small>}
            <p>{a.description}</p>
            <small>Contacto interno: {a.public_contact}{a.website ? ` · ${a.website}` : ''}</small>
            {a.sales_url && <small>Link público de vendas: <a href={a.sales_url} target="_blank" rel="noopener noreferrer">{a.sales_url}</a></small>}
            {a.instagram_handle && <small>Instagram: <a href={instagramUrl(a.instagram_handle)} target="_blank" rel="noopener noreferrer">@{a.instagram_handle}</a></small>}
            {a.rejection_reason && <small>Motivo da rejeição: {a.rejection_reason}</small>}
            {photoUrl(a.photo_path) ? <img className="avatar" src={photoUrl(a.photo_path)!} alt="Foto do parceiro" /> : <small>Ainda sem foto.</small>}
            <input placeholder="Motivo (obrigatório para rejeitar)" value={reasons[a.id] ?? ''} onChange={e => setReasons(r => ({ ...r, [a.id]: e.target.value }))} />
          </div>
          <div className="review-actions">
            {a.status !== 'approved' && <button onClick={() => void review(a, 'approved')} className="approve">{a.status === 'suspended' ? 'Reativar' : 'Aprovar'}</button>}
            {a.status === 'approved' && <button onClick={() => void review(a, 'suspended')} className="reject">Suspender</button>}
            {a.status === 'pending' && <button onClick={() => void review(a, 'rejected')} className="reject">Rejeitar</button>}
            <button onClick={() => void remove(a)} className="reject">Excluir parceiro</button>
          </div>
        </article>
      ))}
    </div>
  )
}

interface PaymentApp {
  id: string; partner_type: AppRole; business_name: string | null; status: PartnerStatus
  subscription_status: SubscriptionStatus; subscription_current_period_end: string | null
  subscription_cancel_at_period_end: boolean | null; photo_path: string | null; instagram_handle: string | null
  profiles: { full_name: string | null } | null
}

function Payments() {
  const [apps, setApps] = useState<PaymentApp[]>([])
  const [msg, setMsg] = useState('')
  const [loading, setLoading] = useState(true)

  async function load() {
    if (!supabase) return
    setLoading(true)
    const { data, error } = await supabase.from('partner_applications')
      .select('id,partner_type,business_name,status,subscription_status,subscription_current_period_end,subscription_cancel_at_period_end,photo_path,instagram_handle,profiles(full_name)')
      .order('created_at', { ascending: false })
    if (error) setMsg('Não foi possível carregar os pagamentos. Confirma que executaste a migração 0005.')
    setApps((data ?? []) as unknown as PaymentApp[])
    setLoading(false)
  }
  useEffect(() => { void load() }, [])

  async function setPartnerStatus(a: PaymentApp, status: 'approved' | 'suspended') {
    if (!supabase) return
    const action = status === 'suspended' ? 'suspender' : 'reativar'
    if (!window.confirm(`Queres ${action} ${a.business_name || 'este parceiro'}? ${status === 'suspended' ? 'O perfil fica oculto, mas a mensalidade no Stripe não é cancelada automaticamente.' : ''}`)) return
    const { error } = await supabase.from('partner_applications').update({ status }).eq('id', a.id)
    setMsg(error ? 'Não foi possível atualizar o parceiro.' : status === 'suspended' ? 'Parceiro suspenso e oculto.' : 'Parceiro reativado.')
    if (!error) await load()
  }

  const active = apps.filter(a => a.subscription_status === 'active').length
  const pastDue = apps.filter(a => a.subscription_status === 'past_due').length
  const approvedUnpaid = apps.filter(a => a.status === 'approved' && a.subscription_status !== 'active').length
  const live = apps.filter(a => a.status === 'approved' && a.subscription_status === 'active' && a.photo_path && a.instagram_handle).length

  return (
    <div>
      <p className="muted">Estado dos convénios e mensalidades. Cobranças, reembolsos e cancelamentos são geridos no Stripe; aqui vês o reflexo confirmado pelo webhook.</p>
      <div className="stat-grid">
        <div className="stat"><b>{active}</b><small>Mensalidades ativas</small></div>
        <div className="stat"><b>{live}</b><small>Perfis visíveis</small></div>
        <div className="stat"><b>{approvedUnpaid}</b><small>Aprovados por pagar</small></div>
        <div className="stat"><b>{pastDue}</b><small>Pagamentos em atraso</small></div>
      </div>
      {msg && <div className="notice">{msg}</div>}
      {loading ? <p className="muted">A carregar…</p> : apps.length === 0 ? <div className="empty-state">Ainda não existem candidaturas de parceiro.</div> : apps.map(a => (
        <article className="review-card" key={a.id}>
          <div className="review-body">
            <b>{a.business_name || a.profiles?.full_name || 'Parceiro'}</b>
            <small>{roleLabels[a.partner_type]} · {a.profiles?.full_name || ''}</small>
            <small>Candidatura: <b>{statusLabels[a.status]}</b> · Mensalidade: <b>{subscriptionLabels[a.subscription_status]}</b>
              {a.subscription_current_period_end ? ` · ${a.subscription_cancel_at_period_end ? 'acesso até' : 'renova em'} ${new Date(a.subscription_current_period_end).toLocaleDateString('pt-PT')}` : ''}
            </small>
            <small>Perfil: {a.photo_path && a.instagram_handle ? 'foto e Instagram completos' : 'incompleto'}</small>
          </div>
          <div className="review-actions">
            {a.status === 'approved' && <button className="reject" onClick={() => setPartnerStatus(a, 'suspended')}>Suspender</button>}
            {a.status === 'suspended' && <button className="approve" onClick={() => setPartnerStatus(a, 'approved')}>Reativar</button>}
          </div>
        </article>
      ))}
    </div>
  )
}

interface ChatReport {
  id: string; conversation_id: string; reason: string; status: 'open' | 'reviewed' | 'dismissed'
  created_at: string; profiles: { full_name: string | null } | null
}
interface ChatModerationEvent {
  id: string; conversation_id: string | null; category: string | null; attempted_body: string | null
  created_at: string; profiles: { full_name: string | null } | null
}

function ChatModeration({ userId }: { userId: string }) {
  const [reports, setReports] = useState<ChatReport[]>([])
  const [events, setEvents] = useState<ChatModerationEvent[]>([])
  const [msg, setMsg] = useState('')

  async function load() {
    if (!supabase) return
    const [reportResult, eventResult] = await Promise.all([
      supabase.from('chat_reports')
        .select('id,conversation_id,reason,status,created_at,profiles:reporter_id(full_name)')
        .order('created_at', { ascending: false }).limit(100),
      supabase.from('chat_moderation_events')
        .select('id,conversation_id,category,attempted_body,created_at,profiles:user_id(full_name)')
        .order('created_at', { ascending: false }).limit(100)
    ])
    if (reportResult.error || eventResult.error) {
      setMsg('Não foi possível carregar a moderação do chat. Confirma que a migração 0006 foi executada.')
      return
    }
    setReports((reportResult.data ?? []) as unknown as ChatReport[])
    setEvents((eventResult.data ?? []) as unknown as ChatModerationEvent[])
  }

  useEffect(() => { void load() }, [])

  async function resolve(report: ChatReport, status: 'reviewed' | 'dismissed') {
    if (!supabase) return
    const { error } = await supabase.from('chat_reports').update({
      status, reviewed_by: userId, reviewed_at: new Date().toISOString()
    }).eq('id', report.id)
    if (error) { setMsg('Não foi possível atualizar a denúncia.'); return }
    await load()
  }

  return (
    <div>
      <p className="muted">Denúncias e tentativas bloqueadas de partilhar contactos ou pagamentos fora da plataforma. Abre a conversa para ver o histórico e os documentos registados.</p>
      {msg && <div className="notice">{msg}</div>}
      <h3 className="sub-h">Denúncias</h3>
      {reports.length === 0 ? <div className="empty-state">Sem denúncias de chat.</div> : reports.map(r => (
        <article className="review-card" key={r.id}>
          <div className="review-body">
            <b>{r.profiles?.full_name || 'Utilizador'} · {r.status === 'open' ? 'Aberta' : r.status === 'reviewed' ? 'Revista' : 'Arquivada'}</b>
            <small>{new Date(r.created_at).toLocaleString('pt-PT')}</small>
            <p>{r.reason}</p>
            <Link className="card-link" to={`/painel/conversas/${r.conversation_id}`}>Abrir conversa registada</Link>
          </div>
          {r.status === 'open' && (
            <div className="review-actions">
              <button className="approve" onClick={() => void resolve(r, 'reviewed')}>Marcar revista</button>
              <button className="reject" onClick={() => void resolve(r, 'dismissed')}>Arquivar</button>
            </div>
          )}
        </article>
      ))}
      <h3 className="sub-h">Tentativas bloqueadas</h3>
      {events.length === 0 ? <div className="empty-state">Sem tentativas bloqueadas.</div> : events.map(e => (
        <article className="review-card" key={e.id}>
          <div className="review-body">
            <b>{e.profiles?.full_name || 'Utilizador'} · {e.category || 'contacto externo'}</b>
            <small>{new Date(e.created_at).toLocaleString('pt-PT')}</small>
            {e.attempted_body && <p>{e.attempted_body}</p>}
            {e.conversation_id && <Link className="card-link" to={`/painel/conversas/${e.conversation_id}`}>Abrir conversa</Link>}
          </div>
        </article>
      ))}
    </div>
  )
}

type AdminTab = 'overview' | 'people' | 'partners' | 'payments' | 'chat' | 'jobs' | 'guides' | 'visits' | 'admins'

function Overview({ go }: { go: (tab: AdminTab) => void }) {
  const [counts, setCounts] = useState<Record<string, number>>({})
  const [msg, setMsg] = useState('')
  useEffect(() => {
    supabase?.rpc('admin_overview').then(({ data, error }) => {
      if (error) setMsg('Executa a migração 0007 no Supabase para ativar a administração total.')
      else setCounts((data ?? {}) as Record<string, number>)
    }, () => setMsg('Executa a migração 0007 no Supabase para ativar a administração total.'))
  }, [])
  const cards: Array<[string, string, AdminTab]> = [
    ['users', 'Pessoas registadas', 'people'],
    ['pending_partners', 'Parceiros por analisar', 'partners'],
    ['pending_jobs', 'Vagas por analisar', 'jobs'],
    ['published_jobs', 'Vagas publicadas', 'jobs'],
    ['approved_partners', 'Parceiros aprovados', 'partners'],
    ['suspended_users', 'Contas suspensas', 'people'],
    ['guides', 'Guias', 'guides'],
    ['open_chat_reports', 'Denúncias de chat abertas', 'chat']
  ]
  return (
    <div>
      <p className="muted">Controla pessoas, parceiros, pagamentos, chat, vagas e guias a partir desta conta.</p>
      {msg && <div className="notice">{msg}</div>}
      <div className="stat-grid">
        {cards.map(([key, label, tab]) => (
          <button key={key} className="stat" onClick={() => go(tab)} style={{ textAlign: 'left', cursor: 'pointer' }}>
            <b>{counts[key] ?? '—'}</b><small>{label}</small>
          </button>
        ))}
      </div>
    </div>
  )
}

export default function AdminPanel({ userId }: { userId: string }) {
  const [isOwner, setIsOwner] = useState(false)
  useEffect(() => {
    supabase?.rpc('is_platform_owner').then(({ data }) => setIsOwner(data === true), () => undefined)
  }, [])
  const [tab, setTab] = useState<AdminTab>('overview')
  const tabs: Array<[AdminTab, string]> = [
    ['overview', 'Visão geral'], ['people', 'Pessoas'], ['partners', 'Parceiros'],
    ['payments', 'Pagamentos'], ['chat', 'Chat'], ['jobs', 'Vagas'],
    ['guides', 'Guias'], ['visits', 'Acessos']
  ]
  return (
    <section className="panel">
      <div className="panel-head"><h2>Administração total</h2></div>
      <div className="chips">
        {tabs.map(([value, label]) => (
          <button key={value} className={tab === value ? 'chip active' : 'chip'} onClick={() => setTab(value)}>{label}</button>
        ))}
        {isOwner && <button className={tab === 'admins' ? 'chip active' : 'chip'} onClick={() => setTab('admins')}>Administradores</button>}
      </div>
      {tab === 'overview' && <Overview go={setTab} />}
      {tab === 'people' && <AdminPeople currentUserId={userId} />}
      {tab === 'partners' && <Partners />}
      {tab === 'payments' && <Payments />}
      {tab === 'chat' && <ChatModeration userId={userId} />}
      {tab === 'jobs' && <AdminJobs userId={userId} />}
      {tab === 'guides' && <AdminGuides userId={userId} />}
      {tab === 'visits' && <Visits />}
      {tab === 'admins' && isOwner && <Admins />}
    </section>
  )
}
