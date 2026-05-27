import React, { useState, useEffect } from 'react';
import { 
  Compass, Users, TrendingUp, Sparkles, MapPin, Search, Plus, 
  HelpCircle, Shield, Check, Database, Award, Briefcase, ChevronRight
} from 'lucide-react';
import { Lead, LeadStatus, CrmStats, MapsSearchResult } from './types';
import CrmDashboard from './components/CrmDashboard';
import LeadDetails from './components/LeadDetails';
import LeadMapSearch from './components/LeadMapSearch';
import StatsOverview from './components/StatsOverview';

// Retrieve global API credentials injected securely on compiling
const API_KEY =
  process.env.GOOGLE_MAPS_PLATFORM_KEY ||
  (import.meta as any).env?.VITE_GOOGLE_MAPS_PLATFORM_KEY ||
  '';
const hasValidKey = Boolean(API_KEY) && API_KEY !== 'YOUR_API_KEY';

// Default initial high-fidelity mock leads to let users trial CRM proposal automation instantly
const defaultInitialLeads: Lead[] = [
  {
    id: 'sp_lead_1',
    name: 'Clínica Odonto Paulista',
    address: 'Av. Paulista, 1500 - Bela Vista, São Paulo - SP',
    phone: '+55 (11) 3284-5500',
    website: 'https://odontopaulistaclinica.com.br',
    types: ['dentista', 'health'],
    latitude: -23.5615,
    longitude: -46.6559,
    status: 'novo',
    notes: 'Site atual deles é antigo, lento no mobile e não possui pixel ou formulário estruturado. Ótimo lead para vender reestruturação de site + Google Maps Ads de implantes.',
    createdAt: new Date().toISOString(),
    customValueProposition: 'Criação de site ultraveloz integrado com agendador de consultas WhatsApp e campanha local no Google Ads focada em implantes.',
    salesTone: 'profissional',
    enrichment: {
      description: 'Clínica odontológica privada focado em ortopedia e reabilitação estética. Excelente localização, mas sem presença digital otimizada.',
      predictedEmails: ['contato@odontopaulistaclinica.com.br', 'financeiro@odontopaulistaclinica.com.br'],
      predictedSocials: [
        { platform: 'Instagram', url: 'instagram.com/odontopaulistaclinica' },
        { platform: 'Facebook', url: 'facebook.com/odontopaulistaclinica' }
      ],
      targetPersonas: ['Dr. Roberto (Sócio Fundador)', 'Gerente de Atendimento'],
      painPoints: [
        'Sem tag de remarketing instalada e poucas avaliações locais.',
        'Site lento reduz conversão de anúncios em celulares.',
        'Não possui link de formulário direto de alta conversão para clínica.'
      ],
      businessPitchPoints: [
        'Mostrar a diferença de visualizações no Maps em relação ao concorrente mais próximo.',
        'Garantir integração direta com WhatsApp comercial.',
        'Oferecer página de aterrisagem isolada de implantes para aumentar ROI.'
      ]
    }
  },
  {
    id: 'sp_lead_2',
    name: 'Iron Club Academia & Fitness',
    address: 'Alameda Santos, 900 - Cerqueira César, São Paulo - SP',
    phone: '+55 (11) 3105-8899',
    website: 'https://ironclubacademia.com.br',
    types: ['academia', 'gym'],
    latitude: -23.5684,
    longitude: -46.6508,
    status: 'contatado',
    notes: 'Fizemos primeiro contato por telefone. Falaram com a recepcionista Márcia. O proprietário chama-se Henrique e costuma ver propostas por email na segunda-feira.',
    createdAt: new Date().toISOString(),
    customValueProposition: 'Criação de anúncios em vídeo no Instagram e TikTok focados em moradores num raio de 2km da academia com bônus de matrícula grátis.',
    salesTone: 'amigavel',
    enrichment: {
      description: 'Academia de bairro de médio porte focada em musculação tradicional e treinos funcionais.',
      predictedEmails: ['comercial@ironclubacademia.com.br', 'henrique@ironclubacademia.com.br'],
      predictedSocials: [
        { platform: 'Instagram', url: 'instagram.com/ironclubacademia' }
      ],
      targetPersonas: ['Henrique (Proprietário / Gestor)', 'Coordenador Técnico'],
      painPoints: [
        'Perda de alunos novos para grandes redes de academias próximas.',
        'Instagram ativo mas sem anúncios pagos impulsionando planos de matrícula.',
        'Baixo volume de avaliações digitais comparado com academias corporativas.'
      ],
      businessPitchPoints: [
        'Oferecer funil de convite de aula experimental grátis geolocalizado.',
        'Mostrar que campanhas hiper-locais de R$ 15/dia captam dezenas de mensais.',
        'Anunciar diretamente para funcionários das empresas ao redor.'
      ]
    }
  }
];

export default function App() {
  const [activeTab, setActiveTab] = useState<'map' | 'crm' | 'stats'>('map');
  const [leads, setLeads] = useState<Lead[]>([]);
  const [selectedLead, setSelectedLead] = useState<Lead | null>(null);

  // Load leads from storage on mount
  useEffect(() => {
    try {
      const saved = localStorage.getItem('maps_crm_leads');
      if (saved) {
        setLeads(JSON.parse(saved));
      } else {
        // Hydrate default mock lists
        setLeads(defaultInitialLeads);
        localStorage.setItem('maps_crm_leads', JSON.stringify(defaultInitialLeads));
      }
    } catch (e) {
      console.error('Error reading localStorage leads:', e);
      setLeads(defaultInitialLeads);
    }
  }, []);

  // Sync state changes with localStorage
  const saveLeadsToStorage = (newLeads: Lead[]) => {
    setLeads(newLeads);
    localStorage.setItem('maps_crm_leads', JSON.stringify(newLeads));
  };

  // Select a lead and auto jump to CRM tab to focus on it
  const handleSelectLeadFromMapSearch = (leadId: string) => {
    const target = leads.find(l => l.id === leadId);
    if (target) {
      setSelectedLead(target);
      setActiveTab('crm');
    }
  };

  // Add multiple leads gathered from Maps component
  const handleAddLeadsFromMaps = (newLeads: MapsSearchResult[]) => {
    const updatedLeads = [...leads];
    
    newLeads.forEach(item => {
      // Avoid duplicates
      if (!updatedLeads.some(l => l.id === item.placeId)) {
        updatedLeads.push({
          id: item.placeId,
          name: item.name,
          address: item.address,
          phone: item.phone || '',
          website: item.website || '',
          types: item.types,
          rating: item.rating,
          userRatingsTotal: item.userRatingsTotal,
          latitude: item.latitude,
          longitude: item.longitude,
          status: 'novo',
          notes: 'Carregado automaticamente via Scanner do Google Maps.',
          createdAt: new Date().toISOString(),
          customValueProposition: 'Criação de site de alta conversão integrado com agendador de consultas WhatsApp e campanhas geolocalizadas em redes sociais.',
          salesTone: 'profissional'
        });
      }
    });

    saveLeadsToStorage(updatedLeads);
  };

  // Add manually typed lead
  const handleAddManualLead = (leadDetails: Omit<Lead, 'id' | 'createdAt'>) => {
    const newLead: Lead = {
      ...leadDetails,
      id: `manual_${Date.now()}`,
      createdAt: new Date().toISOString()
    };
    const updated = [newLead, ...leads];
    saveLeadsToStorage(updated);
    setSelectedLead(newLead);
  };

  // Remove lead from CRM
  const handleDeleteLead = (id: string) => {
    const updated = leads.filter(l => l.id !== id);
    saveLeadsToStorage(updated);
    if (selectedLead?.id === id) {
      setSelectedLead(null);
    }
  };

  // Update notes of a lead
  const handleUpdateNotes = (id: string, notesText: string) => {
    const updated = leads.map(l => {
      if (l.id === id) {
        return { ...l, notes: notesText };
      }
      return l;
    });
    saveLeadsToStorage(updated);

    // Sync selected
    if (selectedLead && selectedLead.id === id) {
      setSelectedLead({ ...selectedLead, notes: notesText });
    }
  };

  // Update lead pipeline status
  const handleUpdateStatus = (id: string, newStatus: LeadStatus) => {
    const updated = leads.map(l => {
      if (l.id === id) {
        return { ...l, status: newStatus };
      }
      return l;
    });
    saveLeadsToStorage(updated);

    // Sync selected
    if (selectedLead && selectedLead.id === id) {
      setSelectedLead({ ...selectedLead, status: newStatus });
    }
  };

  // Update lead value proposition & tone parameters
  const handleUpdateValueProposition = (
    id: string, 
    valuePropText: string, 
    toneSelect: 'profissional' | 'amigavel' | 'urgente' | 'ousado'
  ) => {
    const updated = leads.map(l => {
      if (l.id === id) {
        return { ...l, customValueProposition: valuePropText, salesTone: toneSelect };
      }
      return l;
    });
    saveLeadsToStorage(updated);

    // Sync selected
    if (selectedLead && selectedLead.id === id) {
      setSelectedLead({ ...selectedLead, customValueProposition: valuePropText, salesTone: toneSelect });
    }
  };

  // Update lead fields and save
  const handleUpdateLead = (updatedLead: Lead) => {
    const updated = leads.map(l => (l.id === updatedLead.id ? updatedLead : l));
    saveLeadsToStorage(updated);
    if (selectedLead && selectedLead.id === updatedLead.id) {
      setSelectedLead(updatedLead);
    }
  };

  // Set of save IDs for lookup verification
  const crmLeadIds = new Set<string>(leads.map(l => l.id));

  // Compute CRM pipeline metrics
  const crmStats: CrmStats = {
    totalLeads: leads.length,
    novo: leads.filter(l => l.status === 'novo').length,
    contatado: leads.filter(l => l.status === 'contatado').length,
    proposta_enviada: leads.filter(l => l.status === 'proposta_enviada').length,
    reuniao_marcada: leads.filter(l => l.status === 'reuniao_marcada').length,
    ganho: leads.filter(l => l.status === 'ganho').length,
    perdido: leads.filter(l => l.status === 'perdido').length,
    conversionRate: leads.length > 0 
      ? (leads.filter(l => l.status === 'ganho').length / leads.length) * 100 
      : 0
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col font-sans text-slate-850" id="app_root">
      {/* Top Main Navigation Header */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-40 px-6 py-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="p-2.5 bg-emerald-600 text-white rounded-lg shadow-sm">
            <Compass className="w-5.5 h-5.5" />
          </div>
          <div>
            <h1 className="text-lg font-bold tracking-tight text-slate-900 flex items-center gap-1.5">
              LeadMap Pro
            </h1>
            <p className="text-xs text-slate-500 mt-0.5">Scraper de negócios locais via Google Maps & Enriquecimento de Contatos por IA.</p>
          </div>
        </div>

        {/* Google Maps Credentials State info */}
        <div className="flex items-center gap-4">
          <div className="text-right hidden sm:block">
            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider leading-none">Chave de Mapas</p>
            <p className="text-xs font-semibold text-slate-700 mt-1">
              {hasValidKey ? 'Oficial Ativa' : 'Pendente (Insira a Chave)'}
            </p>
          </div>
          <div className={`w-3 h-3 rounded-full ${hasValidKey ? 'bg-emerald-500 animate-pulse' : 'bg-rose-500 animate-pulse'}`} title={hasValidKey ? 'Chave ativa conectada' : 'Aguardando chave nos Secrets'}></div>
        </div>
      </header>

      {/* Primary Workspace Navigation tabs */}
      <div className="bg-slate-900 border-b border-slate-800 flex justify-center py-2 px-4 shadow-sm">
        <nav className="flex gap-2 p-1.5 max-w-lg w-full md:w-auto" aria-label="Tabs">
          <button
            onClick={() => setActiveTab('map')}
            className={`flex items-center justify-center gap-2 px-4 py-2 text-xs font-bold rounded-md transition-all ${
              activeTab === 'map' 
                ? 'bg-emerald-600 text-white shadow-sm border border-emerald-500/20' 
                : 'text-slate-400 hover:text-white bg-transparent'
            }`}
          >
            <Compass className="w-4 h-4" />
            Scanner de Mapa
          </button>

          <button
            onClick={() => setActiveTab('crm')}
            className={`flex items-center justify-center gap-2 px-4 py-2 text-xs font-bold rounded-md transition-all ${
              activeTab === 'crm' 
                ? 'bg-emerald-600 text-white shadow-sm border border-emerald-500/20' 
                : 'text-slate-400 hover:text-white bg-transparent'
            }`}
          >
            <Users className="w-4 h-4" />
            CRM e Pipeline
          </button>

          <button
            onClick={() => setActiveTab('stats')}
            className={`flex items-center justify-center gap-2 px-4 py-2 text-xs font-bold rounded-md transition-all ${
              activeTab === 'stats' 
                ? 'bg-emerald-600 text-white shadow-sm border border-emerald-500/20' 
                : 'text-slate-400 hover:text-white bg-transparent'
            }`}
          >
            <TrendingUp className="w-4 h-4" />
            Métricas de Vendas
          </button>
        </nav>
      </div>

      {/* Main Viewport Content block */}
      <main className="flex-1 max-w-7xl w-full mx-auto p-4 flex flex-col md:overflow-hidden h-full">
        {activeTab === 'map' && (
          <div className="flex-1" id="tab_map_viewport">
            <LeadMapSearch 
              apiKey={API_KEY} 
              hasValidKey={hasValidKey} 
              onAddLeads={handleAddLeadsFromMaps}
              crmLeadIds={crmLeadIds}
            />
          </div>
        )}

        {activeTab === 'crm' && (
          <div className="flex-grow grid grid-cols-1 lg:grid-cols-2 gap-4 h-full" id="tab_crm_viewport">
            {/* Left Col: CRM Leads lists */}
            <div className="h-full">
              <CrmDashboard 
                leads={leads}
                selectedLead={selectedLead}
                onSelectLead={setSelectedLead}
                onUpdateStatus={handleUpdateStatus}
                onDeleteLead={handleDeleteLead}
                onAddManualLead={handleAddManualLead}
              />
            </div>

            {/* Right Col: Details / Outbound Proposer suite */}
            <div className="h-full">
              <LeadDetails 
                lead={selectedLead}
                onUpdateNotes={handleUpdateNotes}
                onUpdateStatus={handleUpdateStatus}
                onUpdateValueProposition={handleUpdateValueProposition}
                onUpdateLead={handleUpdateLead}
              />
            </div>
          </div>
        )}

        {activeTab === 'stats' && (
          <div className="flex-1 overflow-y-auto" id="tab_analytics_viewport">
            {/* KPI summary metrics and funnel graphics */}
            <StatsOverview stats={crmStats} leads={leads} />
          </div>
        )}
      </main>

      {/* Footer Instructions Helper */}
      <footer className="bg-white border-t border-gray-100 py-3.5 px-4 text-center mt-auto">
        {!hasValidKey && (
          <div className="max-w-2xl mx-auto bg-amber-50 p-3 rounded-lg border border-amber-250 text-xs text-amber-900 space-y-1.5 leading-relaxed text-left inline-block">
            <p className="font-bold flex items-center gap-1">
              <Shield className="w-4 h-4 text-amber-600 shrink-0" />
              Configuração Técnica do Google Maps Platform pendente
            </p>
            <p className="text-[11px] text-amber-800">
              Para usar o Google Maps oficial integrado em tempo real: Obtenha uma chave do Google Cloud Console e configure a variável de ambiente <code className="bg-amber-100 px-1 py-0.5 rounded font-mono text-emerald-800">GOOGLE_MAPS_PLATFORM_KEY</code> no painel de <strong>Settings (Engrenagem no topo direito) &gt; Secrets</strong> e pressione enter. O app reconstruirá sozinho.
            </p>
          </div>
        )}
        <div className="text-[10px] text-gray-400 mt-2 font-medium">
          Buscador de Leads & CRM Inteligente • Powered by Gemini AI • 2026
        </div>
      </footer>
    </div>
  );
}
