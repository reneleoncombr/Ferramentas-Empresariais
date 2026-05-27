import React from 'react';
import { 
  TrendingUp, Users, CheckCircle, Clock, FileText, AlertCircle, BarChart3, PieChart 
} from 'lucide-react';
import { Lead, LeadStatus, CrmStats } from '../types';

interface StatsOverviewProps {
  stats: CrmStats;
  leads: Lead[];
}

export default function StatsOverview({ stats, leads }: StatsOverviewProps) {
  // Compute niche breakdown
  const nicheCounts: Record<string, number> = {};
  leads.forEach(lead => {
    lead.types.forEach(type => {
      const formatted = type.toLowerCase().trim();
      if (formatted !== 'health' && formatted !== 'establishment' && formatted !== 'point_of_interest') {
        nicheCounts[formatted] = (nicheCounts[formatted] || 0) + 1;
      }
    });
  });

  const sortedNicheBreakdown = Object.entries(nicheCounts)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5);

  const totalSegments = Object.values(nicheCounts).reduce((acc, curr) => acc + curr, 0);

  return (
    <div className="space-y-6" id="crm_stats_overview">
      {/* Visual top counters cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4" id="stats_counters_grid">
        <div className="p-4 bg-white border border-slate-205 rounded-xl shadow-sm flex items-center gap-3">
          <div className="p-2.5 bg-blue-50 text-blue-600 rounded">
            <Users className="w-5 h-5" />
          </div>
          <div>
            <p className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">Total Leads</p>
            <p className="text-xl font-bold text-slate-900">{stats.totalLeads}</p>
          </div>
        </div>

        <div className="p-4 bg-white border border-slate-205 rounded-xl shadow-sm flex items-center gap-3">
          <div className="p-2.5 bg-sky-50 text-sky-600 rounded">
            <FileText className="w-5 h-5" />
          </div>
          <div>
            <p className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">Propostas Enviadas</p>
            <p className="text-xl font-bold text-slate-900">{stats.proposta_enviada}</p>
          </div>
        </div>

        <div className="p-4 bg-white border border-slate-205 rounded-xl shadow-sm flex items-center gap-3">
          <div className="p-2.5 bg-emerald-50 text-emerald-600 rounded flex items-center justify-center">
            <CheckCircle className="w-5 h-5" />
          </div>
          <div>
            <p className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">Clientes Ganhos</p>
            <p className="text-xl font-bold text-slate-900">{stats.ganho}</p>
          </div>
        </div>

        <div className="p-4 bg-white border border-slate-205 rounded-xl shadow-sm flex items-center gap-3">
          <div className="p-2.5 bg-amber-50 text-amber-600 rounded">
            <TrendingUp className="w-5 h-5" />
          </div>
          <div>
            <p className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">Taxa Conversão</p>
            <p className="text-xl font-bold text-slate-900">{stats.conversionRate.toFixed(1)}%</p>
          </div>
        </div>
      </div>

      {/* Funnel chart and Niche breakdown card */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Visual CRM Funnel Card */}
        <div className="bg-white p-5 rounded-xl border border-slate-205 shadow-sm space-y-4">
          <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider flex items-center gap-2">
            <BarChart3 className="w-4 h-4 text-emerald-600" />
            Funil de Vendas Comercial (Pipeline)
          </h3>

          <div className="space-y-4 pr-1 pt-1">
            {/* Novo */}
            <div className="space-y-1">
              <div className="flex justify-between text-xs">
                <span className="font-semibold text-slate-700">Leads Novos (Mapeados)</span>
                <span className="font-bold text-slate-900">{stats.novo} ({stats.totalLeads > 0 ? Math.round((stats.novo / stats.totalLeads) * 100) : 0}%)</span>
              </div>
              <div className="w-full bg-slate-100 h-2 rounded overflow-hidden">
                <div className="bg-amber-500 h-2 rounded" style={{ width: `${stats.totalLeads > 0 ? (stats.novo / stats.totalLeads) * 100 : 0}%` }}></div>
              </div>
            </div>

            {/* Contatado */}
            <div className="space-y-1">
              <div className="flex justify-between text-xs">
                <span className="font-semibold text-slate-700">Contatados (Abordados/Ligar)</span>
                <span className="font-bold text-slate-900">{stats.contatado} ({stats.totalLeads > 0 ? Math.round((stats.contatado / stats.totalLeads) * 100) : 0}%)</span>
              </div>
              <div className="w-full bg-slate-100 h-2 rounded overflow-hidden">
                <div className="bg-sky-500 h-2 rounded" style={{ width: `${stats.totalLeads > 0 ? (stats.contatado / stats.totalLeads) * 100 : 0}%` }}></div>
              </div>
            </div>

            {/* Proposta Enviada */}
            <div className="space-y-1">
              <div className="flex justify-between text-xs">
                <span className="font-semibold text-slate-700">Proposta Enviada (Apresentado)</span>
                <span className="font-bold text-slate-900">{stats.proposta_enviada} ({stats.totalLeads > 0 ? Math.round((stats.proposta_enviada / stats.totalLeads) * 100) : 0}%)</span>
              </div>
              <div className="w-full bg-slate-100 h-2 rounded overflow-hidden">
                <div className="bg-indigo-500 h-2 rounded" style={{ width: `${stats.totalLeads > 0 ? (stats.proposta_enviada / stats.totalLeads) * 100 : 0}%` }}></div>
              </div>
            </div>

            {/* Reunião Marcada */}
            <div className="space-y-1">
              <div className="flex justify-between text-xs">
                <span className="font-semibold text-slate-700">Reunião Marcada (Qualificado)</span>
                <span className="font-bold text-slate-900">{stats.reuniao_marcada} ({stats.totalLeads > 0 ? Math.round((stats.reuniao_marcada / stats.totalLeads) * 100) : 0}%)</span>
              </div>
              <div className="w-full bg-slate-100 h-2 rounded overflow-hidden">
                <div className="bg-purple-500 h-2 rounded" style={{ width: `${stats.totalLeads > 0 ? (stats.reuniao_marcada / stats.totalLeads) * 100 : 0}%` }}></div>
              </div>
            </div>

            {/* Ganho */}
            <div className="space-y-1">
              <div className="flex justify-between text-xs">
                <span className="font-semibold text-emerald-800">Contrato Assinado / Ganho ✓</span>
                <span className="font-bold text-emerald-800">{stats.ganho} ({stats.totalLeads > 0 ? Math.round((stats.ganho / stats.totalLeads) * 100) : 0}%)</span>
              </div>
              <div className="w-full bg-slate-100 h-2 rounded overflow-hidden">
                <div className="bg-emerald-500 h-2 rounded" style={{ width: `${stats.totalLeads > 0 ? (stats.ganho / stats.totalLeads) * 100 : 0}%` }}></div>
              </div>
            </div>
          </div>
        </div>

        {/* Niche Breakdown Card */}
        <div className="bg-white p-5 rounded-xl border border-slate-205 shadow-sm flex flex-col justify-between space-y-4">
          <div>
            <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider flex items-center gap-2">
              <PieChart className="w-4 h-4 text-emerald-550 text-emerald-600" />
              Distribuição por Nicho Comercial
            </h3>

            <div className="mt-4 space-y-3.5 flex-1 pr-1">
              {sortedNicheBreakdown.length === 0 ? (
                <div className="text-center py-8 text-xs text-slate-400">
                  Nenhum dado de nicho cadastrado.
                </div>
              ) : (
                sortedNicheBreakdown.map(([niche, count]) => {
                  const percent = totalSegments > 0 ? Math.round((count / totalSegments) * 100) : 0;
                  return (
                    <div key={niche} className="flex justify-between items-center text-xs border-b border-slate-100 pb-2">
                      <div className="flex items-center gap-2">
                        <span className="w-2.5 h-2.5 rounded-full bg-emerald-600"></span>
                        <span className="font-semibold text-slate-755 capitalize">{niche}</span>
                      </div>
                      <span className="font-bold text-slate-900">{count} leads <span className="font-normal text-slate-400">({percent}%)</span></span>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          <div className="p-3 rounded bg-emerald-50/20 border border-emerald-100/60 flex items-center gap-2.5">
            <AlertCircle className="w-4 h-4 text-emerald-700 shrink-0" />
            <p className="text-[10px] text-slate-600 leading-relaxed font-medium">
              O CRM calcula a taxa de conversão com base em leads com o status definido como <strong>Ganho</strong> sobre o total de negócios ativos registrados.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
