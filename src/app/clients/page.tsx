"use client";

import { useState, useEffect } from "react";
import AppShell from "@/components/AppShell";
import {
  Users,
  Search,
  UserPlus,
  Phone,
  MapPin,
  MessageCircle,
  Coins,
  AlertCircle,
  CheckCircle,
  Shirt,
  Calendar,
} from "lucide-react";
import { formatFCFA, formatDateCI, generateWhatsAppLink } from "@/lib/utils";

export default function ClientsPage() {
  const [clients, setClients] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");

  // Modal Nouveau Client
  const [showModal, setShowModal] = useState(false);
  const [newForm, setNewForm] = useState({
    fullName: "",
    phone: "+225 ",
    altPhone: "",
    address: "",
    notes: "",
  });
  const [saving, setSaving] = useState(false);

  const fetchClients = async () => {
    try {
      setLoading(true);
      const url = new URL("/api/customers", window.location.origin);
      if (searchQuery.trim()) url.searchParams.set("q", searchQuery.trim());

      const res = await fetch(url.toString());
      if (res.ok) setClients(await res.json());
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchClients();
  }, []);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    fetchClients();
  };

  const handleCreateCustomer = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch("/api/customers", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(newForm),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);

      setShowModal(false);
      setNewForm({ fullName: "", phone: "+225 ", altPhone: "", address: "", notes: "" });
      fetchClients();
    } catch (err: any) {
      alert(err.message);
    } finally {
      setSaving(false);
    }
  };

  const totalClients = clients.length;
  const totalImpayes = clients.reduce((sum, c) => sum + (c.totalDebt || 0), 0);
  const totalDepenses = clients.reduce((sum, c) => sum + (c.totalSpent || 0), 0);

  return (
    <AppShell>
      <div className="space-y-6 max-w-6xl mx-auto">
        {/* Titre & Ajout */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-black text-slate-900 tracking-tight">Répertoire des Clients</h1>
            <p className="text-xs text-slate-500 mt-0.5">
              Historique des dépôts, créances et fidélité de la clientèle en Côte d'Ivoire
            </p>
          </div>

          <button
            onClick={() => setShowModal(true)}
            className="inline-flex items-center gap-2 px-4 py-2.5 bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold rounded-xl shadow-sm transition"
          >
            <UserPlus className="w-4 h-4" />
            <span>Nouveau Client</span>
          </button>
        </div>

        {/* KPIs Clients */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs">
            <span className="text-xs font-bold text-slate-400 uppercase tracking-wider block">
              Clients Enregistrés
            </span>
            <div className="text-xl font-black text-slate-900 mt-1">{totalClients}</div>
          </div>
          <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs">
            <span className="text-xs font-bold text-slate-400 uppercase tracking-wider block">
              Dépenses Totales Encaissées
            </span>
            <div className="text-xl font-black text-teal-600 mt-1">{formatFCFA(totalDepenses)}</div>
          </div>
          <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs">
            <span className="text-xs font-bold text-slate-400 uppercase tracking-wider block">
              Total Créances Impayées
            </span>
            <div className={`text-xl font-black mt-1 ${totalImpayes > 0 ? "text-amber-600" : "text-emerald-600"}`}>
              {formatFCFA(totalImpayes)}
            </div>
          </div>
        </div>

        {/* Barre de Recherche */}
        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
          <form onSubmit={handleSearchSubmit} className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-2.5" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Rechercher par nom, code (CLT-001) ou téléphone (+225)..."
              className="w-full pl-10 pr-24 py-2 bg-slate-50 focus:bg-white border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-teal-500 focus:outline-none"
            />
            <button
              type="submit"
              className="absolute right-1.5 top-1.5 px-3 py-1 bg-slate-900 text-white rounded-lg text-xs font-bold"
            >
              Rechercher
            </button>
          </form>
        </div>

        {/* Tableau des Clients */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 font-bold uppercase tracking-wider">
                  <th className="py-3 px-4">Code</th>
                  <th className="py-3 px-4">Client</th>
                  <th className="py-3 px-4">Contact</th>
                  <th className="py-3 px-4">Quartier / Adresse</th>
                  <th className="py-3 px-4 text-center">Dépôts</th>
                  <th className="py-3 px-4 text-right">Dépenses Totales</th>
                  <th className="py-3 px-4 text-right">Créance Impayée</th>
                  <th className="py-3 px-4 text-center">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {clients.map((c) => {
                  const hasDebt = c.totalDebt > 0;
                  const waUrl = generateWhatsAppLink(
                    c.phone,
                    `Bonjour M./Mme ${c.fullName},\nLe Pressing Élégance vous souhaite une excellente journée ! Nous restons à votre disposition pour le soin de votre linge.`
                  );

                  return (
                    <tr key={c.id} className="hover:bg-slate-50/70 transition">
                      <td className="py-3 px-4 font-mono font-bold text-teal-800">{c.code}</td>
                      <td className="py-3 px-4 font-bold text-slate-900">{c.fullName}</td>
                      <td className="py-3 px-4 text-slate-700">
                        <span className="flex items-center gap-1 font-semibold">
                          <Phone className="w-3 h-3 text-teal-600" />
                          {c.phone}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-slate-500 max-w-xs truncate">
                        {c.address ? (
                          <span className="flex items-center gap-1">
                            <MapPin className="w-3 h-3 flex-shrink-0" />
                            {c.address}
                          </span>
                        ) : (
                          "-"
                        )}
                      </td>
                      <td className="py-3 px-4 text-center font-bold text-slate-700">
                        {c.ordersCount}
                      </td>
                      <td className="py-3 px-4 text-right font-extrabold text-teal-700">
                        {formatFCFA(c.totalSpent)}
                      </td>
                      <td className="py-3 px-4 text-right">
                        {hasDebt ? (
                          <span className="px-2 py-0.5 rounded-full bg-amber-50 text-amber-700 border border-amber-200 font-extrabold">
                            {formatFCFA(c.totalDebt)}
                          </span>
                        ) : (
                          <span className="text-emerald-700 font-semibold">À jour (0 FCFA)</span>
                        )}
                      </td>
                      <td className="py-3 px-4 text-center">
                        <div className="flex items-center justify-center gap-1.5">
                          <a
                            href={waUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="p-1.5 rounded-lg bg-[#25D366]/10 hover:bg-[#25D366]/20 text-[#20ba59]"
                            title="Discuter sur WhatsApp"
                          >
                            <MessageCircle className="w-3.5 h-3.5" />
                          </a>
                          <a
                            href={`/commandes?q=${encodeURIComponent(c.phone)}`}
                            className="px-2 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg font-bold text-[10px]"
                          >
                            Dépôts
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

        {/* MODAL CRÉATION NOUVEAU CLIENT */}
        {showModal && (
          <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200">
              <h3 className="text-base font-black text-slate-900 mb-1">Enregistrer un Nouveau Client</h3>
              <p className="text-xs text-slate-500 mb-4">Informations pour le suivi et les notifications WhatsApp</p>

              <form onSubmit={handleCreateCustomer} className="space-y-3">
                <div>
                  <label className="text-xs font-semibold text-slate-700 block mb-1">
                    Nom & Prénoms *
                  </label>
                  <input
                    type="text"
                    required
                    value={newForm.fullName}
                    onChange={(e) => setNewForm({ ...newForm, fullName: e.target.value })}
                    placeholder="Ex: Kouamé N'Guessan"
                    className="w-full py-2 px-3 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-teal-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="text-xs font-semibold text-slate-700 block mb-1">
                    Téléphone Principal (+225) *
                  </label>
                  <input
                    type="text"
                    required
                    value={newForm.phone}
                    onChange={(e) => setNewForm({ ...newForm, phone: e.target.value })}
                    placeholder="+225 07 12 34 56 78"
                    className="w-full py-2 px-3 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-teal-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="text-xs font-semibold text-slate-700 block mb-1">
                    Quartier / Adresse (Abidjan)
                  </label>
                  <input
                    type="text"
                    value={newForm.address}
                    onChange={(e) => setNewForm({ ...newForm, address: e.target.value })}
                    placeholder="Ex: Cocody Angré 8ème Tranche, près de la pharmacie"
                    className="w-full py-2 px-3 bg-slate-50 border border-slate-200 rounded-xl text-xs"
                  />
                </div>

                <div>
                  <label className="text-xs font-semibold text-slate-700 block mb-1">
                    Notes particulières / Préférences
                  </label>
                  <textarea
                    rows={2}
                    value={newForm.notes}
                    onChange={(e) => setNewForm({ ...newForm, notes: e.target.value })}
                    placeholder="Ex: Préfère les chemises sur cintre, grand amateur de pagne kita..."
                    className="w-full py-2 px-3 bg-slate-50 border border-slate-200 rounded-xl text-xs"
                  />
                </div>

                <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={() => setShowModal(false)}
                    className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl"
                  >
                    Annuler
                  </button>
                  <button
                    type="submit"
                    disabled={saving}
                    className="px-5 py-2 text-xs font-bold text-white bg-teal-600 hover:bg-teal-700 rounded-xl shadow-sm"
                  >
                    {saving ? "Enregistrement..." : "Ajouter le client"}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </AppShell>
  );
}
