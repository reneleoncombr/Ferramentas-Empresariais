import React, { useState, useEffect } from 'react';
import { 
  Sparkles, Phone, Globe, MapPin, Clipboard, Check, Lightbulb, 
  Send, HelpCircle, FileText, Smartphone, RefreshCw, MessageSquare, Tag, Award,
  PhoneCall, Mail
} from 'lucide-react';
import { Lead, LeadStatus, LeadEnrichment, LeadProposal } from '../types';

interface LeadDetailsProps {
  lead: Lead | null;
  onUpdateNotes: (id: string, notes: string) => void;
  onUpdateStatus: (id: string, status: LeadStatus) => void;
  onUpdateValueProposition: (id: string, valueProp: string, tone: 'profissional' | 'amigavel' | 'urgente' | 'ousado') => void;
  onUpdateLead: (lead: Lead) => void;
}

export default function LeadDetails({
  lead,
  onUpdateNotes,
  onUpdateStatus,
  onUpdateValueProposition,
  onUpdateLead
}: LeadDetailsProps) {
  const [notes, setNotes] = useState('');
  const [valueProp, setValueProp] = useState('');
  const [tone, setTone] = useState<'profissional' | 'amigavel' | 'urgente' | 'ousado'>('profissional');
  
  // API loads
  const [enriching, setEnriching] = useState(false);
  const [generatingProposal, setGeneratingProposal] = useState(false);
  const [auditing, setAuditing] = useState(false);
  const [activeProposalTab, setActiveProposalTab] = useState<'email' | 'call' | 'dm'>('email');
  
  // Feedback
  const [copyStatus, setCopyStatus] = useState<Record<string, boolean>>({});
  const [apiError, setApiError] = useState<string | null>(null);

  // Sync state when selected lead changes
  useEffect(() => {
    if (lead) {
      setNotes(lead.notes || '');
      setValueProp(lead.customValueProposition || 'Otimização de posicionamento Google, anúncios locais altamente segmentados e criação de site profissional responsivo para atração de novos clientes.');
      setTone(lead.salesTone || 'profissional');
      setApiError(null);
    }
  }, [lead]);

  if (!lead) {
    return (
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-8 text-center flex flex-col items-center justify-center h-full min-h-[400px]">
        <div className="w-12 h-12 bg-slate-50 text-emerald-600 rounded-full flex items-center justify-center mb-3">
          <Award className="w-6 h-6" />
        </div>
        <h3 className="text-sm font-bold text-slate-800">Nenhum Lead Selecionado</h3>
        <p className="text-xs text-slate-400 max-w-xs mt-2.5 leading-relaxed">Selecione um contato na lista do CRM para visualizar dores da empresa, enriquecer contatos de email, prever redes sociais e gerar scripts automatizados com Inteligência Artificial.</p>
      </div>
    );
  }

  // Handle local save of notes
  const handleSaveNotes = () => {
    onUpdateNotes(lead.id, notes);
    const id = 'save_notes';
    setCopyStatus(prev => ({ ...prev, [id]: true }));
    setTimeout(() => setCopyStatus(prev => ({ ...prev, [id]: false })), 1500);
  };

  // Trigger Gemini API to Enrich Business Leads Contacts
  const handleEnrichLead = async () => {
    setEnriching(true);
    setApiError(null);
    try {
      const response = await fetch('/api/enrich', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: lead.name,
          website: lead.website,
          address: lead.address,
          phone: lead.phone,
          types: lead.types
        })
      });

      if (!response.ok) {
        const errData = await response.json();
        throw new Error(errData.error || 'Falha ao enriquecer lead.');
      }

      const enrichmentData: LeadEnrichment = await response.json();
      
      // Save locally
      lead.enrichment = enrichmentData;
      // Force trigger local update
      onUpdateNotes(lead.id, notes); // Just to notify parent context
    } catch (err: any) {
      console.error(err);
      setApiError(err.message || 'Erro inesperado na chamada da IA.');
    } finally {
      setEnriching(false);
    }
  };

  // Trigger Gemini API to Draft Persuasive Outbound Emails, Script, DMs
  const handleGenerateProposal = async () => {
    if (!lead.enrichment) {
      // Must enrich first or use default values
      await handleEnrichLead();
    }
    
    // Save currently input custom value proposition first
    onUpdateValueProposition(lead.id, valueProp, tone);

    setGeneratingProposal(true);
    setApiError(null);
    try {
      const response = await fetch('/api/proposal', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: lead.name,
          niche: lead.types.join(', '),
          painPoints: lead.enrichment?.painPoints || [],
          valueProposition: valueProp,
          tone: tone,
          pitchPoints: lead.enrichment?.businessPitchPoints || []
        })
      });

      if (!response.ok) {
        const errData = await response.json();
        throw new Error(errData.error || 'Falha ao gerar proposta personalizada.');
      }

      const proposalData: LeadProposal = await response.json();
      lead.proposal = proposalData;
      // Notify parent about change
      onUpdateNotes(lead.id, notes);
    } catch (err: any) {
      console.error(err);
      setApiError(err.message || 'Erro ao gerar proposta inteligente.');
    } finally {
      setGeneratingProposal(false);
    }
  };

  // Trigger Gemini API to Audit and crawl the lead website url
  const handleAuditWebsite = async () => {
    if (!lead || !lead.website) return;
    setAuditing(true);
    setApiError(null);
    try {
      const response = await fetch('/api/audit-website', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: lead.name,
          website: lead.website,
          niche: lead.types.join(', '),
        })
      });

      if (!response.ok) {
        const errData = await response.json();
        throw new Error(errData.error || 'Falha ao analisar o website.');
      }

      const auditData = await response.json();
      const updatedLead = { ...lead, websiteAudit: auditData };
      onUpdateLead(updatedLead);
    } catch (err: any) {
      console.error(err);
      setApiError(err.message || 'Erro inesperado na chamada da IA ao auditar site.');
    } finally {
      setAuditing(false);
    }
  };

  // Helper to copy strings to clipboard safely
  const copyToClipboard = (text: string, id: string) => {
    navigator.clipboard.writeText(text).then(() => {
      setCopyStatus(prev => ({ ...prev, [id]: true }));
      setTimeout(() => setCopyStatus(prev => ({ ...prev, [id]: false })), 2000);
    });
  };

  return (
    <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden flex flex-col h-full" id="lead_detail_panel">
      {/* Detail Header */}
      <div className="p-4 border-b border-slate-200 bg-slate-50/50 flex justify-between items-start gap-4">
        <div>
          <h2 className="text-sm font-bold text-slate-800 leading-tight">
            Detalhes do Lead
          </h2>
          <p className="text-xs text-slate-500 mt-1">Qualifique contatos, crie abordagens inteligentes de vendas e controle contatos.</p>
        </div>
        
        {/* Call lead link */}
        {lead.phone && (
          <a
            href={`tel:${lead.phone.replace(/[()\s-]/g, '')}`}
            className="flex items-center gap-1.5 px-4 py-2 text-xs font-semibold bg-emerald-600 text-white rounded hover:bg-emerald-700 transition shadow-sm shrink-0"
          >
            <PhoneCall className="w-3.5 h-3.5" />
            Ligar Agora
          </a>
        )}
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-6">
        {/* Core Identity & Metadata Table */}
        <div className="p-4 rounded-xl bg-slate-50/50 border border-slate-200/60 space-y-3">
          <div className="flex justify-between items-start">
            <div>
              <h3 className="text-sm font-bold text-slate-900">{lead.name}</h3>
              <p className="text-xs text-slate-500 max-w-sm mt-1">{lead.address}</p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 text-xs border-t border-slate-200/80">
            {lead.phone && (
              <div className="flex items-center gap-2">
                <Phone className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                <span className="text-slate-700 font-mono font-medium">{lead.phone}</span>
              </div>
            )}
            {lead.website && (
              <div className="flex items-center gap-2 min-w-0">
                <Globe className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                <a 
                  href={lead.website} 
                  target="_blank" 
                  rel="noreferrer" 
                  className="text-emerald-600 hover:underline truncate font-semibold"
                >
                  {lead.website}
                </a>
              </div>
            )}
            <div className="flex items-center gap-2 sm:col-span-2">
              <span className="text-[10px] font-bold uppercase bg-slate-100 text-slate-700 px-2 py-0.5 rounded border border-slate-300">
                Segmento: {lead.types.slice(0, 3).join(', ')}
              </span>
              {lead.rating && (
                <span className="text-[10px] bg-amber-50 text-amber-700 px-1.5 py-0.5 rounded border border-amber-200">
                  ★ {lead.rating} ({lead.userRatingsTotal || 0} avaliações)
                </span>
              )}
            </div>
          </div>
        </div>

        {/* API Error Panel */}
        {apiError && (
          <div className="p-3 bg-red-50 text-red-700 border border-red-200 rounded text-xs leading-relaxed flex items-start gap-2">
            <span>⚠️</span>
            <div>
              <p className="font-semibold">Erro na chamada da IA:</p>
              <p className="mt-0.5">{apiError}</p>
            </div>
          </div>
        )}

        {/* Fallback Backup Mode Alert */}
        {lead.enrichment?._isFallback && (
          <div className="p-3 bg-amber-50 text-amber-800 border border-amber-200 rounded text-xs leading-relaxed flex items-start gap-2">
            <span className="text-base select-none shrink-0">💡</span>
            <div>
              <p className="font-bold text-amber-900">Modo de Qualificação Demonstrativo Ativo</p>
              <p className="mt-0.5 text-slate-600 leading-normal">{lead.enrichment._fallbackReason || "A chave API do seu projeto Google Cloud não está ativa ou foi suspensa. Fornecemos um enriquecimento simulado altamente qualificado para fins funcionais."}</p>
            </div>
          </div>
        )}

        {/* Value Proposition Editor */}
        <div className="space-y-2">
          <h4 className="text-xs font-semibold text-slate-900 flex items-center gap-1.5">
            <Tag className="w-3.5 h-3.5 text-emerald-600" />
            Minha Oferta / Proposta de Valor
          </h4>
          <p className="text-[11px] text-slate-500 leading-relaxed">Personalize a oferta específica que você deseja vender para este negócio. A IA usará este texto como base principal para estruturar a proposta comercial.</p>
          
          <div className="space-y-3">
            <textarea
              value={valueProp}
              onChange={(e) => setValueProp(e.target.value)}
              rows={3}
              className="w-full p-2.5 text-xs text-slate-900 border border-slate-250 rounded focus:outline-none focus:ring-1 focus:ring-emerald-500"
              placeholder="Ex: Ofereço captação de clientes locais através de gestão de anúncios no Instagram e otimização do posicionamento no Google Maps."
            />
            
            <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-2 pt-1">
              <div className="flex items-center gap-2">
                <span className="text-[11px] text-slate-500 font-medium">Tom de Voz:</span>
                <select
                  value={tone}
                  onChange={(e) => setTone(e.target.value as any)}
                  className="bg-white border border-slate-200 rounded px-2.5 py-1 text-xs text-slate-700 focus:outline-none focus:border-emerald-500"
                >
                  <option value="profissional">Profissional & Técnico</option>
                  <option value="amigavel">Amigável & Parceiro</option>
                  <option value="urgente">Urgência com Gatilhos</option>
                  <option value="ousado">Ousado & Inovador</option>
                </select>
              </div>

              <div className="flex items-center gap-2 justify-end">
                <button
                  type="button"
                  onClick={handleEnrichLead}
                  disabled={enriching}
                  className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-amber-50 text-amber-700 border border-amber-200 rounded hover:bg-amber-100/80 transition disabled:opacity-50"
                >
                  {enriching ? (
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Sparkles className="w-3.5 h-3.5 text-amber-600 animate-pulse" />
                  )}
                  Enriquecer com IA
                </button>

                <button
                  type="button"
                  onClick={handleGenerateProposal}
                  disabled={generatingProposal}
                  className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-emerald-600 text-white rounded hover:bg-emerald-700 transition disabled:opacity-50"
                  id="btn_generate_proposal"
                >
                  {generatingProposal ? (
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Send className="w-3.5 h-3.5" />
                  )}
                  Gerar Roteiros & Propostas
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Module: Website Auditor Report */}
        {lead.website ? (
          <div className="space-y-4 border-t border-slate-200 pt-5 text-left" id="website_audit_module">
            <div className="flex justify-between items-center">
              <h4 className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                <Globe className="w-3.5 h-3.5 text-emerald-600 animate-pulse" />
                Relatório de Auditoria do Website (SEO & CRO)
              </h4>
              {lead.websiteAudit && (
                <button
                  type="button"
                  onClick={handleAuditWebsite}
                  disabled={auditing}
                  className="text-[10px] font-bold text-emerald-600 hover:text-emerald-850 flex items-center gap-1 disabled:opacity-50"
                  title="Auditar site novamente"
                >
                  <RefreshCw className={`w-3 h-3 ${auditing ? 'animate-spin' : ''}`} />
                  Analisar Novamente
                </button>
              )}
            </div>

            {lead.websiteAudit ? (
              <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-4 text-left">
                {/* Fallback indicator */}
                {lead.websiteAudit._isFallback && (
                  <div className="p-2.5 bg-amber-50 rounded border border-amber-200 text-[10px] text-amber-800 leading-normal">
                    <p className="font-bold flex items-center gap-1 text-amber-900">
                      <span>💡</span> Modo de Auditoria Demonstrativo Ativo
                    </p>
                    <p className="opacity-95 mt-0.5">{lead.websiteAudit._fallbackReason}</p>
                  </div>
                )}

                {/* Score Meters Grid */}
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-2">
                  {[
                    { label: 'Velocidade', score: lead.websiteAudit.scores.performance },
                    { label: 'SEO Local', score: lead.websiteAudit.scores.seo },
                    { label: 'Responsivo', score: lead.websiteAudit.scores.mobile },
                    { label: 'Qualificação (CRO)', score: lead.websiteAudit.scores.cro }
                  ].map((s, idx) => {
                    const colorClass = s.score < 50 
                      ? 'bg-rose-500' 
                      : s.score < 75 
                        ? 'bg-amber-500' 
                        : 'bg-emerald-500';
                    const textClass = s.score < 50 
                      ? 'text-rose-700 bg-rose-50 border-rose-100' 
                      : s.score < 75 
                        ? 'text-amber-700 bg-amber-50 border-amber-100' 
                        : 'text-emerald-700 bg-emerald-50 border-emerald-100';

                    return (
                      <div key={idx} className={`p-2 rounded-lg border flex flex-col items-center text-center ${textClass}`}>
                        <span className="text-[9px] font-bold uppercase tracking-wider opacity-90 leading-none">{s.label}</span>
                        <span className="text-sm font-extrabold mt-1">{s.score}%</span>
                        <div className="w-full h-1.5 rounded-full mt-1.5 bg-slate-200/80 overflow-hidden">
                          <div className={`h-full ${colorClass}`} style={{ width: `${s.score}%` }}></div>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Summary */}
                <div className="text-xs text-slate-700 leading-relaxed bg-white border border-slate-150 p-3 rounded-lg shadow-3xs">
                  <p className="font-bold text-slate-900 mb-1 flex items-center gap-1 text-[11px]">
                    Diagnosis Geral do Site:
                  </p>
                  <p className="font-medium text-slate-650">{lead.websiteAudit.overallSummary}</p>
                </div>

                {/* Detected stacks */}
                {lead.websiteAudit.techStack && lead.websiteAudit.techStack.length > 0 && (
                  <div className="space-y-1">
                    <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wide block">Tecnologias Identificadas pelo Scanner:</span>
                    <div className="flex flex-wrap gap-1">
                      {lead.websiteAudit.techStack.map((tech, idx) => (
                        <span key={idx} className="text-[10px] bg-white text-slate-600 font-medium px-2 py-0.5 rounded border border-slate-200 shadow-3xs">
                          {tech}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {/* Highlights list */}
                <div className="space-y-2 border-t border-slate-200 pt-3">
                  <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wide block">Destaques e Alertas Encontrados:</span>
                  <div className="space-y-1.5">
                    {lead.websiteAudit.highlights.map((h, idx) => {
                      const iconLight = h.status === 'good'
                        ? '🟢'
                        : h.status === 'warning'
                          ? '🟡'
                          : '🔴';

                      return (
                        <div key={idx} className="flex gap-2.5 items-start bg-white p-2.5 rounded-lg border border-slate-150/80 shadow-3xs">
                          <span className="text-xs mt-0.5 select-none">{iconLight}</span>
                          <div className="text-left">
                            <p className="text-xs font-bold text-slate-900 leading-tight">{h.title}</p>
                            <p className="text-[11px] text-slate-500 mt-1 leading-relaxed">{h.desc}</p>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Recommendations table */}
                <div className="space-y-2 border-t border-slate-200 pt-3">
                  <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wide block">Plano de Otimização Recomendado para Proposta:</span>
                  <div className="overflow-hidden rounded-lg border border-slate-200 bg-white">
                    <div className="overflow-x-auto">
                      <table className="min-w-full text-left border-collapse text-xs">
                        <thead>
                          <tr className="bg-slate-100 text-slate-600 border-b border-slate-200 font-bold uppercase text-[9px] tracking-wide">
                            <th className="p-2.5 pl-3">Ação Recomendada</th>
                            <th className="p-2.5">Impacto</th>
                            <th className="p-2.5 text-center">Esforço</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {lead.websiteAudit.recommendations.map((rec, idx) => (
                            <tr key={idx} className="hover:bg-slate-50/50">
                              <td className="p-2.5 pl-3 leading-relaxed">
                                <span className="block font-bold text-slate-800">{rec.action}</span>
                                <span className="text-[10px] text-emerald-600 uppercase font-bold tracking-wider mt-0.5 block">{rec.area}</span>
                              </td>
                              <td className="p-2.5 whitespace-nowrap">
                                <span className={`inline-block px-1.5 py-0.5 rounded text-[9px] font-bold border ${
                                  rec.impact === 'Crítico' || rec.impact === 'Alto'
                                    ? 'bg-rose-50 text-rose-700 border-rose-100'
                                    : 'bg-indigo-50 text-indigo-700 border-indigo-100'
                                }`}>
                                  {rec.impact}
                                </span>
                              </td>
                              <td className="p-2.5 text-center font-medium text-slate-500 whitespace-nowrap">
                                {rec.effort}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              <div className="p-4 bg-emerald-50/15 rounded-xl border border-emerald-100/50 text-center text-xs space-y-2.5">
                <Globe className="w-5 h-5 text-emerald-600 mx-auto animate-pulse" />
                <p className="font-bold text-slate-800">Gere um Diagnóstico do Site do Lead para o Fechamento</p>
                <p className="text-slate-500 text-[11px] max-w-sm mx-auto leading-relaxed">
                  Podemos ler a URL do site deles (<span className="font-mono text-emerald-700 font-semibold">{lead.website}</span>), extrair suas metatags, tags de cabeçalho H1-H2 e texto para gerar uma auditoria técnica de SEO e conversão pronta para o pitch de vendas!
                </p>
                <button
                  type="button"
                  onClick={handleAuditWebsite}
                  disabled={auditing}
                  className="inline-flex items-center gap-1.5 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded text-xs tracking-tight transition shadow-sm disabled:opacity-50"
                  id="btn_run_website_audit"
                >
                  {auditing ? (
                    <>
                      <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                      Analisando Site do Lead em tempo real...
                    </>
                  ) : (
                    <>
                      <Send className="w-3.5 h-3.5" />
                      Auditar Website do Lead
                    </>
                  )}
                </button>
              </div>
            )}
          </div>
        ) : (
          <div className="p-4 bg-slate-50 rounded-xl border border-slate-200/50 text-center text-[11px] text-slate-450 leading-normal" id="no_site_notice">
            Este lead não possui website listado no Google Maps para auditoria técnica.
          </div>
        )}

        {/* AI Enriched Contacts, Socials & Pains Display */}
        {lead.enrichment && (
          <div className="space-y-4 border-t border-gray-100 pt-4" id="ai_enriches_panel">
            <h4 className="text-xs font-semibold text-amber-700 flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 animate-pulse" />
              Contatos e Inteligência de Mercado (Enriquecido via IA)
            </h4>

            {/* Emails & Socials predicted block */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {/* Emails */}
              <div className="p-3 rounded-lg border border-amber-100 bg-amber-50/20">
                <h5 className="text-[11px] font-semibold text-gray-700 mb-1.5 flex items-center gap-1.5">
                  <Mail className="w-3.5 h-3.5 text-amber-600" />
                  Padrões e Contatos Recomendados
                </h5>
                {lead.enrichment.predictedEmails.length > 0 ? (
                  <ul className="space-y-1">
                    {lead.enrichment.predictedEmails.map((email, idx) => (
                      <li key={idx} className="flex items-center justify-between gap-1 text-[11px]">
                        <span className="font-mono text-gray-800 break-all select-all">{email}</span>
                        <button 
                          onClick={() => copyToClipboard(email, `email_${idx}`)}
                          className="text-gray-400 hover:text-indigo-600 p-0.5"
                          title="Copiar email"
                        >
                          {copyStatus[`email_${idx}`] ? <Check className="w-3 h-3 text-emerald-600" /> : <Clipboard className="w-3 h-3" />}
                        </button>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-[10px] text-gray-400">Nenhum email mapeado comercialmente.</p>
                )}
              </div>

              {/* Social Channels predicted */}
              <div className="p-3 rounded-lg border border-amber-100 bg-amber-50/20">
                <h5 className="text-[11px] font-semibold text-gray-700 mb-1.5 flex items-center gap-1.5">
                  <Smartphone className="w-3.5 h-3.5 text-amber-600" />
                  Canais e Redes Sociais
                </h5>
                {lead.enrichment.predictedSocials.length > 0 ? (
                  <ul className="space-y-1">
                    {lead.enrichment.predictedSocials.map((social, idx) => (
                      <li key={idx} className="flex items-center justify-between text-[11px]">
                        <span className="font-medium text-gray-700">{social.platform}</span>
                        <div className="flex items-center gap-1">
                          <a 
                            href={social.url.startsWith('http') ? social.url : `https://${social.url}`} 
                            target="_blank" 
                            rel="noreferrer" 
                            className="text-indigo-600 hover:underline text-[10px] max-w-[120px] truncate"
                          >
                            Visitar
                          </a>
                          <button 
                            onClick={() => copyToClipboard(social.url, `social_${idx}`)}
                            className="text-gray-400 hover:text-indigo-600 p-0.5"
                          >
                            {copyStatus[`social_${idx}`] ? <Check className="w-3 h-3 text-emerald-600" /> : <Clipboard className="w-3 h-3" />}
                          </button>
                        </div>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-[10px] text-gray-400">Nenhum canal social identificado.</p>
                )}
              </div>
            </div>

            {/* Target Personas & Persona Pain Points list */}
            <div className="space-y-2.5">
              {/* Personas */}
              <div>
                <dt className="text-[11px] font-semibold text-gray-600 flex items-center gap-1">
                  💡 Cargos Chave / Personas ALVO:
                </dt>
                <dd className="text-xs text-gray-800 font-medium pl-3 mt-0.5">
                  {lead.enrichment.targetPersonas.join(' / ')}
                </dd>
              </div>

              {/* Pains */}
              <div className="p-3 rounded-lg border border-slate-200 bg-slate-50/55 space-y-1.5">
                <p className="text-[11px] font-bold text-slate-700 flex items-center gap-1">
                  🔥 Dores Localizadas no Negócio:
                </p>
                <ul className="space-y-1 pl-4 list-disc text-[11px] text-slate-600 leading-relaxed">
                  {lead.enrichment.painPoints.map((pain, idx) => (
                    <li key={idx}>{pain}</li>
                  ))}
                </ul>
              </div>

              {/* Arguments */}
              <div className="p-3 rounded-lg border border-slate-200 bg-slate-50/40 space-y-1.5">
                <p className="text-[11px] font-bold text-emerald-800 flex items-center gap-1">
                  ⚡ Argumentos de Atração (Hooks de Vendas):
                </p>
                <ul className="space-y-1 pl-4 list-decimal text-[11px] text-slate-700 leading-relaxed">
                  {lead.enrichment.businessPitchPoints.map((arg, idx) => (
                    <li key={idx} className="font-semibold">{arg}</li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        )}

        {/* Proposals tabs generated via Gemini */}
        {lead.proposal ? (
          <div className="space-y-3 border-t border-slate-200 pt-4" id="ai_proposal_suite">
            <h4 className="text-xs font-semibold text-emerald-700 flex items-center gap-1.5">
              <FileText className="w-3.5 h-3.5" />
              Roteiros Comerciais e Pitch de Abordagem
            </h4>

            {/* Tab navigation buttons */}
            <div className="flex border border-slate-200 bg-slate-50 rounded p-1">
              <button
                onClick={() => setActiveProposalTab('email')}
                className={`flex-1 text-center py-1.5 text-xs font-bold rounded transition ${
                  activeProposalTab === 'email' ? 'bg-white text-emerald-700 shadow-sm border border-slate-100' : 'text-slate-500 hover:text-slate-850'
                }`}
              >
                E-mail AIDA
              </button>
              <button
                onClick={() => setActiveProposalTab('call')}
                className={`flex-1 text-center py-1.5 text-xs font-bold rounded transition ${
                  activeProposalTab === 'call' ? 'bg-white text-emerald-700 shadow-sm border border-slate-100' : 'text-slate-500 hover:text-slate-850'
                }`}
              >
                Ligação Fria
              </button>
              <button
                onClick={() => setActiveProposalTab('dm')}
                className={`flex-1 text-center py-1.5 text-xs font-bold rounded transition ${
                  activeProposalTab === 'dm' ? 'bg-white text-emerald-700 shadow-sm border border-slate-100' : 'text-slate-500 hover:text-slate-850'
                }`}
              >
                Whats/DM curta
              </button>
            </div>

            {/* Tab Panels content displays */}
            <div className="p-3 rounded border border-slate-200 bg-white shadow-xs space-y-3">
              {activeProposalTab === 'email' && (
                <div className="space-y-3 text-xs">
                  {/* Subject */}
                  <div className="p-2 border-l-2 border-emerald-500 bg-slate-50 flex items-center justify-between gap-1 rounded-r">
                    <div className="min-w-0">
                      <p className="text-[10px] font-bold text-slate-500 uppercase">Assunto Recomendado</p>
                      <p className="font-semibold text-slate-800 truncate mt-0.5">{lead.proposal.emailSubject}</p>
                    </div>
                    <button 
                      onClick={() => copyToClipboard(lead.proposal!.emailSubject, 'sub')}
                      className="p-1 px-2 border border-slate-200 hover:border-slate-400 rounded hover:bg-white text-[10px] font-medium"
                    >
                      {copyStatus['sub'] ? 'Copiado!' : 'Copiar'}
                    </button>
                  </div>

                  {/* Body */}
                  <div className="space-y-2">
                    <div className="flex justify-between items-center">
                      <span className="text-[10px] font-bold text-slate-500 uppercase">Corpo do E-mail</span>
                      <button 
                        onClick={() => copyToClipboard(lead.proposal!.emailBody, 'body')}
                        className="p-1 px-2.5 bg-emerald-50 text-emerald-700 border border-emerald-100 hover:bg-emerald-100 rounded text-[10px] font-bold animate-pulse-subtle"
                      >
                        {copyStatus['body'] ? 'E-mail Copiado!' : 'Copiar E-mail'}
                      </button>
                    </div>
                    <pre className="text-[11px] text-slate-800 whitespace-pre-wrap font-sans leading-relaxed p-3 bg-slate-50 border border-slate-100 rounded max-h-[300px] overflow-y-auto text-left">
                      {lead.proposal.emailBody}
                    </pre>
                  </div>
                </div>
              )}

              {activeProposalTab === 'call' && (
                <div className="space-y-3 text-xs text-left">
                  <div className="flex justify-between items-center mb-1">
                    <span className="text-[10px] font-bold text-slate-500 uppercase">Roteiro passo-a-passo para Cold Call</span>
                    <button 
                      onClick={() => copyToClipboard(lead.proposal!.coldCallScript, 'script')}
                      className="p-1 px-2.5 bg-emerald-50 text-emerald-700 border border-emerald-100 hover:bg-emerald-100 rounded text-[10px] font-bold"
                    >
                      {copyStatus['script'] ? 'Copiado!' : 'Copiar Script'}
                    </button>
                  </div>
                  <pre className="text-[11px] text-slate-800 whitespace-pre-wrap font-sans leading-relaxed p-3 bg-slate-50 border border-slate-100 rounded max-h-[300px] overflow-y-auto text-left">
                    {lead.proposal.coldCallScript}
                  </pre>
                </div>
              )}

              {activeProposalTab === 'dm' && (
                <div className="space-y-3 text-xs">
                  <div className="flex justify-between items-center">
                    <div className="flex items-center gap-1.5">
                      <span className="text-[10px] font-bold text-slate-500 uppercase">Proposta Expressa (WhatsApp / Instagram DM)</span>
                      <span className="text-[9px] bg-emerald-50 text-emerald-700 px-1.5 rounded font-bold">Alta Conversão</span>
                    </div>
                    <button 
                      onClick={() => copyToClipboard(lead.proposal!.socialDm, 'dmcopy')}
                      className="p-1 px-2.5 bg-emerald-50 text-emerald-700 border border-emerald-100 hover:bg-emerald-100 rounded text-[10px] font-bold"
                    >
                      {copyStatus['dmcopy'] ? 'Copiado!' : 'Copiar Canal'}
                    </button>
                  </div>
                  <blockquote className="p-3 bg-slate-50 border-l-4 border-emerald-500 text-[11px] text-slate-800 italic leading-relaxed text-left rounded-r">
                    {lead.proposal.socialDm}
                  </blockquote>
                </div>
              )}
            </div>
          </div>
        ) : (
          !lead.enrichment && (
            <div className="p-4 bg-emerald-50/20 rounded-xl border border-emerald-100/60 text-center text-xs space-y-2.5">
              <Lightbulb className="w-5 h-5 text-emerald-600 mx-auto" />
              <p className="font-bold text-slate-800">IA Inteligente pronta para enriquecimento</p>
              <p className="text-slate-500 text-[11px] max-w-sm mx-auto leading-relaxed">Gere endereços de e-mail prováveis, analise dores locais do segmento comercial e produza copy comercial (email, ligação por telefone e whatsapp) em um único clique.</p>
              <button
                type="button"
                onClick={handleEnrichLead}
                disabled={enriching}
                className="inline-flex items-center gap-1.5 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded text-xs tracking-tight transition"
              >
                {enriching ? 'Pesquisando...' : 'Pesquisar e Enriquecer Lead'}
              </button>
            </div>
          )
        )}

        {/* Notes editor inside details */}
        <div className="space-y-2 border-t border-slate-200 pt-4 text-left">
          <div className="flex justify-between items-center">
            <h4 className="text-xs font-semibold text-slate-850 flex items-center gap-1.5">
              <MessageSquare className="w-3.5 h-3.5 text-slate-400" />
              Minhas Observações Comerciais
            </h4>
            <button
              onClick={handleSaveNotes}
              className="text-[10px] font-bold text-slate-500 hover:text-emerald-700 transition"
            >
              {copyStatus['save_notes'] ? 'Salvo ✓' : 'Salvar Notas'}
            </button>
          </div>
          <textarea
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            rows={2}
            className="w-full p-2.5 text-xs text-slate-900 border border-slate-200 rounded focus:outline-none focus:ring-1 focus:ring-emerald-500"
            placeholder="Registre e salve observações desta empresa: qual serviço foi acordado, se já retornou contato..."
          />
        </div>
      </div>
    </div>
  );
}
