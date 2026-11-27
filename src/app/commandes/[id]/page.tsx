"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import AppShell from "@/components/AppShell";
import {
  Printer,
  MessageCircle,
  CreditCard,
  CheckCircle,
  AlertCircle,
  Clock,
  ArrowLeft,
  User,
  Phone,
  Calendar,
  Sparkles,
  Zap,
  Banknote,
  ShieldAlert,
  Loader2,
} from "lucide-react";
import {
  formatFCFA,
  formatDateCI,
  ORDER_STATUS_CONFIG,
  SERVICE_TYPE_LABELS,
  PAYMENT_METHODS,
  generateWhatsAppLink,
} from "@/lib/utils";

export default function CommandeDetailPage() {
  const params = useParams();
  const router = useRouter();
  const orderId = params?.id as string;

  const [order, setOrder] = useState<any | null>(null);
  const [currentUser, setCurrentUser] = useState<any | null>(null);
  const [settings, setSettings] = useState<any | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Modal d'encaissement du solde
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [payAmount, setPayAmount] = useState<number>(0);
  const [payMethod, setPayMethod] = useState("ESPECES");
  const [payTxnRef, setPayTxnRef] = useState("");
  const [payNotes, setPayNotes] = useState("");
  const [submittingPayment, setSubmittingPayment] = useState(false);

  // État de livraison / changement de statut
  const [statusUpdating, setStatusUpdating] = useState(false);

  const fetchOrder = async () => {
    try {
      setLoading(true);
      const [orderRes, meRes, settingsRes] = await Promise.all([
        fetch(`/api/orders/${orderId}`),
        fetch("/api/auth/me"),
        fetch("/api/settings"),
      ]);

      if (!orderRes.ok) throw new Error("Ticket introuvable");
      const orderData = await orderRes.json();
      setOrder(orderData);
      setPayAmount(orderData.remainingAmount || 0);

      if (meRes.ok) {
        const meData = await meRes.json();
        setCurrentUser(meData.user);
      }

      if (settingsRes.ok) {
        const sData = await settingsRes.json();
        setSettings(sData);
      }
    } catch (err: any) {
      setError(err.message || "Erreur de chargement");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (orderId) fetchOrder();
  }, [orderId]);

  // Enregistrer le règlement du solde
  const handleSettlePayment = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmittingPayment(true);
    setError(null);

    try {
      const res = await fetch(`/api/orders/${orderId}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          amount: payAmount,
          paymentMethod: payMethod,
          transactionRef: payTxnRef,
          notes: payNotes || `Règlement du solde (${payMethod})`,
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Erreur lors du paiement");

      setShowPaymentModal(false);
      setOrder(data.order);
      setPayAmount(data.order.remainingAmount || 0);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setSubmittingPayment(false);
    }
  };

  // Changement de statut (ex: marquer PRET ou LIVRE)
  const handleUpdateStatus = async (newStatus: string) => {
    setError(null);
    setStatusUpdating(true);
    try {
      const res = await fetch(`/api/orders/${orderId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: newStatus }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Erreur lors de la mise à jour");

      setOrder(data);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setStatusUpdating(false);
    }
  };

  if (loading) {
    return (
      <AppShell>
        <div className="py-20 text-center text-teal-600">
          <Loader2 className="w-8 h-8 animate-spin mx-auto mb-2" />
          <p className="text-xs">Chargement du ticket...</p>
        </div>
      </AppShell>
    );
  }

  if (!order) {
    return (
      <AppShell>
        <div className="p-8 text-center bg-white rounded-2xl border border-slate-200">
          <p className="text-sm text-red-600 font-bold">Commande ou ticket introuvable.</p>
          <a href="/commandes" className="mt-3 inline-block text-xs font-semibold text-teal-600 underline">
            Retour au suivi
          </a>
        </div>
      </AppShell>
    );
  }

  const statusInfo = ORDER_STATUS_CONFIG[order.status] || ORDER_STATUS_CONFIG.DEPOSE;
  const isUnpaid = order.remainingAmount > 0;
  const isReady = order.status === "PRET";
  const isDelivered = order.status === "LIVRE";

  // Message WhatsApp pré-rempli adapté au statut
  const getWhatsAppMessage = () => {
    const clientName = order.customer?.fullName || "Client(e)";
    const ticketNo = order.ticketNumber;
    const articlesList = order.items?.map((i: any) => `• ${i.quantity}x ${i.itemName} (${SERVICE_TYPE_LABELS[i.serviceType] || "Lavage"})`).join("\n");

    if (isReady) {
      return `Bonjour ${clientName},\nVotre commande au Pressing Élégance (Ticket N° ${ticketNo}) est PRÊTE pour le retrait ! ✨\n\nArticles :\n${articlesList}\n\n💰 Reste à régler : ${order.remainingAmount > 0 ? `${order.remainingAmount.toLocaleString("fr-FR")} FCFA` : "0 FCFA (Entièrement soldé ✓)"}\n\n📍 Vous pouvez venir récupérer vos vêtements dès aujourd'hui au comptoir.\nMerci de votre confiance !`;
    }

    return `Bonjour ${clientName},\nVoici le récapitulatif de votre dépôt au Pressing Élégance (Ticket N° ${ticketNo}) :\n\nArticles :\n${articlesList}\n\n💵 Montant total : ${order.totalAmount.toLocaleString("fr-FR")} FCFA\nAvance versée : ${order.paidAmount.toLocaleString("fr-FR")} FCFA\nReste au retrait : ${order.remainingAmount.toLocaleString("fr-FR")} FCFA\n\n📅 Date estimée de retrait : ${formatDateCI(order.estimatedPickupDate, true)}\nNous vous recontacterons dès que c'est prêt !`;
  };

  const whatsAppUrl = generateWhatsAppLink(order.customer?.phone || "", getWhatsAppMessage());

  return (
    <AppShell>
      <div className="space-y-6 max-w-5xl mx-auto">
        {/* Barre du haut : Retour & Actions */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 no-print">
          <div className="flex items-center gap-3">
            <a
              href="/commandes"
              className="w-9 h-9 rounded-xl bg-white border border-slate-200 flex items-center justify-center text-slate-600 hover:bg-slate-50 transition shadow-xs"
            >
              <ArrowLeft className="w-4 h-4" />
            </a>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-2xl font-black text-slate-900 tracking-tight">
                  Ticket {order.ticketNumber}
                </h1>
                {order.isExpress && (
                  <span className="inline-flex items-center gap-1 text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-orange-100 text-orange-700">
                    <Zap className="w-2.5 h-2.5 fill-orange-600" /> Traitement Express
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-500">
                Enregistré le {formatDateCI(order.depositDate, true)} par {order.user?.name}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Bouton WhatsApp */}
            <a
              href={whatsAppUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 px-3.5 py-2 bg-[#25D366] hover:bg-[#20ba59] text-white text-xs font-bold rounded-xl shadow-xs transition"
            >
              <MessageCircle className="w-4 h-4" />
              <span>Alerte WhatsApp (+225)</span>
            </a>

            {/* Bouton Imprimer */}
            <button
              onClick={() => window.print()}
              className="inline-flex items-center gap-2 px-3.5 py-2 bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold rounded-xl shadow-xs transition"
            >
              <Printer className="w-4 h-4" />
              <span>Imprimer Ticket</span>
            </button>
          </div>
        </div>

        {/* Message d'erreur s'il y a blocage */}
        {error && (
          <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-bold flex items-center justify-between no-print">
            <div className="flex items-center gap-2">
              <ShieldAlert className="w-4 h-4 flex-shrink-0" />
              <span>{error}</span>
            </div>
            <button onClick={() => setError(null)} className="underline">
              Fermer
            </button>
          </div>
        )}

        {/* Bannière de Statut & Actions Rapides */}
        <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm flex flex-col md:flex-row items-start md:items-center justify-between gap-4 no-print">
          <div className="flex items-center gap-3">
            <div className={`p-3 rounded-2xl border ${statusInfo.bg} ${statusInfo.border} ${statusInfo.color}`}>
              <Sparkles className="w-6 h-6" />
            </div>
            <div>
              <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">
                Statut actuel en atelier :
              </span>
              <span className={`text-base font-extrabold ${statusInfo.color}`}>
                {statusInfo.label}
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 w-full md:w-auto">
            {/* Si non soldé : Bouton Encaisser le solde */}
            {isUnpaid && (
              <button
                onClick={() => setShowPaymentModal(true)}
                className="flex-1 md:flex-none inline-flex items-center justify-center gap-2 px-4 py-2 bg-amber-500 hover:bg-amber-600 text-white text-xs font-bold rounded-xl shadow-xs transition"
              >
                <Banknote className="w-4 h-4" />
                <span>Encaisser Solde ({formatFCFA(order.remainingAmount)})</span>
              </button>
            )}

            {/* Transition de statut : Marquer Prêt ou Livrer */}
            {order.status === "EN_REPASSAGE" && (
              <button
                onClick={() => handleUpdateStatus("PRET")}
                disabled={statusUpdating}
                className="flex-1 md:flex-none inline-flex items-center justify-center gap-2 px-4 py-2 bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold rounded-xl transition"
              >
                <span>Marquer Prêt pour Retrait</span>
              </button>
            )}

            {order.status === "PRET" && (
              <button
                onClick={() => handleUpdateStatus("LIVRE")}
                disabled={statusUpdating}
                className="flex-1 md:flex-none inline-flex items-center justify-center gap-2 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-xl transition"
              >
                <CheckCircle className="w-4 h-4" />
                <span>Clôturer & Remettre au Client</span>
              </button>
            )}

            {isDelivered && (
              <span className="text-xs font-bold text-slate-600 bg-slate-100 px-3 py-1.5 rounded-xl flex items-center gap-1.5">
                <CheckCircle className="w-3.5 h-3.5 text-emerald-600" />
                <span>Remis & Clôturé le {formatDateCI(order.actualPickupDate, true)}</span>
              </span>
            )}
          </div>
        </div>

        {/* Détails : Infos Client, Dates, et Bilan Financier */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 no-print">
          {/* Fiche Client */}
          <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm space-y-3">
            <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
              <User className="w-3.5 h-3.5 text-teal-600" /> Client
            </h3>
            <div>
              <p className="text-sm font-extrabold text-slate-900">{order.customer?.fullName}</p>
              <p className="text-xs font-semibold text-teal-700 mt-0.5 flex items-center gap-1">
                <Phone className="w-3 h-3" /> {order.customer?.phone}
              </p>
              {order.customer?.address && (
                <p className="text-xs text-slate-500 mt-1">{order.customer?.address}</p>
              )}
            </div>
          </div>

          {/* Calendrier & Délais */}
          <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm space-y-3">
            <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
              <Calendar className="w-3.5 h-3.5 text-teal-600" /> Délais & Retrait
            </h3>
            <div className="space-y-1.5 text-xs">
              <div className="flex justify-between">
                <span className="text-slate-500">Date dépôt :</span>
                <span className="font-semibold text-slate-800">{formatDateCI(order.depositDate, true)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Retrait estimé :</span>
                <span className="font-bold text-teal-700">{formatDateCI(order.estimatedPickupDate, true)}</span>
              </div>
              {order.actualPickupDate && (
                <div className="flex justify-between text-emerald-700 font-semibold pt-1 border-t border-slate-100">
                  <span>Retrait effectif :</span>
                  <span>{formatDateCI(order.actualPickupDate, true)}</span>
                </div>
              )}
            </div>
          </div>

          {/* Bilan Financier */}
          <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm space-y-3">
            <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
              <Banknote className="w-3.5 h-3.5 text-teal-600" /> Bilan Financier
            </h3>
            <div className="space-y-1.5 text-xs">
              <div className="flex justify-between">
                <span className="text-slate-500">Total Net TTC :</span>
                <span className="font-bold text-slate-900">{formatFCFA(order.totalAmount)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Total Versé :</span>
                <span className="font-bold text-emerald-600">{formatFCFA(order.paidAmount)}</span>
              </div>
              <div className="flex justify-between pt-1 border-t border-slate-100 items-center">
                <span className="text-slate-700 font-bold">Reste à Régler :</span>
                <span
                  className={`font-black text-sm px-2 py-0.5 rounded ${
                    isUnpaid ? "bg-amber-100 text-amber-800" : "bg-emerald-100 text-emerald-800"
                  }`}
                >
                  {formatFCFA(order.remainingAmount)}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Tableau des Articles & Remarques Anti-Litige */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden no-print">
          <div className="p-4 border-b border-slate-100">
            <h3 className="text-sm font-extrabold text-slate-900">
              Articles Déposés & État Initial ({order.items?.length})
            </h3>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 font-bold uppercase tracking-wider">
                  <th className="py-3 px-4">Article</th>
                  <th className="py-3 px-4">Service</th>
                  <th className="py-3 px-4 text-center">Qté</th>
                  <th className="py-3 px-4 text-right">Prix Unitaire</th>
                  <th className="py-3 px-4 text-right">Total FCFA</th>
                  <th className="py-3 px-4">Remarques d'État (Anti-Litige)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {order.items?.map((item: any) => (
                  <tr key={item.id} className="hover:bg-slate-50/60 transition">
                    <td className="py-3 px-4 font-bold text-slate-800">
                      {item.itemName}
                      {item.color && <span className="block text-[11px] text-slate-400">Couleur: {item.color}</span>}
                    </td>
                    <td className="py-3 px-4 text-slate-600">
                      <span className="px-2 py-0.5 rounded bg-slate-100 text-[11px] font-medium">
                        {SERVICE_TYPE_LABELS[item.serviceType] || item.serviceType}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-center font-bold">{item.quantity}</td>
                    <td className="py-3 px-4 text-right text-slate-600">{formatFCFA(item.unitPrice)}</td>
                    <td className="py-3 px-4 text-right font-bold text-slate-900">{formatFCFA(item.totalPrice)}</td>
                    <td className="py-3 px-4">
                      {item.conditionNotes ? (
                        <span className="inline-block px-2 py-0.5 rounded bg-amber-50 border border-amber-200 text-amber-900 text-[11px] font-medium">
                          ⚠️ {item.conditionNotes}
                        </span>
                      ) : (
                        <span className="text-slate-400 text-[11px]">R.A.S (Bon état)</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Historique des Règlements */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 space-y-3 no-print">
          <h3 className="text-sm font-extrabold text-slate-900">
            Historique des Encaissements ({order.payments?.length || 0})
          </h3>

          {order.payments?.length === 0 ? (
            <p className="text-xs text-slate-400">Aucun paiement enregistré pour le moment.</p>
          ) : (
            <div className="divide-y divide-slate-100">
              {order.payments?.map((pay: any) => {
                const methodInfo = PAYMENT_METHODS[pay.paymentMethod] || { label: pay.paymentMethod };
                return (
                  <div key={pay.id} className="py-2.5 flex items-center justify-between text-xs">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-extrabold text-emerald-700">{formatFCFA(pay.amount)}</span>
                        <span className="px-2 py-0.2 rounded-full bg-slate-100 text-slate-700 font-semibold text-[10px]">
                          {methodInfo.label}
                        </span>
                        <span className="text-[10px] text-slate-400">({pay.paymentType})</span>
                      </div>
                      <p className="text-[11px] text-slate-400 mt-0.5">
                        Encaissé par {pay.user?.name || "Caisse"} • Réf : {pay.transactionRef || "N/A"}
                      </p>
                    </div>
                    <span className="text-[11px] text-slate-500">{formatDateCI(pay.createdAt, true)}</span>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* MODAL ENCAISSEMENT DU SOLDE */}
        {showPaymentModal && (
          <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200">
              <h3 className="text-base font-extrabold text-slate-900 mb-1">Règlement du Solde</h3>
              <p className="text-xs text-slate-500 mb-4">
                Ticket N° {order.ticketNumber} • Client : {order.customer?.fullName}
              </p>

              <form onSubmit={handleSettlePayment} className="space-y-4">
                <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs">
                  <div className="flex justify-between text-amber-900 font-bold mb-1">
                    <span>Reste à payer actuel :</span>
                    <span className="text-sm font-black">{formatFCFA(order.remainingAmount)}</span>
                  </div>
                  <p className="text-[11px] text-amber-700">
                    La commande passera automatiquement en statut soldé une fois le montant intégral versé.
                  </p>
                </div>

                <div>
                  <label className="text-xs font-semibold text-slate-700 block mb-1">
                    Montant Encaissé (FCFA) *
                  </label>
                  <input
                    type="number"
                    required
                    min="1"
                    max={order.remainingAmount}
                    value={payAmount}
                    onChange={(e) => setPayAmount(Number(e.target.value))}
                    className="w-full py-2.5 px-3 bg-slate-50 border border-slate-200 rounded-xl text-sm font-extrabold text-slate-900 focus:ring-2 focus:ring-teal-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="text-xs font-semibold text-slate-700 block mb-1.5">
                    Canal de Paiement *
                  </label>
                  <div className="grid grid-cols-2 gap-2 text-xs">
                    {Object.entries(PAYMENT_METHODS).map(([key, info]) => (
                      <button
                        key={key}
                        type="button"
                        onClick={() => setPayMethod(key)}
                        className={`p-2 rounded-xl text-left border font-semibold transition ${
                          payMethod === key
                            ? "bg-teal-50 border-teal-500 text-teal-900 ring-1 ring-teal-500"
                            : "bg-white border-slate-200 text-slate-700 hover:bg-slate-50"
                        }`}
                      >
                        {info.label.split(" (")[0]}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="text-xs font-semibold text-slate-700 block mb-1">
                    Réf. Transaction (Optionnel - Wave, OM, MTN)
                  </label>
                  <input
                    type="text"
                    value={payTxnRef}
                    onChange={(e) => setPayTxnRef(e.target.value)}
                    placeholder="Ex: TXN-WAV-123456"
                    className="w-full py-2 px-3 bg-slate-50 border border-slate-200 rounded-xl text-xs"
                  />
                </div>

                <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={() => setShowPaymentModal(false)}
                    className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl"
                  >
                    Annuler
                  </button>
                  <button
                    type="submit"
                    disabled={submittingPayment || payAmount <= 0}
                    className="px-5 py-2 text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 rounded-xl shadow-sm disabled:opacity-50 flex items-center gap-1.5"
                  >
                    {submittingPayment && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                    <span>Valider l'Encaissement</span>
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* SECTION FORMAT D'IMPRESSION (THERMIQUE 80MM & FORMAT A4/A5) */}
        {/* Uniquement visible à l'impression grâce au style @media print */}
        <div className="hidden print:block print-area max-w-[80mm] mx-auto text-black font-mono text-[11px] leading-tight">
          {/* En-tête Pressing */}
          <div className="text-center pb-3 border-b border-black">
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
            <h2 className="text-sm font-black uppercase">
              {settings?.name || "PRESSING ÉLÉGANCE CI"}
            </h2>
            <p className="text-[10px]">{settings?.slogan || "Nettoyage à sec & Blanchisserie Haute Qualité"}</p>
            <p className="text-[10px]">
              {settings?.address || "Cocody Angré 8ème Tranche, Abidjan"}
              {settings?.city ? `, ${settings.city}` : ""}
            </p>
            <p className="text-[10px]">
              Tél : {settings?.phone || "+225 07 00 11 22 33"}
              {settings?.altPhone ? ` / ${settings.altPhone}` : ""}
            </p>
          </div>

          {/* Infos Ticket */}
          <div className="py-2 border-b border-black text-[11px] space-y-1">
            <div className="flex justify-between font-bold text-xs">
              <span>TICKET :</span>
              <span>{order.ticketNumber}</span>
            </div>
            <div>CLIENT : {order.customer?.fullName}</div>
            <div>TÉL : {order.customer?.phone}</div>
            <div>DÉPÔT : {formatDateCI(order.depositDate, true)}</div>
            <div className="font-bold">RETRAIT ESTIMÉ : {formatDateCI(order.estimatedPickupDate, true)}</div>
            {order.isExpress && <div className="font-black text-center uppercase mt-1">*** SERVICE EXPRESS ***</div>}
          </div>

          {/* Détail Articles */}
          <div className="py-2 border-b border-black">
            <div className="flex justify-between font-bold pb-1 text-[10px] border-b border-dashed border-black">
              <span>ARTICLE / SERVICE</span>
              <span>QTÉ | TOTAL</span>
            </div>
            <div className="divide-y divide-dashed divide-black/40">
              {order.items?.map((it: any) => (
                <div key={it.id} className="py-1">
                  <div className="flex justify-between font-semibold">
                    <span>{it.itemName}</span>
                    <span>{it.quantity} x {formatFCFA(it.unitPrice)}</span>
                  </div>
                  <div className="text-[9px] text-slate-700 flex justify-between">
                    <span>{SERVICE_TYPE_LABELS[it.serviceType] || it.serviceType}</span>
                    <span className="font-bold">{formatFCFA(it.totalPrice)}</span>
                  </div>
                  {it.conditionNotes && (
                    <div className="text-[9px] font-bold">⚠️ ÉTAT: {it.conditionNotes}</div>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Totaux & Reste */}
          <div className="py-2 border-b border-black text-[11px] space-y-1">
            <div className="flex justify-between">
              <span>TOTAL ARTICLES :</span>
              <span>{formatFCFA(order.totalAmount + (order.discountAmount || 0))}</span>
            </div>
            {order.discountAmount > 0 && (
              <div className="flex justify-between">
                <span>REMISE :</span>
                <span>-{formatFCFA(order.discountAmount)}</span>
              </div>
            )}
            <div className="flex justify-between font-black text-xs border-t border-dashed border-black pt-1">
              <span>TOTAL NET À PAYER :</span>
              <span>{formatFCFA(order.totalAmount)}</span>
            </div>
            <div className="flex justify-between font-bold">
              <span>AVANCE REÇUE :</span>
              <span>{formatFCFA(order.paidAmount)}</span>
            </div>
            <div className="flex justify-between font-black text-sm border-t border-black pt-1">
              <span>RESTE À PAYER :</span>
              <span>{formatFCFA(order.remainingAmount)}</span>
            </div>
          </div>

          {/* Conditions & Règlementation Abidjan */}
          <div className="py-3 text-[9px] text-center leading-normal space-y-1">
            <p className="font-bold uppercase">Conditions de garde & retrait :</p>
            {settings?.ticketFooter ? (
              <p className="whitespace-pre-line">{settings.ticketFooter}</p>
            ) : (
              <>
                <p>1. Délai de garde maximal : 30 jours à compter de la date de retrait estimée.</p>
                <p>2. Tout vêtement non réclamé après 60 jours sera cédé à des œuvres sociales.</p>
                <p>3. Veuillez vérifier vos vêtements lors de la remise. Aucune réclamation après sortie.</p>
              </>
            )}
            <p className="font-bold pt-1">
              Merci de votre confiance ! • {settings?.name ? settings.name.split("&")[0].trim() : "Ivoire Pressing Pro"}
            </p>
          </div>
        </div>
      </div>
    </AppShell>
  );
}
