import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { supabase } from '../../lib/supabase'
import { countryNames, slugify, type Guide } from '../../lib/types'

const emptyForm = {
  title: '', country_code: 'PT', summary: '', content: '',
  official_source_url: '', category: '', status: 'draft' as NonNullable<Guide['status']>
}

export default function AdminGuides({ userId }: { userId: string }) {
  const [guides, setGuides] = useState<Guide[]>([])
  const [form, setForm] = useState(emptyForm)
  const [editingId, setEditingId] = useState('')
  const [query, setQuery] = useState('')
  const [msg, setMsg] = useState('')
  const set = (key: keyof typeof form, value: string) =>
    setForm(current => ({ ...current, [key]: value }))

  const load = useCallback(async () => {
    if (!supabase) return
    const { data, error } = await supabase.from('migration_guides')
      .select('id,country_code,title,slug,summary,content,category,official_source_url,last_verified_at,status,created_at')
      .order('created_at', { ascending: false })
    if (error) { setMsg('Não foi possível carregar os guias.'); return }
    setGuides((data ?? []) as Guide[])
  }, [])

  useEffect(() => { void load() }, [load])

  async function save(event: FormEvent) {
    event.preventDefault()
    if (!supabase) return
    const payload = {
      title: form.title.trim(),
      country_code: form.country_code,
      summary: form.summary.trim() || null,
      content: form.content,
      official_source_url: form.official_source_url.trim() || null,
      category: form.category.trim() || null,
      status: form.status,
      last_verified_at: form.status === 'published' ? new Date().toISOString() : null,
      updated_at: new Date().toISOString()
    }
    const result = editingId
      ? await supabase.from('migration_guides').update(payload).eq('id', editingId)
      : await supabase.from('migration_guides').insert({
          ...payload,
          slug: `${slugify(form.title)}-${Date.now().toString(36).slice(-4)}`,
          created_by: userId
        })
    if (result.error) { setMsg('Não foi possível guardar o guia.'); return }
    setMsg(editingId ? 'Guia atualizado.' : 'Guia guardado.')
    setForm(emptyForm); setEditingId('')
    await load()
  }

  function edit(guide: Guide) {
    setEditingId(guide.id)
    setForm({
      title: guide.title,
      country_code: guide.country_code,
      summary: guide.summary ?? '',
      content: guide.content ?? '',
      official_source_url: guide.official_source_url ?? '',
      category: guide.category ?? '',
      status: guide.status ?? 'draft'
    })
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  async function setStatus(guide: Guide, status: NonNullable<Guide['status']>) {
    if (!supabase) return
    const { error } = await supabase.from('migration_guides').update({
      status,
      updated_at: new Date().toISOString(),
      last_verified_at: status === 'published' ? new Date().toISOString() : guide.last_verified_at
    }).eq('id', guide.id)
    if (error) { setMsg('Não foi possível atualizar o guia.'); return }
    await load()
  }

  async function remove(guide: Guide) {
    if (!supabase) return
    if (!window.confirm(`Excluir definitivamente o guia “${guide.title}”?`)) return
    const { error } = await supabase.from('migration_guides').delete().eq('id', guide.id)
    if (error) { setMsg('Não foi possível excluir o guia.'); return }
    setMsg('Guia excluído.')
    await load()
  }

  const q = query.trim().toLowerCase()
  const shown = guides.filter(guide =>
    !q || [guide.title, guide.summary, guide.category, guide.country_code]
      .some(value => value?.toLowerCase().includes(q))
  )

  return (
    <div>
      <p className="muted">Adiciona, edita, publica, arquiva ou exclui os guias apresentados no site.</p>
      <h3 className="sub-h">{editingId ? 'Editar guia' : 'Adicionar guia'}</h3>
      <form className="form-grid" onSubmit={save}>
        <label className="span2">Título<input required maxLength={160} value={form.title} onChange={e => set('title', e.target.value)} /></label>
        <label>País<select value={form.country_code} onChange={e => set('country_code', e.target.value)}><option value="PT">Portugal</option><option value="ES">Espanha</option><option value="BR">Brasil</option></select></label>
        <label>Categoria<input maxLength={60} value={form.category} onChange={e => set('category', e.target.value)} placeholder="Vistos, trabalho…" /></label>
        <label className="span2">Resumo<input maxLength={300} value={form.summary} onChange={e => set('summary', e.target.value)} /></label>
        <label className="span2">Conteúdo (usa “## Título”, “- item” e parágrafos)<textarea required rows={8} value={form.content} onChange={e => set('content', e.target.value)} /></label>
        <label>Fonte oficial (URL)<input type="url" value={form.official_source_url} onChange={e => set('official_source_url', e.target.value)} placeholder="https://" /></label>
        <label>Estado<select value={form.status} onChange={e => set('status', e.target.value)}>
          <option value="draft">Rascunho</option><option value="published">Publicado</option><option value="archived">Arquivado</option>
        </select></label>
        <div className="span2 row">
          <button className="button button-small">{editingId ? 'Guardar alterações' : 'Adicionar guia'}</button>
          {editingId && <button type="button" className="button button-small button-outline" onClick={() => { setEditingId(''); setForm(emptyForm) }}>Cancelar edição</button>}
        </div>
      </form>
      {msg && <div className="notice">{msg}</div>}
      <label className="search-box">
        <input value={query} onChange={e => setQuery(e.target.value)} placeholder="Pesquisar guias" aria-label="Pesquisar guias" />
      </label>
      <div className="list">
        {shown.length === 0 ? <div className="empty-state">Nenhum guia encontrado.</div> : shown.map(guide => (
          <article className="review-card" key={guide.id}>
            <div className="review-body">
              <b>{guide.title}</b>
              <small>{countryNames[guide.country_code] ?? guide.country_code} · {guide.status === 'published' ? 'Publicado' : guide.status === 'archived' ? 'Arquivado' : 'Rascunho'}{guide.category ? ` · ${guide.category}` : ''}</small>
              {guide.summary && <p>{guide.summary}</p>}
            </div>
            <div className="review-actions">
              {guide.status !== 'published' && <button className="approve" onClick={() => void setStatus(guide, 'published')}>Publicar</button>}
              {guide.status === 'published' && <button className="reject" onClick={() => void setStatus(guide, 'draft')}>Despublicar</button>}
              {guide.status !== 'archived' && <button className="reject" onClick={() => void setStatus(guide, 'archived')}>Arquivar</button>}
              <button className="approve" onClick={() => edit(guide)}>Editar</button>
              <button className="reject" onClick={() => void remove(guide)}>Excluir</button>
            </div>
          </article>
        ))}
      </div>
    </div>
  )
}
