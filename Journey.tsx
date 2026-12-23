import { useEffect, useState, type FormEvent } from 'react'
import { Plus, Trash2 } from 'lucide-react'
import { supabase } from '../../lib/supabase'
import { countryFlags, countryNames, defaultTasks, type JourneyTask } from '../../lib/types'

export default function Journey({ userId }: { userId: string }) {
  const [tasks, setTasks] = useState<JourneyTask[]>([])
  const [loading, setLoading] = useState(true)
  const [custom, setCustom] = useState('')
  const [msg, setMsg] = useState('')

  useEffect(() => {
    if (!supabase) return
    supabase.from('journey_tasks').select('id,title,done,country_code,sort_order').eq('user_id', userId).order('sort_order').order('created_at')
      .then(({ data }) => { setTasks((data ?? []) as JourneyTask[]); setLoading(false) })
  }, [userId])

  async function generate(code: 'PT' | 'ES') {
    if (!supabase) return
    setMsg('')
    const base = tasks.length
    const rows = defaultTasks[code].map((title, i) => ({ user_id: userId, country_code: code, title, sort_order: base + i }))
    const { data, error } = await supabase.from('journey_tasks').insert(rows).select('id,title,done,country_code,sort_order')
    if (error) { setMsg('Não foi possível criar a lista.'); return }
    setTasks(t => [...t, ...((data ?? []) as JourneyTask[])])
  }

  async function toggle(t: JourneyTask) {
    if (!supabase) return
    setTasks(list => list.map(x => x.id === t.id ? { ...x, done: !x.done } : x))
    const { error } = await supabase.from('journey_tasks').update({ done: !t.done }).eq('id', t.id)
    if (error) setTasks(list => list.map(x => x.id === t.id ? { ...x, done: t.done } : x))
  }

  async function remove(id: string) {
    if (!supabase) return
    const { error } = await supabase.from('journey_tasks').delete().eq('id', id)
    if (!error) setTasks(list => list.filter(x => x.id !== id))
  }

  async function add(e: FormEvent) {
    e.preventDefault()
    const title = custom.trim()
    if (!supabase || !title) return
    const { data, error } = await supabase.from('journey_tasks')
      .insert({ user_id: userId, title, sort_order: tasks.length }).select('id,title,done,country_code,sort_order').single()
    if (error) { setMsg('Não foi possível adicionar a tarefa.'); return }
    setTasks(t => [...t, data as JourneyTask]); setCustom('')
  }

  const done = tasks.filter(t => t.done).length
  const pct = tasks.length ? Math.round((done / tasks.length) * 100) : 0

  return (
    <section className="panel">
      <div className="panel-head"><h2>A minha jornada</h2>{tasks.length > 0 && <span className="tag">{done}/{tasks.length} concluídas</span>}</div>
      {tasks.length > 0 && <div className="progress"><span style={{ width: `${pct}%` }} /></div>}
      {loading ? <p className="muted">A carregar…</p> : tasks.length === 0 ? (
        <div>
          <p className="muted">Gera uma lista orientativa para o teu destino. Podes editá-la e acrescentar as tuas próprias tarefas. Confirma cada requisito nas fontes oficiais.</p>
          <div className="row">
            <button className="button button-small" onClick={() => generate('PT')}>{countryFlags.PT} Lista para {countryNames.PT}</button>
            <button className="button button-small" onClick={() => generate('ES')}>{countryFlags.ES} Lista para {countryNames.ES}</button>
          </div>
        </div>
      ) : (
        <ul className="tasks">
          {tasks.map(t => (
            <li key={t.id} className={t.done ? 'done' : ''}>
              <label><input type="checkbox" checked={t.done} onChange={() => toggle(t)} /> <span>{t.title}</span></label>
              <button className="icon-btn" onClick={() => remove(t.id)} aria-label="Remover tarefa"><Trash2 size={15} /></button>
            </li>
          ))}
        </ul>
      )}
      <form className="row add-task" onSubmit={add}>
        <input value={custom} maxLength={200} onChange={e => setCustom(e.target.value)} placeholder="Adicionar tarefa própria" />
        <button className="button button-small" disabled={!custom.trim()}><Plus size={15} /> Adicionar</button>
      </form>
      {tasks.length > 0 && <div className="row"><button className="linklike" onClick={() => generate('PT')}>+ tarefas Portugal</button><button className="linklike" onClick={() => generate('ES')}>+ tarefas Espanha</button></div>}
      {msg && <div className="notice">{msg}</div>}
    </section>
  )
}
