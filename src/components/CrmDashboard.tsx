import React, { useState } from 'react';
import { 
  Search, Filter, Trash2, Phone, Mail, Globe, MapPin, Sparkles, 
  CheckCircle, ArrowRight, User, Plus, Info, MessageSquare, AlertCircle, PhoneCall
} from 'lucide-react';
import { Lead, LeadStatus } from '../types';

interface CrmDashboardProps {
  leads: Lead[];
  selectedLead: Lead | null;
  onSelectLead: (lead: Lead) => void;
  onUpdateStatus: (id: string, status: LeadStatus) => void;
  onDeleteLead: (id: string) => void;
  onAddManualLead: (lead: Omit<Lead, 'id' | 'createdAt'>) => void;
}

const statusLabels: Record<LeadStatus, { label: string, color: string, bg: string, border: string }> = {
  novo: { label: 'Novo', color: 'text-amber-700 bg-amber-50 border-amber-200', bg: 'bg-amber-50', border: 'border-amber-200' },
  contatado: { label: 'Contatado', color: 'text-sky-700 bg-sky-50 border-sky-200', bg: 'bg-sky-50', border: 'border-sky-200' },
  proposta_enviada: { label: 'Proposta Enviada', color: 'text-indigo-700 bg-indigo-50 border-indigo-200', bg: 'bg-indigo-50', border: 'border-indigo-200' },
  reuniao_marcada: { label: 'Reunião Marcada', color: 'text-purple-700 bg-purple-50 border-purple-200', bg: 'bg-purple-50', border: 'border-purple-200' },
  ganho: { label: 'Ganho (Fechado)', color: 'text-emerald-700 bg-emerald-50 border-emerald-200', bg: 'bg-emerald-50', border: 'border-emerald-200' },
  perdido: { label: 'Perdido', color: 'text-slate-600 bg-slate-100 border-slate-300', bg: 'bg-slate-100', border: 'border-slate-300' }
};

export default function CrmDashboard({
  leads,
  selectedLead,
  onSelectLead,
  onUpdateStatus,
  onDeleteLead,
  onSubmitManualLead = () => {},
  onAddManualLead
}: CrmDashboardProps & { onSubmitManualLead?: () => void }) {
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [showAddModal, setShowAddModal] = useState(false);

  // Form states for manual lead addition
  const [newLeadName, setNewLeadName] = useState('');
  const [newLeadPhone, setNewLeadPhone] = useState('');
  const [newLeadWebsite, setNewLeadWebsite] = useState('');
  const [newLeadAddress, setNewLeadAddress] = useState('');
  const [newLeadType, setNewLeadType] = useState('dentista');
  const [newLeadNotes, setNewLeadNotes] = useState('');

  // Extract all unique business types for filters
  const allCategories = Array.from(
    new Set(leads.flatMap(l => l.types.map(t => t.toLowerCase())))
  ).filter(t => t && t.trim() !== '');

  const filteredLeads = leads.filter(lead => {
    const matchesSearch = 
      lead.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      lead.address.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (lead.phone && lead.phone.includes(searchTerm)) ||
      (lead.website && lead.website.toLowerCase().includes(searchTerm.toLowerCase()));

    const matchesStatus = statusFilter === 'all' || lead.status === statusFilter;
    const matchesCategory = categoryFilter === 'all' || lead.types.some(t => t.toLowerCase() === categoryFilter.toLowerCase());

    return matchesSearch && matchesStatus && matchesCategory;
  });

  const handleCreateManualLead = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newLeadName.trim()) return;

    onAddManualLead({
      name: newLeadName,
      phone: newPhoneValue(newLeadPhone),
      website: newLeadWebsite,
      address: newLeadAddress || 'Endereço manual',
      types: [newLeadType || 'Outro'],
      latitude: -23.55052, // Default SP coords if manual
      longitude: -46.633308,
      status: 'novo',
      notes: newLeadNotes
    });

    // Reset fields
    setNewLeadName('');
    setNewLeadPhone('');
    setNewLeadWebsite('');
    setNewLeadAddress('');
    setNewLeadNotes('');
    setShowAddModal(false);
  };

  const newPhoneValue = (raw: string) => {
    return raw.trim() || '';
  };

  return (
    <div className="flex flex-col h-full bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden" id="dashboard_container">
      {/* Tab Header / Actions */}
      <div className="p-4 border-b border-slate-100 flex flex-col md:flex-row md:items-center justify-between gap-4 bg-slate-50/50">
        <div>
          <h2 className="text-sm font-bold text-slate-800 flex items-center gap-2">
            Discovered Leads
            <span className="text-[10px] font-bold py-0.5 px-2 bg-slate-200 text-slate-600 rounded">
              {filteredLeads.length} de {leads.length} leads
            </span>
          </h2>
          <p className="text-xs text-slate-500 mt-1">Gerencie o pipeline comercial, registre notas, enriqueça com IA e dispare propostas.</p>
        </div>

        <button
          onClick={() => setShowAddModal(true)}
          className="flex items-center justify-center gap-2 px-4 py-2 text-xs font-semibold bg-emerald-600 text-white rounded hover:bg-emerald-700 transition"
          id="btn_add_manual"
        >
          <Plus className="w-4 h-4" />
          Adicionar Lead Manual
        </button>
      </div>

      {/* Filters Bench */}
      <div className="p-4 border-b border-slate-100 grid grid-cols-1 sm:grid-cols-3 gap-3 bg-white" id="crm_filters_bench">
        {/* Search */}
        <div className="relative">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input
            type="text"
            placeholder="Buscar por nome, telefone ou site..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-9 pr-3 py-1.5 text-xs text-slate-800 border border-slate-200 rounded focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 transition-colors bg-white placeholder-slate-400"
          />
        </div>

        {/* Status Filter */}
        <div className="flex items-center gap-1.5">
          <Filter className="h-3.5 w-3.5 text-slate-400 shrink-0" />
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="w-full bg-white border border-slate-200 rounded py-1.5 px-2 text-xs text-slate-700 focus:outline-none focus:border-emerald-500"
          >
            <option value="all">Sinalizar: Todos os Status</option>
            {Object.entries(statusLabels).map(([key, value]) => (
              <option key={key} value={key}>{value.label}</option>
            ))}
          </select>
        </div>

        {/* Category Filter */}
        <div className="flex items-center gap-1.5">
          <Filter className="h-3.5 w-3.5 text-slate-400 shrink-0" />
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="w-full bg-white border border-slate-200 rounded py-1.5 px-2 text-xs text-slate-700 focus:outline-none focus:border-emerald-500"
          >
            <option value="all">Segmento: Todos</option>
            {allCategories.map(cat => (
              <option key={cat} value={cat}>{cat.charAt(0).toUpperCase() + cat.slice(1)}</option>
            ))}
          </select>
        </div>
      </div>

      {/* CRM Lead Cards list */}
      <div className="flex-1 overflow-y-auto divide-y divide-slate-100" id="crm_leads_cards_list">
        {filteredLeads.length === 0 ? (
          <div className="flex flex-col items-center justify-center p-12 text-center h-full bg-slate-50/20">
            <AlertCircle className="w-8 h-8 text-slate-300 mb-2" />
            <p className="text-sm font-semibold text-slate-700">Nenhum lead encontrado</p>
            <p className="text-xs text-slate-400 max-w-sm mt-1">Configure o filtro ou explore o mapa ao lado para pesquisar negócios locais e adicioná-los automaticamente ao CRM.</p>
          </div>
        ) : (
          filteredLeads.map((lead) => {
            const isSelected = selectedLead?.id === lead.id;
            const statusStyle = statusLabels[lead.status];

            return (
              <div 
                key={lead.id}
                onClick={() => onSelectLead(lead)}
                className={`p-4 transition cursor-pointer hover:bg-emerald-50/30 flex flex-col md:flex-row justify-between items-start md:items-center gap-3 ${
                  isSelected ? 'bg-emerald-50/20 border-l-4 border-emerald-500 pl-3 md:pl-3' : 'border-l-4 border-transparent'
                }`}
              >
                {/* Lead Identification */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1.5">
                    <span className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded border ${statusStyle.color}`}>
                      {statusStyle.label}
                    </span>
                    {lead.enrichment && (
                      <span className="flex items-center gap-0.5 text-[10px] font-semibold bg-amber-50 text-amber-700 border border-amber-200 px-1.5 py-0.5 rounded">
                        <Sparkles className="w-2.5 h-2.5" /> IA Enriquecido
                      </span>
                    )}
                    {lead.proposal && (
                      <span className="text-[10px] bg-purple-50 text-purple-700 border border-purple-200 px-1.5 py-0.5 rounded font-semibold">
                        Proposta Ativa
                      </span>
                    )}
                  </div>

                  <h3 className="text-sm font-bold text-slate-900 truncate">
                    {lead.name}
                  </h3>

                  {/* Badges / Contacts */}
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 mt-1 text-[11px] text-slate-500">
                    <span className="flex items-center gap-1">
                      <MapPin className="w-3 h-3 text-slate-400 shrink-0" />
                      <span className="truncate max-w-[200px] md:max-w-[300px]">{lead.address}</span>
                    </span>
                    {lead.phone && (
                      <span className="flex items-center gap-1 font-mono text-emerald-700 font-medium">
                        <Phone className="w-3 h-3 text-slate-400 shrink-0" />
                        {lead.phone}
                      </span>
                    )}
                    {lead.website && (
                      <span className="flex items-center gap-1 text-slate-600 hover:underline">
                        <Globe className="w-3 h-3 text-slate-400 shrink-0" />
                        <span className="truncate max-w-[120px]">{lead.website.replace(/https?:\/\/(www\.)?/, '')}</span>
                      </span>
                    )}
                  </div>
                </div>

                {/* Status Switcher & Delete Action */}
                <div onClick={(e) => e.stopPropagation()} className="flex items-center gap-2 self-stretch md:self-auto justify-between md:justify-end border-t border-slate-150 pt-2.5 md:pt-0 md:border-transparent">
                  {/* Quick Select Status */}
                  <select
                    value={lead.status}
                    onChange={(e) => onUpdateStatus(lead.id, e.target.value as LeadStatus)}
                    className="bg-white border border-slate-200 rounded px-2 py-1 text-xs text-slate-700 focus:outline-none focus:ring-1 focus:ring-emerald-500"
                  >
                    {Object.entries(statusLabels).map(([key, value]) => (
                      <option key={key} value={key}>{value.label}</option>
                    ))}
                  </select>

                  <button
                    onClick={() => onDeleteLead(lead.id)}
                    className="p-1 text-slate-400 hover:text-red-500 transition rounded hover:bg-slate-100"
                    title="Excluir lead"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>

                  <ArrowRight className="w-4 h-4 text-slate-300 hidden md:block shrink-0" />
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Manual Input Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/60 flex items-center justify-center p-4 backdrop-blur-sm">
          <div className="bg-white rounded-xl shadow-xl border border-slate-200 w-full max-w-md overflow-hidden">
            <div className="p-4 bg-slate-50 border-b border-slate-100 flex justify-between items-center">
              <h3 className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
                <Plus className="w-4 h-4 text-emerald-600" />
                Novo Lead Comercial
              </h3>
              <button 
                onClick={() => setShowAddModal(false)}
                className="text-slate-400 hover:text-slate-600 text-sm font-semibold"
              >
                Cancelar
              </button>
            </div>

            <form onSubmit={handleCreateManualLead} className="p-4 space-y-3 bg-white">
              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1">Nome Fantasia / Empresa *</label>
                <input
                  type="text"
                  required
                  value={newLeadName}
                  onChange={(e) => setNewLeadName(e.target.value)}
                  placeholder="Ex: Clínica Sorriso Perfeito"
                  className="w-full px-3 py-1.5 text-xs text-slate-900 border border-slate-200 rounded focus:outline-none focus:ring-1 focus:ring-emerald-500"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1">Telefone / WhatsApp</label>
                <input
                  type="text"
                  value={newLeadPhone}
                  onChange={(e) => setNewLeadPhone(e.target.value)}
                  placeholder="Ex: +55 (11) 99999-9999"
                  className="w-full px-3 py-1.5 text-xs text-slate-900 border border-slate-200 rounded focus:outline-none focus:ring-1 focus:ring-emerald-500 font-mono"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1">Website (URL completa)</label>
                <input
                  type="url"
                  value={newLeadWebsite}
                  onChange={(e) => setNewLeadWebsite(e.target.value)}
                  placeholder="Ex: https://clinicasorriso.com.br"
                  className="w-full px-3 py-1.5 text-xs text-slate-900 border border-slate-200 rounded focus:outline-none focus:ring-1 focus:ring-emerald-500"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1">Endereço Físico</label>
                <input
                  type="text"
                  value={newLeadAddress}
                  onChange={(e) => setNewLeadAddress(e.target.value)}
                  placeholder="Ex: Av. Paulista, 1000 - Bela Vista, São Paulo"
                  className="w-full px-3 py-1.5 text-xs text-slate-900 border border-slate-200 rounded focus:outline-none focus:ring-1 focus:ring-emerald-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1">Segmento Principal</label>
                  <input
                    type="text"
                    value={newLeadType}
                    onChange={(e) => setNewLeadType(e.target.value)}
                    placeholder="Ex: dentista, advocacia"
                    className="w-full px-3 py-1.5 text-xs text-slate-900 border border-slate-200 rounded focus:outline-none focus:ring-1 focus:ring-emerald-500"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1">Tom de Vendas Sugerido</label>
                  <select
                    className="w-full px-2 py-1.5 text-xs text-slate-900 border border-slate-200 rounded focus:outline-none focus:ring-1 focus:ring-emerald-500 bg-white"
                  >
                    <option value="profissional">Profissional</option>
                    <option value="amigavel">Amigável</option>
                    <option value="urgente">Urgente</option>
                    <option value="ousado">Ousado</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1">Observações Internas</label>
                <textarea
                  value={newLeadNotes}
                  onChange={(e) => setNewLeadNotes(e.target.value)}
                  placeholder="Indique os serviços que quer vender para ele ou detalhes observados."
                  rows={2}
                  className="w-full px-3 py-1.5 text-xs text-slate-900 border border-slate-200 rounded focus:outline-none focus:ring-1 focus:ring-emerald-500 text-left"
                />
              </div>

              <div className="pt-2 flex gap-3">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="w-1/2 py-2 text-xs border border-slate-200 text-slate-600 font-bold hover:bg-slate-50 rounded transition"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="w-1/2 py-2 text-xs bg-emerald-600 text-white font-bold hover:bg-emerald-700 rounded transition"
                >
                  Salvar no CRM
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
