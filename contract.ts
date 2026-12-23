import { LEGAL_IDENTITY } from './legal'

export interface ContractData {
  nome: string; documento: string; email: string; whatsapp: string
  destino: string; servico: string; valor: string; pagamento: string
  aceitouContrato: boolean; autorizouInicio: boolean
}

export const DESTINOS = ['Portugal', 'Espanha', 'Outro']
export const PAGAMENTOS = ['Pix', 'Transferência bancária', 'Cartão', 'MB Way', 'Outro combinado por escrito']

export function validateContract(d: ContractData): string[] {
  const e: string[] = []
  if (d.nome.trim().split(/\s+/).length < 2) e.push('Informe o nome completo.')
  if (d.documento.trim().length < 5) e.push('Informe o CPF ou passaporte.')
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(d.email.trim())) e.push('Informe um e-mail válido.')
  if (d.whatsapp.replace(/\D/g, '').length < 9) e.push('Informe o WhatsApp com DDD/código do país.')
  if (!d.destino) e.push('Escolha o país de destino.')
  if (d.servico.trim().length < 3) e.push('Descreva o serviço contratado.')
  if (!(Number((d.valor.match(/[\d.,]+/)?.[0] ?? '').replace(/\.(?=\d{3})/g, '').replace(',', '.')) > 0)) e.push('Informe o valor combinado (maior que zero).')
  if (!d.pagamento) e.push('Escolha a forma de pagamento.')
  if (!d.aceitouContrato) e.push('É preciso ler e aceitar o contrato.')
  if (!d.autorizouInicio) e.push('É preciso autorizar o início imediato após o pagamento.')
  return e
}

export function contractClauses(d: ContractData, when: Date): string[] {
  const data = when.toLocaleString('pt-BR')
  return [
    'CONTRATO DE PRESTAÇÃO DE SERVIÇOS — MIGRAÇÃO LEGAL',
    '',
    `CONTRATADA: ${LEGAL_IDENTITY.entityName}, identificação fiscal ${LEGAL_IDENTITY.taxId}, sede em ${LEGAL_IDENTITY.address}, e-mail ${LEGAL_IDENTITY.contactEmail}.`,
    `CONTRATANTE: ${d.nome}, documento ${d.documento}, e-mail ${d.email}, WhatsApp ${d.whatsapp}.`,
    '',
    '1. OBJETO',
    `1.1. A CONTRATADA prestará ao CONTRATANTE o seguinte serviço de orientação e apoio migratório: ${d.servico}, com destino a ${d.destino}.`,
    '1.2. O serviço é de orientação, organização documental e acompanhamento. Não constitui aconselhamento jurídico reservado a advogado colegiado, nem garante aprovação de visto, autorização de residência ou qualquer decisão de autoridade pública, que depende exclusivamente dos órgãos competentes.',
    '',
    '2. VALOR E PAGAMENTO',
    `2.1. O valor total combinado é ${d.valor}, pago por ${d.pagamento}, nas condições combinadas por escrito entre as partes.`,
    '2.2. Taxas oficiais, emolumentos, traduções, apostilamentos e custos de terceiros não estão incluídos, salvo se expressamente indicados por escrito.',
    '',
    '3. INÍCIO DO SERVIÇO E NÃO DEVOLUÇÃO',
    '3.1. O CONTRATANTE autoriza expressamente o início imediato da prestação do serviço logo após a confirmação do pagamento, sem aguardar qualquer prazo de reflexão.',
    '3.2. Feito o pagamento e dado início ao processo/serviço, NÃO HÁ DEVOLUÇÃO dos valores pagos correspondentes aos serviços já prestados ou iniciados, ao trabalho já realizado e aos custos já incorridos pela CONTRATADA, ainda que o CONTRATANTE desista, interrompa o envio de documentos ou o resultado pretendido não seja alcançado por decisão de autoridade pública.',
    '3.3. Se o CONTRATANTE desistir antes de qualquer início de execução e antes de incorridos custos, poderá pedir o cancelamento por escrito; nesse caso, eventual devolução observará a cláusula 3.4.',
    '3.4. Nada neste contrato afasta direitos irrenunciáveis do consumidor previstos na lei aplicável (incluindo, quando aplicáveis, o direito de livre resolução em contratos à distância na União Europeia e as normas do Código de Defesa do Consumidor brasileiro). Exercido validamente um direito legal de resolução, o CONTRATANTE reconhece que deverá pagar proporcionalmente pelos serviços já prestados até à comunicação da resolução, nos termos da lei.',
    '',
    '4. OBRIGAÇÕES DO CONTRATANTE',
    '4.1. Fornecer informações e documentos verdadeiros, completos e dentro dos prazos pedidos. Atrasos, omissões ou documentos falsos podem inviabilizar o processo sem direito a devolução nos termos da cláusula 3.',
    '',
    '5. PRAZOS E COMUNICAÇÃO',
    '5.1. Prazos de autoridades públicas não são controlados pela CONTRATADA. A comunicação oficial faz-se pelo e-mail e WhatsApp indicados neste formulário.',
    '',
    '6. DADOS PESSOAIS',
    '6.1. Os dados pessoais são tratados apenas para execução deste contrato e obrigações legais, conforme a Política de Privacidade da plataforma.',
    '',
    '7. ACEITAÇÃO ELETRÔNICA',
    `7.1. O CONTRATANTE declarou, por marcação expressa das caixas de aceitação no formulário, que leu e aceita este contrato e que autoriza o início imediato do serviço após o pagamento, nos termos da cláusula 3.`,
    `7.2. Registo de aceitação: ${data} (hora do dispositivo do CONTRATANTE), nome ${d.nome}, documento ${d.documento}.`,
    '',
    '8. DISPOSIÇÕES FINAIS',
    '8.1. Alterações só valem por escrito. Se alguma cláusula for considerada inválida, as restantes mantêm-se. As partes procurarão resolver divergências de boa-fé antes de qualquer via judicial, sem prejuízo dos direitos legais do consumidor.',
  ]
}

/** Gera PDF real (texto) sem dependências, codificação WinAnsi. */
export function buildContractPdf(d: ContractData, when = new Date()): Blob {
  const lines: string[] = []
  for (const p of contractClauses(d, when)) {
    if (!p) { lines.push(''); continue }
    let rest = p
    while (rest.length > 92) {
      let cut = rest.lastIndexOf(' ', 92); if (cut < 40) cut = 92
      lines.push(rest.slice(0, cut)); rest = rest.slice(cut).trimStart()
    }
    lines.push(rest)
  }
  const perPage = 46, pages: string[][] = []
  for (let i = 0; i < lines.length; i += perPage) pages.push(lines.slice(i, i + perPage))
  const esc = (s: string) => s.replace(/\\/g, '\\\\').replace(/\(/g, '\\(').replace(/\)/g, '\\)')
  const objects: string[] = []
  const pageIds = pages.map((_, i) => 4 + i * 2)
  objects[1] = '<< /Type /Catalog /Pages 2 0 R >>'
  objects[2] = `<< /Type /Pages /Kids [${pageIds.map(id => `${id} 0 R`).join(' ')}] /Count ${pages.length} >>`
  objects[3] = '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>'
  pages.forEach((page, i) => {
    const content = ['BT /F1 10.5 Tf 14 TL 48 792 Td',
      ...page.map(l => `(${esc(l)}) Tj T*`), 'ET'].join('\n')
    objects[4 + i * 2] = `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 3 0 R >> >> /Contents ${5 + i * 2} 0 R >>`
    objects[5 + i * 2] = `<< /Length ${latin1(content).length} >>\nstream\n${content}\nendstream`
  })
  let pdf = '%PDF-1.4\n'; const offsets: number[] = []
  for (let i = 1; i < objects.length; i++) {
    offsets[i] = latin1(pdf).length
    pdf += `${i} 0 obj\n${objects[i]}\nendobj\n`
  }
  const xref = latin1(pdf).length
  pdf += `xref\n0 ${objects.length}\n0000000000 65535 f \n`
  for (let i = 1; i < objects.length; i++) pdf += `${String(offsets[i]).padStart(10, '0')} 00000 n \n`
  pdf += `trailer\n<< /Size ${objects.length} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`
  return new Blob([latin1(pdf)], { type: 'application/pdf' })
}

function latin1(s: string): Uint8Array {
  const map: Record<string, number> = { '—': 0x97, '–': 0x96, '“': 0x93, '”': 0x94, '‘': 0x91, '’': 0x92, '€': 0x80 }
  const out = new Uint8Array(s.length)
  for (let i = 0; i < s.length; i++) {
    const c = s.charCodeAt(i)
    out[i] = c < 256 ? c : (map[s[i]] ?? 0x3f)
  }
  return out
}
