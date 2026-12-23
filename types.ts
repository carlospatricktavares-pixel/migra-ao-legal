export type AppRole = 'immigrant' | 'lawyer' | 'relocation' | 'influencer' | 'company' | 'recruiter' | 'travel_agency' | 'commercial' | 'car_dealer' | 'admin'
export type PartnerStatus = 'pending' | 'approved' | 'rejected' | 'suspended'

export const roleLabels: Record<AppRole, string> = {
  immigrant: 'Imigrante', lawyer: 'Advogado', relocation: 'Relocation',
  influencer: 'Influencer', company: 'Empresa', recruiter: 'Recrutador',
  travel_agency: 'Agência de passagens', commercial: 'Comercial / Vendedor',
  car_dealer: 'Stand de carros', admin: 'Administrador'
}

export const partnerRoles = ['lawyer', 'relocation', 'travel_agency', 'commercial', 'car_dealer', 'influencer', 'company', 'recruiter'] as const
export type PartnerType = (typeof partnerRoles)[number]

export const partnerPlural: Record<PartnerType, string> = {
  lawyer: 'Advogados', relocation: 'Relocation', travel_agency: 'Agências de passagens',
  commercial: 'Comerciais e vendedores', car_dealer: 'Stands de carros',
  influencer: 'Influencers', company: 'Empresas', recruiter: 'Recrutadores'
}

export const statusLabels: Record<PartnerStatus, string> = {
  pending: 'Em análise', approved: 'Aprovado', rejected: 'Rejeitado', suspended: 'Suspenso'
}

/** Ordem de prioridade para escolher o painel principal quando o utilizador tem vários papéis. */
export const rolePriority: AppRole[] = ['admin', 'company', 'recruiter', 'travel_agency', 'commercial', 'car_dealer', 'lawyer', 'relocation', 'influencer', 'immigrant']

export const countryNames: Record<string, string> = { BR: 'Brasil', PT: 'Portugal', ES: 'Espanha' }
export const countryFlags: Record<string, string> = { BR: '🇧🇷', PT: '🇵🇹', ES: '🇪🇸' }

export interface Guide {
  id: string
  country_code: string
  title: string
  slug: string
  summary: string | null
  content?: string
  category: string | null
  official_source_url: string | null
  last_verified_at: string | null
  status?: 'draft' | 'published' | 'archived'
  created_at?: string
}

export interface Job {
  id: string
  company_name?: string | null
  title: string
  description: string
  country_code: string | null
  city: string | null
  employment_type: string | null
  salary_min: number | null
  salary_max: number | null
  currency: string | null
  work_authorization_note: string | null
  status: 'draft' | 'pending' | 'published' | 'closed' | 'rejected'
  rejection_reason?: string | null
  created_at: string
  company_user_id?: string
}

export interface PublicPartner {
  id: string
  partner_type: PartnerType
  business_name: string | null
  country: string | null
  description: string | null
  photo_path: string | null
  sales_url?: string | null
}

export interface JourneyTask {
  id: string
  title: string
  done: boolean
  country_code: string | null
  sort_order: number
}

export const defaultTasks: Record<string, string[]> = {
  PT: [
    'Confirmar nas fontes oficiais o visto ou autorização de residência adequado ao teu objetivo',
    'Verificar a validade do passaporte',
    'Reunir certidões e comprovativos (confirmar se exigem apostila e tradução)',
    'Contratar seguro de saúde para a viagem e para o início da estadia',
    'Organizar alojamento para a chegada',
    'Pedir o NIF (número de identificação fiscal)',
    'Abrir conta bancária',
    'Registar-te na Segurança Social e no centro de saúde da tua zona'
  ],
  ES: [
    'Confirmar nas fontes oficiais o visto ou autorização de residência adequado ao teu objetivo',
    'Verificar a validade do passaporte',
    'Reunir certidões e comprovativos (confirmar se exigem apostila e tradução)',
    'Contratar seguro de saúde para a viagem e para o início da estadia',
    'Organizar alojamento para a chegada',
    'Solicitar o NIE (número de identidade de estrangeiro)',
    'Fazer o empadronamiento no município de residência',
    'Pedir a tarjeta sanitaria',
    'Abrir conta bancária'
  ]
}

export function slugify(text: string) {
  return text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 80)
}
