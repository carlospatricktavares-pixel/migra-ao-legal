import { useEffect, useState, type CSSProperties } from 'react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import { ArrowLeft, ArrowRight, Building2, ExternalLink } from 'lucide-react'
import { ConfigNotice, PageHead } from '../components/Layout'
import RichText from '../components/RichText'
import { supabase } from '../lib/supabase'
import { countryFlags, countryNames, type Guide } from '../lib/types'
import { safeExternalUrl } from '../lib/partners'
import { INFO_DISCLAIMER, INFO_REVIEWED_AT } from '../lib/legal'

type PublicBody = {
  name: string
  description: string
  url: string
  logo: string
  logoSub: string
  primary: string
  secondary: string
  background: string
}

const publicBodies: Record<string, PublicBody[]> = {
  PT: [
    {
      name: 'AIMA — Formulário de contacto',
      description: 'Agência para a Integração, Migrações e Asilo: contacto e pedidos de agendamento.',
      url: 'https://contactenos.aima.gov.pt/contact-form',
      logo: 'AIMA', logoSub: 'Migrações e Asilo', primary: '#003b71', secondary: '#00a6a6', background: '#eaf6f8'
    },
    {
      name: 'Segurança Social',
      description: 'NISS, contribuições, prestações e atendimento nos serviços da Segurança Social.',
      url: 'https://www.gov.pt/guias/atendimento-nos-servicos-da-seguranca-social',
      logo: 'SS', logoSub: 'Segurança Social', primary: '#005ca9', secondary: '#009444', background: '#eaf3fa'
    },
    {
      name: 'IEFP — Emprego e formação',
      description: 'Inscrição no centro de emprego, ofertas de trabalho e formação profissional.',
      url: 'https://www.gov.pt/guias/atendimento-no-instituto-do-emprego-e-formacao-profissional-iefp',
      logo: 'IEFP', logoSub: 'Emprego e Formação', primary: '#003da5', secondary: '#f39200', background: '#eef3fc'
    },
    {
      name: 'Portal das Finanças',
      description: 'Autoridade Tributária: NIF, situação fiscal, declarações e outros serviços.',
      url: 'https://www.portaldasfinancas.gov.pt/pt/menu.action',
      logo: 'AT', logoSub: 'Portal das Finanças', primary: '#003a70', secondary: '#ffb81c', background: '#edf4fa'
    }
  ],
  ES: [
    {
      name: 'Oficina de Asilo y Refugio',
      description: 'Ministerio del Interior: proteção internacional, asilo e refúgio em Espanha.',
      url: 'https://www.interior.gob.es/opencms/es/servicios-al-ciudadano/tramites-y-gestiones/oficina-de-asilo-y-refugio/',
      logo: 'OAR', logoSub: 'Asilo y Refugio', primary: '#aa151b', secondary: '#f1bf00', background: '#fff4e5'
    },
    {
      name: 'Portal de Inmigración',
      description: 'Informação oficial sobre autorizações de residência, trabalho e procedimentos de estrangeiros.',
      url: 'https://extranjeros.inclusion.gob.es',
      logo: 'PI', logoSub: 'Portal de Inmigración', primary: '#005a9c', secondary: '#c8102e', background: '#edf3fa'
    },
    {
      name: 'Seguridad Social',
      description: 'Afiliación, número da Segurança Social, contribuições e prestações.',
      url: 'https://www.seg-social.es/',
      logo: 'SS', logoSub: 'Seguridad Social', primary: '#005baa', secondary: '#00a3a1', background: '#eaf3fb'
    },
    {
      name: 'SEPE — Emprego',
      description: 'Servicio Público de Empleo Estatal: emprego, formação e prestações de desemprego.',
      url: 'https://sepe.es/HomeSepe',
      logo: 'SEPE', logoSub: 'Empleo Estatal', primary: '#0067b9', secondary: '#78be20', background: '#edf6e8'
    }
  ]
}

function PublicBodies({ country }: { country?: string }) {
  const countries = country && publicBodies[country] ? [country] : Object.keys(publicBodies)
  return (
    <section className="public-bodies" aria-labelledby="public-bodies-title">
      <div className="public-bodies-head">
        <span className="eyebrow"><Building2 size={14} /> ÓRGÃOS PÚBLICOS</span>
        <h2 id="public-bodies-title">Contactos e serviços oficiais</h2>
        <p>Usa estes canais oficiais para confirmar requisitos, fazer pedidos e tratar dos teus processos.</p>
      </div>
      {countries.map(code => (
        <div className="public-bodies-country" key={code}>
          <h3>{countryFlags[code] ?? ''} {countryNames[code] ?? code}</h3>
          <div className="public-bodies-grid">
            {publicBodies[code].map(body => (
              <a
                className="public-body-card"
                href={body.url}
                target="_blank"
                rel="noopener noreferrer"
                key={body.url}
                style={{
                  '--body-primary': body.primary,
                  '--body-secondary': body.secondary,
                  '--body-background': body.background
                } as CSSProperties}
              >
                <span className="public-body-logo" aria-hidden="true">
                  <span className="public-body-mark">{body.logo}</span>
                  <span className="public-body-wordmark">{body.logoSub}</span>
                </span>
                <b>{body.name}</b>
                <span>{body.description}</span>
                <small>Abrir site oficial <ExternalLink size={13} /></small>
              </a>
            ))}
          </div>
        </div>
      ))}
    </section>
  )
}

export function GuidesPage() {
  const [params, setParams] = useSearchParams()
  const country = params.get('pais') ?? ''
  const [guides, setGuides] = useState<Guide[]>([])
  const [loading, setLoading] = useState(Boolean(supabase))
  const [error, setError] = useState('')

  useEffect(() => {
    if (!supabase) return
    supabase.from('migration_guides')
      .select('id,country_code,title,slug,summary,category,official_source_url,last_verified_at')
      .eq('status', 'published').order('created_at', { ascending: false })
      .then(({ data, error: err }) => {
        if (err) setError('Não foi possível carregar os guias.')
        setGuides((data ?? []) as Guide[])
        setLoading(false)
      })
  }, [])

  const shown = country ? guides.filter(g => g.country_code === country) : guides
  return (
    <main className="page">
      <PageHead eyebrow="GUIAS" title={<>Guias por destino, <em>com fontes oficiais.</em></>}>
        <p>Orientação geral para organizares os próximos passos. Informação revista em {INFO_REVIEWED_AT}. Confirma sempre as regras atuais na fonte oficial indicada em cada guia.</p>
        <p className="fineprint">{INFO_DISCLAIMER}</p>
      </PageHead>
      <ConfigNotice />
      <div className="chips">
        {[['', 'Todos'], ['PT', '🇵🇹 Portugal'], ['ES', '🇪🇸 Espanha']].map(([code, label]) => (
          <button key={code} className={country === code ? 'chip active' : 'chip'} onClick={() => setParams(code ? { pais: code } : {})}>{label}</button>
        ))}
      </div>
      {(country === 'ES' || country === '') && (
        <div className="notice notice-wide">
          🇪🇸 Destino Espanha: antes de decidir, assista ao{' '}
          <Link to="/documentario-espanha">documentário do Brasil para a Espanha</Link>{' '}
          — vias legais, meios económicos, documentos e primeiros passos, com fontes oficiais.
        </div>
      )}
      {error && <div className="notice notice-wide">{error}</div>}
      {loading ? <p className="muted">A carregar…</p> : shown.length === 0 ? (
        <div className="empty-state">Ainda não existem guias publicados para este destino.</div>
      ) : (
        <div className="card-grid">
          {shown.map(g => (
            <Link to={`/guias/${g.slug}`} className="card" key={g.id}>
              <span className="tag">{countryFlags[g.country_code] ?? ''} {countryNames[g.country_code] ?? g.country_code}</span>
              <h3>{g.title}</h3>
              <p>{g.summary}</p>
              <span className="card-link">Ler guia <ArrowRight size={15} /></span>
            </Link>
          ))}
        </div>
      )}
      <PublicBodies country={country} />
    </main>
  )
}

export function GuideDetail() {
  const { slug } = useParams()
  const [guide, setGuide] = useState<Guide | null>(null)
  const [state, setState] = useState<'loading' | 'ok' | 'missing'>(supabase ? 'loading' : 'missing')

  useEffect(() => {
    if (!supabase || !slug) return
    supabase.from('migration_guides').select('*').eq('slug', slug).eq('status', 'published').maybeSingle()
      .then(({ data }) => {
        setGuide((data as Guide | null) ?? null)
        setState(data ? 'ok' : 'missing')
      })
  }, [slug])

  if (state === 'loading') return <main className="page"><p className="muted">A carregar…</p></main>
  if (state === 'missing' || !guide) return <main className="page"><ConfigNotice /><div className="empty-state">Guia não encontrado.</div><Link className="back-home" to="/guias">← Voltar aos guias</Link></main>
  return (
    <main className="page narrow">
      <Link className="back-home" to="/guias"><ArrowLeft size={14} /> Todos os guias</Link>
      <span className="tag">{countryFlags[guide.country_code] ?? ''} {countryNames[guide.country_code] ?? guide.country_code}</span>
      <h1 className="guide-title">{guide.title}</h1>
      {guide.summary && <p className="lead">{guide.summary}</p>}
      <RichText text={guide.content ?? ''} />
      <PublicBodies country={guide.country_code} />
      {safeExternalUrl(guide.official_source_url)?.startsWith('https://') && (
        <a className="button button-outline" href={safeExternalUrl(guide.official_source_url)!} target="_blank" rel="noopener noreferrer">Abrir fonte oficial <ExternalLink size={15} /></a>
      )}
      <p className="fineprint">
        {guide.last_verified_at ? `Última verificação: ${new Date(guide.last_verified_at).toLocaleDateString('pt-PT')}. ` : `Informação revista em ${INFO_REVIEWED_AT}. `}
        {INFO_DISCLAIMER}
      </p>
    </main>
  )
}
