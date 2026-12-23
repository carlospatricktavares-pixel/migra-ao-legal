import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from 'react'
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom'
import {
  ArrowLeft, Ban, Download, FileText, Flag, MessageCircle, Paperclip,
  Send, ShieldCheck, X
} from 'lucide-react'
import { Brand, ConfigNotice, MobileTabs } from '../components/Layout'
import { useAuth } from '../lib/auth'
import {
  CHAT_ACCEPT, formatFileSize, openChatAttachment, sendChatMessage, validateChatFile,
  type ChatAttachment, type ChatMessage, type ConversationSummary
} from '../lib/chat'
import { photoUrl } from '../lib/partners'
import { supabase } from '../lib/supabase'
import { roleLabels } from '../lib/types'

function initials(name: string) {
  return name.split(/\s+/).filter(Boolean).slice(0, 2).map(x => x[0]?.toUpperCase()).join('') || '?'
}

function when(value: string) {
  const date = new Date(value)
  const today = new Date()
  const sameDay = date.toDateString() === today.toDateString()
  return sameDay
    ? date.toLocaleTimeString('pt-PT', { hour: '2-digit', minute: '2-digit' })
    : date.toLocaleDateString('pt-PT', { day: '2-digit', month: '2-digit', year: 'numeric' })
}

export default function ChatPage() {
  const { id } = useParams()
  const nav = useNavigate()
  const { user, roles, loading: authLoading, signOut } = useAuth()
  const [conversations, setConversations] = useState<ConversationSummary[]>([])
  const [selected, setSelected] = useState<ConversationSummary | null>(null)
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [loading, setLoading] = useState(true)
  const [loadingMessages, setLoadingMessages] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [body, setBody] = useState('')
  const [file, setFile] = useState<File | null>(null)
  const [sending, setSending] = useState(false)
  const [showReport, setShowReport] = useState(false)
  const [reportReason, setReportReason] = useState('')
  const fileRef = useRef<HTMLInputElement>(null)
  const bottomRef = useRef<HTMLDivElement>(null)

  const isAdmin = roles.includes('admin')
  const isParticipant = Boolean(user && selected && [selected.client_id, selected.partner_user_id].includes(user.id))
  const otherName = useMemo(() => {
    if (!selected || !user) return ''
    if (user.id === selected.client_id) return selected.partner_name
    if (user.id === selected.partner_user_id) return selected.client_name
    return `${selected.client_name} ↔ ${selected.partner_name}`
  }, [selected, user])

  const loadConversations = useCallback(async () => {
    if (!supabase || !user) return
    const { data, error: err } = await supabase.rpc('list_chat_conversations')
    if (err) {
      setError('Não foi possível carregar as conversas. Confirma que a migração 0006 foi executada.')
      setLoading(false)
      return
    }
    const rows = (data ?? []) as ConversationSummary[]
    setConversations(rows)
    if (id) {
      const found = rows.find(c => c.id === id)
      if (found) setSelected(found)
      else {
        const { data: one, error: oneError } = await supabase.rpc('get_chat_conversation', { p_conversation_id: id })
        if (oneError || !one?.length) setError('Conversa não encontrada ou sem permissão.')
        else setSelected((one as ConversationSummary[])[0])
      }
    } else {
      setSelected(null)
    }
    setLoading(false)
  }, [id, user])

  const loadMessages = useCallback(async (markRead = true) => {
    if (!supabase || !user || !id) { setMessages([]); return }
    setLoadingMessages(true)
    const { data, error: err } = await supabase
      .from('chat_messages')
      .select('id,conversation_id,sender_id,body,created_at,chat_attachments(id,message_id,conversation_id,uploaded_by,storage_path,file_name,mime_type,size_bytes,created_at)')
      .eq('conversation_id', id)
      .order('created_at', { ascending: true })
      .limit(500)
    if (err) setError('Não foi possível carregar o histórico desta conversa.')
    else setMessages((data ?? []) as unknown as ChatMessage[])
    setLoadingMessages(false)

    if (markRead && selected && [selected.client_id, selected.partner_user_id].includes(user.id)) {
      await supabase.rpc('mark_chat_read', { p_conversation_id: id })
      void loadConversations()
    }
  }, [id, loadConversations, selected, user])

  useEffect(() => {
    if (!authLoading && user) void loadConversations()
  }, [authLoading, loadConversations, user])

  useEffect(() => {
    if (!authLoading && user && id) void loadMessages()
    // selected é usado apenas para decidir se deve marcar como lida.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [authLoading, id, user?.id])

  useEffect(() => {
    if (!supabase || !user) return
    const client = supabase
    const channel = client
      .channel(`chat-${user.id}-${id ?? 'list'}`)
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'chat_messages' }, payload => {
        const row = payload.new as { conversation_id?: string }
        void loadConversations()
        if (id && row.conversation_id === id) void loadMessages()
      })
      .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'chat_conversations' }, () => {
        void loadConversations()
      })
      .subscribe()
    return () => { void client.removeChannel(channel) }
  }, [id, loadConversations, loadMessages, user])

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' })
  }, [messages.length, id])

  if (authLoading) return <div className="dashboard"><main className="dash-main"><p className="muted">A carregar…</p></main></div>
  if (!user) return <Navigate to={`/entrar?next=${encodeURIComponent(id ? `/painel/conversas/${id}` : '/painel/conversas')}`} replace />

  async function submit(e: FormEvent) {
    e.preventDefault()
    if (!selected || sending) return
    if (!body.trim() && !file) { setError('Escreve uma mensagem ou anexa um documento.'); return }
    setSending(true); setError(''); setNotice('')
    try {
      await sendChatMessage(selected.id, user!.id, body, file)
      setBody(''); setFile(null)
      if (fileRef.current) fileRef.current.value = ''
      await loadMessages(false)
      await loadConversations()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Não foi possível enviar a mensagem.')
    } finally {
      setSending(false)
    }
  }

  async function download(attachment: ChatAttachment) {
    setError('')
    try { await openChatAttachment(attachment) }
    catch (err) { setError(err instanceof Error ? err.message : 'Não foi possível abrir o documento.') }
  }

  async function block() {
    if (!supabase || !selected) return
    if (!window.confirm('Bloquear esta conversa? O histórico fica guardado, mas deixam de poder enviar mensagens.')) return
    const { error: err } = await supabase.rpc('block_chat', { p_conversation_id: selected.id })
    if (err) { setError('Não foi possível bloquear a conversa.'); return }
    setNotice('Conversa bloqueada. O histórico continua registado.')
    await loadConversations()
  }

  async function report(e: FormEvent) {
    e.preventDefault()
    if (!supabase || !selected) return
    const { error: err } = await supabase.rpc('report_chat', {
      p_conversation_id: selected.id,
      p_reason: reportReason.trim()
    })
    if (err) { setError(err.message || 'Não foi possível enviar a denúncia.'); return }
    setShowReport(false); setReportReason('')
    setNotice('Denúncia enviada à equipa. O histórico fica disponível para análise.')
  }

  const canSend = Boolean(selected && isParticipant && selected.status === 'open' && selected.partner_active)

  return (
    <div className="dashboard chat-dashboard">
      <header className="dash-header">
        <Brand />
        <nav className="dash-nav">
          <Link to="/painel">Painel</Link>
          <Link to="/parceiros">Parceiros</Link>
          <Link to="/painel/conversas">Conversas</Link>
          <button className="button button-outline button-small" onClick={() => void signOut()}>Sair</button>
        </nav>
      </header>

      <main className="chat-shell">
        <div className="chat-title">
          <span className="eyebrow">CHAT INTERNO REGISTADO</span>
          <h1>Conversas</h1>
          <p>Mensagens e documentos ficam guardados na Migração Legal. Não partilhes contactos nem pagamentos por fora.</p>
        </div>
        <ConfigNotice />
        {error && <div className="notice notice-wide">{error}</div>}
        {notice && <div className="notice ok notice-wide">{notice}</div>}

        <section className={`chat-layout ${id ? 'has-selected' : ''}`}>
          <aside className="chat-list" aria-label="Lista de conversas">
            {loading ? <p className="muted chat-pad">A carregar…</p> : conversations.length === 0 ? (
              <div className="chat-empty">
                <MessageCircle size={34} />
                <b>Ainda não tens conversas.</b>
                <p>Escolhe um parceiro aprovado e clica em “Conversar”.</p>
                <Link className="button button-small" to="/parceiros">Ver parceiros</Link>
              </div>
            ) : conversations.map(c => {
              const name = user.id === c.client_id ? c.partner_name
                : user.id === c.partner_user_id ? c.client_name
                : `${c.client_name} ↔ ${c.partner_name}`
              const photo = user.id === c.partner_user_id ? null : photoUrl(c.partner_photo_path)
              return (
                <button
                  key={c.id}
                  className={`chat-list-item ${c.id === id ? 'active' : ''}`}
                  onClick={() => nav(`/painel/conversas/${c.id}`)}
                >
                  {photo ? <img className="avatar chat-avatar" src={photo} alt="" /> : <span className="chat-initials">{initials(name)}</span>}
                  <span className="chat-list-copy">
                    <span className="chat-list-top"><b>{name}</b><small>{when(c.last_message_at)}</small></span>
                    <small>{roleLabels[c.partner_type]}{c.status === 'blocked' ? ' · Bloqueada' : ''}</small>
                    <span className="chat-preview">{c.last_message_preview || 'Conversa iniciada'}</span>
                  </span>
                  {Number(c.unread_count) > 0 && <span className="chat-unread">{c.unread_count}</span>}
                </button>
              )
            })}
          </aside>

          <article className="chat-detail">
            {!id ? (
              <div className="chat-placeholder">
                <ShieldCheck size={42} />
                <h2>Escolhe uma conversa</h2>
                <p>O histórico completo e os documentos enviados ficam registados aqui.</p>
              </div>
            ) : !selected ? (
              <div className="chat-placeholder"><p className="muted">A carregar conversa…</p></div>
            ) : (
              <>
                <header className="chat-detail-head">
                  <Link className="chat-back" to="/painel/conversas" aria-label="Voltar às conversas"><ArrowLeft size={19} /></Link>
                  {photoUrl(selected.partner_photo_path) && user.id !== selected.partner_user_id
                    ? <img className="avatar chat-avatar" src={photoUrl(selected.partner_photo_path)!} alt="" />
                    : <span className="chat-initials">{initials(otherName)}</span>}
                  <div className="chat-detail-title">
                    <b>{otherName}</b>
                    <small>{roleLabels[selected.partner_type]} · conversa registada na plataforma</small>
                  </div>
                  <div className="chat-head-actions">
                    {isParticipant && (
                      <button className="button button-outline button-small" onClick={() => setShowReport(v => !v)}>
                        <Flag size={15} /> Denunciar
                      </button>
                    )}
                    {(isParticipant || isAdmin) && selected.status === 'open' && (
                      <button className="button button-outline button-small" onClick={() => void block()}>
                        <Ban size={15} /> Bloquear
                      </button>
                    )}
                  </div>
                </header>

                {showReport && (
                  <form className="chat-report" onSubmit={report}>
                    <label>Motivo da denúncia
                      <textarea required minLength={3} maxLength={1000} rows={3} value={reportReason} onChange={e => setReportReason(e.target.value)} placeholder="Ex.: pediu contacto ou pagamento fora da plataforma" />
                    </label>
                    <button className="button button-small">Enviar denúncia</button>
                  </form>
                )}

                {selected.status === 'blocked' && (
                  <div className="notice notice-wide">Conversa bloqueada. O histórico e os documentos continuam guardados.</div>
                )}
                {selected.status === 'open' && !selected.partner_active && (
                  <div className="notice notice-wide">O parceiro não está ativo neste momento. Podes consultar o histórico, mas não enviar novas mensagens.</div>
                )}
                {isAdmin && !isParticipant && (
                  <div className="notice notice-wide">Vista de administração para moderação/disputa. Esta conversa é apenas de leitura para ti.</div>
                )}

                <div className="chat-messages" aria-live="polite">
                  {loadingMessages ? <p className="muted">A carregar histórico…</p> : messages.length === 0 ? (
                    <div className="chat-start-note">
                      <ShieldCheck size={28} />
                      <b>Começa a conversa aqui.</b>
                      <p>Explica o que precisas e anexa os documentos necessários. Tudo fica registado.</p>
                    </div>
                  ) : messages.map(m => (
                    <div key={m.id} className={`chat-message ${m.sender_id === user.id ? 'own' : ''}`}>
                      <div className="chat-bubble">
                        {m.body && <p>{m.body}</p>}
                        {(m.chat_attachments ?? []).map(a => (
                          <button key={a.id} className="chat-attachment" onClick={() => void download(a)}>
                            <FileText size={20} />
                            <span><b>{a.file_name}</b><small>{formatFileSize(Number(a.size_bytes))} · documento registado</small></span>
                            <Download size={17} />
                          </button>
                        ))}
                        <time>{new Date(m.created_at).toLocaleString('pt-PT', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' })}</time>
                      </div>
                    </div>
                  ))}
                  <div ref={bottomRef} />
                </div>

                {canSend && (
                  <form className="chat-composer" onSubmit={submit}>
                    {file && (
                      <div className="chat-selected-file">
                        <FileText size={17} />
                        <span><b>{file.name}</b><small>{formatFileSize(file.size)}</small></span>
                        <button type="button" className="icon-btn" aria-label="Remover documento" onClick={() => { setFile(null); if (fileRef.current) fileRef.current.value = '' }}><X size={17} /></button>
                      </div>
                    )}
                    <div className="chat-composer-row">
                      <input
                        ref={fileRef}
                        type="file"
                        accept={CHAT_ACCEPT}
                        hidden
                        onChange={e => {
                          const chosen = e.target.files?.[0] ?? null
                          if (chosen) {
                            const validation = validateChatFile(chosen)
                            if (validation) { setError(validation); e.target.value = ''; return }
                          }
                          setError(''); setFile(chosen)
                        }}
                      />
                      <button type="button" className="chat-attach-button" onClick={() => fileRef.current?.click()} aria-label="Anexar documento">
                        <Paperclip size={20} />
                      </button>
                      <textarea
                        value={body}
                        maxLength={4000}
                        rows={2}
                        onChange={e => setBody(e.target.value)}
                        onKeyDown={e => {
                          if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
                            e.preventDefault()
                            e.currentTarget.form?.requestSubmit()
                          }
                        }}
                        placeholder="Escreve a tua mensagem…"
                        aria-label="Mensagem"
                      />
                      <button className="button chat-send" disabled={sending || (!body.trim() && !file)}>
                        <Send size={17} /> {sending ? 'A enviar…' : 'Enviar'}
                      </button>
                    </div>
                    <small>PDF, imagem ou documento até 10 MB. Ctrl+Enter para enviar. Contactos externos e pagamentos por fora são bloqueados.</small>
                  </form>
                )}
              </>
            )}
          </article>
        </section>
      </main>
      <MobileTabs />
    </div>
  )
}
