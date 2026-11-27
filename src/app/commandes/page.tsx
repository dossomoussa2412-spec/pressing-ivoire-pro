"use client";

import { useEffect, useState, useTransition, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import AppShell from "@/components/AppShell";
import {
  Search,
  Filter,
  Kanban,
  List,
  Shirt,
  Clock,
  CheckCircle2,
  AlertCircle,
  Zap,
  Phone,
  ArrowRight,
  Eye,
  RefreshCw,
  Sparkles,
} from "lucide-react";
import {
  formatFCFA,
  formatDateCI,
  ORDER_STATUS_CONFIG,
  generateWhatsAppLink,
} from "@/lib/utils";

function CommandesContent() {
  const searchParams = useSearchParams();
  const initialQuery = searchParams.get("q") || "";

  const [orders, setOrders] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [viewMode, setViewMode] = useState<"KANBAN" | "LIST">("KANBAN");
  const [searchQuery, setSearchQuery] = useState(initialQuery);
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const fetchOrders = async () => {
    try {
      setLoading(true);
      const url = new URL("/api/orders", window.location.origin);
      if (searchQuery.trim()) url.searchParams.set("q", searchQuery.trim());
      if (statusFilter !== "ALL") url.searchParams.set("status", statusFilter);

      const res = await fetch(url.toString());
      if (res.ok) {
        const data = await res.json();
        setOrders(data);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOrders();
  }, [statusFilter]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    fetchOrders();
  };

  // Changement de statut rapide en 1 clic
  const handleStatusChange = async (orderId: string, nextStatus: string) => {
    setActionError(null);
    setUpdatingId(orderId);
    try {
      const res = await fetch(`/api/orders/${orderId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: nextStatus }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Erreur lors du changement de statut");
      }

      // Mettre à jour l'ordre localement
      setOrders(orders.map((o) => (o.id === orderId ? { ...o, status: nextStatus } : o)));
    } catch (err: any) {
      setActionError(err.message);
    } finally {
      setUpdatingId(null);
    }
  };

  const getNextStatusAction = (currentStatus: string) => {
    switch (currentStatus) {
      case "DEPOSE":
        return { target: "EN_LAVAGE", label: "Lancer Lavage", color: "bg-purple-600 hover:bg-purple-700 text-white" };
      case "EN_LAVAGE":
        return { target: "EN_REPASSAGE", label: "Passer Repassage", color: "bg-amber-600 hover:bg-amber-700 text-white" };
      case "EN_REPASSAGE":
        return { target: "PRET", label: "Marquer Prêt", color: "bg-teal-600 hover:bg-teal-700 text-white" };
      case "PRET":
        return { target: "LIVRE", label: "Remettre au Client", color: "bg-emerald-600 hover:bg-emerald-700 text-white" };
      default:
        return null;
    }
  };

  const kanbanColumns = [
    { key: "DEPOSE", title: "1. Reçu au comptoir", count: orders.filter((o) => o.status === "DEPOSE").length, color: "border-blue-500 text-blue-700 bg-blue-50/50" },
    { key: "EN_LAVAGE", title: "2. Lavage / Nettoyage", count: orders.filter((o) => o.status === "EN_LAVAGE").length, color: "border-purple-500 text-purple-700 bg-purple-50/50" },
    { key: "EN_REPASSAGE", title: "3. Séchage & Repassage", count: orders.filter((o) => o.status === "EN_REPASSAGE").length, color: "border-amber-500 text-amber-700 bg-amber-50/50" },
    { key: "PRET", title: "4. Prêt pour Retrait", count: orders.filter((o) => o.status === "PRET").length, color: "border-teal-500 text-teal-700 bg-teal-50/50" },
    { key: "LIVRE", title: "5. Retiré & Clôturé", count: orders.filter((o) => o.status === "LIVRE").length, color: "border-slate-400 text-slate-700 bg-slate-50/50" },
  ];

  return (
    <AppShell>
      <div className="space-y-6">
        {/* Titre et Barre d'actions */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">Suivi des Commandes & Atelier</h1>
            <p className="text-xs text-slate-500 mt-0.5">
              Visualisez le cycle de vie de chaque vêtement du comptoir jusqu'à la remise
            </p>
          </div>

          <div className="flex items-center gap-3">
            {/* Bascule Vue Kanban / Liste */}
            <div className="flex items-center bg-slate-200/80 p-1 rounded-xl text-xs font-semibold">
              <button
                onClick={() => setViewMode("KANBAN")}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition ${
                  viewMode === "KANBAN"
                    ? "bg-white text-slate-900 shadow-sm"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                <Kanban className="w-3.5 h-3.5" />
                <span>Atelier Kanban</span>
              </button>
              <button
                onClick={() => setViewMode("LIST")}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition ${
                  viewMode === "LIST"
                    ? "bg-white text-slate-900 shadow-sm"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                <List className="w-3.5 h-3.5" />
                <span>Vue Liste</span>
              </button>
            </div>

            <a
              href="/depots/nouveau"
              className="px-4 py-2 bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold rounded-xl shadow-sm transition"
            >
              + Nouveau Dépôt
            </a>
          </div>
        </div>

        {/* Message d'erreur / Alerte métier */}
        {actionError && (
          <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-semibold flex items-center justify-between">
            <div className="flex items-center gap-2">
              <AlertCircle className="w-4 h-4 flex-shrink-0" />
              <span>{actionError}</span>
            </div>
            <button
              onClick={() => setActionError(null)}
              className="text-xs underline text-red-800 font-bold"
            >
              Fermer
            </button>
          </div>
        )}

        {/* Barre de Recherche et Filtres par Statut */}
        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
          <form onSubmit={handleSearchSubmit} className="flex-1 relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-2.5" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Recherche par n° ticket (PRS-2026-...) ou téléphone client..."
              className="w-full pl-10 pr-20 py-2 bg-slate-50 focus:bg-white border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-teal-500 focus:outline-none"
            />
            <button
              type="submit"
              className="absolute right-1.5 top-1.5 px-3 py-1 bg-slate-800 text-white rounded-lg text-[11px] font-semibold"
            >
              Filtrer
            </button>
          </form>

          {/* Filtres par boutons rapides */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 md:pb-0">
            <button
              onClick={() => setStatusFilter("ALL")}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition whitespace-nowrap ${
                statusFilter === "ALL"
                  ? "bg-slate-900 text-white"
                  : "bg-slate-100 text-slate-600 hover:bg-slate-200"
              }`}
            >
              Tous ({orders.length})
            </button>
            {Object.entries(ORDER_STATUS_CONFIG).map(([key, info]) => {
              if (key === "ANNULE") return null;
              return (
                <button
                  key={key}
                  onClick={() => setStatusFilter(key)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition whitespace-nowrap ${
                    statusFilter === key
                      ? "bg-teal-600 text-white"
                      : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                  }`}
                >
                  {info.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* VUE KANBAN ATELIER */}
        {viewMode === "KANBAN" ? (
          <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-5 gap-4 items-start">
            {kanbanColumns.map((col) => {
              const colOrders = orders.filter((o) => o.status === col.key);

              return (
                <div
                  key={col.key}
                  className="bg-slate-100/70 rounded-2xl p-3 border border-slate-200/80 flex flex-col min-h-[500px]"
                >
                  {/* En-tête de Colonne */}
                  <div className={`p-2.5 rounded-xl border mb-3 flex items-center justify-between ${col.color}`}>
                    <span className="text-xs font-extrabold">{col.title}</span>
                    <span className="text-xs font-black px-2 py-0.5 rounded-full bg-white/80 shadow-xs">
                      {colOrders.length}
                    </span>
                  </div>

                  {/* Cartes Commandes */}
                  <div className="space-y-3 flex-1 overflow-y-auto">
                    {colOrders.length === 0 ? (
                      <div className="py-8 text-center text-slate-400 text-xs">
                        Aucun ticket à cette étape
                      </div>
                    ) : (
                      colOrders.map((ord) => {
                        const nextAction = getNextStatusAction(ord.status);
                        const isUnpaid = ord.remainingAmount > 0;

                        return (
                          <div
                            key={ord.id}
                            className="bg-white rounded-xl p-3.5 border border-slate-200 shadow-xs hover:shadow-md transition space-y-2.5 group"
                          >
                            {/* Ticket & Express */}
                            <div className="flex items-center justify-between">
                              <a
                                href={`/commandes/${ord.id}`}
                                className="text-xs font-extrabold text-teal-800 hover:underline"
                              >
                                {ord.ticketNumber}
                              </a>
                              {ord.isExpress && (
                                <span className="inline-flex items-center gap-1 text-[10px] font-extrabold px-1.5 py-0.5 rounded bg-orange-100 text-orange-700">
                                  <Zap className="w-2.5 h-2.5 fill-orange-600" /> Express
                                </span>
                              )}
                            </div>

                            {/* Client & Téléphone */}
                            <div>
                              <p className="text-xs font-bold text-slate-800 truncate">
                                {ord.customer?.fullName}
                              </p>
                              <p className="text-[11px] text-slate-500 flex items-center gap-1">
                                <Phone className="w-2.5 h-2.5" />
                                {ord.customer?.phone}
                              </p>
                            </div>

                            {/* Détail rapide des articles */}
                            <div className="p-2 rounded-lg bg-slate-50 border border-slate-100 text-[11px] text-slate-600 space-y-1">
                              <div className="flex items-center justify-between font-medium">
                                <span>{ord.items?.length || 0} vêtement(s)</span>
                                <span className="font-bold text-slate-800">{formatFCFA(ord.totalAmount)}</span>
                              </div>
                              <p className="text-[10px] text-slate-500 truncate">
                                {ord.items?.map((i: any) => i.itemName).join(", ")}
                              </p>
                            </div>

                            {/* Badge Solde Impayé */}
                            <div className="flex items-center justify-between text-[11px] pt-1">
                              <span className="text-slate-400">Reste à payer :</span>
                              {isUnpaid ? (
                                <span className="font-extrabold text-amber-600 bg-amber-50 px-2 py-0.5 rounded border border-amber-200">
                                  {formatFCFA(ord.remainingAmount)}
                                </span>
                              ) : (
                                <span className="font-bold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded">
                                  Soldé ✓
                                </span>
                              )}
                            </div>

                            {/* Date de retrait */}
                            <div className="text-[10px] text-slate-400 flex items-center justify-between pt-1 border-t border-slate-100">
                              <span>Prévu pour :</span>
                              <span className="font-medium text-slate-600">
                                {formatDateCI(ord.estimatedPickupDate, true)}
                              </span>
                            </div>

                            {/* Bouton d'action rapide vers étape suivante */}
                            <div className="pt-2 flex items-center gap-1.5">
                              {nextAction && (
                                <button
                                  type="button"
                                  onClick={() => handleStatusChange(ord.id, nextAction.target)}
                                  disabled={updatingId === ord.id}
                                  className={`flex-1 py-1.5 px-2 rounded-lg text-xs font-bold flex items-center justify-center gap-1 shadow-xs transition ${nextAction.color}`}
                                >
                                  <span>{nextAction.label}</span>
                                  <ArrowRight className="w-3 h-3" />
                                </button>
                              )}
                              <a
                                href={`/commandes/${ord.id}`}
                                className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700"
                                title="Voir le ticket complet"
                              >
                                <Eye className="w-3.5 h-3.5" />
                              </a>
                            </div>
                          </div>
                        );
                      })
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          /* VUE LISTE COMPLÈTE */
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 font-bold uppercase tracking-wider">
                    <th className="py-3 px-4">Ticket</th>
                    <th className="py-3 px-4">Date Dépôt</th>
                    <th className="py-3 px-4">Client</th>
                    <th className="py-3 px-4">Articles</th>
                    <th className="py-3 px-4">Statut</th>
                    <th className="py-3 px-4 text-right">Total Net</th>
                    <th className="py-3 px-4 text-right">Reste à Régler</th>
                    <th className="py-3 px-4 text-center">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {orders.map((ord) => {
                    const statusInfo = ORDER_STATUS_CONFIG[ord.status] || ORDER_STATUS_CONFIG.DEPOSE;
                    const nextAction = getNextStatusAction(ord.status);
                    const isUnpaid = ord.remainingAmount > 0;

                    return (
                      <tr key={ord.id} className="hover:bg-slate-50/80 transition">
                        <td className="py-3.5 px-4 font-bold text-teal-800">
                          <a href={`/commandes/${ord.id}`} className="hover:underline flex items-center gap-1.5">
                            <span>{ord.ticketNumber}</span>
                            {ord.isExpress && (
                              <span className="text-[10px] font-extrabold px-1.5 py-0.2 rounded bg-orange-100 text-orange-700">
                                Express
                              </span>
                            )}
                          </a>
                        </td>
                        <td className="py-3.5 px-4 text-slate-600">
                          {formatDateCI(ord.depositDate, false)}
                        </td>
                        <td className="py-3.5 px-4">
                          <p className="font-bold text-slate-800">{ord.customer?.fullName}</p>
                          <p className="text-[11px] text-slate-400">{ord.customer?.phone}</p>
                        </td>
                        <td className="py-3.5 px-4 text-slate-600 max-w-xs truncate">
                          <span className="font-semibold text-slate-800">{ord.items?.length} article(s) :</span>{" "}
                          {ord.items?.map((i: any) => i.itemName).join(", ")}
                        </td>
                        <td className="py-3.5 px-4">
                          <span
                            className={`inline-block px-2.5 py-1 rounded-full text-[11px] font-bold border ${statusInfo.bg} ${statusInfo.color} ${statusInfo.border}`}
                          >
                            {statusInfo.label}
                          </span>
                        </td>
                        <td className="py-3.5 px-4 text-right font-bold text-slate-800">
                          {formatFCFA(ord.totalAmount)}
                        </td>
                        <td className="py-3.5 px-4 text-right">
                          {isUnpaid ? (
                            <span className="font-extrabold text-amber-600 bg-amber-50 px-2.5 py-1 rounded-lg border border-amber-200">
                              {formatFCFA(ord.remainingAmount)}
                            </span>
                          ) : (
                            <span className="text-emerald-700 font-bold bg-emerald-50 px-2 py-0.5 rounded">
                              Soldé
                            </span>
                          )}
                        </td>
                        <td className="py-3.5 px-4 text-center">
                          <div className="flex items-center justify-center gap-2">
                            {nextAction && (
                              <button
                                onClick={() => handleStatusChange(ord.id, nextAction.target)}
                                disabled={updatingId === ord.id}
                                className={`px-2.5 py-1 rounded-lg text-xs font-bold transition shadow-xs ${nextAction.color}`}
                              >
                                {nextAction.label}
                              </button>
                            )}
                            <a
                              href={`/commandes/${ord.id}`}
                              className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold text-xs"
                            >
                              Détail
                            </a>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </AppShell>
  );
}

export default function CommandesPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-slate-50 flex items-center justify-center text-xs text-slate-400">
          Chargement de l'atelier...
        </div>
      }
    >
      <CommandesContent />
    </Suspense>
  );
}
