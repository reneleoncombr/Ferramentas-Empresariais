export type LeadStatus = 'novo' | 'contatado' | 'proposta_enviada' | 'reuniao_marcada' | 'ganho' | 'perdido';

export interface LeadSocial {
  platform: string;
  url: string;
}

export interface LeadEnrichment {
  description: string;
  predictedEmails: string[];
  predictedSocials: LeadSocial[];
  targetPersonas: string[];
  painPoints: string[];
  businessPitchPoints: string[];
  _isFallback?: boolean;
  _fallbackReason?: string;
}

export interface LeadProposal {
  emailSubject: string;
  emailBody: string;
  coldCallScript: string;
  socialDm: string;
}

export interface AuditScore {
  performance: number;
  seo: number;
  mobile: number;
  cro: number;
}

export interface AuditHighlight {
  title: string;
  desc: string;
  status: 'good' | 'warning' | 'danger';
}

export interface AuditRecommendation {
  action: string;
  impact: string;
  effort: string;
  area: string;
}

export interface LeadWebsiteAudit {
  siteUrl: string;
  scores: AuditScore;
  techStack: string[];
  highlights: AuditHighlight[];
  recommendations: AuditRecommendation[];
  overallSummary: string;
  _isFallback?: boolean;
  _fallbackReason?: string;
}

export interface Lead {
  id: string; // Google Place ID or UUID
  name: string;
  address: string;
  phone: string;
  website: string;
  types: string[];
  rating?: number;
  userRatingsTotal?: number;
  latitude: number;
  longitude: number;
  status: LeadStatus;
  notes: string;
  enrichment?: LeadEnrichment;
  proposal?: LeadProposal;
  websiteAudit?: LeadWebsiteAudit;
  createdAt: string;
  lastContactedAt?: string;
  customValueProposition?: string;
  salesTone?: 'profissional' | 'amigavel' | 'urgente' | 'ousado';
}

export interface MapsSearchResult {
  placeId: string;
  name: string;
  address: string;
  phone?: string;
  website?: string;
  latitude: number;
  longitude: number;
  rating?: number;
  userRatingsTotal?: number;
  types: string[];
}

export interface CrmStats {
  totalLeads: number;
  novo: number;
  contatado: number;
  proposta_enviada: number;
  reuniao_marcada: number;
  ganho: number;
  perdido: number;
  conversionRate: number;
}
