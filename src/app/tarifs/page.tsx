"use client";

import { useState, useEffect } from "react";
import AppShell from "@/components/AppShell";
import {
  Tag,
  Plus,
  Edit2,
  Search,
  ShieldAlert,
  CheckCircle,
  Loader2,
  Clock,
  Sparkles,
  Zap,
} from "lucide-react";
import { formatFCFA, SERVICE_TYPE_LABELS } from "@/lib/utils";

export default function TarifsPage() {
  const [services, setServices] = useState<any[]>([]);
  const [currentUser, setCurrentUser] = useState<any | null>(null);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCat, setSelectedCat] = useState("ALL");

  // Modal Ajout / Modification
  const [showModal, setShowModal] = useState(false);
  const [editingItem, setEditingItem] = useState<any | null>(null);
  const [formData, setFormData] = useState({
    name: "",
    category: "HOMME",
    defaultService: "LAVAGE_REPASSAGE",
    priceStandard: "",
    priceExpress: "",
    delayHours: "48",
  });
  const [saving, setSaving] = useState(false);
  const [feedbackMsg, setFeedbackMsg] = useState<string | null>(null);

  const fetchData = async () => {
    try {
      setLoading(true);
      const [srvRes, meRes] = await Promise.all([
        fetch("/api/services"),
        fetch("/api/auth/me"),
      ]);
      if (srvRes.ok) setServices(await srvRes.json());
      if (meRes.ok) {
        const me = await meRes.json();
        setCurrentUser(me.user);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const openAddModal = () => {
    setEditingItem(null);
    setFormData({
      name: "",
      category: "HOMME",
      defaultService: "LAVAGE_REPASSAGE",
      priceStandard: "",
      priceExpress: "",
      delayHours: "48",
    });
    setShowModal(true);
  };

  const openEditModal = (item: any) => {
    setEditingItem(item);
    setFormData({
      name: item.name,
      category: item.category,
      defaultService: item.defaultService,
      priceStandard: item.priceStandard.toString(),
      priceExpress: item.priceExpress.toString(),
      delayHours: item.delayHours.toString(),
    });
    setShowModal(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setFeedbackMsg(null);

    const isEdit = Boolean(editingItem);
    const method = isEdit ? "PUT" : "POST";
    const payload = {
      ...(isEdit && { id: editingItem.id }),
      name: formData.name,
      category: formData.category,
      defaultService: formData.defaultService,
      priceStandard: Number(formData.priceStandard),
      priceExpress: formData.priceExpress ? Number(formData.priceExpress) : Math.round(Number(formData.priceStandard) * 1.5),
      delayHours: Number(formData.delayHours) || 48,
    };

    try {
      const res = await fetch("/api/services", {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Erreur enregistrement");

      setShowModal(false);
      fetchData();
      setFeedbackMsg(`Article "${formData.name}" enregistré avec succès !`);
      setTimeout(() => setFeedbackMsg(null), 3500);
    } catch (err: any) {
      alert(err.message);
    } finally {
      setSaving(false);
    }
  };

  // Si l'utilisateur n'est pas ADMIN
  if (!loading && currentUser?.role !== "ADMIN") {
    return (
      <AppShell>
        <div className="p-8 max-w-lg mx-auto bg-white rounded-2xl border border-red-200 shadow-sm text-center space-y-3">
          <div className="w-12 h-12 bg-red-100 text-red-600 rounded-2xl mx-auto flex items-center justify-center">
            <ShieldAlert className="w-6 h-6" />
          </div>
          <h2 className="text-base font-extrabold text-slate-900">Accès Réservé au Gérant</h2>
          <p className="text-xs text-slate-500">
            La consultation et la modification de la grille tarifaire sont strictement réservées au profil Gérant / Administrateur.
          </p>
          <a
            href="/dashboard"
            className="inline-block mt-2 px-4 py-2 bg-slate-900 text-white rounded-xl text-xs font-bold"
          >
            Retour au tableau de bord
          </a>
        </div>
      </AppShell>
    );
  }

  const filtered = services.filter((s) => {
    const matchCat = selectedCat === "ALL" || s.category === selectedCat;
    const matchQ = !searchQuery || s.name.toLowerCase().includes(searchQuery.toLowerCase());
    return matchCat && matchQ;
  });

  const categories = ["ALL", "HOMME", "FEMME", "TRADITIONNEL", "MAISON", "MIXTE"];

  return (
    <AppShell>
      <div className="space-y-6 max-w-6xl mx-auto">
        {/* Titre & Ajout */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="px-2.5 py-0.5 rounded-md bg-purple-100 text-purple-800 text-xs font-bold">
                Espace Gérant
              </span>
              <h1 className="text-2xl font-black text-slate-900 tracking-tight">Catalogue des Tarifs & Services</h1>
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              Gestion des articles de pressing, prix standards et express en FCFA (Abidjan)
            </p>
          </div>

          <button
            onClick={openAddModal}
            className="inline-flex items-center gap-2 px-4 py-2.5 bg-gradient-to-r from-teal-600 to-brand-600 hover:from-teal-700 hover:to-brand-700 text-white text-xs font-bold rounded-xl shadow-sm transition"
          >
            <Plus className="w-4 h-4" />
            <span>Ajouter un Article</span>
          </button>
        </div>

        {feedbackMsg && (
          <div className="p-3.5 bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold rounded-xl flex items-center gap-2">
            <CheckCircle className="w-4 h-4 text-emerald-600" />
            <span>{feedbackMsg}</span>
          </div>
        )}

        {/* Barre de Recherche et Catégories */}
        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
          <div className="relative flex-1 max-w-sm">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-2.5" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Rechercher costume, pagne, chemise..."
              className="w-full pl-9 pr-3 py-2 bg-slate-50 focus:bg-white border border-slate-200 rounded-xl text-xs focus:ring-1 focus:ring-teal-500 focus:outline-none"
            />
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0">
            {categories.map((c) => (
              <button
                key={c}
                onClick={() => setSelectedCat(c)}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition ${
                  selectedCat === c
                    ? "bg-slate-900 text-white"
                    : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                }`}
              >
                {c === "ALL" ? "Tous les articles" : c}
              </button>
            ))}
          </div>
        </div>

        {/* Tableau des Tarifs */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 font-bold uppercase tracking-wider">
                  <th className="py-3 px-4">Article</th>
                  <th className="py-3 px-4">Catégorie</th>
                  <th className="py-3 px-4">Service par Défaut</th>
                  <th className="py-3 px-4 text-right">Prix Standard</th>
                  <th className="py-3 px-4 text-right">Prix Express</th>
                  <th className="py-3 px-4 text-center">Délai Moyen</th>
                  <th className="py-3 px-4 text-center">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map((item) => (
                  <tr key={item.id} className="hover:bg-slate-50/70 transition">
                    <td className="py-3 px-4 font-bold text-slate-900">{item.name}</td>
                    <td className="py-3 px-4">
                      <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 font-semibold text-[11px]">
                        {item.category}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-slate-600">
                      {SERVICE_TYPE_LABELS[item.defaultService] || item.defaultService}
                    </td>
                    <td className="py-3 px-4 text-right font-extrabold text-teal-700">
                      {formatFCFA(item.priceStandard)}
                    </td>
                    <td className="py-3 px-4 text-right font-extrabold text-orange-600">
                      {formatFCFA(item.priceExpress)}
                    </td>
                    <td className="py-3 px-4 text-center text-slate-500 font-medium">
                      {item.delayHours} heures
                    </td>
                    <td className="py-3 px-4 text-center">
                      <button
                        onClick={() => openEditModal(item)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-teal-50 text-slate-700 hover:text-teal-700 font-bold text-[11px] transition"
                      >
                        <Edit2 className="w-3 h-3" />
                        <span>Modifier</span>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* MODAL AJOUT / MODIFICATION */}
        {showModal && (
          <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-slate-200">
              <h3 className="text-base font-black text-slate-900 mb-1">
                {editingItem ? "Modifier l'Article" : "Nouvel Article au Catalogue"}
              </h3>
              <p className="text-xs text-slate-500 mb-4">
                Paramétrage des prix et prestations du pressing
              </p>

              <form onSubmit={handleSubmit} className="space-y-3.5">
                <div>
                  <label className="text-xs font-semibold text-slate-700 block mb-1">
                    Désignation de l'article *
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    placeholder="Ex: Costume 2 pièces, Robe de mariée..."
                    className="w-full py-2 px-3 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-teal-500 focus:outline-none"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs font-semibold text-slate-700 block mb-1">
                      Catégorie *
                    </label>
                    <select
                      value={formData.category}
                      onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                      className="w-full py-2 px-3 bg-slate-50 border border-slate-200 rounded-xl text-xs"
                    >
                      <option value="HOMME">HOMME</option>
                      <option value="FEMME">FEMME</option>
                      <option value="TRADITIONNEL">TRADITIONNEL</option>
                      <option value="MAISON">MAISON</option>
                      <option value="MIXTE">MIXTE</option>
                    </select>
                  </div>

                  <div>
                    <label className="text-xs font-semibold text-slate-700 block mb-1">
                      Prestation principale *
                    </label>
                    <select
                      value={formData.defaultService}
                      onChange={(e) => setFormData({ ...formData, defaultService: e.target.value })}
                      className="w-full py-2 px-3 bg-slate-50 border border-slate-200 rounded-xl text-xs"
                    >
                      {Object.entries(SERVICE_TYPE_LABELS).map(([k, label]) => (
                        <option key={k} value={k}>
                          {label}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-3">
                  <div>
                    <label className="text-xs font-semibold text-slate-700 block mb-1">
                      Prix Standard (FCFA) *
                    </label>
                    <input
                      type="number"
                      required
                      min="100"
                      step="100"
                      value={formData.priceStandard}
                      onChange={(e) => {
                        const val = e.target.value;
                        const num = Number(val) || 0;
                        setFormData({
                          ...formData,
                          priceStandard: val,
                          priceExpress: num ? Math.round(num * 1.5).toString() : "",
                        });
                      }}
                      placeholder="Ex: 3500"
                      className="w-full py-2 px-3 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold"
                    />
                  </div>

                  <div>
                    <label className="text-xs font-semibold text-slate-700 block mb-1">
                      Prix Express (FCFA)
                    </label>
                    <input
                      type="number"
                      min="100"
                      step="100"
                      value={formData.priceExpress}
                      onChange={(e) => setFormData({ ...formData, priceExpress: e.target.value })}
                      placeholder="Auto: +50%"
                      className="w-full py-2 px-3 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-orange-600"
                    />
                  </div>

                  <div>
                    <label className="text-xs font-semibold text-slate-700 block mb-1">
                      Délai moyen (Heures)
                    </label>
                    <input
                      type="number"
                      min="1"
                      value={formData.delayHours}
                      onChange={(e) => setFormData({ ...formData, delayHours: e.target.value })}
                      placeholder="48"
                      className="w-full py-2 px-3 bg-slate-50 border border-slate-200 rounded-xl text-xs"
                    />
                  </div>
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
                    {saving ? "Enregistrement..." : "Enregistrer au Catalogue"}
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
