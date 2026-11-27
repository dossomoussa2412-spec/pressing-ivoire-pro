"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import AppShell from "@/components/AppShell";
import {
  Search,
  UserPlus,
  Plus,
  Minus,
  Trash2,
  AlertCircle,
  CheckCircle,
  Zap,
  Phone,
  User,
  MapPin,
  Clock,
  Sparkles,
  Printer,
  MessageCircle,
  Tag,
  Loader2,
} from "lucide-react";
import {
  formatFCFA,
  SERVICE_TYPE_LABELS,
  PAYMENT_METHODS,
  GARMENT_DEFECT_TAGS,
  generateWhatsAppLink,
} from "@/lib/utils";

interface ServiceItem {
  id: string;
  name: string;
  category: string;
  defaultService: string;
  priceStandard: number;
  priceExpress: number;
  delayHours: number;
}

interface CartItem {
  tempId: string;
  serviceItemId: string;
  itemName: string;
  serviceType: string;
  quantity: number;
  unitPrice: number;
  totalPrice: number;
  color: string;
  conditionNotes: string;
  selectedDefects: string[];
}

export default function NouveauDepotPage() {
  const router = useRouter();

  // Catalogue & Services
  const [services, setServices] = useState<ServiceItem[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<string>("TOUS");
  const [catalogSearch, setCatalogSearch] = useState<string>("");

  // Client
  const [customerSearch, setCustomerSearch] = useState("");
  const [searchResults, setSearchResults] = useState<any[]>([]);
  const [selectedCustomer, setSelectedCustomer] = useState<any | null>(null);
  const [showNewCustomerModal, setShowNewCustomerModal] = useState(false);
  const [newCustForm, setNewCustForm] = useState({
    fullName: "",
    phone: "+225 ",
    address: "",
    notes: "",
  });

  // Panier & Articles
  const [cartItems, setCartItems] = useState<CartItem[]>([]);
  const [isExpress, setIsExpress] = useState(false);
  const [discountAmount, setDiscountAmount] = useState<number>(0);

  // Règlement au comptoir
  const [paymentChoice, setPaymentChoice] = useState<"TOTAL" | "ACOMPTE" | "RETRAIT">("TOTAL");
  const [advanceAmount, setAdvanceAmount] = useState<number>(0);
  const [paymentMethod, setPaymentMethod] = useState<string>("ESPECES");
  const [transactionRef, setTransactionRef] = useState<string>("");
  const [generalNotes, setGeneralNotes] = useState<string>("");

  // États d'envoi & modal de confirmation
  const [submitting, setSubmitting] = useState(false);
  const [createdOrder, setCreatedOrder] = useState<any | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Chargement initial du catalogue
  useEffect(() => {
    fetch("/api/services")
      .then((res) => res.json())
      .then((data) => {
        if (Array.isArray(data)) setServices(data);
      })
      .catch((err) => console.error("Erreur services:", err));
  }, []);

  // Recherche client en direct
  useEffect(() => {
    if (!customerSearch.trim() || selectedCustomer) {
      setSearchResults([]);
      return;
    }
    const timer = setTimeout(() => {
      fetch(`/api/customers?q=${encodeURIComponent(customerSearch.trim())}`)
        .then((res) => res.json())
        .then((data) => {
          if (Array.isArray(data)) setSearchResults(data);
        })
        .catch(console.error);
    }, 250);
    return () => clearTimeout(timer);
  }, [customerSearch, selectedCustomer]);

  // Ajouter un article au panier
  const handleAddItem = (service: ServiceItem) => {
    const unitPrice = isExpress ? service.priceExpress : service.priceStandard;
    const newItem: CartItem = {
      tempId: Math.random().toString(36).substring(7),
      serviceItemId: service.id,
      itemName: service.name,
      serviceType: service.defaultService,
      quantity: 1,
      unitPrice,
      totalPrice: unitPrice,
      color: "Standard",
      conditionNotes: "",
      selectedDefects: [],
    };
    setCartItems([...cartItems, newItem]);
  };

  // Mettre à jour quantité
  const updateQuantity = (tempId: string, delta: number) => {
    setCartItems(
      cartItems
        .map((item) => {
          if (item.tempId === tempId) {
            const newQty = Math.max(0, item.quantity + delta);
            return {
              ...item,
              quantity: newQty,
              totalPrice: newQty * item.unitPrice,
            };
          }
          return item;
        })
        .filter((item) => item.quantity > 0)
    );
  };

  // Basculer un tag d'état / défaut
  const toggleDefectTag = (tempId: string, defect: string) => {
    setCartItems(
      cartItems.map((item) => {
        if (item.tempId === tempId) {
          const defects = item.selectedDefects.includes(defect)
            ? item.selectedDefects.filter((d) => d !== defect)
            : [...item.selectedDefects, defect];
          return {
            ...item,
            selectedDefects: defects,
            conditionNotes: defects.join(", "),
          };
        }
        return item;
      })
    );
  };

  // Suppression d'un article
  const removeItem = (tempId: string) => {
    setCartItems(cartItems.filter((i) => i.tempId !== tempId));
  };

  // Basculer Express (met à jour les prix du panier)
  const toggleExpress = (checked: boolean) => {
    setIsExpress(checked);
    setCartItems(
      cartItems.map((item) => {
        const originalService = services.find((s) => s.id === item.serviceItemId);
        if (originalService) {
          const unitPrice = checked ? originalService.priceExpress : originalService.priceStandard;
          return {
            ...item,
            unitPrice,
            totalPrice: item.quantity * unitPrice,
          };
        }
        return item;
      })
    );
  };

  // Calculs financiers
  const subtotal = cartItems.reduce((sum, item) => sum + item.totalPrice, 0);
  const totalTTC = Math.max(0, subtotal - (discountAmount || 0));

  // Ajustement automatique de l'avance selon le choix
  const currentAdvance =
    paymentChoice === "TOTAL"
      ? totalTTC
      : paymentChoice === "RETRAIT"
      ? 0
      : Math.min(totalTTC, advanceAmount);

  const remaining = Math.max(0, totalTTC - currentAdvance);

  // Création rapide d'un client
  const handleCreateCustomer = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await fetch("/api/customers", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(newCustForm),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);

      setSelectedCustomer(data);
      setShowNewCustomerModal(false);
      setCustomerSearch(data.fullName);
    } catch (err: any) {
      alert(err.message);
    }
  };

  // Validation finale du dépôt
  const handleSubmitDeposit = async () => {
    setErrorMessage(null);
    if (!selectedCustomer) {
      setErrorMessage("Veuillez sélectionner ou créer un client.");
      return;
    }
    if (cartItems.length === 0) {
      setErrorMessage("Veuillez ajouter au moins un vêtement dans le panier.");
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        customerId: selectedCustomer.id,
        items: cartItems.map((i) => ({
          serviceItemId: i.serviceItemId,
          itemName: i.itemName,
          serviceType: i.serviceType,
          quantity: i.quantity,
          unitPrice: i.unitPrice,
          color: i.color,
          conditionNotes: i.conditionNotes,
        })),
        isExpress,
        discountAmount,
        advanceAmount: currentAdvance,
        paymentMethod: currentAdvance > 0 ? paymentMethod : "ESPECES",
        transactionRef,
        generalNotes,
      };

      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Erreur de création");

      setCreatedOrder(data);
    } catch (err: any) {
      setErrorMessage(err.message || "Erreur lors de la validation");
    } finally {
      setSubmitting(false);
    }
  };

  const categories = ["TOUS", "HOMME", "FEMME", "TRADITIONNEL", "MAISON", "MIXTE"];
  const filteredServices = services.filter((s) => {
    const matchCat = selectedCategory === "TOUS" || s.category === selectedCategory;
    const matchSearch =
      !catalogSearch || s.name.toLowerCase().includes(catalogSearch.toLowerCase());
    return matchCat && matchSearch;
  });

  return (
    <AppShell>
      <div className="space-y-6 max-w-7xl mx-auto">
        {/* Titre */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <span className="px-2.5 py-0.5 rounded-md bg-teal-100 text-teal-800 text-xs font-bold">
                Comptoir POS
              </span>
              <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">Nouveau Dépôt</h1>
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              Enregistrement ultra-rapide des vêtements, remarques d'état & encaissement
            </p>
          </div>

          <div className="flex items-center gap-2">
            <label className="flex items-center gap-2.5 px-3 py-2 bg-orange-50 border border-orange-200 rounded-xl cursor-pointer hover:bg-orange-100/80 transition">
              <input
                type="checkbox"
                checked={isExpress}
                onChange={(e) => toggleExpress(e.target.checked)}
                className="w-4 h-4 text-orange-600 rounded focus:ring-orange-500"
              />
              <div className="flex items-center gap-1.5 text-xs font-bold text-orange-900">
                <Zap className="w-3.5 h-3.5 text-orange-600 fill-orange-500" />
                <span>Option Express (+50%)</span>
              </div>
            </label>
          </div>
        </div>

        {errorMessage && (
          <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-semibold flex items-center gap-2">
            <AlertCircle className="w-4 h-4 flex-shrink-0" />
            <span>{errorMessage}</span>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* COLONNE GAUCHE (7 cols) : Sélection Client & Catalogue */}
          <div className="lg:col-span-7 space-y-6">
            {/* 1. Bloc Client */}
            <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm">
              <div className="flex items-center justify-between mb-3">
                <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                  <User className="w-4 h-4 text-teal-600" />
                  <span>Client du Dépôt</span>
                </h2>
                {!selectedCustomer && (
                  <button
                    onClick={() => setShowNewCustomerModal(true)}
                    className="inline-flex items-center gap-1.5 text-xs font-bold text-teal-600 hover:text-teal-700 bg-teal-50 px-2.5 py-1 rounded-lg border border-teal-200 transition"
                  >
                    <UserPlus className="w-3.5 h-3.5" />
                    <span>Nouveau Client</span>
                  </button>
                )}
              </div>

              {selectedCustomer ? (
                <div className="p-3.5 rounded-xl bg-teal-50/60 border border-teal-200 flex items-center justify-between">
                  <div className="space-y-0.5">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-extrabold text-teal-950">{selectedCustomer.fullName}</span>
                      <span className="text-[10px] font-bold px-1.5 py-0.2 bg-teal-200/60 text-teal-800 rounded">
                        {selectedCustomer.code}
                      </span>
                    </div>
                    <div className="flex items-center gap-3 text-xs text-slate-600">
                      <span className="flex items-center gap-1">
                        <Phone className="w-3 h-3 text-teal-600" />
                        {selectedCustomer.phone}
                      </span>
                      {selectedCustomer.address && (
                        <span className="flex items-center gap-1 text-[11px] text-slate-500">
                          <MapPin className="w-3 h-3" />
                          {selectedCustomer.address}
                        </span>
                      )}
                    </div>
                  </div>
                  <button
                    onClick={() => {
                      setSelectedCustomer(null);
                      setCustomerSearch("");
                    }}
                    className="text-xs text-red-600 hover:text-red-700 font-semibold px-2 py-1 rounded hover:bg-red-50"
                  >
                    Changer
                  </button>
                </div>
              ) : (
                <div className="relative">
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
                      <Search className="w-4 h-4" />
                    </div>
                    <input
                      type="text"
                      value={customerSearch}
                      onChange={(e) => setCustomerSearch(e.target.value)}
                      placeholder="Tapez le nom ou numéro de téléphone (+225)..."
                      className="w-full pl-9 pr-4 py-2.5 bg-slate-50 focus:bg-white border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-teal-500 focus:outline-none transition"
                    />
                  </div>

                  {searchResults.length > 0 && (
                    <div className="absolute left-0 right-0 top-full mt-1 bg-white border border-slate-200 rounded-xl shadow-xl z-20 max-h-60 overflow-y-auto divide-y divide-slate-100">
                      {searchResults.map((cust) => (
                        <button
                          key={cust.id}
                          onClick={() => {
                            setSelectedCustomer(cust);
                            setSearchResults([]);
                          }}
                          className="w-full text-left p-3 hover:bg-teal-50 transition flex items-center justify-between text-xs"
                        >
                          <div>
                            <p className="font-bold text-slate-800">{cust.fullName}</p>
                            <p className="text-slate-500 text-[11px]">{cust.phone}</p>
                          </div>
                          <span className="text-[10px] font-semibold bg-slate-100 px-2 py-0.5 rounded text-slate-600">
                            {cust.code}
                          </span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* 2. Grille des Articles du Catalogue */}
            <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                  <Tag className="w-4 h-4 text-teal-600" />
                  <span>Grille Tarifaire (Cliquez pour ajouter)</span>
                </h2>

                <div className="relative max-w-xs w-full">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
                  <input
                    type="text"
                    value={catalogSearch}
                    onChange={(e) => setCatalogSearch(e.target.value)}
                    placeholder="Filtrer article..."
                    className="w-full pl-8 pr-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs focus:ring-1 focus:ring-teal-500 focus:outline-none"
                  />
                </div>
              </div>

              {/* Filtres Catégories */}
              <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
                {categories.map((cat) => (
                  <button
                    key={cat}
                    onClick={() => setSelectedCategory(cat)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition ${
                      selectedCategory === cat
                        ? "bg-slate-900 text-white"
                        : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>

              {/* Grille des Articles */}
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 max-h-96 overflow-y-auto p-1">
                {filteredServices.map((service) => {
                  const displayPrice = isExpress ? service.priceExpress : service.priceStandard;
                  return (
                    <button
                      key={service.id}
                      onClick={() => handleAddItem(service)}
                      className="text-left p-3 rounded-xl border border-slate-200/80 bg-slate-50/50 hover:bg-teal-50 hover:border-teal-300 transition group flex flex-col justify-between"
                    >
                      <div>
                        <p className="text-xs font-bold text-slate-800 group-hover:text-teal-900 line-clamp-2">
                          {service.name}
                        </p>
                        <span className="text-[10px] text-slate-500">
                          {SERVICE_TYPE_LABELS[service.defaultService] || "Lavage + Repassage"}
                        </span>
                      </div>
                      <div className="mt-2 flex items-center justify-between">
                        <span className="text-xs font-extrabold text-teal-700">
                          {formatFCFA(displayPrice)}
                        </span>
                        <span className="w-5 h-5 rounded-full bg-teal-100 text-teal-700 flex items-center justify-center text-xs font-bold group-hover:bg-teal-600 group-hover:text-white transition">
                          +
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* COLONNE DROITE (5 cols) : Panier, Remarques État & Règlement */}
          <div className="lg:col-span-5 space-y-6">
            <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm flex flex-col">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3 mb-3">
                <h2 className="text-sm font-bold text-slate-900">Articles Déposés ({cartItems.length})</h2>
                {cartItems.length > 0 && (
                  <button
                    onClick={() => setCartItems([])}
                    className="text-[11px] text-red-600 hover:underline"
                  >
                    Vider le panier
                  </button>
                )}
              </div>

              {/* Liste des articles avec état initial */}
              {cartItems.length === 0 ? (
                <div className="py-12 text-center text-slate-400">
                  <Sparkles className="w-8 h-8 mx-auto mb-2 opacity-30 text-teal-600" />
                  <p className="text-xs">Aucun vêtement sélectionné.</p>
                  <p className="text-[11px] text-slate-400">Cliquez sur un article à gauche pour l'ajouter.</p>
                </div>
              ) : (
                <div className="space-y-3 max-h-80 overflow-y-auto pr-1 mb-4">
                  {cartItems.map((item) => (
                    <div
                      key={item.tempId}
                      className="p-3 rounded-xl bg-slate-50 border border-slate-200/80 space-y-2 text-xs"
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-slate-800">{item.itemName}</span>
                        <span className="font-extrabold text-teal-800">{formatFCFA(item.totalPrice)}</span>
                      </div>

                      {/* Quantité & Service */}
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-1.5">
                          <button
                            onClick={() => updateQuantity(item.tempId, -1)}
                            className="w-6 h-6 rounded-md bg-white border border-slate-300 flex items-center justify-center text-slate-600 hover:bg-slate-100"
                          >
                            <Minus className="w-3 h-3" />
                          </button>
                          <span className="w-6 text-center font-bold text-xs">{item.quantity}</span>
                          <button
                            onClick={() => updateQuantity(item.tempId, 1)}
                            className="w-6 h-6 rounded-md bg-white border border-slate-300 flex items-center justify-center text-slate-600 hover:bg-slate-100"
                          >
                            <Plus className="w-3 h-3" />
                          </button>
                        </div>

                        <select
                          value={item.serviceType}
                          onChange={(e) => {
                            const val = e.target.value;
                            setCartItems(
                              cartItems.map((ci) =>
                                ci.tempId === item.tempId ? { ...ci, serviceType: val } : ci
                              )
                            );
                          }}
                          className="text-[11px] py-1 px-2 bg-white border border-slate-200 rounded-lg text-slate-700 focus:outline-none"
                        >
                          {Object.entries(SERVICE_TYPE_LABELS).map(([k, label]) => (
                            <option key={k} value={k}>
                              {label}
                            </option>
                          ))}
                        </select>

                        <button
                          onClick={() => removeItem(item.tempId)}
                          className="text-red-500 hover:text-red-700 p-1"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      {/* État initial du vêtement (anti-litige) */}
                      <div>
                        <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block mb-1">
                          Remarques d'état initial (Litiges) :
                        </span>
                        <div className="flex flex-wrap gap-1">
                          {GARMENT_DEFECT_TAGS.map((tag) => {
                            const isSelected = item.selectedDefects.includes(tag);
                            return (
                              <button
                                key={tag}
                                type="button"
                                onClick={() => toggleDefectTag(item.tempId, tag)}
                                className={`text-[10px] px-1.5 py-0.5 rounded font-medium transition ${
                                  isSelected
                                    ? "bg-amber-500 text-white"
                                    : "bg-white border border-slate-200 text-slate-600 hover:bg-slate-100"
                                }`}
                              >
                                {tag}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* Récapitulatif Financier */}
              <div className="border-t border-slate-200 pt-3 space-y-2 text-xs">
                <div className="flex justify-between text-slate-500">
                  <span>Sous-total articles</span>
                  <span className="font-semibold text-slate-700">{formatFCFA(subtotal)}</span>
                </div>

                <div className="flex items-center justify-between">
                  <span className="text-slate-500">Remise éventuelle (FCFA)</span>
                  <input
                    type="number"
                    min="0"
                    step="500"
                    value={discountAmount || ""}
                    onChange={(e) => setDiscountAmount(Number(e.target.value) || 0)}
                    placeholder="0"
                    className="w-24 text-right py-1 px-2 border border-slate-200 rounded-lg text-xs"
                  />
                </div>

                <div className="flex justify-between items-center text-sm font-extrabold text-slate-900 pt-1 border-t border-slate-100">
                  <span>Total Net TTC :</span>
                  <span className="text-base text-teal-700">{formatFCFA(totalTTC)}</span>
                </div>
              </div>

              {/* Modalités de Paiement au Comptoir */}
              <div className="mt-4 pt-3 border-t border-slate-200 space-y-3">
                <div>
                  <label className="text-[11px] font-bold text-slate-700 block mb-1.5 uppercase tracking-wider">
                    Modalité de règlement :
                  </label>
                  <div className="grid grid-cols-3 gap-1.5 text-xs">
                    <button
                      type="button"
                      onClick={() => setPaymentChoice("TOTAL")}
                      className={`py-2 px-1 rounded-xl font-bold border transition ${
                        paymentChoice === "TOTAL"
                          ? "bg-teal-600 text-white border-teal-600 shadow-sm"
                          : "bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100"
                      }`}
                    >
                      Total au dépôt
                    </button>
                    <button
                      type="button"
                      onClick={() => setPaymentChoice("ACOMPTE")}
                      className={`py-2 px-1 rounded-xl font-bold border transition ${
                        paymentChoice === "ACOMPTE"
                          ? "bg-amber-500 text-white border-amber-500 shadow-sm"
                          : "bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100"
                      }`}
                    >
                      Acompte / Avance
                    </button>
                    <button
                      type="button"
                      onClick={() => setPaymentChoice("RETRAIT")}
                      className={`py-2 px-1 rounded-xl font-bold border transition ${
                        paymentChoice === "RETRAIT"
                          ? "bg-slate-800 text-white border-slate-800 shadow-sm"
                          : "bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100"
                      }`}
                    >
                      Tout au retrait
                    </button>
                  </div>
                </div>

                {/* Si Acompte, champ montant versé */}
                {paymentChoice === "ACOMPTE" && (
                  <div className="p-2.5 rounded-xl bg-amber-50 border border-amber-200 space-y-1">
                    <label className="text-[11px] font-bold text-amber-900 block">
                      Montant de l'avance versée (FCFA) :
                    </label>
                    <input
                      type="number"
                      min="500"
                      max={totalTTC}
                      step="500"
                      value={advanceAmount || ""}
                      onChange={(e) => setAdvanceAmount(Number(e.target.value) || 0)}
                      placeholder="Ex: 5000"
                      className="w-full py-1.5 px-3 bg-white border border-amber-300 rounded-lg text-xs font-bold text-amber-950 focus:ring-1 focus:ring-amber-500 focus:outline-none"
                    />
                  </div>
                )}

                {/* Mode de paiement si versement > 0 */}
                {currentAdvance > 0 && (
                  <div className="space-y-2">
                    <label className="text-[11px] font-bold text-slate-700 block uppercase tracking-wider">
                      Canal de paiement encaissé :
                    </label>
                    <div className="grid grid-cols-2 gap-1.5">
                      {Object.entries(PAYMENT_METHODS).map(([key, info]) => (
                        <button
                          key={key}
                          type="button"
                          onClick={() => setPaymentMethod(key)}
                          className={`p-2 rounded-xl text-left border text-xs font-semibold flex items-center justify-between transition ${
                            paymentMethod === key
                              ? "bg-teal-50 border-teal-500 text-teal-900 ring-1 ring-teal-500"
                              : "bg-white border-slate-200 text-slate-700 hover:bg-slate-50"
                          }`}
                        >
                          <span>{info.label.split(" (")[0]}</span>
                          {paymentMethod === key && <CheckCircle className="w-3.5 h-3.5 text-teal-600" />}
                        </button>
                      ))}
                    </div>

                    {paymentMethod !== "ESPECES" && (
                      <input
                        type="text"
                        value={transactionRef}
                        onChange={(e) => setTransactionRef(e.target.value)}
                        placeholder={`Réf. transaction ${paymentMethod}...`}
                        className="w-full py-1.5 px-3 bg-slate-50 border border-slate-200 rounded-lg text-xs"
                      />
                    )}
                  </div>
                )}

                {/* Reste à Payer en Direct */}
                <div className="p-3 rounded-xl bg-slate-900 text-white flex items-center justify-between text-xs font-bold">
                  <div>
                    <span className="text-slate-400 font-normal block text-[10px]">
                      Reste à régler au retrait :
                    </span>
                    <span className="text-sm font-extrabold text-amber-400">{formatFCFA(remaining)}</span>
                  </div>
                  <div className="text-right">
                    <span className="text-slate-400 font-normal block text-[10px]">Versement actuel :</span>
                    <span className="text-emerald-400">{formatFCFA(currentAdvance)}</span>
                  </div>
                </div>

                {/* Bouton de Validation */}
                <button
                  type="button"
                  onClick={handleSubmitDeposit}
                  disabled={submitting || cartItems.length === 0 || !selectedCustomer}
                  className="w-full py-3.5 px-4 bg-gradient-to-r from-teal-600 to-brand-600 hover:from-teal-700 hover:to-brand-700 text-white font-bold text-sm rounded-xl shadow-lg shadow-teal-600/20 flex items-center justify-center gap-2 transition disabled:opacity-50"
                >
                  {submitting ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Enregistrement du ticket...</span>
                    </>
                  ) : (
                    <>
                      <Printer className="w-4 h-4" />
                      <span>Valider & Générer le Ticket</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* MODAL CRÉATION NOUVEAU CLIENT RAPIDE */}
        {showNewCustomerModal && (
          <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200">
              <h3 className="text-base font-extrabold text-slate-900 mb-1">Nouveau Client Comptoir</h3>
              <p className="text-xs text-slate-500 mb-4">Création instantanée sans quitter le dépôt en cours</p>

              <form onSubmit={handleCreateCustomer} className="space-y-3">
                <div>
                  <label className="text-xs font-semibold text-slate-700 block mb-1">
                    Nom & Prénoms *
                  </label>
                  <input
                    type="text"
                    required
                    value={newCustForm.fullName}
                    onChange={(e) => setNewCustForm({ ...newCustForm, fullName: e.target.value })}
                    placeholder="Ex: Koffi Serge"
                    className="w-full py-2 px-3 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-teal-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="text-xs font-semibold text-slate-700 block mb-1">
                    Numéro de Téléphone (+225) *
                  </label>
                  <input
                    type="text"
                    required
                    value={newCustForm.phone}
                    onChange={(e) => setNewCustForm({ ...newCustForm, phone: e.target.value })}
                    placeholder="+225 07 00 11 22 33"
                    className="w-full py-2 px-3 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-teal-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="text-xs font-semibold text-slate-700 block mb-1">
                    Quartier / Adresse (Abidjan)
                  </label>
                  <input
                    type="text"
                    value={newCustForm.address}
                    onChange={(e) => setNewCustForm({ ...newCustForm, address: e.target.value })}
                    placeholder="Ex: Cocody Angré 8ème Tranche"
                    className="w-full py-2 px-3 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-teal-500 focus:outline-none"
                  />
                </div>

                <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={() => setShowNewCustomerModal(false)}
                    className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl"
                  >
                    Annuler
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 text-xs font-bold text-white bg-teal-600 hover:bg-teal-700 rounded-xl shadow-sm"
                  >
                    Enregistrer le client
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* MODAL SUCCÈS DÉPÔT / TICKET PRÊT */}
        {createdOrder && (
          <div className="fixed inset-0 bg-slate-950/70 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-slate-200 text-center space-y-4">
              <div className="w-14 h-14 bg-emerald-100 text-emerald-600 rounded-2xl mx-auto flex items-center justify-center">
                <CheckCircle className="w-8 h-8" />
              </div>

              <div>
                <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-teal-100 text-teal-800">
                  Dépôt Enregistré avec Succès
                </span>
                <h3 className="text-2xl font-black text-slate-900 mt-2">
                  Ticket N° {createdOrder.ticketNumber}
                </h3>
                <p className="text-xs text-slate-500">
                  Client : <span className="font-bold text-slate-800">{createdOrder.customer?.fullName}</span>
                </p>
              </div>

              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-xs text-left space-y-1.5">
                <div className="flex justify-between">
                  <span className="text-slate-500">Montant Total :</span>
                  <span className="font-bold">{formatFCFA(createdOrder.totalAmount)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Avance Versée :</span>
                  <span className="font-bold text-emerald-600">{formatFCFA(createdOrder.paidAmount)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Reste à Payer au Retrait :</span>
                  <span className="font-extrabold text-amber-600">{formatFCFA(createdOrder.remainingAmount)}</span>
                </div>
              </div>

              {/* Bouton WhatsApp direct */}
              {(() => {
                const message = `Bonjour ${createdOrder.customer?.fullName},\nVotre dépôt au Pressing Élégance a été enregistré avec succès !\n\n📋 Ticket N°: ${createdOrder.ticketNumber}\n👕 Nombre d'articles : ${createdOrder.items?.length}\n💰 Total : ${createdOrder.totalAmount?.toLocaleString("fr-FR")} FCFA\n💵 Avance payée : ${createdOrder.paidAmount?.toLocaleString("fr-FR")} FCFA\n🏷️ Reste à payer : ${createdOrder.remainingAmount?.toLocaleString("fr-FR")} FCFA\n\nNous vous informerons dès que votre commande sera prête. Merci pour votre confiance !`;
                const waUrl = generateWhatsAppLink(createdOrder.customer?.phone || "", message);

                return (
                  <a
                    href={waUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full py-3 px-4 bg-[#25D366] hover:bg-[#20ba59] text-white font-bold text-xs rounded-xl flex items-center justify-center gap-2 shadow-sm transition"
                  >
                    <MessageCircle className="w-4 h-4" />
                    <span>Notifier le client sur WhatsApp (+225)</span>
                  </a>
                );
              })()}

              <div className="grid grid-cols-2 gap-3 pt-2">
                <a
                  href={`/commandes/${createdOrder.id}`}
                  className="py-2.5 px-4 bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs rounded-xl flex items-center justify-center gap-2"
                >
                  <Printer className="w-4 h-4" />
                  <span>Imprimer le Reçu</span>
                </a>

                <button
                  onClick={() => {
                    setCreatedOrder(null);
                    setCartItems([]);
                    setSelectedCustomer(null);
                    setCustomerSearch("");
                  }}
                  className="py-2.5 px-4 bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-xs rounded-xl"
                >
                  Nouveau Dépôt Suivant
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </AppShell>
  );
}
