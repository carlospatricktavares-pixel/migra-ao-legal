import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { supabase } from '../../lib/supabase'
import { countryNames, type Job } from '../../lib/types'

interface AdminJob extends Job {
  profiles?: { full_name: string | null } | null
}
interface JobApplication {
  id: string
  cover_note: string | null
  status: string
  contact_email: string | null
  created_at: string
  profiles: { full_name: string | null } | null
}

const statusLabels: Record<Job['status'], string> = {
  draft: 'Rascunho', pending: 'Em análise', published: 'Publicada',
  closed: 'Fechada', rejected: 'Rejeitada'
}
const emptyForm = {
  company_name: '', title: '', description: '', country_code: 'PT', city: '',
  employment_type: '', salary_min: '', salary_max: '', work_authorization_note: '',
  status: 'published' as Job['status']
}

export default function AdminJobs({ userId }: { userId: string }) {
  const [jobs, setJobs] = useState<AdminJob[]>([])
  const [applications, setApplications] = useState<Record<string, JobApplication[]>>({})
  const [openApplications, setOpenApplications] = useState('')
  const [filter, setFilter] = useState<'all' | Job['status']>('pending')
  const [query, setQuery] = useState('')
  const [form, setForm] = useState(emptyForm)
  const [editingId, setEditingId] = useState('')
  const [msg, setMsg] = useState('')
  const set = (key: keyof typeof form, value: string) =>
    setForm(current => ({ ...current, [key]: value }))

  const load = useCallback(async () => {
    if (!supabase) return
    const { data, error } = await supabase.from('job_listings')
      .select('*,profiles:company_user_id(full_name)')
      .order('created_at', { ascending: false })
    if (error) {
      setMsg('Não foi possível carregar as vagas. Confirma que executaste a migração 0007 no Supabase.')
      return
    }
    setJobs((data ?? []) as unknown as AdminJob[])
  }, [])

  useEffect(() => { void load() }, [load])

  async function save(event: FormEvent) {
    event.preventDefault()
    if (!supabase) return
    if (form.salary_min && form.salary_max && Number(form.salary_min) > Number(form.salary_max)) {
      setMsg('O salário mínimo não pode ser maior do que o máximo.')
      return
    }
    const payload = {
      company_name: form.company_name.trim(),
      title: form.title.trim(),
      description: form.description.trim(),
      country_code: form.country_code,
      city: form.city.trim() || null,
      employment_type: form.employment_type.trim() || null,
      salary_min: form.salary_min ? Number(form.salary_min) : null,
      salary_max: form.salary_max ? Number(form.salary_max) : null,
      currency: 'EUR',
      work_authorization_note: form.work_authorization_note.trim() || null,
      status: form.status,
      rejection_reason: form.status === 'rejected' ? 'Rejeitada pela administração.' : null
    }
    const result = editingId
      ? await supabase.from('job_listings').update(payload).eq('id', editingId)
      : await supabase.from('job_listings').insert({ ...payload, company_user_id: userId })
    if (result.error) {
      setMsg('Não foi possível guardar a vaga. Confirma que executaste a migração 0007.')
      return
    }
    setMsg(editingId ? 'Vaga atualizada.' : form.status === 'published' ? 'Vaga criada e publicada.' : 'Vaga guardada.')
    setForm(emptyForm); setEditingId('')
    await load()
  }

  function edit(job: AdminJob) {
    setEditingId(job.id)
    setForm({
      company_name: job.company_name ?? '',
      title: job.title,
      description: job.description,
      country_code: job.country_code ?? 'PT',
      city: job.city ?? '',
      employment_type: job.employment_type ?? '',
      salary_min: job.salary_min?.toString() ?? '',
      salary_max: job.salary_max?.toString() ?? '',
      work_authorization_note: job.work_authorization_note ?? '',
      status: job.status
    })
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  async function setStatus(job: AdminJob, status: Job['status']) {
    if (!supabase) return
    let rejectionReason: string | null = null
    if (status === 'rejected') {
      rejectionReason = window.prompt('Motivo da rejeição da vaga:', '')?.trim() || 'Rejeitada pela administração.'
    }
    const { error } = await supabase.from('job_listings')
      .update({ status, rejection_reason: rejectionReason })
      .eq('id', job.id)
    if (error) { setMsg('Não foi possível atualizar a vaga.'); return }
    setMsg(status === 'published' ? 'Vaga publicada.' : `Vaga marcada como ${statusLabels[status].toLowerCase()}.`)
    await load()
  }

  async function remove(job: AdminJob) {
    if (!supabase) return
    if (!window.confirm(`Excluir definitivamente a vaga “${job.title}”? As candidaturas a esta vaga também serão apagadas.`)) return
    const { error } = await supabase.from('job_listings').delete().eq('id', job.id)
    if (error) { setMsg('Não foi possível excluir a vaga.'); return }
    setMsg('Vaga excluída.')
    await load()
  }

  async function toggleApplications(job: AdminJob) {
    if (!supabase) return
    if (openApplications === job.id) { setOpenApplications(''); return }
    const { data, error } = await supabase.from('job_applications')
      .select('id,cover_note,status,contact_email,created_at,profiles(full_name)')
      .eq('job_id', job.id)
      .order('created_at', { ascending: false })
    if (error) { setMsg('Não foi possível carregar as candidaturas.'); return }
    setApplications(current => ({ ...current, [job.id]: (data ?? []) as unknown as JobApplication[] }))
    setOpenApplications(job.id)
  }

  async function removeApplication(jobId: string, application: JobApplication) {
    if (!supabase) return
    if (!window.confirm(`Excluir a candidatura de ${application.profiles?.full_name || application.contact_email || 'esta pessoa'}?`)) return
    const { error } = await supabase.from('job_applications').delete().eq('id', application.id)
    if (error) { setMsg('Não foi possível excluir a candidatura.'); return }
    setApplications(current => ({
      ...current,
      [jobId]: (current[jobId] ?? []).filter(item => item.id !== application.id)
    }))
  }

  const q = query.trim().toLowerCase()
  const shown = jobs.filter(job =>
    (filter === 'all' || job.status === filter) &&
    (!q || [job.title, job.company_name, job.description, job.city, job.profiles?.full_name]
      .some(value => value?.toLowerCase().includes(q)))
  )

  return (
    <div>
      <p className="muted">
        As vagas enviadas por empresas e recrutadores chegam primeiro aqui, em análise.
        Só aparecem no site depois de clicares em <b>Publicar</b>. Também podes adicionar uma vaga diretamente.
      </p>
      <div className="stat-grid">
        <div className="stat"><b>{jobs.filter(j => j.status === 'pending').length}</b><small>Por analisar</small></div>
        <div className="stat"><b>{jobs.filter(j => j.status === 'published').length}</b><small>Publicadas</small></div>
        <div className="stat"><b>{jobs.filter(j => j.status === 'closed').length}</b><small>Fechadas</small></div>
        <div className="stat"><b>{jobs.length}</b><small>Total de vagas</small></div>
      </div>

      <h3 className="sub-h">{editingId ? 'Editar vaga' : 'Adicionar vaga'}</h3>
      <form className="form-grid" onSubmit={save}>
        <label>Nome da empresa<input required maxLength={200} value={form.company_name} onChange={e => set('company_name', e.target.value)} /></label>
        <label>Título da vaga<input required maxLength={150} value={form.title} onChange={e => set('title', e.target.value)} /></label>
        <label className="span2">Descrição<textarea required rows={5} maxLength={4000} value={form.description} onChange={e => set('description', e.target.value)} /></label>
        <label>País<select value={form.country_code} onChange={e => set('country_code', e.target.value)}><option value="PT">Portugal</option><option value="ES">Espanha</option><option value="BR">Brasil</option></select></label>
        <label>Cidade<input maxLength={80} value={form.city} onChange={e => set('city', e.target.value)} /></label>
        <label>Tipo de contrato<input maxLength={60} value={form.employment_type} onChange={e => set('employment_type', e.target.value)} placeholder="Tempo inteiro, parcial…" /></label>
        <label>Estado<select value={form.status} onChange={e => set('status', e.target.value)}>
          <option value="published">Publicada</option><option value="pending">Em análise</option>
          <option value="draft">Rascunho</option><option value="closed">Fechada</option><option value="rejected">Rejeitada</option>
        </select></label>
        <label>Salário mín. (EUR/ano)<input type="number" min={0} value={form.salary_min} onChange={e => set('salary_min', e.target.value)} /></label>
        <label>Salário máx. (EUR/ano)<input type="number" min={0} value={form.salary_max} onChange={e => set('salary_max', e.target.value)} /></label>
        <label className="span2">Autorização de trabalho exigida<input maxLength={200} value={form.work_authorization_note} onChange={e => set('work_authorization_note', e.target.value)} /></label>
        <div className="span2 row">
          <button className="button button-small">{editingId ? 'Guardar alterações' : 'Adicionar vaga'}</button>
          {editingId && <button type="button" className="button button-small button-outline" onClick={() => { setEditingId(''); setForm(emptyForm) }}>Cancelar edição</button>}
        </div>
      </form>

      {msg && <div className="notice">{msg}</div>}
      <div className="chips">
        {([
          ['pending', 'Por analisar'], ['published', 'Publicadas'], ['draft', 'Rascunhos'],
          ['closed', 'Fechadas'], ['rejected', 'Rejeitadas'], ['all', 'Todas']
        ] as const).map(([value, label]) => (
          <button key={value} className={filter === value ? 'chip active' : 'chip'} onClick={() => setFilter(value)}>{label}</button>
        ))}
      </div>
      <label className="search-box">
        <input value={query} onChange={e => setQuery(e.target.value)} placeholder="Pesquisar vaga, empresa ou cidade" aria-label="Pesquisar vagas" />
      </label>

      {shown.length === 0 ? <div className="empty-state">Nenhuma vaga neste estado.</div> : shown.map(job => (
        <article className="review-card" key={job.id}>
          <div className="review-body">
            <b>{job.title}</b>
            <small>
              {job.company_name || job.profiles?.full_name || 'Empresa'} · {statusLabels[job.status]}
              {job.country_code ? ` · ${countryNames[job.country_code] ?? job.country_code}` : ''}
              {job.city ? ` · ${job.city}` : ''}
              {job.employment_type ? ` · ${job.employment_type}` : ''}
            </small>
            <small>Enviada por {job.profiles?.full_name || 'administração'} em {new Date(job.created_at).toLocaleDateString('pt-PT')}</small>
            <p>{job.description}</p>
            {job.rejection_reason && <small>Motivo da rejeição: {job.rejection_reason}</small>}
            <div className="row">
              <button className="button button-small button-outline" onClick={() => void toggleApplications(job)}>
                {openApplications === job.id ? 'Esconder candidaturas' : 'Ver candidaturas'}
              </button>
            </div>
            {openApplications === job.id && (
              (applications[job.id] ?? []).length === 0
                ? <p className="muted">Ainda sem candidaturas.</p>
                : (applications[job.id] ?? []).map(application => (
                  <div className="applicant" key={application.id}>
                    <div>
                      <b>{application.profiles?.full_name || 'Candidato'}</b>
                      <small>{application.contact_email} · {application.status} · {new Date(application.created_at).toLocaleDateString('pt-PT')}</small>
                      {application.cover_note && <p>{application.cover_note}</p>}
                    </div>
                    <button className="reject" onClick={() => void removeApplication(job.id, application)}>Excluir</button>
                  </div>
                ))
            )}
          </div>
          <div className="review-actions">
            {job.status !== 'published' && <button className="approve" onClick={() => void setStatus(job, 'published')}>Publicar</button>}
            {job.status === 'published' && <button className="reject" onClick={() => void setStatus(job, 'closed')}>Fechar</button>}
            {job.status === 'pending' && <button className="reject" onClick={() => void setStatus(job, 'rejected')}>Rejeitar</button>}
            {(job.status === 'closed' || job.status === 'rejected') && <button className="approve" onClick={() => void setStatus(job, 'pending')}>Voltar a análise</button>}
            <button className="approve" onClick={() => edit(job)}>Editar</button>
            <button className="reject" onClick={() => void remove(job)}>Excluir</button>
          </div>
        </article>
      ))}
    </div>
  )
}
