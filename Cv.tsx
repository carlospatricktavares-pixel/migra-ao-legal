import { useEffect, useRef, useState, type ChangeEvent } from 'react'
import { Download, Plus, RotateCcw, Trash2 } from 'lucide-react'
import { PageHead } from '../components/Layout'

type Lang = 'pt' | 'es' | 'en'
interface Exp { id: string; start: string; end: string; current: boolean; role: string; org: string; place: string; desc: string }
interface Edu { id: string; start: string; end: string; title: string; org: string; place: string; desc: string }
interface Tongue { id: string; name: string; listening: string; reading: string; interaction: string; production: string; writing: string }
interface CvData {
  name: string; title: string; email: string; phone: string; address: string; nationality: string; birth: string; website: string
  photo: string; summary: string; exp: Exp[]; edu: Edu[]; mother: string; langs: Tongue[]; digital: string; other: string; license: string
}

const STORE = 'migracao-legal-cv'
const uid = () => Math.random().toString(36).slice(2, 10)
const levels = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2']

const L: Record<Lang, Record<string, string>> = {
  pt: { summary: 'Perfil profissional', exp: 'Experiência profissional', edu: 'Educação e formação', lang: 'Competências linguísticas', mother: 'Língua materna', other: 'Outras línguas', listening: 'Compreensão oral', reading: 'Leitura', interaction: 'Interação oral', production: 'Produção oral', writing: 'Escrita', digital: 'Competências digitais', otherSkills: 'Outras competências', license: 'Carta de condução', present: 'Atual', nationality: 'Nacionalidade', birth: 'Data de nascimento', levels: 'Níveis: A1/A2 utilizador básico · B1/B2 utilizador independente · C1/C2 utilizador proficiente (QECR)' },
  es: { summary: 'Perfil profesional', exp: 'Experiencia profesional', edu: 'Educación y formación', lang: 'Competencias lingüísticas', mother: 'Lengua materna', other: 'Otros idiomas', listening: 'Comprensión auditiva', reading: 'Lectura', interaction: 'Interacción oral', production: 'Expresión oral', writing: 'Escritura', digital: 'Competencias digitales', otherSkills: 'Otras competencias', license: 'Permiso de conducir', present: 'Actual', nationality: 'Nacionalidad', birth: 'Fecha de nacimiento', levels: 'Niveles: A1/A2 usuario básico · B1/B2 usuario independiente · C1/C2 usuario competente (MCER)' },
  en: { summary: 'Professional profile', exp: 'Work experience', edu: 'Education and training', lang: 'Language skills', mother: 'Mother tongue', other: 'Other languages', listening: 'Listening', reading: 'Reading', interaction: 'Spoken interaction', production: 'Spoken production', writing: 'Writing', digital: 'Digital skills', otherSkills: 'Other skills', license: 'Driving licence', present: 'Present', nationality: 'Nationality', birth: 'Date of birth', levels: 'Levels: A1/A2 basic user · B1/B2 independent user · C1/C2 proficient user (CEFR)' }
}

const empty: CvData = {
  name: '', title: '', email: '', phone: '', address: '', nationality: '', birth: '', website: '', photo: '', summary: '',
  exp: [], edu: [], mother: 'Português', langs: [], digital: '', other: '', license: ''
}

function load(): { data: CvData; lang: Lang } {
  try {
    const raw = localStorage.getItem(STORE)
    if (raw) { const p = JSON.parse(raw); return { data: { ...empty, ...p.data }, lang: p.lang ?? 'pt' } }
  } catch { /* sem armazenamento disponível */ }
  return { data: empty, lang: 'pt' }
}

function resizePhoto(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onerror = () => reject(new Error('Falha ao ler a imagem'))
    reader.onload = () => {
      const img = new Image()
      img.onerror = () => reject(new Error('Imagem inválida'))
      img.onload = () => {
        const size = 320
        const scale = Math.max(size / img.width, size / img.height)
        const canvas = document.createElement('canvas')
        canvas.width = size; canvas.height = size
        const ctx = canvas.getContext('2d')!
        const w = img.width * scale, h = img.height * scale
        ctx.drawImage(img, (size - w) / 2, (size - h) / 2, w, h)
        resolve(canvas.toDataURL('image/jpeg', 0.85))
      }
      img.src = reader.result as string
    }
    reader.readAsDataURL(file)
  })
}

const period = (s: string, e: string, cur: boolean, t: Record<string, string>) => [s, cur ? t.present : e].filter(Boolean).join(' – ')

export default function CvPage() {
  const initial = useRef(load()).current
  const [data, setData] = useState<CvData>(initial.data)
  const [lang, setLang] = useState<Lang>(initial.lang)
  const [mobileView, setMobileView] = useState<'edit' | 'preview'>('edit')
  const t = L[lang]
  const set = <K extends keyof CvData>(k: K, v: CvData[K]) => setData(d => ({ ...d, [k]: v }))

  useEffect(() => {
    try { localStorage.setItem(STORE, JSON.stringify({ data, lang })) } catch { /* ignorar */ }
  }, [data, lang])

  function patch<T extends { id: string }>(key: 'exp' | 'edu' | 'langs', id: string, p: Partial<T>) {
    setData(d => ({ ...d, [key]: (d[key] as unknown as T[]).map(x => x.id === id ? { ...x, ...p } : x) }) as CvData)
  }
  function remove(key: 'exp' | 'edu' | 'langs', id: string) {
    setData(d => ({ ...d, [key]: (d[key] as unknown as { id: string }[]).filter(x => x.id !== id) }) as CvData)
  }
  async function onPhoto(e: ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0]
    if (!f) return
    try { set('photo', await resizePhoto(f)) } catch { alert('Não foi possível carregar a foto.') }
    e.target.value = ''
  }
  function reset() {
    if (window.confirm('Apagar todos os dados do currículo neste dispositivo?')) setData(empty)
  }

  const contact = [data.address, data.phone, data.email, data.website].filter(Boolean)
  const personal = [
    data.nationality && `${t.nationality}: ${data.nationality}`,
    data.birth && `${t.birth}: ${data.birth}`,
    data.license && `${t.license}: ${data.license}`
  ].filter(Boolean)
  const hasLangs = data.mother || data.langs.length > 0

  return (
    <main className="page cv-page">
      <div className="no-print">
        <PageHead eyebrow="CURRÍCULO" title={<>Currículo em formato <em>Europass.</em></>}>
          <p>Preenche os dados, vê o resultado ao lado e clica em “Gerar PDF”. Os teus dados ficam apenas neste navegador; não são enviados para nenhum servidor.</p>
        </PageHead>
      </div>
      <div className="cv-toolbar no-print">
        <div className="chips" style={{ margin: 0 }}>
          {(['pt', 'es', 'en'] as Lang[]).map(l => <button key={l} className={lang === l ? 'chip active' : 'chip'} onClick={() => setLang(l)}>{l === 'pt' ? 'Português' : l === 'es' ? 'Español' : 'English'}</button>)}
        </div>
        <div className="row" style={{ margin: 0 }}>
          <button className="button button-outline button-small" onClick={reset}><RotateCcw size={14} /> Limpar</button>
          <button className="button button-small" onClick={() => window.print()}><Download size={15} /> Gerar PDF</button>
        </div>
      </div>
      <p className="fineprint no-print" style={{ marginTop: 8 }}>Na janela de impressão, escolhe “Guardar como PDF” como destino (no iPhone: toca em partilhar e depois em “Guardar em Ficheiros”). O idioma acima altera os títulos das secções do currículo.</p>

      <div className="cv-switch no-print">
        <button className={mobileView === 'edit' ? 'chip active' : 'chip'} onClick={() => setMobileView('edit')}>Preencher</button>
        <button className={mobileView === 'preview' ? 'chip active' : 'chip'} onClick={() => setMobileView('preview')}>Ver currículo</button>
      </div>

      <div className="cv-layout">
        <div className={mobileView === 'edit' ? 'cv-form no-print' : 'cv-form no-print hide-m'}>
          <section className="panel">
            <div className="panel-head"><h2>Dados pessoais</h2></div>
            <div className="form-grid">
              <label className="span2">Nome completo<input value={data.name} maxLength={100} onChange={e => set('name', e.target.value)} /></label>
              <label className="span2">Profissão / objetivo<input value={data.title} maxLength={100} onChange={e => set('title', e.target.value)} placeholder="Ex.: Técnico de manutenção" /></label>
              <label>Email<input type="email" value={data.email} onChange={e => set('email', e.target.value)} /></label>
              <label>Telefone<input value={data.phone} onChange={e => set('phone', e.target.value)} placeholder="+55 …" /></label>
              <label className="span2">Morada (cidade, país)<input value={data.address} onChange={e => set('address', e.target.value)} /></label>
              <label>Nacionalidade<input value={data.nationality} onChange={e => set('nationality', e.target.value)} /></label>
              <label>Data de nascimento<input value={data.birth} onChange={e => set('birth', e.target.value)} placeholder="dd/mm/aaaa" /></label>
              <label>Website / LinkedIn<input value={data.website} onChange={e => set('website', e.target.value)} /></label>
              <label>Carta de condução<input value={data.license} onChange={e => set('license', e.target.value)} placeholder="Ex.: B" /></label>
              <label className="span2">Fotografia (opcional)
                <input type="file" accept="image/*" onChange={onPhoto} />
              </label>
              {data.photo && <div className="span2"><button className="linklike" onClick={() => set('photo', '')}>Remover foto</button></div>}
              <label className="span2">Perfil profissional (2–4 linhas)<textarea rows={4} maxLength={800} value={data.summary} onChange={e => set('summary', e.target.value)} /></label>
            </div>
          </section>

          <section className="panel">
            <div className="panel-head"><h2>Experiência profissional</h2>
              <button className="button button-small button-outline" onClick={() => set('exp', [...data.exp, { id: uid(), start: '', end: '', current: false, role: '', org: '', place: '', desc: '' }])}><Plus size={14} /> Adicionar</button></div>
            {data.exp.length === 0 && <p className="muted">Ainda sem experiências. Clica em “Adicionar”.</p>}
            {data.exp.map(x => (
              <div className="cv-item" key={x.id}>
                <div className="form-grid">
                  <label>Início<input value={x.start} onChange={e => patch<Exp>('exp', x.id, { start: e.target.value })} placeholder="mm/aaaa" /></label>
                  <label>Fim<input value={x.end} disabled={x.current} onChange={e => patch<Exp>('exp', x.id, { end: e.target.value })} placeholder="mm/aaaa" /></label>
                  <label className="check span2"><input type="checkbox" checked={x.current} onChange={e => patch<Exp>('exp', x.id, { current: e.target.checked })} /> Trabalho aqui atualmente</label>
                  <label>Cargo<input value={x.role} onChange={e => patch<Exp>('exp', x.id, { role: e.target.value })} /></label>
                  <label>Empresa<input value={x.org} onChange={e => patch<Exp>('exp', x.id, { org: e.target.value })} /></label>
                  <label className="span2">Cidade, país<input value={x.place} onChange={e => patch<Exp>('exp', x.id, { place: e.target.value })} /></label>
                  <label className="span2">Atividades (uma por linha)<textarea rows={3} value={x.desc} onChange={e => patch<Exp>('exp', x.id, { desc: e.target.value })} /></label>
                </div>
                <button className="linklike danger" onClick={() => remove('exp', x.id)}><Trash2 size={13} /> Remover</button>
              </div>
            ))}
          </section>

          <section className="panel">
            <div className="panel-head"><h2>Educação e formação</h2>
              <button className="button button-small button-outline" onClick={() => set('edu', [...data.edu, { id: uid(), start: '', end: '', title: '', org: '', place: '', desc: '' }])}><Plus size={14} /> Adicionar</button></div>
            {data.edu.length === 0 && <p className="muted">Ainda sem formações. Clica em “Adicionar”.</p>}
            {data.edu.map(x => (
              <div className="cv-item" key={x.id}>
                <div className="form-grid">
                  <label>Início<input value={x.start} onChange={e => patch<Edu>('edu', x.id, { start: e.target.value })} placeholder="mm/aaaa" /></label>
                  <label>Fim<input value={x.end} onChange={e => patch<Edu>('edu', x.id, { end: e.target.value })} placeholder="mm/aaaa" /></label>
                  <label className="span2">Curso / qualificação<input value={x.title} onChange={e => patch<Edu>('edu', x.id, { title: e.target.value })} /></label>
                  <label>Instituição<input value={x.org} onChange={e => patch<Edu>('edu', x.id, { org: e.target.value })} /></label>
                  <label>Cidade, país<input value={x.place} onChange={e => patch<Edu>('edu', x.id, { place: e.target.value })} /></label>
                  <label className="span2">Notas (opcional)<textarea rows={2} value={x.desc} onChange={e => patch<Edu>('edu', x.id, { desc: e.target.value })} /></label>
                </div>
                <button className="linklike danger" onClick={() => remove('edu', x.id)}><Trash2 size={13} /> Remover</button>
              </div>
            ))}
          </section>

          <section className="panel">
            <div className="panel-head"><h2>Línguas e competências</h2>
              <button className="button button-small button-outline" onClick={() => set('langs', [...data.langs, { id: uid(), name: '', listening: 'B1', reading: 'B1', interaction: 'B1', production: 'B1', writing: 'B1' }])}><Plus size={14} /> Língua</button></div>
            <label>Língua materna<input value={data.mother} onChange={e => set('mother', e.target.value)} /></label>
            {data.langs.map(x => (
              <div className="cv-item" key={x.id}>
                <label>Língua<input value={x.name} onChange={e => patch<Tongue>('langs', x.id, { name: e.target.value })} placeholder="Espanhol, Inglês…" /></label>
                <div className="lang-grid">
                  {(['listening', 'reading', 'interaction', 'production', 'writing'] as const).map(k => (
                    <label key={k}>{t[k]}
                      <select value={x[k]} onChange={e => patch<Tongue>('langs', x.id, { [k]: e.target.value } as Partial<Tongue>)}>{levels.map(v => <option key={v}>{v}</option>)}</select>
                    </label>
                  ))}
                </div>
                <button className="linklike danger" onClick={() => remove('langs', x.id)}><Trash2 size={13} /> Remover</button>
              </div>
            ))}
            <div className="form-grid" style={{ marginTop: 14 }}>
              <label className="span2">Competências digitais<textarea rows={2} value={data.digital} onChange={e => set('digital', e.target.value)} placeholder="Ex.: Microsoft Office, Excel, redes sociais…" /></label>
              <label className="span2">Outras competências<textarea rows={2} value={data.other} onChange={e => set('other', e.target.value)} placeholder="Ex.: trabalho em equipa, atendimento ao cliente…" /></label>
            </div>
          </section>
        </div>

        <div className={mobileView === 'preview' ? 'cv-preview' : 'cv-preview hide-m'}>
          <article className="cv-sheet" aria-label="Pré-visualização do currículo">
            <header className="cv-head">
              {data.photo && <img src={data.photo} alt="" className="cv-photo" />}
              <div>
                <h1>{data.name || 'O teu nome'}</h1>
                {data.title && <div className="cv-title">{data.title}</div>}
                {contact.length > 0 && <p className="cv-contact">{contact.join('  ·  ')}</p>}
                {personal.length > 0 && <p className="cv-contact">{personal.join('  ·  ')}</p>}
              </div>
            </header>

            {data.summary && <section className="cv-sec"><h2>{t.summary}</h2><div><p>{data.summary}</p></div></section>}

            {data.exp.length > 0 && <section className="cv-sec"><h2>{t.exp}</h2><div>
              {data.exp.map(x => (
                <div className="cv-row" key={x.id}>
                  <div className="cv-when">{period(x.start, x.end, x.current, t)}</div>
                  <div><b>{x.role}</b>{(x.org || x.place) && <div className="cv-org">{[x.org, x.place].filter(Boolean).join(', ')}</div>}
                    {x.desc.trim() && <ul>{x.desc.split('\n').filter(l => l.trim()).map((l, i) => <li key={i}>{l.trim()}</li>)}</ul>}</div>
                </div>
              ))}</div></section>}

            {data.edu.length > 0 && <section className="cv-sec"><h2>{t.edu}</h2><div>
              {data.edu.map(x => (
                <div className="cv-row" key={x.id}>
                  <div className="cv-when">{period(x.start, x.end, false, t)}</div>
                  <div><b>{x.title}</b>{(x.org || x.place) && <div className="cv-org">{[x.org, x.place].filter(Boolean).join(', ')}</div>}
                    {x.desc.trim() && <p>{x.desc}</p>}</div>
                </div>
              ))}</div></section>}

            {hasLangs && <section className="cv-sec"><h2>{t.lang}</h2><div>
              {data.mother && <p><b>{t.mother}:</b> {data.mother}</p>}
              {data.langs.filter(x => x.name).length > 0 && <>
                <p><b>{t.other}</b></p>
                <table className="cv-table"><thead><tr><th></th><th>{t.listening}</th><th>{t.reading}</th><th>{t.interaction}</th><th>{t.production}</th><th>{t.writing}</th></tr></thead>
                  <tbody>{data.langs.filter(x => x.name).map(x => <tr key={x.id}><td>{x.name}</td><td>{x.listening}</td><td>{x.reading}</td><td>{x.interaction}</td><td>{x.production}</td><td>{x.writing}</td></tr>)}</tbody></table>
                <p className="cv-note">{t.levels}</p>
              </>}</div></section>}

            {data.digital && <section className="cv-sec"><h2>{t.digital}</h2><div><p>{data.digital}</p></div></section>}
            {data.other && <section className="cv-sec"><h2>{t.otherSkills}</h2><div><p>{data.other}</p></div></section>}
          </article>
        </div>
      </div>
    </main>
  )
}
