"use client";

import { useEffect, useState } from "react";
import AppShell from "@/components/AppShell";
import {
  Banknote,
  Clock,
  CheckCircle2,
  AlertTriangle,
  Flame,
  ArrowUpRight,
  TrendingUp,
  RefreshCw,
  Phone,
  MessageCircle,
  Shirt,
  Calendar,
  Layers,
  ChevronRight,
} from "lucide-react";
import {
  formatFCFA,
  formatDateCI,
  ORDER_STATUS_CONFIG,
  PAYMENT_METHODS,
  generateWhatsAppLink,
} from "@/lib/utils";

export default function DashboardPage() {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  const fetchDashboardData = async () => {
    try {
      setLoading(true);
      const res = await fetch("/api/dashboard");
      if (res.ok) {
        const json = await res.json();
        setData(json);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const maxChartAmount = data?.chartData?.reduce((max: number, d: any) => Math.max(max, d.montant), 1000) || 10000;

  return (
    <AppShell>
      <div className="space-y-6">
        {/* Titre et Action de rafraîchissement */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">Tableau de Bord & KPIs</h1>
            <p className="text-sm text-slate-500">
              Aperçu en temps réel de l'activité, de la trésorerie et de l'atelier
            </p>
          </div>
          <div className="flex items-center gap-3">
            <button
              onClick={fetchDashboardData}
              disabled={loading}
              className="inline-flex items-center gap-2 px-3 py-2 bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-semibold rounded-xl transition shadow-sm"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
              <span>Actualiser</span>
            </button>
            <a
              href="/depots/nouveau"
              className="inline-flex items-center gap-2 px-4 py-2 bg-brand-600 hover:bg-brand-700 text-white text-xs font-semibold rounded-xl shadow-sm transition"
            >
              <span>+ Enregistrer un Dépôt</span>
            </a>
          </div>
        </div>

        {/* 5 Cartes KPIs Principales en FCFA */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
          {/* 1. CA Encaissé Aujourd'hui */}
          <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-sm hover:shadow transition">
            <div className="flex items-center justify-between text-slate-500 mb-2">
              <span className="text-xs font-semibold uppercase tracking-wider">CA Encaissé Jour</span>
              <div className="w-8 h-8 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
                <Banknote className="w-4 h-4" />
              </div>
            </div>
            <div className="text-xl font-extrabold text-emerald-600">
              {formatFCFA(data?.kpis?.caAujourdhui || 0)}
            </div>
            <p className="text-[11px] text-slate-400 mt-1 flex items-center gap-1">
              <TrendingUp className="w-3 h-3 text-emerald-500" />
              <span>Entrées de caisse du jour</span>
            </p>
          </div>

          {/* 2. Reste à Encaisser (Créances) */}
          <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-sm hover:shadow transition">
            <div className="flex items-center justify-between text-slate-500 mb-2">
              <span className="text-xs font-semibold uppercase tracking-wider">Reste à Encaisser</span>
              <div className="w-8 h-8 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
                <AlertTriangle className="w-4 h-4" />
              </div>
            </div>
            <div className="text-xl font-extrabold text-amber-600">
              {formatFCFA(data?.kpis?.resteAEncaisser || 0)}
            </div>
            <p className="text-[11px] text-slate-400 mt-1">Soldes clients à récupérer au retrait</p>
          </div>

          {/* 3. Dépôts du Jour */}
          <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-sm hover:shadow transition">
            <div className="flex items-center justify-between text-slate-500 mb-2">
              <span className="text-xs font-semibold uppercase tracking-wider">Dépôts du Jour</span>
              <div className="w-8 h-8 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
                <Shirt className="w-4 h-4" />
              </div>
            </div>
            <div className="text-xl font-extrabold text-slate-800">
              {data?.kpis?.depotsAujourdhuiCount ?? 0}
            </div>
            <p className="text-[11px] text-slate-400 mt-1">Tickets enregistrés aujourd'hui</p>
          </div>

          {/* 4. Prêts en attente de retrait */}
          <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-sm hover:shadow transition">
            <div className="flex items-center justify-between text-slate-500 mb-2">
              <span className="text-xs font-semibold uppercase tracking-wider">Prêts au Retrait</span>
              <div className="w-8 h-8 rounded-xl bg-teal-50 text-teal-600 flex items-center justify-center">
                <CheckCircle2 className="w-4 h-4" />
              </div>
            </div>
            <div className="text-xl font-extrabold text-teal-600">
              {data?.kpis?.pretsAttenteCount ?? 0}
            </div>
            <p className="text-[11px] text-slate-400 mt-1">Vêtements lavés & repassés</p>
          </div>

          {/* 5. Commandes en retard */}
          <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-sm hover:shadow transition">
            <div className="flex items-center justify-between text-slate-500 mb-2">
              <span className="text-xs font-semibold uppercase tracking-wider">En Retard</span>
              <div className="w-8 h-8 rounded-xl bg-red-50 text-red-600 flex items-center justify-center">
                <Clock className="w-4 h-4" />
              </div>
            </div>
            <div className={`text-xl font-extrabold ${(data?.kpis?.enRetardCount || 0) > 0 ? "text-red-600" : "text-slate-800"}`}>
              {data?.kpis?.enRetardCount ?? 0}
            </div>
            <p className="text-[11px] text-slate-400 mt-1">Délai estimé dépassé en atelier</p>
          </div>
        </div>

        {/* Section Graphique 7 jours + Répartition des Modes de Paiement */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Graphique des Encaissements */}
          <div className="lg:col-span-2 bg-white rounded-2xl p-6 border border-slate-200/80 shadow-sm">
            <div className="flex items-center justify-between mb-6">
              <div>
                <h3 className="text-base font-bold text-slate-900">Encaissements des 7 Derniers Jours</h3>
                <p className="text-xs text-slate-500">Chiffre d'affaires encaissé en FCFA</p>
              </div>
              <div className="text-xs font-semibold px-2.5 py-1 bg-slate-100 text-slate-700 rounded-lg">
                Total : {formatFCFA(data?.chartData?.reduce((s: number, d: any) => s + d.montant, 0) || 0)}
              </div>
            </div>

            <div className="h-48 flex items-end gap-3 pt-6 px-2">
              {data?.chartData?.map((item: any, idx: number) => {
                const heightPct = Math.max(8, Math.round((item.montant / maxChartAmount) * 100));
                return (
                  <div key={idx} className="flex-1 flex flex-col items-center gap-2 h-full justify-end group">
                    <div className="text-[10px] font-bold text-slate-600 opacity-0 group-hover:opacity-100 transition whitespace-nowrap">
                      {formatFCFA(item.montant)}
                    </div>
                    <div
                      style={{ height: `${heightPct}%` }}
                      className="w-full bg-gradient-to-t from-teal-600 to-teal-400 rounded-t-lg transition-all duration-300 group-hover:from-brand-700 group-hover:to-brand-500 shadow-sm"
                    ></div>
                    <span className="text-[11px] font-medium text-slate-500 truncate w-full text-center">
                      {item.date}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Répartition par Mode de Paiement */}
          <div className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-sm flex flex-col">
            <h3 className="text-base font-bold text-slate-900 mb-1">Canaux de Paiement</h3>
            <p className="text-xs text-slate-500 mb-4">Répartition des encaissements enregistrés</p>

            <div className="flex-1 space-y-3">
              {Object.entries(PAYMENT_METHODS).map(([key, info]) => {
                const amount = data?.paymentMethodsSummary?.[key] || 0;
                return (
                  <div key={key} className="flex items-center justify-between p-2.5 rounded-xl bg-slate-50 border border-slate-100">
                    <div className="flex items-center gap-2.5">
                      <div className={`w-2.5 h-2.5 rounded-full ${key === "WAVE" ? "bg-sky-500" : key === "ORANGE_MONEY" ? "bg-orange-500" : key === "MTN_MOMO" ? "bg-yellow-500" : "bg-emerald-500"}`}></div>
                      <span className="text-xs font-semibold text-slate-700">{info.label}</span>
                    </div>
                    <span className="text-xs font-bold text-slate-900">{formatFCFA(amount)}</span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Commandes Express / Urgentes & Derniers Dépôts */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Commandes Express */}
          <div className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-sm">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <div className="w-7 h-7 rounded-lg bg-orange-100 text-orange-600 flex items-center justify-center">
                  <Flame className="w-4 h-4" />
                </div>
                <h3 className="text-base font-bold text-slate-900">Urgences & Express</h3>
              </div>
              <span className="text-xs font-bold px-2 py-0.5 bg-orange-50 text-orange-700 rounded-full border border-orange-200">
                {data?.expressOrders?.length || 0} active(s)
              </span>
            </div>

            {data?.expressOrders?.length === 0 ? (
              <p className="text-xs text-slate-400 py-6 text-center">Aucune commande express en attente.</p>
            ) : (
              <div className="space-y-3">
                {data?.expressOrders?.map((ord: any) => {
                  const statusInfo = ORDER_STATUS_CONFIG[ord.status] || ORDER_STATUS_CONFIG.DEPOSE;
                  return (
                    <a
                      key={ord.id}
                      href={`/commandes/${ord.id}`}
                      className="block p-3 rounded-xl bg-orange-50/40 hover:bg-orange-50 border border-orange-200/60 transition group"
                    >
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-xs font-extrabold text-orange-900 group-hover:text-orange-700">
                          {ord.ticketNumber}
                        </span>
                        <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${statusInfo.bg} ${statusInfo.color}`}>
                          {statusInfo.label}
                        </span>
                      </div>
                      <p className="text-xs font-medium text-slate-700 truncate">{ord.customer?.fullName}</p>
                      <div className="flex items-center justify-between text-[11px] text-slate-500 mt-2">
                        <span>Retrait : {formatDateCI(ord.estimatedPickupDate, true)}</span>
                        <span className="font-bold text-slate-800">{formatFCFA(ord.totalAmount)}</span>
                      </div>
                    </a>
                  );
                })}
              </div>
            )}
          </div>

          {/* Derniers Dépôts Enregistrés */}
          <div className="lg:col-span-2 bg-white rounded-2xl p-6 border border-slate-200/80 shadow-sm">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="text-base font-bold text-slate-900">Derniers Dépôts au Comptoir</h3>
                <p className="text-xs text-slate-500">Tickets enregistrés récemment</p>
              </div>
              <a
                href="/commandes"
                className="text-xs font-semibold text-teal-600 hover:text-teal-700 flex items-center gap-1"
              >
                <span>Voir tout le suivi</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </a>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-100 text-slate-400 font-semibold uppercase tracking-wider">
                    <th className="pb-3 pl-2">Ticket</th>
                    <th className="pb-3">Client</th>
                    <th className="pb-3">Statut Atelier</th>
                    <th className="pb-3 text-right">Total FCFA</th>
                    <th className="pb-3 text-right">Reste</th>
                    <th className="pb-3 text-center">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {data?.recentOrders?.map((ord: any) => {
                    const statusInfo = ORDER_STATUS_CONFIG[ord.status] || ORDER_STATUS_CONFIG.DEPOSE;
                    const isUnpaid = ord.remainingAmount > 0;

                    return (
                      <tr key={ord.id} className="hover:bg-slate-50/80 transition">
                        <td className="py-3 pl-2 font-bold text-teal-800">
                          <a href={`/commandes/${ord.id}`} className="hover:underline">
                            {ord.ticketNumber}
                          </a>
                        </td>
                        <td className="py-3">
                          <p className="font-semibold text-slate-800">{ord.customer?.fullName}</p>
                          <p className="text-[11px] text-slate-400">{ord.customer?.phone}</p>
                        </td>
                        <td className="py-3">
                          <span className={`inline-block px-2.5 py-1 rounded-full text-[11px] font-bold ${statusInfo.bg} ${statusInfo.color} border ${statusInfo.border}`}>
                            {statusInfo.label}
                          </span>
                        </td>
                        <td className="py-3 text-right font-bold text-slate-800">
                          {formatFCFA(ord.totalAmount)}
                        </td>
                        <td className="py-3 text-right">
                          {isUnpaid ? (
                            <span className="font-bold text-amber-600 bg-amber-50 px-2 py-0.5 rounded border border-amber-200">
                              {formatFCFA(ord.remainingAmount)}
                            </span>
                          ) : (
                            <span className="text-emerald-700 font-medium">Soldé</span>
                          )}
                        </td>
                        <td className="py-3 text-center">
                          <a
                            href={`/commandes/${ord.id}`}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-teal-50 text-slate-700 hover:text-teal-700 font-medium text-[11px] transition"
                          >
                            <span>Détail</span>
                          </a>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </AppShell>
  );
}
