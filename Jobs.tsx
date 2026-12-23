import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { MapPin, Plus, Search } from 'lucide-react'
import { ConfigNotice, PageHead } from '../components/Layout'
import { useAuth } from '../lib/auth'
import { supabase } from '../lib/supabase'
import { countryFlags, countryNames, type Job } from '../lib/types'

function salary(j: Job) {
  if (!j.salary_min && !j.salary_max) return null
  const fmt = new Intl.NumberFormat('pt-PT', { style: 'currency', currency: j.currency ?? 'EUR', maximumFractionDigits: 0 })
  if (j.salary_min && j.salary_max) return `${fmt.format(j.salary_min)}–${fmt.format(j.salary_max)}`
  return fmt.format((j.salary_min ?? j.salary_max) as number)
}

export default function JobsPage() {
  const { user, roles } = useAuth()
  const [params] = useSearchParams()
  const isAdmin = roles.includes('admin')
  const canSubmitJob = isAdmin || roles.includes('company') || roles.includes('recruiter')
  const [jobs, setJobs] = useState<Job[]>([])
  const [applied, setApplied] = useState<Set<string>>(new Set())
  const [loading, setLoading] = useState(Boolean(supabase))
  const [openId, setOpenId] = useState<string | null>(null)
  const [note, setNote] = useState('')
  const [msg, setMsg] = useState('')
  const [busy, setBusy] = useState(false)
  const [query, setQuery] = useState('')
  const [country, setCountry] = useState('')
  const [loadError, setLoadError] = useState('')
  const [showAddJob, setShowAddJob] = useState(false)
  const [jobForm, setJobForm] = useState({
    company_name: '', title: '', description: '', country_code: 'PT', city: '',
    employment_type: '', salary_min: '', salary_max: '', work_authorization_note: '',
    status: 'published' as Job['status']
  })
  const setJobField = (key: keyof typeof jobForm, value: string) =>
    setJobForm(current => ({ ...current, [key]: value }))

  const loadJobs = useCallback(async () => {
    if (!supabase) return
    const { data, error } = await supabase.from('job_listings')
      .select('id,company_name,title,description,country_code,city,employment_type,salary_min,salary_max,currency,work_authorization_note,status,created_at')
      .eq('status', 'published').order('created_at', { ascending: false })
    if (error) setLoadError('Não foi possível carregar as vagas.')
    setJobs((data ?? []) as Job[])
    setLoading(false)
  }, [])

  useEffect(() => { void loadJobs() }, [loadJobs])
  useEffect(() => {
    if (params.get('adicionar') === '1' && canSubmitJob) setShowAddJob(true)
  }, [params, canSubmitJob])

  useEffect(() => {
    if (!supabase || !user) { setApplied(new Set()); return }
    supabase.from('job_applications').select('job_id').eq('applicant_id', user.id)
      .then(({ data }) => setApplied(new Set((data ?? []).map(r => r.job_id as string))))
  }, [user])

  async function addJob(e: FormEvent) {
    e.preventDefault()
    if (!supabase || !user || !canSubmitJob) return
    if (jobForm.salary_min && jobForm.salary_max && Number(jobForm.salary_min) > Number(jobForm.salary_max)) {
      setMsg('O salário mínimo não pode ser maior do que o máximo.')
      return
    }
    setBusy(true); setMsg('')
    const status = isAdmin ? jobForm.status : 'pending'
    const { error } = await supabase.from('job_listings').insert({
      company_user_id: user.id,
      company_name: jobForm.company_name.trim(),
      title: jobForm.title.trim(),
      description: jobForm.description.trim(),
      country_code: jobForm.country_code,
      city: jobForm.city.trim() || null,
      employment_type: jobForm.employment_type.trim() || null,
      salary_min: jobForm.salary_min ? Number(jobForm.salary_min) : null,
      salary_max: jobForm.salary_max ? Number(jobForm.salary_max) : null,
      currency: 'EUR',
      work_authorization_note: jobForm.work_authorization_note.trim() || null,
      status
    })
    setBusy(false)
    if (error) {
      setMsg(isAdmin
        ? 'Não foi possível adicionar a vaga. Confirma que a migração 0007 foi executada.'
        : 'Não foi possível enviar a vaga. Confirma que a candidatura está aprovada e a mensalidade ativa.')
      return
    }
    setJobForm({
      company_name: '', title: '', description: '', country_code: 'PT', city: '',
      employment_type: '', salary_min: '', salary_max: '', work_authorization_note: '',
      status: 'published'
    })
    setShowAddJob(false)
    setMsg(status === 'published'
      ? 'Vaga adicionada e publicada.'
      : 'Vaga enviada primeiro para a administração. Só será publicada depois de aprovada.')
    await loadJobs()
  }

  async function apply(e: FormEvent, jobId: string) {
    e.preventDefault()
    if (!supabase || !user) return
    setBusy(true); setMsg('')
    const { error } = await supabase.from('job_applications').insert({ job_id: jobId, applicant_id: user.id, cover_note: note.trim() || null })
    setBusy(false)
    if (error) { setMsg(error.code === '23505' ? 'Já te candidataste a esta vaga.' : 'Não foi possível enviar a candidatura.'); return }
    setApplied(prev => new Set(prev).add(jobId)); setOpenId(null); setNote(''); setMsg('Candidatura enviada. A empresa poderá contactar-te por email.')
  }

  const q = query.trim().toLowerCase()
  const shown = jobs.filter(j =>
    (!country || j.country_code === country) &&
    (!q || [j.title, j.description, j.city, j.employment_type].some(v => v?.toLowerCase().includes(q)))
  )

  return (
    <main className="page">
      <PageHead eyebrow="EMPREGOS" title={<>Oportunidades em <em>Portugal e Espanha.</em></>}>
        <p>Vagas publicadas por empresas e recrutadores aprovados. Confirma sempre a situação de autorização de trabalho exigida.</p>
      </PageHead>
      <ConfigNotice />
      <div className="row" style={{ margin: '0 0 18px' }}>
        {!user ? (
          <Link className="button" to="/entrar?next=/empregos?adicionar=1"><Plus size={17} /> Adicionar vaga</Link>
        ) : canSubmitJob ? (
          <button className="button" onClick={() => setShowAddJob(value => !value)}>
            <Plus size={17} /> {showAddJob ? 'Fechar formulário' : 'Adicionar vaga'}
          </button>
        ) : (
          <Link className="button" to="/parceiros/pagamento"><Plus size={17} /> Adicionar vaga</Link>
        )}
        <span className="muted">
          {isAdmin
            ? 'Como administradora, podes publicar diretamente ou guardar em análise.'
            : 'Empresas e recrutadores enviam a vaga primeiro para a administração aprovar.'}
        </span>
      </div>
      {showAddJob && canSubmitJob && (
        <section className="panel">
          <div className="panel-head"><h2>Adicionar vaga</h2></div>
          <form className="form-grid" onSubmit={addJob}>
            <label>Nome da empresa<input required maxLength={200} value={jobForm.company_name} onChange={e => setJobField('company_name', e.target.value)} /></label>
            <label>Título da vaga<input required maxLength={150} value={jobForm.title} onChange={e => setJobField('title', e.target.value)} /></label>
            <label className="span2">Descrição<textarea required rows={5} maxLength={4000} value={jobForm.description} onChange={e => setJobField('description', e.target.value)} /></label>
            <label>País<select value={jobForm.country_code} onChange={e => setJobField('country_code', e.target.value)}><option value="PT">Portugal</option><option value="ES">Espanha</option><option value="BR">Brasil</option></select></label>
            <label>Cidade<input maxLength={80} value={jobForm.city} onChange={e => setJobField('city', e.target.value)} /></label>
            <label>Tipo de contrato<input maxLength={60} value={jobForm.employment_type} onChange={e => setJobField('employment_type', e.target.value)} placeholder="Tempo inteiro, parcial…" /></label>
            {isAdmin ? (
              <label>Estado<select value={jobForm.status} onChange={e => setJobField('status', e.target.value)}>
                <option value="published">Publicar já</option>
                <option value="pending">Guardar em análise</option>
                <option value="draft">Guardar rascunho</option>
              </select></label>
            ) : (
              <label>Estado<input value="Em análise pela administração" disabled /></label>
            )}
            <label>Salário mín. (EUR/ano)<input type="number" min={0} value={jobForm.salary_min} onChange={e => setJobField('salary_min', e.target.value)} /></label>
            <label>Salário máx. (EUR/ano)<input type="number" min={0} value={jobForm.salary_max} onChange={e => setJobField('salary_max', e.target.value)} /></label>
            <label className="span2">Autorização de trabalho exigida<input maxLength={200} value={jobForm.work_authorization_note} onChange={e => setJobField('work_authorization_note', e.target.value)} /></label>
            <div className="span2 row">
              <button className="button" disabled={busy}>{busy ? 'A guardar…' : isAdmin ? 'Adicionar vaga' : 'Enviar vaga para análise'}</button>
              <button type="button" className="button button-outline" onClick={() => setShowAddJob(false)}>Cancelar</button>
            </div>
          </form>
        </section>
      )}
      {msg && <div className="notice notice-wide ok">{msg}</div>}
      {loadError && <div className="notice notice-wide">{loadError}</div>}
      <div className="directory-tools">
        <div className="chips" style={{ margin: 0 }}>
          {[['', 'Todos'], ['PT', '🇵🇹 Portugal'], ['ES', '🇪🇸 Espanha']].map(([code, label]) => (
            <button key={code} aria-pressed={country === code} className={country === code ? 'chip active' : 'chip'} onClick={() => setCountry(code)}>{label}</button>
          ))}
        </div>
        <label className="search-box"><Search size={16} /><input value={query} onChange={e => setQuery(e.target.value)} placeholder="Pesquisar vaga ou cidade" aria-label="Pesquisar vagas" /></label>
      </div>
      {loading ? <p className="muted">A carregar…</p> : shown.length === 0 ? (
        <div className="empty-state">Ainda não existem vagas publicadas para este filtro. Volta em breve.</div>
      ) : (
        <div className="list">
          {shown.map(j => (
            <article className="card job" key={j.id}>
              <div className="job-head">
                <div>
                  <h3>{j.title}</h3>
                  {j.company_name && <small className="muted"><b>{j.company_name}</b></small>}
                  <small className="muted"><MapPin size={13} /> {[j.city, j.country_code ? `${countryFlags[j.country_code] ?? ''} ${countryNames[j.country_code] ?? j.country_code}` : null].filter(Boolean).join(' · ') || 'Local a definir'}
                    {j.employment_type ? ` · ${j.employment_type}` : ''}{salary(j) ? ` · ${salary(j)}` : ''}</small>
                </div>
                {applied.has(j.id) ? <span className="tag ok">Candidatura enviada</span>
                  : user ? <button className="button button-small" onClick={() => { setOpenId(openId === j.id ? null : j.id); setMsg('') }}>Candidatar-me</button>
                  : <Link className="button button-small button-outline" to="/entrar?next=/empregos">Entra para te candidatares</Link>}
              </div>
              <p className="job-desc">{j.description}</p>
              {j.work_authorization_note && <p className="fineprint">Autorização de trabalho: {j.work_authorization_note}</p>}
              {openId === j.id && (
                <form className="inline-form" onSubmit={e => apply(e, j.id)}>
                  <label>Mensagem para a empresa (opcional)
                    <textarea rows={4} maxLength={2000} value={note} onChange={e => setNote(e.target.value)} placeholder="Apresenta-te em poucas linhas." />
                  </label>
                  <button className="button button-small" disabled={busy}>{busy ? 'A enviar…' : 'Enviar candidatura'}</button>
                </form>
              )}
            </article>
          ))}
        </div>
      )}
    </main>
  )
}
