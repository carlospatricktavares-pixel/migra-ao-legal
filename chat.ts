import { supabase } from './supabase'
import type { PartnerType } from './types'

export interface ConversationSummary {
  id: string
  client_id: string
  partner_application_id: string
  partner_user_id: string
  status: 'open' | 'blocked' | 'closed'
  blocked_by: string | null
  last_message_at: string
  last_message_preview: string | null
  created_at: string
  client_name: string
  partner_name: string
  partner_type: PartnerType
  partner_photo_path: string | null
  partner_active: boolean
  unread_count: number
}

export interface ChatAttachment {
  id: string
  message_id: string
  conversation_id: string
  uploaded_by: string
  storage_path: string
  file_name: string
  mime_type: string
  size_bytes: number
  created_at: string
}

export interface ChatMessage {
  id: string
  conversation_id: string
  sender_id: string
  body: string | null
  created_at: string
  chat_attachments: ChatAttachment[]
}

export const CHAT_MAX_FILE_BYTES = 10 * 1024 * 1024
export const CHAT_ACCEPT = '.pdf,.jpg,.jpeg,.png,.webp,.txt,.doc,.docx,.odt,.xls,.xlsx,.ods'

const mimeByExtension: Record<string, string> = {
  pdf: 'application/pdf',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  png: 'image/png',
  webp: 'image/webp',
  txt: 'text/plain',
  doc: 'application/msword',
  docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  odt: 'application/vnd.oasis.opendocument.text',
  xls: 'application/vnd.ms-excel',
  xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  ods: 'application/vnd.oasis.opendocument.spreadsheet'
}

export function chatFileMime(file: File) {
  if (Object.values(mimeByExtension).includes(file.type)) return file.type
  const ext = file.name.split('.').pop()?.toLowerCase() ?? ''
  return mimeByExtension[ext] ?? ''
}

export function validateChatFile(file: File) {
  if (file.size <= 0) return 'O ficheiro está vazio.'
  if (file.size > CHAT_MAX_FILE_BYTES) return 'O documento tem mais de 10 MB.'
  if (!chatFileMime(file)) return 'Formato não permitido. Usa PDF, imagem, Word, Excel, OpenDocument ou texto.'
  return ''
}

function safeFileName(name: string) {
  const clean = name
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zA-Z0-9._-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 120)
  return clean || 'documento'
}

export async function sendChatMessage(
  conversationId: string,
  userId: string,
  body: string,
  file: File | null
) {
  if (!supabase) throw new Error('A base de dados ainda não está ligada.')

  let attachment: Record<string, string | number> | null = null
  let storagePath = ''

  if (file) {
    const validation = validateChatFile(file)
    if (validation) throw new Error(validation)
    const mime = chatFileMime(file)
    storagePath = `${conversationId}/${userId}/${crypto.randomUUID()}-${safeFileName(file.name)}`
    const { error: uploadError } = await supabase.storage
      .from('chat-documents')
      .upload(storagePath, file, { contentType: mime, upsert: false })
    if (uploadError) {
      throw new Error('Não foi possível carregar o documento. Confirma que a migração 0006 foi executada.')
    }
    attachment = {
      storage_path: storagePath,
      file_name: file.name.slice(0, 180),
      mime_type: mime,
      size_bytes: file.size
    }
  }

  const { data, error } = await supabase.rpc('send_chat_message', {
    p_conversation_id: conversationId,
    p_body: body.trim() || null,
    p_attachment: attachment
  })

  const result = data as { ok?: boolean; message?: string; message_id?: string } | null
  if (error || !result?.ok) {
    if (storagePath) await supabase.storage.from('chat-documents').remove([storagePath])
    throw new Error(result?.message || error?.message || 'Não foi possível enviar a mensagem.')
  }
  return result
}

export async function openChatAttachment(attachment: ChatAttachment) {
  if (!supabase) throw new Error('A base de dados ainda não está ligada.')
  const { data, error } = await supabase.storage
    .from('chat-documents')
    .createSignedUrl(attachment.storage_path, 60, { download: attachment.file_name })
  if (error || !data?.signedUrl) throw new Error('Não foi possível abrir o documento.')
  window.open(data.signedUrl, '_blank', 'noopener,noreferrer')
}

export function formatFileSize(bytes: number) {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}
