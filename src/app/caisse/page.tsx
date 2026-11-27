"use client";

import { useState, useEffect } from "react";
import AppShell from "@/components/AppShell";
import {
  Coins,
  Lock,
  Unlock,
  Printer,
  Calendar,
  CheckCircle,
  AlertTriangle,
  RefreshCw,
  Clock,
  User,
  ArrowRight,
  TrendingUp,
  FileText,
  Loader2,
} from "lucide-react";
import {
  formatFCFA,
  formatDateCI,
  PAYMENT_METHODS,
} from "@/lib/utils";

export default function CaissePage() {
  const [data, setData] = useState<any | null>(null);
  const [settings, setSettings] = useState<any | null>(null);
  const [loading, setLoading] = useState(true);

  // Ouverture de session
  const [showOpenModal, setShowOpenModal] = useState(false);
  const [openingAmount, setOpeningAmount] = useState<string>("25000");
  const [openNotes, setOpenNotes] = useState<string>("");

  // Clôture de session
  const [showCloseModal, setShowCloseModal] = useState(false);
  const [closingCounted, setClosingCounted] = useState<string>("");
  const [closeNotes, setCloseNotes] = useState<string>("");
  const [submitting, setSubmitting] = useState(false);

  const fetchCaisseData = async () => {
    try {
      setLoading(true);
      const [caisseRes, settingsRes] = await Promise.all([
        fetch("/api/caisse"),
        fetch("/api/settings"),
      ]);
      if (caisseRes.ok) {
        const json = await caisseRes.json();
        setData(json);
      }
      if (settingsRes.ok) {
        const sData = await settingsRes.json();
        setSettings(sData);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCaisseData();
  }, []);

  const handleOpenSession = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await fetch("/api/caisse", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "OPEN",
          openingAmount: Number(openingAmount) || 0,
          notes: openNotes,
        }),
      });

      const resData = await res.json();
      if (!res.ok) throw new Error(resData.error || "Erreur d'ouverture");

      setShowOpenModal(false);
      fetchCaisseData();
    } catch (err: any) {
      alert(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleCloseSession = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!data?.currentSession) return;
    setSubmitting(true);

    try {
      const res = await fetch("/api/caisse", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "CLOSE",
          sessionId: data.currentSession.id,
          closingAmount: Number(closingCounted) || 0,
          notes: closeNotes,
        }),
      });

      const resData = await res.json();
      if (!res.ok) throw new Error(resData.error || "Erreur de clôture");

      setShowCloseModal(false);
      fetchCaisseData();
    } catch (err: any) {
      alert(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const currentSession = data?.currentSession;
  const isSessionOpen = Boolean(currentSession && currentSession.status === "OUVERTE");

  // Calculs théoriques de la session en cours
  const cashCollected = currentSession?.payments
    ? currentSession.payments
        .filter((p: any) => p.paymentMethod === "ESPECES")
        .reduce((sum: number, p: any) => sum + p.amount, 0)
    : 0;

  const theoreticalCashInDrawer = (currentSession?.openingAmount || 0) + cashCollected;
  const countedNum = Number(closingCounted) || 0;
  const theoreticalDiff = countedNum - theoreticalCashInDrawer;

  return (
    <AppShell>
      <div className="space-y-6 max-w-6xl mx-auto">
        {/* Titre & Statut */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 no-print">
          <div>
            <div className="flex items-center gap-2">
              <span className="px-2.5 py-0.5 rounded-md bg-amber-100 text-amber-800 text-xs font-bold">
                Trésorerie & Caisse
              </span>
              <h1 className="text-2xl font-black text-slate-900 tracking-tight">
                Gestion de Caisse & Journal Journalier
              </h1>
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              Suivi des flux espèces et mobile money (Wave, OM, MTN), contrôle des écarts et clôture
            </p>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={fetchCaisseData}
              disabled={loading}
              className="inline-flex items-center gap-2 px-3 py-2 bg-white border border-slate-200 text-slate-700 text-xs font-bold rounded-xl shadow-xs hover:bg-slate-50"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
              <span>Actualiser</span>
            </button>

            <button
              onClick={() => window.print()}
              className="inline-flex items-center gap-2 px-3 py-2 bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-bold rounded-xl shadow-xs transition"
              title="Imprimer le bordereau de clôture (format 80mm)"
            >
              <Printer className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Imprimer Bordereau</span>
            </button>

            {isSessionOpen ? (
              <button
                onClick={() => {
                  setClosingCounted(theoreticalCashInDrawer.toString());
                  setShowCloseModal(true);
                }}
                className="inline-flex items-center gap-2 px-4 py-2 bg-red-600 hover:bg-red-700 text-white text-xs font-bold rounded-xl shadow-sm transition"
              >
                <Lock className="w-3.5 h-3.5" />
                <span>Clôturer la Caisse</span>
              </button>
            ) : (
              <button
                onClick={() => setShowOpenModal(true)}
                className="inline-flex items-center gap-2 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-xl shadow-sm transition"
              >
                <Unlock className="w-3.5 h-3.5" />
                <span>Ouvrir une Caisse</span>
              </button>
            )}
          </div>
        </div>

        {/* Bannière de Statut de la Session Active */}
        <div
          className={`p-5 rounded-2xl border shadow-sm flex flex-col md:flex-row items-start md:items-center justify-between gap-4 no-print ${
            isSessionOpen
              ? "bg-gradient-to-r from-emerald-500/10 via-teal-500/5 to-transparent border-emerald-300"
              : "bg-slate-100 border-slate-300"
          }`}
        >
          <div className="flex items-center gap-3">
            <div
              className={`p-3 rounded-2xl ${
                isSessionOpen ? "bg-emerald-600 text-white" : "bg-slate-400 text-white"
              }`}
            >
              {isSessionOpen ? <Unlock className="w-6 h-6" /> : <Lock className="w-6 h-6" />}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  État de la caisse :
                </span>
                <span
                  className={`text-xs font-black px-2 py-0.5 rounded-full ${
                    isSessionOpen ? "bg-emerald-100 text-emerald-800" : "bg-slate-200 text-slate-700"
                  }`}
                >
                  {isSessionOpen ? "SESSION ACTIVE" : "CAISSE CLÔTURÉE / FERMÉE"}
                </span>
              </div>
              <p className="text-sm font-bold text-slate-900 mt-1">
                {isSessionOpen
                  ? `Ouverte par ${currentSession?.user?.name} le ${formatDateCI(currentSession?.openedAt, true)}`
                  : "Aucune session de caisse n'est ouverte pour votre poste."}
              </p>
            </div>
          </div>

          {isSessionOpen && (
            <button
              onClick={() => window.print()}
              className="inline-flex items-center gap-2 px-3 py-1.5 bg-white border border-slate-300 hover:bg-slate-50 text-slate-700 text-xs font-bold rounded-xl shadow-xs"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Imprimer le Journal de Caisse</span>
            </button>
          )}
        </div>

        {/* 4 Cartes Métriques de Caisse en FCFA */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 no-print">
          {/* Fond de caisse */}
          <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
            <span className="text-xs font-bold text-slate-400 uppercase tracking-wider block mb-1">
              Fond de Caisse Initial
            </span>
            <div className="text-xl font-black text-slate-800">
              {formatFCFA(currentSession?.openingAmount || 0)}
            </div>
            <p className="text-[11px] text-slate-400 mt-1">Montant de départ au matin</p>
          </div>

          {/* Espèces Encaissées */}
          <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
            <span className="text-xs font-bold text-slate-400 uppercase tracking-wider block mb-1">
              Espèces Encaissées
            </span>
            <div className="text-xl font-black text-emerald-600">
              {formatFCFA(data?.totalCashDay || 0)}
            </div>
            <p className="text-[11px] text-slate-400 mt-1">Entrées de pièces & billets</p>
          </div>

          {/* Total Théorique Espèces dans le tiroir */}
          <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
            <span className="text-xs font-bold text-slate-400 uppercase tracking-wider block mb-1">
              Théorique dans Tiroir
            </span>
            <div className="text-xl font-black text-teal-700">
              {formatFCFA(theoreticalCashInDrawer)}
            </div>
            <p className="text-[11px] text-slate-400 mt-1">Fond + Espèces encaissées</p>
          </div>

          {/* Total Mobile Money (Wave, OM, MTN) */}
          <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
            <span className="text-xs font-bold text-slate-400 uppercase tracking-wider block mb-1">
              Total Mobile Money
            </span>
            <div className="text-xl font-black text-sky-600">
              {formatFCFA(data?.totalMobileMoneyDay || 0)}
            </div>
            <p className="text-[11px] text-slate-400 mt-1">Wave, Orange, MTN, Moov</p>
          </div>
        </div>

        {/* Détail par Canal de Paiement */}
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-4 no-print">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div>
              <h3 className="text-sm font-black text-slate-900">
                Encaissements du Jour par Canal de Paiement
              </h3>
              <p className="text-xs text-slate-500">
                Détail pour la Côte d'Ivoire (Wave CI, Orange Money, MTN MoMo, Moov Money, Espèces)
              </p>
            </div>
            <div className="text-xs font-black text-slate-900 bg-slate-100 px-3 py-1.5 rounded-xl">
              Total Général : {formatFCFA(data?.totalGeneralDay || 0)}
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
            {Object.entries(PAYMENT_METHODS).map(([key, info]) => {
              const amount = data?.methodTotals?.[key] || 0;
              return (
                <div key={key} className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80 space-y-1">
                  <span className="text-[11px] font-bold text-slate-600 block truncate">{info.label}</span>
                  <div className="text-sm font-black text-slate-900">{formatFCFA(amount)}</div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Journal des Paiements Enregistrés Aujourd'hui */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden no-print">
          <div className="p-4 border-b border-slate-100 flex items-center justify-between">
            <h3 className="text-sm font-black text-slate-900">
              Journal des Opérations du Jour ({data?.paymentsToday?.length || 0})
            </h3>
            <span className="text-xs text-slate-500">Heure Abidjan</span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 font-bold uppercase tracking-wider">
                  <th className="py-3 px-4">Heure</th>
                  <th className="py-3 px-4">Ticket</th>
                  <th className="py-3 px-4">Client</th>
                  <th className="py-3 px-4">Canal</th>
                  <th className="py-3 px-4">Type</th>
                  <th className="py-3 px-4">Caissier</th>
                  <th className="py-3 px-4 text-right">Montant FCFA</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {data?.paymentsToday?.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-8 text-center text-slate-400">
                      Aucun encaissement enregistré aujourd'hui.
                    </td>
                  </tr>
                ) : (
                  data?.paymentsToday?.map((p: any) => {
                    const method = PAYMENT_METHODS[p.paymentMethod] || { label: p.paymentMethod };
                    return (
                      <tr key={p.id} className="hover:bg-slate-50/70 transition">
                        <td className="py-3 px-4 text-slate-500 font-mono">
                          {new Date(p.createdAt).toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" })}
                        </td>
                        <td className="py-3 px-4 font-bold text-teal-800">
                          {p.order?.ticketNumber}
                        </td>
                        <td className="py-3 px-4 text-slate-800 font-medium">
                          {p.order?.customer?.fullName}
                        </td>
                        <td className="py-3 px-4">
                          <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 font-semibold text-[10px]">
                            {method.label}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-slate-500 text-[11px]">{p.paymentType}</td>
                        <td className="py-3 px-4 text-slate-600">{p.user?.name}</td>
                        <td className="py-3 px-4 text-right font-extrabold text-slate-900">
                          {formatFCFA(p.amount)}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* MODAL OUVERTURE DE CAISSE */}
        {showOpenModal && (
          <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200">
              <h3 className="text-base font-black text-slate-900 mb-1">Ouverture de Session de Caisse</h3>
              <p className="text-xs text-slate-500 mb-4">
                Définissez le fond de caisse physique disponible au comptoir
              </p>

              <form onSubmit={handleOpenSession} className="space-y-4">
                <div>
                  <label className="text-xs font-semibold text-slate-700 block mb-1">
                    Fond de Caisse Initial (FCFA) *
                  </label>
                  <input
                    type="number"
                    required
                    min="0"
                    step="1000"
                    value={openingAmount}
                    onChange={(e) => setOpeningAmount(e.target.value)}
                    placeholder="Ex: 25000"
                    className="w-full py-2.5 px-3 bg-slate-50 border border-slate-200 rounded-xl text-sm font-extrabold text-slate-900 focus:ring-2 focus:ring-teal-500 focus:outline-none"
                  />
                  <p className="text-[11px] text-slate-400 mt-1">
                    Monnaie disponible dans le tiroir-caisse pour rendre la monnaie aux clients.
                  </p>
                </div>

                <div>
                  <label className="text-xs font-semibold text-slate-700 block mb-1">
                    Notes / Remarques d'ouverture
                  </label>
                  <input
                    type="text"
                    value={openNotes}
                    onChange={(e) => setOpenNotes(e.target.value)}
                    placeholder="Ex: Prise de poste matin Awa Traoré"
                    className="w-full py-2 px-3 bg-slate-50 border border-slate-200 rounded-xl text-xs"
                  />
                </div>

                <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={() => setShowOpenModal(false)}
                    className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl"
                  >
                    Annuler
                  </button>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="px-5 py-2 text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 rounded-xl shadow-sm"
                  >
                    {submitting ? "Ouverture..." : "Ouvrir la Caisse"}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* MODAL CLÔTURE DE CAISSE AVEC VÉRIFICATION D'ÉCART */}
        {showCloseModal && (
          <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200">
              <h3 className="text-base font-black text-slate-900 mb-1">Clôture & Arrêté de Caisse</h3>
              <p className="text-xs text-slate-500 mb-4">
                Comptage physique des espèces et validation comptable
              </p>

              <form onSubmit={handleCloseSession} className="space-y-4">
                <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-xs space-y-1.5">
                  <div className="flex justify-between">
                    <span className="text-slate-500">Fond de caisse :</span>
                    <span className="font-semibold">{formatFCFA(currentSession?.openingAmount || 0)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Espèces reçues :</span>
                    <span className="font-semibold text-emerald-600">{formatFCFA(cashCollected)}</span>
                  </div>
                  <div className="flex justify-between font-bold border-t border-slate-200 pt-1 text-slate-900">
                    <span>Montant Théorique Attendu :</span>
                    <span className="text-teal-700">{formatFCFA(theoreticalCashInDrawer)}</span>
                  </div>
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">
                    Espèces physiques comptées dans le tiroir (FCFA) *
                  </label>
                  <input
                    type="number"
                    required
                    min="0"
                    step="500"
                    value={closingCounted}
                    onChange={(e) => setClosingCounted(e.target.value)}
                    placeholder="Ex: 55000"
                    className="w-full py-2.5 px-3 bg-slate-50 border border-slate-200 rounded-xl text-base font-black text-slate-900 focus:ring-2 focus:ring-teal-500 focus:outline-none"
                  />
                </div>

                {/* Calcul en direct de l'écart */}
                <div
                  className={`p-3 rounded-xl border text-xs font-bold flex items-center justify-between ${
                    theoreticalDiff === 0
                      ? "bg-emerald-50 border-emerald-300 text-emerald-800"
                      : theoreticalDiff < 0
                      ? "bg-red-50 border-red-300 text-red-800"
                      : "bg-blue-50 border-blue-300 text-blue-800"
                  }`}
                >
                  <span>Écart de caisse :</span>
                  <span className="text-sm font-black">
                    {theoreticalDiff === 0
                      ? "0 FCFA (Caisse Parfaite ✓)"
                      : `${theoreticalDiff > 0 ? "+" : ""}${formatFCFA(theoreticalDiff)} (${
                          theoreticalDiff < 0 ? "Déficit" : "Excédent"
                        })`}
                  </span>
                </div>

                <div>
                  <label className="text-xs font-semibold text-slate-700 block mb-1">
                    Remarques / Justification éventuelle
                  </label>
                  <textarea
                    rows={2}
                    value={closeNotes}
                    onChange={(e) => setCloseNotes(e.target.value)}
                    placeholder="Ex: R.A.S, billet de 10 000 FCFA vérifié au détecteur..."
                    className="w-full py-2 px-3 bg-slate-50 border border-slate-200 rounded-xl text-xs"
                  />
                </div>

                <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={() => setShowCloseModal(false)}
                    className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl"
                  >
                    Annuler
                  </button>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="px-5 py-2 text-xs font-bold text-white bg-red-600 hover:bg-red-700 rounded-xl shadow-sm"
                  >
                    {submitting ? "Clôture en cours..." : "Valider la Clôture Définitive"}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* BORDEREAU DE CLÔTURE IMPRIMABLE */}
        <div className="hidden print:block print-area max-w-[80mm] mx-auto text-black font-mono text-[11px] leading-tight">
          <div className="text-center pb-2 border-b border-black">
            {settings?.logoUrl && (
              <div className="flex justify-center mb-1.5">
                <img
                  src={settings.logoUrl}
                  alt="Logo Pressing"
                  className="max-h-12 max-w-[120px] object-contain block mx-auto print:block"
                  style={{ maxHeight: "48px" }}
                />
              </div>
            )}
            <h2 className="text-sm font-black uppercase tracking-tight">
              {settings?.name || "PRESSING ÉLÉGANCE CI"}
            </h2>
            {settings?.slogan && (
              <p className="text-[9px] text-slate-700 leading-none mb-0.5">{settings.slogan}</p>
            )}
            <p className="text-[10px] font-bold uppercase mt-1">BORDEREAU DE CLÔTURE DE CAISSE</p>
            <p className="text-[9px] text-slate-600">
              {settings?.address || "Cocody Angré 8ème Tranche"}
              {settings?.city ? `, ${settings.city}` : ""}
            </p>
            {settings?.phone && (
              <p className="text-[9px] text-slate-600">Tél : {settings.phone}</p>
            )}
            <p className="text-[10px] mt-0.5 font-bold">{formatDateCI(new Date(), true)}</p>
          </div>

          <div className="py-2 border-b border-black text-[11px] space-y-1">
            <div>CAISSIER : {currentSession?.user?.name || "Caisse"}</div>
            <div>OUVERTURE : {formatDateCI(currentSession?.openedAt, true)}</div>
            <div>CLÔTURE : {formatDateCI(new Date(), true)}</div>
          </div>

          <div className="py-2 border-b border-black space-y-1">
            <div className="flex justify-between font-bold">
              <span>FOND INITIAL :</span>
              <span>{formatFCFA(currentSession?.openingAmount || 0)}</span>
            </div>
            <div className="flex justify-between font-bold">
              <span>ESPÈCES ENCAISSÉES :</span>
              <span>{formatFCFA(data?.totalCashDay || 0)}</span>
            </div>
            <div className="flex justify-between font-black border-t border-dashed border-black pt-1">
              <span>TOTAL ESPÈCES TIROIR :</span>
              <span>{formatFCFA(theoreticalCashInDrawer)}</span>
            </div>
            <div className="flex justify-between">
              <span>WAVE CI :</span>
              <span>{formatFCFA(data?.methodTotals?.WAVE || 0)}</span>
            </div>
            <div className="flex justify-between">
              <span>ORANGE MONEY :</span>
              <span>{formatFCFA(data?.methodTotals?.ORANGE_MONEY || 0)}</span>
            </div>
            <div className="flex justify-between">
              <span>MTN MOMO :</span>
              <span>{formatFCFA(data?.methodTotals?.MTN_MOMO || 0)}</span>
            </div>
            <div className="flex justify-between">
              <span>MOOV MONEY :</span>
              <span>{formatFCFA(data?.methodTotals?.MOOV_MONEY || 0)}</span>
            </div>
            <div className="flex justify-between font-black text-xs border-t border-black pt-1">
              <span>TOTAL JOURNÉE :</span>
              <span>{formatFCFA(data?.totalGeneralDay || 0)}</span>
            </div>
          </div>

          <div className="pt-4 text-center text-[10px] space-y-3">
            <div className="flex justify-between px-2">
              <div>Signature Caissier(ère)</div>
              <div>Visa Gérant(e)</div>
            </div>
            <p className="pt-6 font-bold">Document interne certifié conforme • Ivoire Pressing</p>
          </div>
        </div>
      </div>
    </AppShell>
  );
}
