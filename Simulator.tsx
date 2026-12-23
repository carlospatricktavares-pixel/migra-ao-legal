import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowLeft, ArrowRight, RotateCcw, ShieldCheck } from 'lucide-react'
import { PageHead } from '../components/Layout'
import { INFO_DISCLAIMER, INFO_REVIEWED_AT, OFFICIAL_SOURCES } from '../lib/legal'

/**
 * Simulador de via migratória (Brasil → Portugal).
 * Orientação informativa com base nos factos do documentário
 * (verificados em dezembro de 2026). As respostas ficam só no
 * navegador (localStorage); nada é enviado para o servidor.
 */

type Answers = {
  cplp?: 'sim' | 'nao'
  contrato?: 'sim' | 'nao'
  qualificada?: 'sim' | 'nao'
  remoto?: 'sim' | 'nao'
  objetivo?: 'negocio' | 'estudar' | 'rendimentos' | 'nenhum'
  familia?: 'sozinho' | 'conjuge' | 'conjuge1' | 'conjuge2'
}

const STORAGE_KEY = 'migracao-legal-simulador-v1'

const questions: {
  id: keyof Answers
  title: string
  help?: string
  options: { value: string; label: string; hint?: string }[]
}[] = [
  {
    id: 'cplp',
    title: 'É cidadão de um país da CPLP?',
    help: 'Brasil, Angola, Cabo Verde, Guiné-Bissau, Moçambique, São Tomé e Príncipe, Timor-Leste ou Guiné Equatorial.',
    options: [
      { value: 'sim', label: 'Sim, sou brasileiro(a) ou de outro país da CPLP' },
      { value: 'nao', label: 'Não, sou de outro país' }
    ]
  },
  {
    id: 'contrato',
    title: 'Já tem contrato ou promessa de contrato de trabalho em Portugal?',
    options: [
      { value: 'sim', label: 'Sim, já tenho contrato ou promessa' },
      { value: 'nao', label: 'Ainda não' }
    ]
  },
  {
    id: 'qualificada',
    title: 'A sua profissão é altamente qualificada?',
    help: 'Por exemplo: áreas técnicas especializadas, docência, investigação ou atividade cultural qualificada.',
    options: [
      { value: 'sim', label: 'Sim' },
      { value: 'nao', label: 'Não / não sei' }
    ]
  },
  {
    id: 'remoto',
    title: 'Trabalha remotamente para fora de Portugal, com rendimento comprovável?',
    options: [
      { value: 'sim', label: 'Sim, trabalho remoto com rendimento' },
      { value: 'nao', label: 'Não' }
    ]
  },
  {
    id: 'objetivo',
    title: 'Qual destas situações descreve melhor o seu plano?',
    options: [
      { value: 'negocio', label: 'Abrir o meu negócio em Portugal' },
      { value: 'estudar', label: 'Estudar em Portugal' },
      { value: 'rendimentos', label: 'Viver de rendimentos próprios (pensão, aluguéis, etc.)' },
      { value: 'nenhum', label: 'Nenhuma destas' }
    ]
  },
  {
    id: 'familia',
    title: 'Quem vai consigo?',
    help: 'Serve apenas para estimar os meios de subsistência a comprovar.',
    options: [
      { value: 'sozinho', label: 'Vou sozinho(a)' },
      { value: 'conjuge', label: 'Com cônjuge/companheiro(a)' },
      { value: 'conjuge1', label: 'Com cônjuge e 1 filho' },
      { value: 'conjuge2', label: 'Com cônjuge e 2 ou mais filhos' }
    ]
  }
]

type RouteResult = {
  code: string
  title: string
  why: string
  documents: string[]
  steps: string[]
  note?: string
}

const BASE_DOCS = [
  'Passaporte válido por mais de 3 meses além da duração da estada (no Brasil, cada pessoa pede o seu com a sua própria conta gov.br — inclusive crianças; taxa comum R$ 257,25 por pessoa)',
  'Duas fotografias tipo passe',
  'Certificado de registro criminal com Apostila de Haia, quando aplicável',
  'Prova de meios de subsistência (ver custos abaixo)',
  'Comprovante de alojamento, quando exigido para a sua via ou pelo consulado'
]

const PASSPORT_STEP = 'Trate do passaporte brasileiro de cada pessoa da família: cada um com a sua conta gov.br própria (inclusive filhos menores, com autorização de emissão assinada pelos pais) e atendimento presencial na Polícia Federal.'

function resultFor(a: Answers): RouteResult {
  const cplpNote = a.cplp === 'sim'
    ? 'Como cidadão CPLP, também pode enquadrar-se no regime de residência CPLP — que exige igualmente um visto de residência prévio (exigência consagrada na Lei n.º 61/2025) pedido no consulado. Confirme no consulado qual o enquadramento mais favorável ao seu caso.'
    : undefined
  if (a.contrato === 'sim' && a.qualificada === 'sim') return {
    code: 'D3', title: 'Visto para atividade altamente qualificada (D3)',
    why: 'Tem contrato/promessa em Portugal e uma profissão altamente qualificada — é o perfil desta via.',
    documents: [...BASE_DOCS, 'Contrato ou promessa de contrato de trabalho/prestação de serviços', 'Comprovantes das qualificações (confirmar no consulado)'],
    steps: ['Reúna os documentos e confirme a lista exata no consulado português.', 'Peça o visto de residência no consulado, ainda no Brasil.', 'Com o visto aprovado, viaje para Portugal.', 'Apresente-se na AIMA na data marcada para a autorização de residência.', 'Trate de NIF, Segurança Social e número de utente de saúde.'],
    note: cplpNote
  }
  if (a.contrato === 'sim') return {
    code: 'D1', title: 'Visto de trabalho (D1)',
    why: 'Já sai do Brasil com contrato ou promessa de contrato de uma empresa em Portugal — é a via de trabalho por conta de outrem.',
    documents: [...BASE_DOCS, 'Contrato ou promessa de contrato de trabalho'],
    steps: ['Confirme com o empregador e no consulado a lista exata de documentos.', 'Peça o visto de residência no consulado, ainda no Brasil.', 'Com o visto aprovado, viaje para Portugal.', 'Apresente-se na AIMA na data marcada para a autorização de residência.', 'Trate de NIF, Segurança Social e número de utente de saúde.'],
    note: cplpNote
  }
  if (a.remoto === 'sim') return {
    code: 'Remoto', title: 'Visto de nômade digital (trabalho remoto)',
    why: 'Trabalha remotamente para fora de Portugal com rendimento comprovável — é o perfil do nômade digital.',
    documents: [...BASE_DOCS, 'Comprovantes do trabalho remoto e do rendimento (confirmar valores e período no consulado)'],
    steps: ['Confirme no consulado os requisitos de rendimento em vigor.', 'Peça o visto de residência no consulado, ainda no Brasil.', 'Com o visto aprovado, viaje para Portugal.', 'Apresente-se na AIMA na data marcada para a autorização de residência.', 'Trate de NIF, Segurança Social e número de utente de saúde.'],
    note: cplpNote
  }
  if (a.objetivo === 'negocio') return {
    code: 'D2', title: 'Visto de empreendedor (D2)',
    why: 'O seu plano é abrir um negócio em Portugal — é a via do empreendedor.',
    documents: [...BASE_DOCS, 'Plano/projeto do negócio e comprovantes de investimento ou meios (confirmar no consulado)'],
    steps: ['Prepare o plano de negócio e confirme os requisitos no consulado.', 'Peça o visto de residência no consulado, ainda no Brasil.', 'Com o visto aprovado, viaje para Portugal.', 'Apresente-se na AIMA na data marcada para a autorização de residência.', 'Trate de NIF, Segurança Social e número de utente de saúde.'],
    note: cplpNote
  }
  if (a.objetivo === 'estudar') return {
    code: 'D4', title: 'Visto de estudante (D4)',
    why: 'O seu plano é estudar em Portugal — a via é o visto de estudante, com aceitação numa instituição de ensino.',
    documents: [...BASE_DOCS, 'Comprovante de aceitação/matrícula na instituição de ensino (confirmar no consulado)'],
    steps: ['Candidate-se à instituição de ensino e obtenha a aceitação.', 'Peça o visto de residência no consulado, ainda no Brasil.', 'Com o visto aprovado, viaje para Portugal.', 'Apresente-se na AIMA na data marcada para a autorização de residência.', 'Trate de NIF, Segurança Social e número de utente de saúde.'],
    note: cplpNote
  }
  if (a.objetivo === 'rendimentos') return {
    code: 'D7', title: 'Visto de rendimentos próprios (D7)',
    why: 'Vai viver de rendimentos próprios, como pensão ou aluguéis — é o perfil desta via.',
    documents: [...BASE_DOCS, 'Comprovantes dos rendimentos próprios (confirmar valores e período no consulado)'],
    steps: ['Confirme no consulado os requisitos de rendimento em vigor.', 'Peça o visto de residência no consulado, ainda no Brasil.', 'Com o visto aprovado, viaje para Portugal.', 'Apresente-se na AIMA na data marcada para a autorização de residência.', 'Trate de NIF, Segurança Social e número de utente de saúde.'],
    note: cplpNote
  }
  if (a.cplp === 'sim') return {
    code: 'CPLP', title: 'Residência CPLP (com visto consular prévio)',
    why: 'Como cidadão de um país da CPLP, existe um regime simplificado de residência — mas ele exige primeiro um visto de residência (exigência consagrada na Lei n.º 61/2025) pedido no consulado português, ainda no Brasil. O título CPLP vale 2 anos e é renovável.',
    documents: [...BASE_DOCS, 'Na via CPLP, um termo de responsabilidade pode dispensar a prova de meios — com assinatura reconhecida de quem recebe, acompanhado do IRS e de extrato bancário de 3 meses de quem assina'],
    steps: ['Defina a finalidade da mudança (trabalho, estudo, família…) e confirme o enquadramento no consulado.', 'Peça o visto de residência no consulado, ainda no Brasil — a data da AIMA vem indicada no visto.', 'Com o visto aprovado, viaje para Portugal.', 'Apresente-se na AIMA na data marcada para a autorização de residência CPLP (2 anos, renovável).', 'Trate de NIF, Segurança Social e número de utente de saúde.'],
    note: a.qualificada === 'sim'
      ? 'Nota: o novo visto de procura de trabalho qualificado ainda não estava disponível nos consulados em dezembro de 2026 — não conte com ele até haver regulamentação. Confirme no consulado.'
      : 'Nota: a antiga manifestação de interesse acabou em junho de 2024 e o visto antigo de procura de trabalho foi encerrado em outubro de 2025. Vir como turista a contar regularizar depois já não é o caminho.'
  }
  return {
    code: '—', title: 'Ainda sem via direta identificada',
    why: 'Com as respostas dadas, não há uma via direta clara neste momento. As portas mais comuns são: conseguir um contrato de trabalho em Portugal (D1), trabalho remoto com rendimento (nômade digital), estudar (D4), abrir negócio (D2) ou viver de rendimentos próprios (D7).',
    documents: BASE_DOCS,
    steps: ['Escolha a finalidade principal da mudança (trabalho, estudo, negócio, rendimentos).', 'Confirme os requisitos dessa via no consulado português.', 'Peça o visto de residência no consulado antes de viajar.', 'Com o visto aprovado, viaje e trate da residência na AIMA.'],
    note: (a.qualificada === 'sim'
      ? 'Nota: o novo visto de procura de trabalho qualificado ainda não estava disponível nos consulados em dezembro de 2026 — não conte com ele até haver regulamentação. '
      : '') + 'A antiga manifestação de interesse acabou em junho de 2024: entrar como turista a contar regularizar depois já não funciona. Confirme sempre no consulado.'
  }
}

function meansEstimate(familia?: Answers['familia']) {
  const base = 920 // salário mínimo PT 2026, referência do documentário
  const factor = familia === 'conjuge' ? 1.5 : familia === 'conjuge1' ? 1.8 : familia === 'conjuge2' ? 2.1 : 1
  return Math.round(base * factor)
}

export default function SimulatorPage() {
  const [step, setStep] = useState(0)
  const [answers, setAnswers] = useState<Answers>(() => {
    try { return JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? '{}') as Answers } catch { return {} }
  })
  const done = step >= questions.length
  const result = useMemo(() => (done ? resultFor(answers) : null), [done, answers])

  function choose(id: keyof Answers, value: string) {
    const next = { ...answers, [id]: value } as Answers
    setAnswers(next)
    try { window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next)) } catch { /* navegador sem storage */ }
    setStep(s => s + 1)
  }
  function restart() {
    setAnswers({}); setStep(0)
    try { window.localStorage.removeItem(STORAGE_KEY) } catch { /* idem */ }
  }

  const q = questions[step]
  return (
    <main className="page narrow simulator">
      <PageHead eyebrow="SIMULADOR DE VIA" title={<>Qual é a sua via <em>mais provável?</em></>}>
        <p>
          Responda a {questions.length} perguntas rápidas e veja a via de residência mais provável para o seu caso,
          os documentos, os custos conhecidos e os próximos passos. Informação revista em {INFO_REVIEWED_AT}.
        </p>
      </PageHead>

      {!done && q && (
        <section className="simulator-card" aria-live="polite">
          <div className="simulator-progress" role="progressbar" aria-valuemin={0} aria-valuemax={questions.length} aria-valuenow={step}>
            <span style={{ width: `${(step / questions.length) * 100}%` }} />
          </div>
          <p className="muted">Pergunta {step + 1} de {questions.length}</p>
          <h2>{q.title}</h2>
          {q.help && <p className="muted">{q.help}</p>}
          <div className="simulator-options">
            {q.options.map(o => (
              <button key={o.value} type="button" className="simulator-option" onClick={() => choose(q.id, o.value)}>
                {o.label} <ArrowRight size={16} />
              </button>
            ))}
          </div>
          {step > 0 && (
            <button type="button" className="linklike simulator-back" onClick={() => setStep(s => s - 1)}>
              <ArrowLeft size={15} /> Voltar à pergunta anterior
            </button>
          )}
        </section>
      )}

      {done && result && (
        <section className="simulator-card simulator-result" aria-live="polite">
          <span className="tag"><ShieldCheck size={14} /> Via mais provável · {result.code}</span>
          <h2>{result.title}</h2>
          <p><b>Porquê:</b> {result.why}</p>
          {result.note && <p className="notice">{result.note}</p>}

          <h3>Documentos desta via</h3>
          <ul>{result.documents.map(d => <li key={d}>{d}</li>)}</ul>

          <h3>Custos estimados conhecidos</h3>
          <ul>
            <li>Taxa do visto nacional: <b>110 €</b></li>
            <li>
              Meios de subsistência a comprovar: <b>{meansEstimate(answers.familia).toLocaleString('pt-PT')} €/mês</b>{' '}
              (referência oficial 2026: salário mínimo de 920 € para o 1.º adulto, +50% pelo segundo adulto e +30% por cada criança;
              o critério legal incide sobre o salário mínimo líquido de quotizações — confirme o montante exato no consulado.
              Na via CPLP, um termo de responsabilidade com assinatura reconhecida pode dispensar esta prova)
            </li>
            <li>Taxas da AIMA, traduções, apostilas e viagem: <b>confirmar no consulado</b> (valores atualizados periodicamente)</li>
            <li>Prazo legal de decisão do consulado: 60 dias — planeje com meses de antecedência</li>
          </ul>

          <h3>Próximos passos</h3>
          <ol>{[PASSPORT_STEP, ...result.steps].map(s => <li key={s}>{s}</li>)}</ol>

          <h3>Fontes oficiais</h3>
          <p className="muted">
            Factos conferidos em dezembro de 2026 nas fontes oficiais abaixo. Os códigos de visto
            (D1, D2, D3, D4, D7…) são códigos consulares e podem variar entre consulados — confirme
            sempre a lista exata no seu consulado.
          </p>
          <ul>
            {OFFICIAL_SOURCES.map(f => (
              <li key={f.url}><a href={f.url} target="_blank" rel="noreferrer">{f.label}</a></li>
            ))}
          </ul>

          <p className="fineprint">
            Este resultado é orientação informativa, não é uma decisão jurídica nem garante a concessão do visto. {INFO_DISCLAIMER}
          </p>
          <div className="simulator-actions">
            <Link to="/registar" className="button">Criar conta e guardar o meu plano <ArrowRight size={16} /></Link>
            <button type="button" className="button button-outline" onClick={restart}><RotateCcw size={16} /> Refazer o simulador</button>
          </div>
          <p className="muted">As suas respostas ficam guardadas apenas neste navegador; nada foi enviado para o servidor.</p>
        </section>
      )}
    </main>
  )
}
