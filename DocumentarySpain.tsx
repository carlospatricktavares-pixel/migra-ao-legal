import { Link } from 'react-router-dom'
import { ArrowRight, ExternalLink } from 'lucide-react'
import { PageHead } from '../components/Layout'
import { INFO_REVIEWED_AT, SPAIN_OFFICIAL_SOURCES, SPAIN_INFO_DISCLAIMER } from '../lib/legal'

export default function DocumentarySpainPage() {
  return (
    <main className="page">
      <PageHead eyebrow="DESTINO ESPANHA" title={<>Do Brasil para a Espanha, <em>da forma mais legal.</em></>}>
        <p>
          Antes de criar a sua conta e pensar em migrar para a Espanha, assista a este documentário.
          Em poucos minutos, ele explica o passaporte brasileiro pela conta gov.br de cada pessoa,
          por que entrar como turista não é um plano de residência, quais são as vias legais reais
          (trabalho, teletrabalho, estudos, residência não lucrativa, família e outras), os meios
          económicos e documentos típicos, e os primeiros passos à chegada: empadronamiento, NIE e TIE.
        </p>
        <p className="fineprint">Informação revista em {INFO_REVIEWED_AT}. {SPAIN_INFO_DISCLAIMER}</p>
      </PageHead>

      <section className="documentary" aria-labelledby="documentario-espanha-titulo">
        <h2 id="documentario-espanha-titulo">Documentário: migrar para a Espanha sem atalhos</h2>
        <video
          className="documentary-video"
          controls
          preload="metadata"
          poster="/documentario-espanha-poster.jpg"
          playsInline
        >
          <source src="/documentario-espanha.mp4" type="video/mp4" />
          O seu navegador não suporta vídeo HTML5. Pode descarregar o documentário em{' '}
          <a href="/documentario-espanha.mp4">documentario-espanha.mp4</a>.
        </video>
        <p className="fineprint">
          Player local, sem autoplay e sem rastreadores externos. A regra de ouro continua a mesma:
          primeiro o visto ou a autorização certa, depois a viagem.
        </p>
        <p className="documentary-cta">
          <Link to="/registar" className="button">Criar a minha conta <ArrowRight size={17} /></Link>
          <Link to="/guias?pais=ES" className="button button-outline">Ver guias da Espanha</Link>
        </p>
      </section>

      <section className="documentary" aria-labelledby="fontes-espanha-titulo">
        <h2 id="fontes-espanha-titulo">Fontes oficiais</h2>
        <p>
          Os factos do documentário foram conferidos em fontes oficiais espanholas e brasileiras
          em dezembro de 2026. Confirme sempre a sua situação concreta no consulado espanhol
          competente no Brasil e no Portal de Inmigración antes de decidir.
        </p>
        <ul className="official-sources">
          {SPAIN_OFFICIAL_SOURCES.map(source => (
            <li key={source.url}>
              <a href={source.url} target="_blank" rel="noopener noreferrer">
                {source.label} <ExternalLink size={13} />
              </a>
            </li>
          ))}
        </ul>
      </section>
    </main>
  )
}
