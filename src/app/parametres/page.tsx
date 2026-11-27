"use client";

import { useState, useEffect } from "react";
import AppShell from "@/components/AppShell";
import {
  Settings,
  Building2,
  Users,
  ShieldCheck,
  UserCheck,
  Plus,
  KeyRound,
  CheckCircle,
  AlertCircle,
  Upload,
  Image as ImageIcon,
  Trash2,
  Lock,
  Mail,
  UserPlus,
  Phone,
  MapPin,
  FileText,
  Loader2,
  ToggleLeft,
  ToggleRight,
  Sparkles,
} from "lucide-react";

export default function ParametresPage() {
  const [currentUser, setCurrentUser] = useState<any | null>(null);
  const [activeTab, setActiveTab] = useState<"PRESSING" | "USERS">("PRESSING");
  const [loading, setLoading] = useState(true);

  // Section 1 : Identité du Pressing
  const [pressingForm, setPressingForm] = useState({
    name: "",
    slogan: "",
    address: "",
    city: "",
    phone: "",
    altPhone: "",
    ticketFooter: "",
    logoUrl: "",
  });
  const [savingPressing, setSavingPressing] = useState(false);
  const [compressingLogo, setCompressingLogo] = useState(false);
  const [logoSizeInfo, setLogoSizeInfo] = useState<string | null>(null);
  const [pressingAlert, setPressingAlert] = useState<{ type: "success" | "error"; text: string } | null>(null);

  // Section 2 : Gestion des Utilisateurs
  const [usersList, setUsersList] = useState<any[]>([]);
  const [loadingUsers, setLoadingUsers] = useState(false);

  // Modal Création Utilisateur
  const [showCreateUserModal, setShowCreateUserModal] = useState(false);
  const [newUserForm, setNewUserForm] = useState({
    name: "",
    email: "",
    password: "",
    role: "CAISSIER",
    phone: "",
  });
  const [creatingUser, setCreatingUser] = useState(false);

  // Modal Changement Mot de Passe
  const [userForPassword, setUserForPassword] = useState<any | null>(null);
  const [newPassword, setNewPassword] = useState("");
  const [changingPassword, setChangingPassword] = useState(false);

  // Message d'alerte pour la gestion des utilisateurs
  const [userAlert, setUserAlert] = useState<{ type: "success" | "error"; text: string } | null>(null);

  // Chargement initial des données
  const fetchInitialData = async () => {
    try {
      setLoading(true);
      const [meRes, settingsRes] = await Promise.all([
        fetch("/api/auth/me"),
        fetch("/api/settings"),
      ]);

      if (meRes.ok) {
        const meData = await meRes.json();
        setCurrentUser(meData.user);
      }

      if (settingsRes.ok) {
        const settingsData = await settingsRes.json();
        setPressingForm({
          name: settingsData.name || "",
          slogan: settingsData.slogan || "",
          address: settingsData.address || "",
          city: settingsData.city || "",
          phone: settingsData.phone || "",
          altPhone: settingsData.altPhone || "",
          ticketFooter: settingsData.ticketFooter || "",
          logoUrl: settingsData.logoUrl || "",
        });
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const fetchUsers = async () => {
    try {
      setLoadingUsers(true);
      const res = await fetch("/api/users");
      if (res.ok) {
        const data = await res.json();
        setUsersList(data);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoadingUsers(false);
    }
  };

  useEffect(() => {
    fetchInitialData();
  }, []);

  useEffect(() => {
    if (activeTab === "USERS") {
      fetchUsers();
    }
  }, [activeTab]);

  // Upload et compression du logo côté client avec Canvas
  const handleLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Réinitialiser le champ input pour autoriser à resélectionner la même image
    e.target.value = "";

    if (!file.type.startsWith("image/")) {
      alert("Veuillez sélectionner un fichier image valide (PNG, JPG, WebP, etc.).");
      return;
    }

    setCompressingLogo(true);
    setPressingAlert(null);

    const reader = new FileReader();
    reader.onerror = () => {
      setCompressingLogo(false);
      alert("Impossible de lire le fichier image sélectionné.");
    };

    reader.onload = (event) => {
      const img = new Image();
      img.onerror = () => {
        setCompressingLogo(false);
        alert("Impossible de charger l'image pour le traitement.");
      };

      img.onload = () => {
        try {
          const MAX_SIZE = 200;
          let width = img.width;
          let height = img.height;

          // Conserver les proportions avec un max de 200px
          if (width > height) {
            if (width > MAX_SIZE) {
              height = Math.round((height * MAX_SIZE) / width);
              width = MAX_SIZE;
            }
          } else {
            if (height > MAX_SIZE) {
              width = Math.round((width * MAX_SIZE) / height);
              height = MAX_SIZE;
            }
          }

          const canvas = document.createElement("canvas");
          canvas.width = width;
          canvas.height = height;

          const ctx = canvas.getContext("2d");
          if (!ctx) {
            throw new Error("Erreur d'initialisation du contexte canvas 2D");
          }

          // Fond blanc pour éviter un fond noir si le PNG d'origine contient de la transparence
          ctx.fillStyle = "#ffffff";
          ctx.fillRect(0, 0, width, height);

          // Dessiner l'image redimensionnée
          ctx.drawImage(img, 0, 0, width, height);

          // Compression JPEG qualité 0.7 (taille réduite à ~15-40 Ko)
          const compressedDataUrl = canvas.toDataURL("image/jpeg", 0.7);

          // Calculer et afficher la taille approximative
          const approxKb = Math.round((compressedDataUrl.length * 3) / 4 / 1024);
          setLogoSizeInfo(`${width}x${height}px (~${approxKb} Ko)`);

          setPressingForm((prev) => ({ ...prev, logoUrl: compressedDataUrl }));
        } catch (err: any) {
          console.error("Erreur compression logo:", err);
          alert("Erreur lors de la compression de l'image : " + (err.message || "inconnue"));
        } finally {
          setCompressingLogo(false);
        }
      };

      img.src = event.target?.result as string;
    };

    reader.readAsDataURL(file);
  };

  // Enregistrer les paramètres du pressing
  const handleSavePressing = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingPressing(true);
    setPressingAlert(null);

    try {
      const res = await fetch("/api/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(pressingForm),
      });

      let data: any = {};
      const responseText = await res.text();
      try {
        data = responseText ? JSON.parse(responseText) : {};
      } catch (jsonErr) {
        console.error("Erreur de parsing JSON réponse serveur:", jsonErr, responseText);
        throw new Error(
          `Réponse inattendue du serveur (${res.status} ${res.statusText}). Veuillez réessayer.`
        );
      }

      if (!res.ok) {
        throw new Error(data.error || `Erreur de sauvegarde (${res.status})`);
      }

      setPressingAlert({
        type: "success",
        text: "Informations et identité du pressing enregistrées avec succès en base de données !",
      });
      setTimeout(() => setPressingAlert(null), 4000);
    } catch (err: any) {
      console.error("Erreur enregistrement pressing:", err);
      setPressingAlert({ type: "error", text: err.message || "Erreur lors de la sauvegarde" });
    } finally {
      setSavingPressing(false);
    }
  };

  // Créer un utilisateur
  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreatingUser(true);
    setUserAlert(null);

    try {
      const res = await fetch("/api/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(newUserForm),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Erreur création");

      setShowCreateUserModal(false);
      setNewUserForm({ name: "", email: "", password: "", role: "CAISSIER", phone: "" });
      fetchUsers();
      setUserAlert({
        type: "success",
        text: `Compte pour ${data.name} (${data.role}) créé avec succès !`,
      });
      setTimeout(() => setUserAlert(null), 4000);
    } catch (err: any) {
      alert(err.message);
    } finally {
      setCreatingUser(false);
    }
  };

  // Changer le mot de passe d'un utilisateur
  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userForPassword) return;
    setChangingPassword(true);
    setUserAlert(null);

    try {
      const res = await fetch("/api/users", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userId: userForPassword.id,
          newPassword,
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Erreur modification");

      setUserForPassword(null);
      setNewPassword("");
      setUserAlert({
        type: "success",
        text: `Mot de passe de ${userForPassword.name} mis à jour avec succès.`,
      });
      setTimeout(() => setUserAlert(null), 4000);
    } catch (err: any) {
      alert(err.message);
    } finally {
      setChangingPassword(false);
    }
  };

  // Activer / Désactiver un compte utilisateur
  const handleToggleUserStatus = async (user: any) => {
    const nextStatus = !user.active;
    setUserAlert(null);

    try {
      const res = await fetch("/api/users", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userId: user.id,
          active: nextStatus,
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Erreur de statut");

      fetchUsers();
      setUserAlert({
        type: "success",
        text: `Le compte de ${user.name} a été ${nextStatus ? "activé" : "désactivé"}.`,
      });
      setTimeout(() => setUserAlert(null), 3500);
    } catch (err: any) {
      alert(err.message);
    }
  };

  // Vérification stricte rôle Gérant / Admin
  if (!loading && currentUser?.role !== "ADMIN") {
    return (
      <AppShell>
        <div className="p-8 max-w-lg mx-auto bg-white rounded-2xl border border-red-200 shadow-sm text-center space-y-3">
          <div className="w-12 h-12 bg-red-100 text-red-600 rounded-2xl mx-auto flex items-center justify-center">
            <Lock className="w-6 h-6" />
          </div>
          <h2 className="text-base font-extrabold text-slate-900">Accès Réservé au Gérant</h2>
          <p className="text-xs text-slate-500">
            La configuration du pressing et la gestion des comptes utilisateurs sont strictement réservées au profil Gérant / Administrateur.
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

  return (
    <AppShell>
      <div className="space-y-6 max-w-5xl mx-auto">
        {/* Titre & Onglets */}
        <div className="bg-white p-6 rounded-2xl border border-slate-200/80 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="px-2.5 py-0.5 rounded-md bg-purple-100 text-purple-800 text-xs font-bold flex items-center gap-1">
                <ShieldCheck className="w-3.5 h-3.5" />
                Administration Système
              </span>
            </div>
            <h1 className="text-2xl font-black text-slate-900 tracking-tight mt-1">
              Paramètres & Configuration
            </h1>
            <p className="text-xs text-slate-500 mt-0.5">
              Personnalisation de l'enseigne, modèle de ticket imprimable et gestion des accès caisse
            </p>
          </div>

          {/* Sélecteur d'onglets */}
          <div className="flex items-center bg-slate-100 p-1 rounded-xl text-xs font-bold">
            <button
              onClick={() => setActiveTab("PRESSING")}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg transition ${
                activeTab === "PRESSING"
                  ? "bg-white text-slate-900 shadow-xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              <Building2 className="w-4 h-4" />
              <span>Identité du Pressing</span>
            </button>
            <button
              onClick={() => setActiveTab("USERS")}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg transition ${
                activeTab === "USERS"
                  ? "bg-white text-slate-900 shadow-xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              <Users className="w-4 h-4" />
              <span>Utilisateurs & Mots de Passe</span>
            </button>
          </div>
        </div>

        {/* ONGLET 1 : IDENTITÉ DU PRESSING */}
        {activeTab === "PRESSING" && (
          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-6">
            <div>
              <h2 className="text-base font-extrabold text-slate-900">
                Informations de l'Établissement & Ticket
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Ces informations apparaissent sur le ticket de caisse thermique (80mm), les reçus et dans l'interface
              </p>
            </div>

            {pressingAlert && (
              <div
                className={`p-4 rounded-xl text-xs font-bold flex items-center justify-between ${
                  pressingAlert.type === "success"
                    ? "bg-emerald-50 border border-emerald-200 text-emerald-800"
                    : "bg-red-50 border border-red-200 text-red-800"
                }`}
              >
                <div className="flex items-center gap-2">
                  <CheckCircle className="w-4 h-4 flex-shrink-0" />
                  <span>{pressingAlert.text}</span>
                </div>
                <button onClick={() => setPressingAlert(null)} className="underline text-slate-500">
                  Fermer
                </button>
              </div>
            )}

            <form onSubmit={handleSavePressing} className="space-y-5">
              {/* Logo du Pressing */}
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/80 space-y-3">
                <div className="flex items-center justify-between flex-wrap gap-2">
                  <label className="text-xs font-bold text-slate-800 block">
                    Logo de l'Établissement (Affiché en haut du menu et sur les reçus)
                  </label>
                  {logoSizeInfo && (
                    <span className="text-[11px] font-semibold text-teal-800 bg-teal-50 px-2 py-0.5 rounded-md border border-teal-200">
                      ✓ Optimisé : {logoSizeInfo}
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-4 flex-wrap">
                  {pressingForm.logoUrl ? (
                    <div className="relative group">
                      <img
                        src={pressingForm.logoUrl}
                        alt="Logo"
                        className="w-20 h-20 rounded-2xl object-cover bg-white border border-slate-300 shadow-sm"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          setPressingForm((prev) => ({ ...prev, logoUrl: "" }));
                          setLogoSizeInfo(null);
                        }}
                        className="absolute -top-1.5 -right-1.5 bg-red-600 text-white rounded-full p-1 shadow-md hover:bg-red-700 transition"
                        title="Supprimer le logo"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ) : (
                    <div className="w-20 h-20 rounded-2xl bg-white border-2 border-dashed border-slate-300 flex flex-col items-center justify-center text-slate-400">
                      <ImageIcon className="w-6 h-6 stroke-1 mb-1" />
                      <span className="text-[10px]">Aucun logo</span>
                    </div>
                  )}

                  <div className="space-y-2 flex-1 min-w-[240px]">
                    <div className="flex items-center gap-2">
                      <label className={`cursor-pointer inline-flex items-center gap-1.5 px-3 py-2 bg-white hover:bg-slate-100 text-slate-700 border border-slate-300 text-xs font-bold rounded-xl shadow-xs transition ${compressingLogo ? "opacity-60 cursor-not-allowed" : ""}`}>
                        {compressingLogo ? (
                          <>
                            <Loader2 className="w-3.5 h-3.5 animate-spin text-teal-600" />
                            <span>Optimisation du logo...</span>
                          </>
                        ) : (
                          <>
                            <Upload className="w-3.5 h-3.5 text-teal-600" />
                            <span>Téléverser un logo (PNG / JPG)</span>
                          </>
                        )}
                        <input
                          type="file"
                          accept="image/*"
                          disabled={compressingLogo}
                          onChange={handleLogoUpload}
                          className="hidden"
                        />
                      </label>
                    </div>
                    <p className="text-[11px] text-slate-500">
                      Redimensionnement automatique en 200px max et compression JPEG optimisée (~15-40 Ko) pour un affichage ultrarapide.
                    </p>
                    <input
                      type="text"
                      value={pressingForm.logoUrl}
                      onChange={(e) => {
                        setPressingForm({ ...pressingForm, logoUrl: e.target.value });
                        setLogoSizeInfo(null);
                      }}
                      placeholder="Ou collez l'URL d'une image en ligne (https://...)"
                      className="w-full py-1.5 px-3 bg-white border border-slate-200 rounded-lg text-xs"
                    />
                  </div>
                </div>
              </div>

              {/* Nom & Slogan */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">
                    Nom du Pressing *
                  </label>
                  <input
                    type="text"
                    required
                    value={pressingForm.name}
                    onChange={(e) => setPressingForm({ ...pressingForm, name: e.target.value })}
                    placeholder="Ex: PRESSING ÉLÉGANCE CI & BLANCHISSERIE"
                    className="w-full py-2.5 px-3 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold focus:ring-2 focus:ring-teal-500 focus:bg-white focus:outline-none"
                  />
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">
                    Slogan commercial
                  </label>
                  <input
                    type="text"
                    value={pressingForm.slogan}
                    onChange={(e) => setPressingForm({ ...pressingForm, slogan: e.target.value })}
                    placeholder="Ex: Nettoyage à sec & Blanchisserie Haute Qualité"
                    className="w-full py-2.5 px-3 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-teal-500 focus:bg-white focus:outline-none"
                  />
                </div>
              </div>

              {/* Adresse & Ville */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">
                    Adresse / Quartier à Abidjan
                  </label>
                  <input
                    type="text"
                    value={pressingForm.address}
                    onChange={(e) => setPressingForm({ ...pressingForm, address: e.target.value })}
                    placeholder="Ex: Cocody Angré 8ème Tranche, Boulevard Latrille"
                    className="w-full py-2.5 px-3 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-teal-500 focus:bg-white focus:outline-none"
                  />
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">
                    Ville & Pays
                  </label>
                  <input
                    type="text"
                    value={pressingForm.city}
                    onChange={(e) => setPressingForm({ ...pressingForm, city: e.target.value })}
                    placeholder="Ex: Abidjan, Côte d'Ivoire"
                    className="w-full py-2.5 px-3 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-teal-500 focus:bg-white focus:outline-none"
                  />
                </div>
              </div>

              {/* Téléphones */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">
                    Téléphone Principal (+225)
                  </label>
                  <input
                    type="text"
                    value={pressingForm.phone}
                    onChange={(e) => setPressingForm({ ...pressingForm, phone: e.target.value })}
                    placeholder="+225 07 00 11 22 33"
                    className="w-full py-2.5 px-3 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-teal-500 focus:bg-white focus:outline-none"
                  />
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">
                    Téléphone Secondaire
                  </label>
                  <input
                    type="text"
                    value={pressingForm.altPhone}
                    onChange={(e) => setPressingForm({ ...pressingForm, altPhone: e.target.value })}
                    placeholder="+225 05 05 44 55 66"
                    className="w-full py-2.5 px-3 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-teal-500 focus:bg-white focus:outline-none"
                  />
                </div>
              </div>

              {/* Message et Conditions de Retrait au bas du Ticket */}
              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">
                  Conditions & Mentions au bas du Ticket Imprimable (Reçu client)
                </label>
                <textarea
                  rows={4}
                  value={pressingForm.ticketFooter}
                  onChange={(e) => setPressingForm({ ...pressingForm, ticketFooter: e.target.value })}
                  placeholder="Mentions légales, délais de garde max 30 jours, non-réclamation..."
                  className="w-full py-2.5 px-3 bg-slate-50 border border-slate-200 rounded-xl text-xs font-mono focus:ring-2 focus:ring-teal-500 focus:bg-white focus:outline-none"
                />
              </div>

              {/* Bouton de sauvegarde */}
              <div className="flex justify-end pt-3 border-t border-slate-100">
                <button
                  type="submit"
                  disabled={savingPressing}
                  className="px-6 py-3 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white font-extrabold text-xs rounded-xl shadow-md transition flex items-center gap-2"
                >
                  {savingPressing && <Loader2 className="w-4 h-4 animate-spin" />}
                  <span>Enregistrer les Paramètres du Pressing</span>
                </button>
              </div>
            </form>
          </div>
        )}

        {/* ONGLET 2 : UTILISATEURS & MOTS DE PASSE */}
        {activeTab === "USERS" && (
          <div className="space-y-6">
            <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h2 className="text-base font-extrabold text-slate-900">
                  Comptes Utilisateurs & Droits d'Accès
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Créez des accès pour vos caissières et vos agents d'accueil avec mots de passe hachés
                </p>
              </div>

              <button
                onClick={() => setShowCreateUserModal(true)}
                className="inline-flex items-center gap-2 px-4 py-2.5 bg-gradient-to-r from-teal-600 to-brand-600 hover:from-teal-700 hover:to-brand-700 text-white text-xs font-bold rounded-xl shadow-xs transition"
              >
                <UserPlus className="w-4 h-4" />
                <span>+ Créer un Utilisateur</span>
              </button>
            </div>

            {userAlert && (
              <div
                className={`p-4 rounded-xl text-xs font-bold flex items-center justify-between ${
                  userAlert.type === "success"
                    ? "bg-emerald-50 border border-emerald-200 text-emerald-800"
                    : "bg-red-50 border border-red-200 text-red-800"
                }`}
              >
                <div className="flex items-center gap-2">
                  <CheckCircle className="w-4 h-4 flex-shrink-0" />
                  <span>{userAlert.text}</span>
                </div>
                <button onClick={() => setUserAlert(null)} className="underline text-slate-500">
                  Fermer
                </button>
              </div>
            )}

            {/* Tableau des Utilisateurs */}
            <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 font-bold uppercase tracking-wider">
                      <th className="py-3.5 px-4">Utilisateur</th>
                      <th className="py-3.5 px-4">Identifiant / Email</th>
                      <th className="py-3.5 px-4">Rôle</th>
                      <th className="py-3.5 px-4">Téléphone</th>
                      <th className="py-3.5 px-4">Statut</th>
                      <th className="py-3.5 px-4 text-center">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {loadingUsers ? (
                      <tr>
                        <td colSpan={6} className="py-12 text-center text-slate-400">
                          <Loader2 className="w-6 h-6 animate-spin mx-auto mb-2 text-teal-600" />
                          <span>Chargement des utilisateurs...</span>
                        </td>
                      </tr>
                    ) : (
                      usersList.map((u) => {
                        const isSelf = u.id === currentUser?.id;
                        return (
                          <tr key={u.id} className="hover:bg-slate-50/70 transition">
                            <td className="py-3.5 px-4">
                              <p className="font-bold text-slate-900">{u.name}</p>
                              {isSelf && (
                                <span className="text-[10px] text-teal-600 font-extrabold">
                                  (Votre compte actuel)
                                </span>
                              )}
                            </td>
                            <td className="py-3.5 px-4 text-slate-600 font-mono">{u.email}</td>
                            <td className="py-3.5 px-4">
                              <span
                                className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-extrabold border ${
                                  u.role === "ADMIN"
                                    ? "bg-purple-100 text-purple-800 border-purple-200"
                                    : "bg-emerald-100 text-emerald-800 border-emerald-200"
                                }`}
                              >
                                {u.role === "ADMIN" ? (
                                  <>
                                    <ShieldCheck className="w-3 h-3" /> Gérant / Admin
                                  </>
                                ) : (
                                  <>
                                    <UserCheck className="w-3 h-3" /> Caissière / Accueil
                                  </>
                                )}
                              </span>
                            </td>
                            <td className="py-3.5 px-4 text-slate-600">{u.phone || "-"}</td>
                            <td className="py-3.5 px-4">
                              <span
                                className={`inline-block px-2.5 py-0.5 rounded-full text-[10px] font-extrabold ${
                                  u.active
                                    ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                                    : "bg-red-50 text-red-700 border border-red-200"
                                }`}
                              >
                                {u.active ? "Actif" : "Désactivé"}
                              </span>
                            </td>
                            <td className="py-3.5 px-4 text-center">
                              <div className="flex items-center justify-center gap-1.5">
                                {/* Bouton Changer Mot de passe */}
                                <button
                                  type="button"
                                  onClick={() => {
                                    setUserForPassword(u);
                                    setNewPassword("");
                                  }}
                                  className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-slate-100 hover:bg-teal-50 text-slate-700 hover:text-teal-800 font-bold text-[11px] rounded-lg border border-slate-200 transition"
                                  title="Changer le mot de passe"
                                >
                                  <KeyRound className="w-3 h-3 text-teal-600" />
                                  <span>Mot de passe</span>
                                </button>

                                {/* Bouton Activer / Désactiver */}
                                <button
                                  type="button"
                                  disabled={isSelf}
                                  onClick={() => handleToggleUserStatus(u)}
                                  className={`px-2.5 py-1.5 font-bold text-[11px] rounded-lg border transition ${
                                    isSelf
                                      ? "opacity-30 cursor-not-allowed bg-slate-50 text-slate-400 border-slate-200"
                                      : u.active
                                      ? "bg-red-50 hover:bg-red-100 text-red-700 border-red-200"
                                      : "bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border-emerald-200"
                                  }`}
                                  title={
                                    isSelf
                                      ? "Vous ne pouvez pas désactiver votre propre compte"
                                      : u.active
                                      ? "Désactiver ce compte"
                                      : "Activer ce compte"
                                  }
                                >
                                  {u.active ? "Désactiver" : "Activer"}
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* MODAL CRÉATION UTILISATEUR */}
        {showCreateUserModal && (
          <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3 mb-4">
                <div>
                  <h3 className="text-base font-black text-slate-900">
                    + Nouvel Utilisateur
                  </h3>
                  <p className="text-xs text-slate-500">
                    Créez un profil Gérant ou Caissière pour l'accès au logiciel
                  </p>
                </div>
                <div className="w-8 h-8 rounded-xl bg-teal-100 text-teal-700 flex items-center justify-center">
                  <UserPlus className="w-4 h-4" />
                </div>
              </div>

              <form onSubmit={handleCreateUser} className="space-y-3.5">
                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">
                    Nom & Prénoms *
                  </label>
                  <input
                    type="text"
                    required
                    value={newUserForm.name}
                    onChange={(e) => setNewUserForm({ ...newUserForm, name: e.target.value })}
                    placeholder="Ex: Bakayoko Mariam"
                    className="w-full py-2.5 px-3 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold focus:ring-2 focus:ring-teal-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">
                    Adresse Email / Identifiant de Connexion *
                  </label>
                  <input
                    type="email"
                    required
                    value={newUserForm.email}
                    onChange={(e) => setNewUserForm({ ...newUserForm, email: e.target.value })}
                    placeholder="mariam@pressing.ci"
                    className="w-full py-2.5 px-3 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold focus:ring-2 focus:ring-teal-500 focus:outline-none"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs font-bold text-slate-700 block mb-1">
                      Rôle & Permissions *
                    </label>
                    <select
                      value={newUserForm.role}
                      onChange={(e) => setNewUserForm({ ...newUserForm, role: e.target.value })}
                      className="w-full py-2.5 px-3 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold"
                    >
                      <option value="CAISSIER">Caissière (Accueil / POS)</option>
                      <option value="ADMIN">Gérant (Accès Total)</option>
                    </select>
                  </div>

                  <div>
                    <label className="text-xs font-bold text-slate-700 block mb-1">
                      Téléphone (+225)
                    </label>
                    <input
                      type="text"
                      value={newUserForm.phone}
                      onChange={(e) => setNewUserForm({ ...newUserForm, phone: e.target.value })}
                      placeholder="+225 07..."
                      className="w-full py-2.5 px-3 bg-slate-50 border border-slate-200 rounded-xl text-xs"
                    />
                  </div>
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">
                    Mot de passe initial *
                  </label>
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={newUserForm.password}
                    onChange={(e) => setNewUserForm({ ...newUserForm, password: e.target.value })}
                    placeholder="Minimum 6 caractères"
                    className="w-full py-2.5 px-3 bg-slate-50 border border-slate-200 rounded-xl text-xs"
                  />
                </div>

                <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={() => setShowCreateUserModal(false)}
                    className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl"
                  >
                    Annuler
                  </button>
                  <button
                    type="submit"
                    disabled={creatingUser}
                    className="px-5 py-2.5 text-xs font-bold text-white bg-teal-600 hover:bg-teal-700 rounded-xl shadow-sm flex items-center gap-1.5"
                  >
                    {creatingUser && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                    <span>Créer le Compte</span>
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* MODAL CHANGEMENT DE MOT DE PASSE */}
        {userForPassword && (
          <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl max-w-sm w-full p-6 shadow-2xl border border-slate-200">
              <div className="flex items-center gap-2 mb-2 text-teal-700">
                <KeyRound className="w-5 h-5" />
                <h3 className="text-base font-black text-slate-900">
                  Changer le Mot de Passe
                </h3>
              </div>
              <p className="text-xs text-slate-500 mb-4">
                Définissez un nouveau mot de passe pour{" "}
                <span className="font-bold text-slate-800">{userForPassword.name}</span> ({userForPassword.email})
              </p>

              <form onSubmit={handleChangePassword} className="space-y-4">
                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">
                    Nouveau Mot de Passe *
                  </label>
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="Minimum 6 caractères"
                    className="w-full py-2.5 px-3 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold focus:ring-2 focus:ring-teal-500 focus:outline-none"
                  />
                </div>

                <div className="flex items-center justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setUserForPassword(null)}
                    className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl"
                  >
                    Annuler
                  </button>
                  <button
                    type="submit"
                    disabled={changingPassword || newPassword.length < 6}
                    className="px-4 py-2 text-xs font-bold text-white bg-teal-600 hover:bg-teal-700 rounded-xl shadow-sm flex items-center gap-1.5"
                  >
                    {changingPassword && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                    <span>Mettre à jour</span>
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
