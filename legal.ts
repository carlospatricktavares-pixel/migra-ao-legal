/**
 * Identificação legal da plataforma — PREENCHER ANTES DE PUBLICAR.
 * Estes campos aparecem nos Termos e na Política de Privacidade.
 * Não foram inventados dados da empresa: substitui cada valor
 * «[PREENCHER: ...]» pelos dados reais da entidade responsável.
 */
export const LEGAL_IDENTITY = {
  /** Nome legal completo da entidade responsável pela plataforma. */
  entityName: '[PREENCHER: nome legal da entidade responsável]',
  /** Número de identificação fiscal (NIF/NIPC ou CNPJ, conforme o país). */
  taxId: '[PREENCHER: NIF/NIPC ou CNPJ]',
  /** Morada completa da sede. */
  address: '[PREENCHER: morada completa da sede]',
  /** Email oficial de contacto (também para pedidos LGPD/RGPD). */
  contactEmail: '[PREENCHER: email oficial de contacto]',
  /** Telefone oficial de contacto (opcional; apagar a linha se não houver). */
  contactPhone: '[PREENCHER: telefone oficial de contacto]',
  /** Encarregado/responsável pela proteção de dados, se aplicável. */
  dataProtectionContact: '[PREENCHER: contacto de proteção de dados, se aplicável]',
  /** Prazos de conservação dos dados pessoais. */
  retentionPeriods: '[PREENCHER: prazos de conservação dos dados]',
  /** Lista de subcontratantes/fornecedores com acesso a dados. */
  subprocessors: '[PREENCHER: lista de subcontratantes]',
  /** Regras fiscais, faturação e política de reembolso aplicáveis. */
  billingAndRefunds: '[PREENCHER: regras fiscais/faturação e política de reembolso]'
}

/** Data da última revisão da informação migratória publicada no site. */
export const INFO_REVIEWED_AT = 'dezembro de 2026'

/** Fontes oficiais da conferência de dezembro de 2026 (documentário e simulador). */
export const OFFICIAL_SOURCES = [
  { label: 'AIMA — autorização CPLP', url: 'https://aima.gov.pt/pt/noticias/kgljg' },
  { label: 'Diário da República — Lei n.º 61/2025', url: 'https://files.diariodarepublica.pt/gratuitos/1s/2025/10/20400.pdf' },
  { label: 'Portal de Vistos — informação geral', url: 'https://vistos.mne.gov.pt/pt/vistos-nacionais/informacao-geral/' },
  { label: 'Portal de Vistos — meios de subsistência', url: 'https://vistos.mne.gov.pt/pt/vistos-nacionais/documentacao-instrutoria/meios-de-subsistencia' },
  { label: 'Portal de Vistos — documentação de residência', url: 'https://vistos.mne.gov.pt/pt/vistos-nacionais/documentacao-instrutoria/residencia' },
  { label: 'gov.br — obter passaporte comum', url: 'https://www.gov.br/pt-br/servicos/obter-passaporte-comum-para-brasileiro' },
  { label: 'Polícia Federal — novo formulário gov.br', url: 'https://www.gov.br/pf/pt-br/assuntos/noticias/2026/12/pf-lanca-novo-formulario-de-solicitacao-de-passaporte-integrado-ao-gov.br' }
]

/** Fontes oficiais da conferência de dezembro de 2026 (documentário da Espanha). */
export const SPAIN_OFFICIAL_SOURCES = [
  { label: 'Exteriores — Consulado em São Paulo: brasileiros sem visto até 90/180 dias', url: 'http://exteriores.gob.es/Consulados/saopaulo/es/ServiciosConsulares/Paginas/index.aspx?scca=Visados&scco=Brasil&scd=263&scs=Visado+de+estancia+%28visado+Schengen%29' },
  { label: 'BOE — Reglamento de Extranjería (RD 1155/2024)', url: 'https://www.boe.es/buscar/act.php?id=BOE-A-2024-24099&p=20260415&tn=6' },
  { label: 'Inclusión — Portal de Inmigración e folhas de procedimentos', url: 'https://inclusion.gob.es/web/migraciones/w/autorizacion-de-residencia-temporal-por-reagrupacion-familiar' },
  { label: 'Exteriores São Paulo — teletrabalho internacional (nómada digital)', url: 'https://www.exteriores.gob.es/Consulados/saopaulo/es/ServiciosConsulares/Paginas/index.aspx?scca=Visados&scco=Brasil&scd=263&scs=Visados+Nacionales+-+Visado+de+residencia+para+teletrabajo+(n%C3%B3mada+digital' },
  { label: 'SEPE — IPREM e salário mínimo 2026', url: 'https://www.sepe.es/HomeSepe/prestaciones-desempleo/Cuantias-anuales.html' },
  { label: 'Justicia — nacionalidade por residência (ibero-americanos: 2 anos)', url: 'https://www.mjusticia.gob.es/ciudadania/tramites/solicitud-nacionalidad-espanola-residencia' },
  { label: 'gov.br — obter passaporte comum', url: 'https://www.gov.br/pt-br/servicos/obter-passaporte-comum-para-brasileiro' }
]

export const SPAIN_INFO_DISCLAIMER =
  'Conteúdo informativo: não é aconselhamento jurídico e não substitui um advogado colegiado em Espanha. ' +
  'As regras mudam — confirma sempre no consulado espanhol no Brasil e no Portal de Inmigración antes de decidires.'

/** Aviso informativo usado em guias, simulador, documentário e Doutor Legal. */
export const INFO_DISCLAIMER =
  'Conteúdo informativo: não é aconselhamento jurídico e não substitui um advogado registado na Ordem dos Advogados. ' +
  'As regras mudam — confirma sempre no consulado português e na AIMA antes de decidires.'
