import { useCallback, useEffect, useState } from 'react'
import { supabase } from '../../lib/supabase'
import { roleLabels, statusLabels, type AppRole, type PartnerStatus } from '../../lib/types'

interface AdminUser {
  id: string
  email: string
  full_name: string | null
  roles: string[]
  account_status: 'active' | 'suspended'
  suspension_reason: string | null
  email_confirmed: boolean
  is_owner: boolean
  partner_status: PartnerStatus | null
  partner_type: AppRole | null
  business_name: string | null
  created_at: string
  last_sign_in_at: string | null
}

export default function AdminPeople({ currentUserId }: { currentUserId: string }) {
  const [users, setUsers] = useState<AdminUser[]>([])
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState<'all' | 'active' | 'suspended' | 'partners' | 'admins'>('all')
  const [msg, setMsg] = useState('')
  const [busyId, setBusyId] = useState('')

  const load = useCallback(async () => {
    if (!supabase) return
    const { data, error } = await supabase.rpc('admin_list_users')
    if (error) {
      setMsg('Não foi possível carregar as pessoas. Confirma que executaste a migração 0007 no Supabase.')
      return
    }
    setUsers((data ?? []) as AdminUser[])
  }, [])

  useEffect(() => { void load() }, [load])

  async function setSuspended(user: AdminUser, suspended: boolean) {
    if (!supabase) return
    const reason = suspended
      ? window.prompt(`Motivo para suspender ${user.full_name || user.email} (opcional):`, '') ?? ''
      : ''
    if (!window.confirm(suspended
      ? `Suspender ${user.full_name || user.email}? A pessoa deixa de conseguir entrar, o perfil de parceiro fica oculto e as vagas dela são fechadas.`
      : `Reativar ${user.full_name || user.email}?`)) return
    setBusyId(user.id); setMsg('')
    const { error } = await supabase.rpc('admin_set_user_suspended', {
      p_user_id: user.id,
      p_suspended: suspended,
      p_reason: reason.trim() || null
    })
    setBusyId('')
    if (error) { setMsg(error.message); return }
    setMsg(suspended ? 'Conta suspensa.' : 'Conta reativada.')
    await load()
  }

  async function remove(user: AdminUser) {
    if (!supabase) return
    const typed = window.prompt(
      `Excluir definitivamente ${user.full_name || user.email}?\n\nIsto apaga a conta, perfil, parceria, vagas, candidaturas e conversas ligadas a esta pessoa. Não cancela automaticamente uma mensalidade no Stripe.\n\nEscreve EXCLUIR para confirmar:`
    )
    if (typed !== 'EXCLUIR') return
    setBusyId(user.id); setMsg('')
    const { error } = await supabase.rpc('admin_delete_user', { p_user_id: user.id })
    setBusyId('')
    if (error) { setMsg(error.message); return }
    setMsg('Conta excluída.')
    await load()
  }

  const q = query.trim().toLowerCase()
  const shown = users.filter(user => {
    if (filter === 'active' && user.account_status !== 'active') return false
    if (filter === 'suspended' && user.account_status !== 'suspended') return false
    if (filter === 'partners' && !user.partner_status) return false
    if (filter === 'admins' && !user.roles.includes('admin')) return false
    if (!q) return true
    return [user.full_name, user.email, user.business_name, ...user.roles]
      .some(value => value?.toLowerCase().includes(q))
  })

  return (
    <div>
      <p className="muted">Todas as contas da plataforma. Podes suspender uma pessoa sem apagar os dados ou excluir a conta definitivamente.</p>
      <div className="stat-grid">
        <div className="stat"><b>{users.length}</b><small>Pessoas</small></div>
        <div className="stat"><b>{users.filter(u => u.account_status === 'active').length}</b><small>Contas ativas</small></div>
        <div className="stat"><b>{users.filter(u => u.account_status === 'suspended').length}</b><small>Suspensas</small></div>
        <div className="stat"><b>{users.filter(u => u.partner_status).length}</b><small>Parceiros</small></div>
      </div>
      <div className="chips">
        {([
          ['all', 'Todas'], ['active', 'Ativas'], ['suspended', 'Suspensas'],
          ['partners', 'Parceiros'], ['admins', 'Administradores']
        ] as const).map(([value, label]) => (
          <button key={value} className={filter === value ? 'chip active' : 'chip'} onClick={() => setFilter(value)}>{label}</button>
        ))}
      </div>
      <label className="search-box">
        <input value={query} onChange={e => setQuery(e.target.value)} placeholder="Pesquisar nome, email ou negócio" aria-label="Pesquisar pessoas" />
      </label>
      {msg && <div className="notice">{msg}</div>}
      {shown.length === 0 ? <div className="empty-state">Nenhuma pessoa encontrada.</div> : shown.map(user => {
        const protectedAccount = user.id === currentUserId || user.is_owner
        return (
          <article className="review-card" key={user.id}>
            <div className="review-body">
              <b>{user.full_name || user.business_name || user.email}</b>
              <small>{user.email}{user.is_owner ? ' · proprietário' : ''}{user.id === currentUserId ? ' · a tua conta' : ''}</small>
              <small>
                {user.roles.map(role => roleLabels[role as AppRole] ?? role).join(', ') || 'Sem papel'}
                {' · '}{user.account_status === 'suspended' ? 'Conta suspensa' : 'Conta ativa'}
                {' · '}{user.email_confirmed ? 'email confirmado' : 'email por confirmar'}
              </small>
              {user.partner_status && (
                <small>
                  Parceiro: {user.business_name || 'sem nome'} · {user.partner_type ? roleLabels[user.partner_type] : ''} · {statusLabels[user.partner_status]}
                </small>
              )}
              {user.suspension_reason && <small>Motivo da suspensão: {user.suspension_reason}</small>}
              <small>
                Conta criada em {new Date(user.created_at).toLocaleDateString('pt-PT')}
                {user.last_sign_in_at ? ` · último acesso ${new Date(user.last_sign_in_at).toLocaleString('pt-PT')}` : ' · ainda sem acesso'}
              </small>
            </div>
            {!protectedAccount && (
              <div className="review-actions">
                {user.account_status === 'active'
                  ? <button className="reject" disabled={busyId === user.id} onClick={() => void setSuspended(user, true)}>Suspender</button>
                  : <button className="approve" disabled={busyId === user.id} onClick={() => void setSuspended(user, false)}>Reativar</button>}
                <button className="reject" disabled={busyId === user.id} onClick={() => void remove(user)}>Excluir conta</button>
              </div>
            )}
          </article>
        )
      })}
    </div>
  )
}
