import { Link } from 'react-router-dom'
import LogoPlane from '../components/LogoPlane'
import { DocumentaryPlayer } from '../components/Documentary'
import { FileText, ArrowRight, BriefcaseBusiness, CarFront, Compass, House, ShieldCheck, ShoppingBag, Sparkles, Users, Scale, Plane } from 'lucide-react'

function PortugalFlag() {
  return (
    <svg className="flag-icon" viewBox="0 0 60 40" role="img" aria-label="Bandeira de Portugal">
      <rect width="24" height="40" fill="#046a38" />
      <rect x="24" width="36" height="40" fill="#da291c" />
      <circle cx="24" cy="20" r="8" fill="#ffe900" />
      <path d="M20 14h8v7c0 4-1.8 6-4 7-2.2-1-4-3-4-7z" fill="#da291c" stroke="#fff" strokeWidth="1.4" />
      <circle cx="24" cy="20" r="2.2" fill="#fff" />
    </svg>
  )
}

function SpainFlag() {
  return (
    <svg className="flag-icon" viewBox="0 0 60 40" role="img" aria-label="Bandeira de Espanha">
      <rect width="60" height="40" fill="#aa151b" />
      <rect y="10" width="60" height="20" fill="#f1bf00" />
      <path d="M17 14h8v8c0 4-1.8 6-4 7-2.2-1-4-3-4-7z" fill="#aa151b" stroke="#fff" strokeWidth="1.2" />
      <path d="M19 17h4M19 20h4" stroke="#f1bf00" strokeWidth="1.4" />
    </svg>
  )
}

function EuropeFlag() {
  const stars = Array.from({ length: 12 }, (_, i) => {
    const angle = (i * Math.PI) / 6 - Math.PI / 2
    return [30 + Math.cos(angle) * 11, 20 + Math.sin(angle) * 11]
  })
  return (
    <svg className="flag-icon" viewBox="0 0 60 40" role="img" aria-label="Bandeira da Europa">
      <rect width="60" height="40" fill="#039" />
      {stars.map(([x, y], i) => (
        <polygon
          key={i}
          points="0,-2.4 0.7,-0.8 2.3,-0.7 1.1,0.3 1.4,2 0,1.1 -1.4,2 -1.1,0.3 -2.3,-0.7 -0.7,-0.8"
          transform={`translate(${x} ${y})`}
          fill="#ffcc00"
        />
      ))}
    </svg>
  )
}

const services = [
  { icon: Scale, title: 'Advogados parceiros', desc: 'Encontra profissionais aprovados pela equipa e pede uma consulta.', to: '/parceiros?tipo=lawyer', tag: 'DISPONÍVEL' },
  { icon: House, title: 'Relocation', desc: 'Apoio na instalação, alojamento e chegada ao destino.', to: '/parceiros?tipo=relocation', tag: 'DISPONÍVEL' },
  { icon: Plane, title: 'Agências de passagens', desc: 'Encontra agências aprovadas e trata da tua viagem pelo chat interno.', to: '/parceiros?tipo=travel_agency', tag: 'DISPONÍVEL' },
  { icon: ShoppingBag, title: 'Comerciais e vendedores', desc: 'Planos de internet, telemóvel, televisão e outros produtos ou serviços.', to: '/parceiros?tipo=commercial', tag: 'DISPONÍVEL' },
  { icon: CarFront, title: 'Stands de carros', desc: 'Encontra stands aprovados e abre o link público do stand.', to: '/parceiros?tipo=car_dealer', tag: 'DISPONÍVEL' },
  { icon: Users, title: 'Influencers', desc: 'Experiências e comunidades de quem já migrou.', to: '/parceiros?tipo=influencer', tag: 'DISPONÍVEL' },
  { icon: BriefcaseBusiness, title: 'Empregos', desc: 'Descobre vagas e candidata-te diretamente às empresas.', to: '/empregos', tag: 'DISPONÍVEL' },
  { icon: Compass, title: 'Guias e lista de tarefas', desc: 'Guias com fontes oficiais e a tua lista pessoal de passos.', to: '/guias', tag: 'DISPONÍVEL' },
  { icon: FileText, title: 'Currículo Europass', desc: 'Preenche os teus dados e gera o currículo em PDF com um clique.', to: '/curriculo', tag: 'DISPONÍVEL' },
  { icon: Sparkles, title: 'Doutor Legal', desc: 'IA que explica NISS, NIF, morada, segunda via e outros passos em linguagem simples, com áudio e acessibilidade.', to: '/doutor-legal', tag: 'DISPONÍVEL' }
]

const steps = [
  ['01', 'Conta-nos os teus planos', 'Cria a conta e escolhe o destino.'],
  ['02', 'Organiza a tua jornada', 'Gera a tua lista de tarefas e consulta os guias.'],
  ['03', 'Encontra apoio especializado', 'Pesquisa advogados, relocation e comunidades.'],
  ['04', 'Candidata-te a oportunidades', 'Vê vagas publicadas por empresas e recrutadores.']
]

export default function Home() {
  return (
    <>
      <section className="hero">
        <div className="hero-copy">
          <div className="eyebrow"><span className="pulse" /> A TUA JORNADA COMEÇA AQUI</div>
          <h1>A tua nova vida<br /><em>começa aqui.</em></h1>
          <p className="hero-lead">Informação, profissionais de confiança, oportunidades e apoio para planeares a tua mudança do Brasil para Portugal, Espanha e outros destinos.</p>
          <div className="hero-actions">
            <Link to="/registar" className="button">Começar a minha jornada <ArrowRight size={18} /></Link>
            <Link className="button button-outline" to="/guias">Ver guias por destino</Link>
          </div>
          <div className="hero-trust"><ShieldCheck size={17} /> Parceiros sujeitos a aprovação · Fontes oficiais nos guias</div>
        </div>
        <div className="hero-visual">
          <LogoPlane />
        </div>
      </section>

      <section className="section documentary-section" id="documentario">
        <DocumentaryPlayer />
        <p className="documentary-cta">
          <Link to="/simulador" className="button">Descobrir a minha via no simulador <ArrowRight size={17} /></Link>
          <Link to="/registar" className="button button-outline">Criar a minha conta</Link>
        </p>
      </section>

      <section className="section documentary-section documentary-section-spain" id="documentario-espanha">
        <div className="documentary">
          <span className="eyebrow">DESTINO ESPANHA</span>
          <h2>Também há documentário para a Espanha</h2>
          <p>
            Antes de criar a sua conta e pensar em migrar para a Espanha, assista ao documentário:
            passaporte pela conta gov.br de cada pessoa, vias legais reais de trabalho, teletrabalho,
            estudos e família, meios económicos, documentos e os primeiros passos à chegada —
            primeiro o visto, depois a viagem.
          </p>
          <Link to="/documentario-espanha" className="documentary-spain-card" aria-label="Assistir ao documentário da Espanha">
            <img src="/documentario-espanha-poster.jpg" alt="Documentário do Brasil para a Espanha" loading="lazy" />
            <span>▶ Assistir ao documentário da Espanha</span>
          </Link>
          <p className="documentary-cta">
            <Link to="/documentario-espanha" className="button">Destino Espanha <ArrowRight size={17} /></Link>
            <Link to="/guias?pais=ES" className="button button-outline">Guias da Espanha</Link>
          </p>
        </div>
      </section>

      <section className="section" id="destinos">
        <div className="section-heading">
          <span className="eyebrow">DESTINOS</span>
          <h2>O próximo capítulo<br />da tua vida começa <em>com informação.</em></h2>
          <p>Explora os destinos iniciais e prepara cada etapa com orientação organizada.</p>
        </div>
        <div className="destination-grid">
          <article className="destination-card portugal"><span className="country-flag"><PortugalFlag /></span><div><small>DESTINO</small><h3>Portugal</h3><p>Vistos, trabalho, estudo, família e instalação.</p><Link to="/guias?pais=PT">Ver guias <ArrowRight size={16} /></Link></div></article>
          <article className="destination-card spain"><span className="country-flag"><SpainFlag /></span><div><small>DESTINO</small><h3>Espanha</h3><p>Residência, trabalho, estudo e oportunidades.</p><Link to="/guias?pais=ES">Ver guias <ArrowRight size={16} /></Link></div></article>
          <article className="destination-card more"><span className="country-flag"><EuropeFlag /></span><div><small>EXPANSÃO INTERNACIONAL</small><h3>Outros países</h3><p>Uma estrutura preparada para novos destinos.</p><Link to="/registar">Criar conta <ArrowRight size={16} /></Link></div></article>
        </div>
      </section>

      <section className="section section-soft" id="servicos">
        <div className="section-heading centered"><span className="eyebrow">TUDO NUM SÓ LUGAR</span><h2>O apoio de que precisas,<br /><em>em cada etapa.</em></h2></div>
        <div className="service-grid">
          {services.map(s => (
            <Link to={s.to} className="service-card" key={s.title}>
              <div className="service-icon"><s.icon /></div>
              <h3>{s.title}</h3><p>{s.desc}</p>
              <span className={s.tag === 'EM BREVE' ? 'coming' : 'coming live'}>{s.tag}</span>
            </Link>
          ))}
        </div>
      </section>

      <section className="section process" id="como-funciona">
        <div className="section-heading"><span className="eyebrow">COMO FUNCIONA</span><h2>Um caminho mais claro<br /><em>para seguir em frente.</em></h2></div>
        <div className="steps">{steps.map(x => <div className="step" key={x[0]}><b>{x[0]}</b><div><h3>{x[1]}</h3><p>{x[2]}</p></div></div>)}</div>
      </section>

      <section className="partner-band" id="parceiros">
        <div>
          <span className="eyebrow">REDE DE PARCEIROS</span>
          <h2>Fazes parte de quem<br /><em>ajuda a transformar vidas?</em></h2>
          <p>Junta-te à rede MIGRAÇÃO LEGAL. Todas as candidaturas são analisadas antes da publicação. Mensalidade de 20 € por mês no setor de pagamento, só após aprovação. Cancela quando quiseres.</p>
          <Link className="button button-light" to="/parceiros/pagamento">Quero ser parceiro <ArrowRight size={17} /></Link>
        </div>
        <div className="partner-stats">
          <div><Scale /><b>Advogados</b><small>Especialistas em imigração</small></div>
          <div><House /><b>Relocation</b><small>Serviços no destino</small></div>
          <div><Users /><b>Influencers</b><small>Comunidades e conteúdos</small></div>
          <div><BriefcaseBusiness /><b>Empresas</b><small>Emprego e recrutamento</small></div>
        </div>
      </section>

      <section className="cta">
        <div className="cta-icon"><Plane size={27} /></div>
        <span className="eyebrow">MIGRAÇÃO LEGAL</span>
        <h2>Planeia hoje<br />a vida que queres <em>construir amanhã.</em></h2>
        <Link to="/registar" className="button">Criar a minha conta <ArrowRight size={17} /></Link>
      </section>
    </>
  )
}
