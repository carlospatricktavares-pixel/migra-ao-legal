import { useEffect, useRef, useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import {
  Accessibility, Ear, Hand, LoaderCircle, Mic, MicOff, Send, ShieldCheck,
  Square, Type, Volume2, VolumeX
} from 'lucide-react'
import { PageHead } from '../components/Layout'
import { useAuth } from '../lib/auth'
import { supabase } from '../lib/supabase'

type Message = {
  role: 'user' | 'assistant'
  content: string
  sources?: { name: string; url: string }[]
  guided?: boolean
}

type SpeechRecognitionLike = {
  lang: string
  interimResults: boolean
  continuous: boolean
  start: () => void
  stop: () => void
  onresult: ((event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null
  onerror: (() => void) | null
  onend: (() => void) | null
}

const suggestions = [
  'Onde consigo tirar o meu NISS?',
  'Onde tiro o meu NIF?',
  'Como peço um atestado de morada?',
  'Perdi o meu documento. Como peço a segunda via?',
  'O que é a Segurança Social?',
  'Como falo com a AIMA?'
]

const officialSources = {
  niss: [
    { name: 'gov.pt — NIF e NISS para estrangeiros', url: 'https://www.gov.pt/guias/como-pedir-o-nif-e-o-niss-para-pessoas-estrangeiras-em-portugal' },
    { name: 'Segurança Social — atendimento', url: 'https://www.gov.pt/guias/atendimento-nos-servicos-da-seguranca-social' }
  ],
  nif: [
    { name: 'gov.pt — NIF e NISS para estrangeiros', url: 'https://www.gov.pt/guias/como-pedir-o-nif-e-o-niss-para-pessoas-estrangeiras-em-portugal' },
    { name: 'Portal das Finanças', url: 'https://www.portaldasfinancas.gov.pt/pt/menu.action' }
  ],
  aima: [{ name: 'AIMA — Formulário de contacto', url: 'https://contactenos.aima.gov.pt/contact-form' }],
  segurancaSocial: [{ name: 'Segurança Social — atendimento', url: 'https://www.gov.pt/guias/atendimento-nos-servicos-da-seguranca-social' }]
}

function immediateAnswer(question: string, country: 'PT' | 'ES' | 'OUTRO'): Message | null {
  const q = question.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
  if (/\bnis{1,2}\b|numero da seguranca social/.test(q)) {
    return {
      role: 'assistant', guided: true, sources: officialSources.niss,
      content: `O NISS é o Número de Identificação da Segurança Social. É o número que te identifica na Segurança Social para trabalho, contribuições e alguns apoios.

Onde consegues tirar:
1. No Portal da Segurança Social, na opção de atribuição do NISS para pessoas estrangeiras.
2. Num serviço de atendimento da Segurança Social, se precisares de ajuda presencial.
3. Se começares a trabalhar para uma empresa, a entidade empregadora também pode tratar do pedido.

Documentos que normalmente são pedidos:
- passaporte ou documento de identificação;
- título/autorização de residência ou comprovativo do pedido, conforme a tua situação;
- comprovativo da situação de trabalho, por exemplo contrato de trabalho, quando aplicável.

Atenção: os documentos exatos dependem da tua nacionalidade e da tua situação em Portugal. Confirma a lista atual na fonte oficial antes de enviares o pedido.`
    }
  }
  if (/\bnif\b|numero de contribuinte|financas/.test(q)) {
    return {
      role: 'assistant', guided: true, sources: officialSources.nif,
      content: `O NIF é o Número de Identificação Fiscal, também chamado número de contribuinte. Serve para contratos, trabalho, banco, arrendamento e assuntos com as Finanças.

Onde pedir:
1. Num Serviço de Finanças ou numa Loja do Cidadão, normalmente com marcação prévia.
2. Em alguns casos, o pedido também pode ser feito por via eletrónica através de representante.

Documentos que normalmente deves levar:
- passaporte ou documento de identificação válido;
- título de residência, se já tiveres;
- comprovativo de morada, quando for pedido;
- se ainda não resides em Portugal, pode ser necessário tratar da representação fiscal conforme a situação.

Atenção: não pagues a desconhecidos só para “criarem” um NIF. O número é atribuído pela Autoridade Tributária.`
    }
  }
  if (/atestado|comprovativo de morada|prova de morada/.test(q)) {
    return {
      role: 'assistant', guided: true,
      content: `O atestado de morada, também chamado atestado de residência, é um documento da Junta de Freguesia que confirma onde moras.

Onde pedir:
1. Vai à Junta de Freguesia da zona onde vives.
2. Pede o atestado de residência/morada.
3. Pergunta se aceitam pedido online ou se tens de ir presencialmente.

Documentos que deves levar:
- passaporte ou título de residência;
- contrato de arrendamento, recibo de renda ou fatura de água/luz com a morada, se tiveres;
- em algumas freguesias, podem pedir duas testemunhas recenseadas na freguesia.

Atenção: cada Junta pode pedir provas diferentes. Liga ou vai primeiro confirmar a lista para não fazeres duas viagens.`
    }
  }
  if (/segunda via|2.? via|perdi|roubaram|extravi|danific/.test(q)) {
    return {
      role: 'assistant', guided: true, sources: country === 'ES' ? [] : officialSources.aima,
      content: country === 'ES'
        ? `Primeiro confirma qual documento perdeste: passaporte, TIE/cartão de residência ou outro documento. Se foi roubo ou perda, faz a participação às autoridades e guarda o comprovativo. Depois pede a segunda via no organismo que emitiu o documento. Para residência/asilo, confirma o procedimento no Portal de Inmigración ou na Oficina de Asilo y Refugio. Leva passaporte/identificação, comprovativo da participação e qualquer cópia ou número do documento antigo que tenhas.`
        : `Se perdeste, te roubaram ou danificaste o título/cartão de residência, pede a segunda via à AIMA.

Passo a passo:
1. Se foi perda, extravio ou furto, comunica primeiro às autoridades e guarda o comprovativo.
2. Entra no Formulário de Contacto da AIMA.
3. Escolhe a opção de emissão de segunda via com agendamento presencial.
4. Escolhe se é segunda via da Autorização de Residência ou do Cartão de Residência.
5. Anexa os documentos pedidos e aguarda a comunicação do agendamento.

Leva contigo passaporte, comprovativo da participação, cópia/foto do cartão antigo se tiveres e comprovativo de morada quando aplicável.`
    }
  }
  if (/o que e a seguranca social|para que serve a seguranca social/.test(q)) {
    return {
      role: 'assistant', guided: true, sources: officialSources.segurancaSocial,
      content: `A Segurança Social é o serviço público que protege as pessoas em situações como trabalho, doença, maternidade/paternidade, desemprego, invalidez e velhice.

Em linguagem simples:
- quando trabalhas, tu e a empresa fazem contribuições;
- essas contribuições ajudam a pagar apoios e pensões;
- o NISS é o número que te identifica nesse sistema.

Se vais começar a trabalhar, confirma se já tens NISS. Se não tiveres, pede a atribuição do NISS à Segurança Social ou pergunta à empresa se ela trata do pedido.`
    }
  }
  if (/\baima\b/.test(q)) {
    return {
      role: 'assistant', guided: true, sources: officialSources.aima,
      content: `A AIMA é a Agência para a Integração, Migrações e Asilo. Trata de autorizações de residência, renovações, segundas vias e outros processos de migração em Portugal.

Para contactar:
1. Usa o Formulário de Contacto oficial da AIMA.
2. Escolhe o tipo e subtipo de assunto que correspondem ao teu caso.
3. Anexa apenas os documentos pedidos, de forma legível.
4. Guarda o comprovativo do envio.

Não uses sites que imitam a AIMA nem pagues por agendamentos a desconhecidos.`
    }
  }
  return null
}

function DoctorAvatar({ speaking, thinking }: { speaking: boolean; thinking: boolean }) {
  return (
    <svg
      className={`doctor-avatar ${speaking ? 'speaking' : ''} ${thinking ? 'thinking' : ''}`}
      viewBox="0 0 220 240"
      role="img"
      aria-label="Doutor Legal, assistente virtual de migração"
    >
      <circle cx="110" cy="112" r="96" fill="#e8f4f8" />
      <circle cx="110" cy="112" r="82" fill="#fff" />
      <path className="doctor-arm" d="M158 158c24-8 34-24 36-45" fill="none" stroke="#0c4d69" strokeWidth="18" strokeLinecap="round" />
      <circle cx="196" cy="108" r="13" fill="#f2b98a" />
      <path d="M48 226c4-48 28-72 62-72s58 24 62 72z" fill="#092b52" />
      <path d="M88 158l22 38 22-38-22-8z" fill="#fff" />
      <path d="M110 166l-7 12 7 34 7-34z" fill="#17a66a" />
      <path d="M84 156l26 44-18 26-22-58zM136 156l-26 44 18 26 22-58z" fill="#0c4d69" />
      <circle cx="110" cy="96" r="48" fill="#f2b98a" />
      <path d="M62 92c0-34 20-52 48-52s48 18 48 52c-12-24-27-31-48-31S74 68 62 92z" fill="#263746" />
      <circle cx="91" cy="98" r="4" fill="#102b49" />
      <circle cx="129" cy="98" r="4" fill="#102b49" />
      <circle cx="91" cy="98" r="14" fill="none" stroke="#092b52" strokeWidth="3" />
      <circle cx="129" cy="98" r="14" fill="none" stroke="#092b52" strokeWidth="3" />
      <path d="M105 98h10" stroke="#092b52" strokeWidth="3" />
      <path d="M110 104v12" stroke="#c47d4d" strokeWidth="3" strokeLinecap="round" />
      <ellipse className="doctor-mouth" cx="110" cy="128" rx="13" ry={speaking ? 8 : 4} fill="#8c3b2e" />
      <path d="M72 74c8-5 18-5 26 0M122 74c8-5 18-5 26 0" fill="none" stroke="#263746" strokeWidth="4" strokeLinecap="round" />
      <g transform="translate(151 184)">
        <rect width="42" height="30" rx="5" fill="#8a5a2b" />
        <path d="M12 0v-6a9 9 0 0 1 18 0v6" fill="none" stroke="#8a5a2b" strokeWidth="5" />
        <rect y="12" width="42" height="5" fill="#f2c14e" />
      </g>
    </svg>
  )
}

export default function DoutorLegalPage() {
  const { user, loading: authLoading } = useAuth()
  const [country, setCountry] = useState<'PT' | 'ES' | 'OUTRO'>('PT')
  const [input, setInput] = useState('')
  const [messages, setMessages] = useState<Message[]>([{
    role: 'assistant',
    content: 'Olá! Eu sou o Doutor Legal. Toca numa pergunta abaixo e eu respondo já, sem precisares de entrar na conta. Explico onde tirar o NISS, o NIF, um atestado de morada ou a segunda via de um documento.'
  }])
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [autoRead, setAutoRead] = useState(false)
  const [speaking, setSpeaking] = useState(false)
  const [listening, setListening] = useState(false)
  const [largeText, setLargeText] = useState(false)
  const [vlibrasReady, setVlibrasReady] = useState(false)
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null)
  const endRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' })
  }, [messages, busy])

  useEffect(() => {
    if ('speechSynthesis' in window) {
      window.speechSynthesis.getVoices()
      window.speechSynthesis.onvoiceschanged = () => window.speechSynthesis.getVoices()
    }
  }, [])

  useEffect(() => () => {
    window.speechSynthesis?.cancel()
    recognitionRef.current?.stop()
  }, [])

  function speak(text: string) {
    if (!('speechSynthesis' in window)) {
      setError('Este navegador não consegue ler em voz alta. A resposta continua disponível em texto.')
      return
    }
    window.speechSynthesis.cancel()
    const clean = text.replace(/[*_#>`]/g, '').replace(/\[(.*?)\]\(.*?\)/g, '$1')
    const utterance = new SpeechSynthesisUtterance(clean)
    utterance.lang = 'pt-PT'
    utterance.rate = 0.92
    utterance.pitch = 0.82
    const voices = window.speechSynthesis.getVoices()
    const portugueseVoices = voices.filter(v => v.lang.toLowerCase().startsWith('pt'))
    const maleNames = ['joão', 'joao', 'miguel', 'duarte', 'ricardo', 'tiago', 'pedro', 'antonio', 'antónio', 'carlos', 'paulo', 'male', 'masculin', 'homem']
    const femaleNames = ['maria', 'ana', 'ines', 'inês', 'joana', 'catarina', 'francisca', 'female', 'feminin', 'mulher']
    const voice =
      portugueseVoices.find(v => maleNames.some(name => v.name.toLowerCase().includes(name))) ??
      portugueseVoices.find(v => v.lang.toLowerCase() === 'pt-pt' && !femaleNames.some(name => v.name.toLowerCase().includes(name))) ??
      portugueseVoices.find(v => !femaleNames.some(name => v.name.toLowerCase().includes(name))) ??
      portugueseVoices[0]
    if (voice) utterance.voice = voice
    utterance.onstart = () => setSpeaking(true)
    utterance.onend = () => setSpeaking(false)
    utterance.onerror = () => setSpeaking(false)
    window.speechSynthesis.speak(utterance)
  }

  function stopSpeaking() {
    window.speechSynthesis?.cancel()
    setSpeaking(false)
  }

  function toggleListening() {
    if (listening) {
      recognitionRef.current?.stop()
      setListening(false)
      return
    }
    const SpeechRecognition = (window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionLike
      webkitSpeechRecognition?: new () => SpeechRecognitionLike
    }).SpeechRecognition ?? (window as unknown as {
      webkitSpeechRecognition?: new () => SpeechRecognitionLike
    }).webkitSpeechRecognition
    if (!SpeechRecognition) {
      setError('Este navegador não aceita pergunta por voz. Escreve a pergunta na caixa de texto.')
      return
    }
    const recognition = new SpeechRecognition()
    recognition.lang = 'pt-PT'
    recognition.interimResults = false
    recognition.continuous = false
    recognition.onresult = event => {
      const transcript = event.results[0]?.[0]?.transcript ?? ''
      if (transcript) setInput(current => `${current} ${transcript}`.trim())
    }
    recognition.onerror = () => {
      setListening(false)
      setError('Não consegui ouvir. Verifica o microfone ou escreve a pergunta.')
    }
    recognition.onend = () => setListening(false)
    recognitionRef.current = recognition
    setError('')
    setListening(true)
    recognition.start()
  }

  function enableVlibras() {
    if (vlibrasReady) return
    const existing = document.querySelector<HTMLScriptElement>('script[data-vlibras="true"]')
    if (existing) {
      setVlibrasReady(true)
      return
    }
    const script = document.createElement('script')
    script.src = 'https://vlibras.gov.br/app/vlibras-plugin.js'
    script.async = true
    script.dataset.vlibras = 'true'
    script.onload = () => setVlibrasReady(true)
    script.onerror = () => setError('Não foi possível carregar o intérprete VLibras agora. Todas as respostas continuam em texto.')
    document.body.appendChild(script)
  }

  async function ask(question: string) {
    const clean = question.trim()
    if (!clean || busy) return
    const immediate = immediateAnswer(clean, country)
    if (immediate) {
      setMessages(current => [...current, { role: 'user', content: clean }, immediate])
      setInput('')
      setError('')
      if (autoRead) speak(immediate.content)
      return
    }
    if (!user) {
      setMessages(current => [...current, { role: 'user', content: clean }, {
        role: 'assistant',
        content: 'Consigo responder já, sem conta, às perguntas frequentes acima: NISS, NIF, atestado de morada, segunda via, Segurança Social e AIMA. Para uma pergunta diferente e personalizada, entra na tua conta e pergunta outra vez.'
      }])
      setInput('')
      setError('')
      return
    }
    if (!supabase) {
      setError('A base de dados ainda não está ligada.')
      return
    }
    const nextMessages: Message[] = [...messages, { role: 'user', content: clean }]
    setMessages(nextMessages)
    setInput('')
    setBusy(true)
    setError('')
    try {
      const { data, error: invokeError } = await supabase.functions.invoke('doutor-legal', {
        body: {
          country,
          messages: nextMessages.slice(-12).map(({ role, content }) => ({ role, content }))
        }
      })
      if (invokeError) throw invokeError
      if (!data?.answer) throw new Error(data?.error || 'Sem resposta')
      const answer: Message = {
        role: 'assistant',
        content: String(data.answer),
        sources: Array.isArray(data.sources) ? data.sources : [],
        guided: Boolean(data.guided)
      }
      setMessages(current => [...current, answer])
      if (autoRead) speak(answer.content)
    } catch {
      setError('O Doutor Legal ainda não está ativado no servidor ou não conseguiu responder. Tenta novamente dentro de instantes.')
    } finally {
      setBusy(false)
    }
  }

  function submit(event: FormEvent) {
    event.preventDefault()
    void ask(input)
  }

  return (
    <main className={`page doutor-page ${largeText ? 'large-text' : ''}`}>
      <PageHead eyebrow="DOUTOR LEGAL" title={<>Migração explicada <em>sem palavras difíceis.</em></>}>
        <p>Pergunta por texto ou por voz. O Doutor Legal explica onde ir, que documentos levar e quais são os próximos passos.</p>
      </PageHead>

      <section className="doutor-layout" aria-label="Conversa com o Doutor Legal">
        <aside className="doutor-profile">
          <DoctorAvatar speaking={speaking} thinking={busy} />
          <h2>Doutor Legal</h2>
          <p>Assistente virtual especializado em informação migratória para Portugal e Espanha.</p>
          <div className="doutor-status" aria-live="polite">
            {busy ? 'A pensar na melhor explicação…' : speaking ? 'A falar…' : listening ? 'A ouvir a tua pergunta…' : 'Pronto para ajudar'}
          </div>

          <label>
            País da dúvida
            <select value={country} onChange={event => setCountry(event.target.value as typeof country)}>
              <option value="PT">Portugal</option>
              <option value="ES">Espanha</option>
              <option value="OUTRO">Outro país</option>
            </select>
          </label>

          <div className="doutor-accessibility" aria-label="Opções de acessibilidade">
            <h3><Accessibility size={18} /> Acessibilidade</h3>
            <button type="button" className="button button-outline" onClick={() => setAutoRead(value => !value)} aria-pressed={autoRead}>
              {autoRead ? <Volume2 size={17} /> : <VolumeX size={17} />}
              {autoRead ? 'Leitura automática ligada' : 'Ouvir respostas automaticamente'}
            </button>
            <button type="button" className="button button-outline" onClick={() => setLargeText(value => !value)} aria-pressed={largeText}>
              <Type size={17} /> {largeText ? 'Texto normal' : 'Texto maior'}
            </button>
            <button type="button" className="button button-outline" onClick={enableVlibras} aria-pressed={vlibrasReady}>
              <Hand size={17} /> {vlibrasReady ? 'VLibras ativado' : 'Ativar bonequinho VLibras'}
            </button>
            <p>
              <Ear size={15} /> Para pessoas surdas ou com deficiência auditiva, todas as respostas ficam em texto.
              Com o VLibras ativado, seleciona o texto da resposta e usa o bonequinho para traduzir para Libras.
            </p>
            <p>Quem não pode falar pode escrever a pergunta. Quem prefere falar pode usar o microfone.</p>
          </div>
        </aside>

        <div className="doutor-chat">
          <div className="doutor-suggestions" aria-label="Perguntas frequentes">
            {suggestions.map(question => (
              <button key={question} type="button" onClick={() => void ask(question)} disabled={busy}>
                {question}
              </button>
            ))}
          </div>

          <div className="doutor-messages" aria-live="polite" aria-label="Mensagens">
            {messages.map((message, index) => (
              <article key={index} className={`doutor-message ${message.role}`}>
                <small>{message.role === 'assistant' ? 'Doutor Legal' : 'Tu'}</small>
                <div>{message.content}</div>
                {message.guided && <em>Resposta guiada com fontes oficiais enquanto a IA completa é ativada.</em>}
                {message.sources && message.sources.length > 0 && (
                  <nav aria-label="Fontes oficiais">
                    {message.sources.map(source => (
                      <a key={source.url} href={source.url} target="_blank" rel="noopener noreferrer">{source.name}</a>
                    ))}
                  </nav>
                )}
                {message.role === 'assistant' && (
                  <button type="button" className="doutor-listen" onClick={() => speaking ? stopSpeaking() : speak(message.content)}>
                    {speaking ? <Square size={15} /> : <Volume2 size={15} />}
                    {speaking ? 'Parar áudio' : 'Ouvir esta resposta'}
                  </button>
                )}
              </article>
            ))}
            {busy && (
              <div className="doutor-thinking"><LoaderCircle className="spin" size={18} /> O Doutor Legal está a preparar a explicação…</div>
            )}
            <div ref={endRef} />
          </div>

          {error && <div className="notice notice-wide" role="alert">{error}</div>}

          {(
            <form className="doutor-composer" onSubmit={submit}>
              <label className="sr-only" htmlFor="doutor-question">A tua pergunta</label>
              <textarea
                id="doutor-question"
                value={input}
                onChange={event => setInput(event.target.value)}
                placeholder="Escreve a tua dúvida. Exemplo: cheguei agora a Portugal, por onde começo?"
                maxLength={2000}
                rows={3}
              />
              <div>
                <button
                  type="button"
                  className={`button button-outline ${listening ? 'listening' : ''}`}
                  onClick={toggleListening}
                  aria-pressed={listening}
                >
                  {listening ? <MicOff size={17} /> : <Mic size={17} />}
                  {listening ? 'Parar' : 'Falar'}
                </button>
                <button className="button" disabled={busy || !input.trim()}>
                  <Send size={17} /> Perguntar
                </button>
              </div>
            </form>
          )}
          {!authLoading && !user && (
            <div className="doutor-login" id="doutor-login">
              <ShieldCheck size={22} />
              <div>
                <b>Para perguntas diferentes, entra na conta</b>
                <p>As perguntas frequentes acima respondem já sem conta. A conta é só para perguntas personalizadas e para controlar os custos da IA.</p>
              </div>
              <Link className="button" to="/entrar?next=/doutor-legal">Entrar</Link>
              <Link className="button button-outline" to="/registar?next=/doutor-legal">Criar conta</Link>
            </div>
          )}


          <p className="fineprint">
            O Doutor Legal é uma IA de informação geral, não é um advogado humano e não substitui um advogado registado na Ordem dos Advogados. Informação revista em dezembro de 2026; confirma sempre no consulado português e na AIMA.
            Não envies palavras-passe, documentos pessoais nem números completos de identificação.
          </p>
        </div>
      </section>
    </main>
  )
}
