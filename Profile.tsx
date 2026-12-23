import { useEffect, useState, type FormEvent } from 'react'
import { supabase } from '../../lib/supabase'

export default function Profile({ userId, email }: { userId: string; email: string }) {
  const [name, setName] = useState('')
  const [residence, setResidence] = useState('')
  const [destination, setDestination] = useState('')
  const [msg, setMsg] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    if (!supabase) return
    supabase.from('profiles').select('full_name,country_of_residence,destination_country').eq('id', userId).maybeSingle()
      .then(({ data }) => {
        setName(data?.full_name ?? ''); setResidence(data?.country_of_residence ?? ''); setDestination(data?.destination_country ?? '')
      })
  }, [userId])

  async function save(e: FormEvent) {
    e.preventDefault()
    if (!supabase) return
    setBusy(true); setMsg('')
    const { error } = await supabase.from('profiles').upsert({
      id: userId, full_name: name.trim(), country_of_residence: residence || null, destination_country: destination || null, updated_at: new Date().toISOString()
    })
    setBusy(false)
    setMsg(error ? 'Não foi possível guardar o perfil.' : 'Perfil guardado.')
  }

  return (
    <section className="panel">
      <div className="panel-head"><h2>O meu perfil</h2></div>
      <form className="form-grid" onSubmit={save}>
        <label>Email<input value={email} disabled /></label>
        <label>Nome<input value={name} maxLength={120} onChange={e => setName(e.target.value)} /></label>
        <label>País de residência
          <select value={residence} onChange={e => setResidence(e.target.value)}><option value="">—</option><option value="BR">Brasil</option><option value="PT">Portugal</option><option value="ES">Espanha</option></select>
        </label>
        <label>Destino
          <select value={destination} onChange={e => setDestination(e.target.value)}><option value="">—</option><option value="PT">Portugal</option><option value="ES">Espanha</option></select>
        </label>
        <div><button className="button button-small" disabled={busy}>{busy ? 'A guardar…' : 'Guardar'}</button></div>
      </form>
      {msg && <div className="notice">{msg}</div>}
    </section>
  )
}
