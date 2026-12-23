import { useEffect, useState, type FormEvent } from 'react'
import { supabase } from '../../lib/supabase'
import { countryNames, type Job } from '../../lib/types'

interface Applicant { id: string; cover_note: string | null; status: string; contact_email: string | null; created_at: string; profiles: { full_name: string | null } | null }
const jobStatus: Record<string, string> = { draft: 'Rascunho', pending: 'Em análise', published: 'Publicada', closed: 'Fechada', rejected: 'Rejeitada' }
const appStatus: Record<string, string> = { submitted: 'Recebida', reviewing: 'Em análise', interview: 'Entrevista', rejected: 'Rejeitada', hired: 'Contratado', withdrawn: 'Retirada' }

export default function CompanyJobs({ userId }: { userId: string }) {
  const [jobs, setJobs] = useState<Job[]>([])
  const [openId, setOpenId] = useState<string | null>(null)
  const [applicants, setApplicants] = useState<Applicant[]>([])
  const [msg, setMsg] = useState('')
  const [form, setForm] = useState({ company_name: '', title: '', description: '', country_code: 'PT', city: '', employment_type: '', salary_min: '', salary_max: '', work_authorization_note: '' })
  const set = (k: keyof typeof form, v: string) => setForm(f => ({ ...f, [k]: v }))

  async function load() {
    if (!supabase) return
    const { data } = await supabase.from('job_listings').select('*').eq('company_user_id', userId).order('created_at', { ascending: false })
    setJobs((data ?? []) as Job[])
  }
  useEffect(() => { void load() }, [userId]) // eslint-disable-line react-hooks/exhaustive-deps

  async function create(e: FormEvent) {
    e.preventDefault()
    if (!supabase) return
    setMsg('')
    if (form.salary_min && form.salary_max && Number(form.salary_min) > Number(form.salary_max)) {
      setMsg('O salário mínimo não pode ser maior do que o máximo.'); return
    }
    const { error } = await supabase.from('job_listings').insert({
      company_user_id: userId, company_name: form.company_name.trim() || null, title: form.title.trim(), description: form.description.trim(), country_code: form.country_code,
      city: form.city.trim() || null, employment_type: form.employment_type.trim() || null,
      salary_min: form.salary_min ? Number(form.salary_min) : null, salary_max: form.salary_max ? Number(form.salary_max) : null,
      currency: 'EUR', work_authorization_note: form.work_authorization_note.trim() || null, status: 'pending'
    })
    if (error) { setMsg('Não foi possível criar a vaga. Confirma que a candidatura está aprovada e a mensalidade ativa no setor de pagamento.'); return }
    setMsg('Vaga enviada primeiro para a administração. Só será publicada depois de aprovada.')
    setForm({ company_name: '', title: '', description: '', country_code: 'PT', city: '', employment_type: '', salary_min: '', salary_max: '', work_authorization_note: '' })
    await load()
  }

  async function closeJob(id: string) {
    if (!supabase) return
    const { error } = await supabase.from('job_listings').update({ status: 'closed' }).eq('id', id)
    if (!error) await load()
  }

  async function toggleApplicants(id: string) {
    if (!supabase) return
    if (openId === id) { setOpenId(null); return }
    const { data } = await supabase.from('job_applications').select('id,cover_note,status,contact_email,created_at,profiles(full_name)').eq('job_id', id).order('created_at', { ascending: false })
    setApplicants((data ?? []) as unknown as Applicant[]); setOpenId(id)
  }

  async function setAppStatus(id: string, status: string) {
    if (!supabase) return
    const { error } = await supabase.from('job_applications').update({ status }).eq('id', id)
    if (!error) setApplicants(list => list.map(a => a.id === id ? { ...a, status } : a))
  }

  return (
    <section className="panel">
      <div className="panel-head"><h2>As minhas vagas</h2></div>
      <form className="form-grid" onSubmit={create}>
        <label className="span2">Nome da empresa<input required maxLength={200} value={form.company_name} onChange={e => set('company_name', e.target.value)} /></label>
        <label className="span2">Título<input required maxLength={150} value={form.title} onChange={e => set('title', e.target.value)} /></label>
        <label className="span2">Descrição<textarea required rows={4} maxLength={4000} value={form.description} onChange={e => set('description', e.target.value)} /></label>
        <label>País<select value={form.country_code} onChange={e => set('country_code', e.target.value)}><option value="PT">Portugal</option><option value="ES">Espanha</option></select></label>
        <label>Cidade<input maxLength={80} value={form.city} onChange={e => set('city', e.target.value)} /></label>
        <label>Tipo de contrato<input maxLength={60} value={form.employment_type} onChange={e => set('employment_type', e.target.value)} placeholder="Tempo inteiro, parcial…" /></label>
        <label>Autorização de trabalho exigida<input maxLength={200} value={form.work_authorization_note} onChange={e => set('work_authorization_note', e.target.value)} /></label>
        <label>Salário mín. (EUR/ano)<input type="number" min={0} value={form.salary_min} onChange={e => set('salary_min', e.target.value)} /></label>
        <label>Salário máx. (EUR/ano)<input type="number" min={0} value={form.salary_max} onChange={e => set('salary_max', e.target.value)} /></label>
        <div className="span2"><button className="button button-small">Enviar vaga para a administração</button></div>
      </form>
      {msg && <div className="notice">{msg}</div>}
      <div className="list">
        {jobs.map(j => (
          <article className="card job" key={j.id}>
            <div className="job-head">
              <div><h3>{j.title}</h3><small className="muted">{j.country_code ? countryNames[j.country_code] : ''} {j.city ? `· ${j.city}` : ''}</small></div>
              <span className={`tag status-${j.status}`}>{jobStatus[j.status]}</span>
            </div>
            <div className="row">
              <button className="button button-small button-outline" onClick={() => toggleApplicants(j.id)}>{openId === j.id ? 'Esconder candidaturas' : 'Ver candidaturas'}</button>
              {(j.status === 'published' || j.status === 'pending') && <button className="button button-small button-outline" onClick={() => closeJob(j.id)}>Fechar vaga</button>}
            </div>
            {openId === j.id && (applicants.length === 0 ? <p className="muted">Ainda sem candidaturas.</p> : applicants.map(a => (
              <div className="applicant" key={a.id}>
                <div><b>{a.profiles?.full_name || 'Candidato'}</b><small>{a.contact_email} · {new Date(a.created_at).toLocaleDateString('pt-PT')}</small>{a.cover_note && <p>{a.cover_note}</p>}</div>
                <select value={a.status} disabled={a.status === 'withdrawn'} onChange={e => setAppStatus(a.id, e.target.value)}>
                  {Object.entries(appStatus).filter(([k]) => k !== 'withdrawn' || a.status === 'withdrawn').map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                </select>
              </div>
            )))}
          </article>
        ))}
      </div>
    </section>
  )
}
