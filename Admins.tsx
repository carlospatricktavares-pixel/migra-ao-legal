import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { supabase } from '../../lib/supabase'

interface AdminRow { email: string; full_name: string | null; is_owner: boolean }

export default function Admins() {
  const [rows, setRows] = useState<AdminRow[]>([])
  const [email, setEmail] = useState('')
  const [msg, setMsg] = useState('')
  const [busy, setBusy] = useState(false)

  const load = useCallback(async () => {
    if (!supabase) return
    const { data, error } = await supabase.rpc('list_admins')
    if (error) { setMsg('Não foi possível carregar os administradores. Confirma que executaste a migração 0004.'); return }
    setRows((data ?? []) as AdminRow[])
  }, [])
  useEffect(() => { void load() }, [load])

  async function grant(e: FormEvent) {
    e.preventDefault()
    if (!supabase || !email.trim()) return
    setBusy(true); setMsg('')
    const { error } = await supabase.rpc('grant_admin', { p_email: email.trim() })
    setBusy(false)
    if (error) { setMsg(error.message); return }
    setEmail(''); setMsg('Administrador autorizado.'); await load()
  }

  async function revoke(target: string) {
    if (!supabase || !window.confirm(`Remover o acesso de administrador a ${target}?`)) return
    const { error } = await supabase.rpc('revoke_admin', { p_email: target })
    if (error) { setMsg(error.message); return }
    setMsg('Acesso removido.'); await load()
  }

  return (
    <div>
      <p className="muted">Só tu, como proprietário, podes autorizar ou remover administradores. A pessoa tem de criar conta e confirmar o email primeiro.</p>
      <form className="row add-task" onSubmit={grant}>
        <input type="email" required value={email} onChange={e => setEmail(e.target.value)} placeholder="email@da-pessoa.com" aria-label="Email" />
        <button className="button button-small" disabled={busy}>Autorizar</button>
      </form>
      {msg && <div className="notice">{msg}</div>}
      <div className="list">
        {rows.map(r => (
          <article className="review-card" key={r.email}>
            <div className="review-body"><b>{r.full_name || r.email}</b><small>{r.email}{r.is_owner ? ' · proprietário' : ''}</small></div>
            {!r.is_owner && <div className="review-actions"><button className="reject" onClick={() => revoke(r.email)}>Remover</button></div>}
          </article>
        ))}
      </div>
    </div>
  )
}
