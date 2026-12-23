import { Link } from 'react-router-dom'
import { INFO_DISCLAIMER, INFO_REVIEWED_AT } from '../lib/legal'

/**
 * Documentário «Do Brasil para Portugal: migrar e regularizar-se da forma
 * mais legal», servido localmente a partir de /public (sem YouTube nem
 * rastreadores externos). Sem autoplay: a pessoa prime o play.
 */
export function DocumentaryPlayer({ compact = false }: { compact?: boolean }) {
  return (
    <section className={compact ? 'documentary documentary-compact' : 'documentary'} aria-labelledby="documentario-titulo">
      <h2 id="documentario-titulo">Antes de criar a sua conta, assista a este documentário</h2>
      <p>
        Em poucos minutos, o documentário explica o que mudou nas regras, como tirar o passaporte
        brasileiro de toda a família pela conta gov.br de cada pessoa, quais são as vias legais
        (CPLP, trabalho, estudo e outras) e a ordem certa do processo: primeiro o visto no consulado,
        depois a viagem e a residência na AIMA. Factos conferidos em fontes oficiais (AIMA, Diário
        da República, Portal de Vistos e gov.br) em dezembro de 2026.
      </p>
      <video
        className="documentary-video"
        controls
        preload="metadata"
        poster="/documentario-poster.jpg"
        playsInline
      >
        <source src="/documentario-migracao.mp4" type="video/mp4" />
        O seu navegador não suporta vídeo HTML5. Pode descarregar o documentário em{' '}
        <a href="/documentario-migracao.mp4">documentario-migracao.mp4</a>.
      </video>
      <p className="fineprint">
        Informação revista em {INFO_REVIEWED_AT}. {INFO_DISCLAIMER}
      </p>
      <p className="documentary-next">
        Depois de assistir, descubra a sua via mais provável no{' '}
        <Link to="/simulador">simulador de via</Link> — leva menos de um minuto.
      </p>
    </section>
  )
}
