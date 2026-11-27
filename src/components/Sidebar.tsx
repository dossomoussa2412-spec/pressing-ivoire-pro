"use client";

import { useState, useEffect } from "react";
import Link from "next/navigation";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboard,
  PlusCircle,
  Shirt,
  Tag,
  Users,
  Coins,
  Settings,
  LogOut,
  Sparkles,
  Shield,
  UserCheck,
} from "lucide-react";
import { SessionUser } from "@/lib/auth";

interface SidebarProps {
  user: SessionUser | null;
}

export default function Sidebar({ user }: SidebarProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [brand, setBrand] = useState<{ name: string; slogan?: string; logoUrl?: string | null } | null>(null);

  useEffect(() => {
    fetch("/api/settings")
      .then((res) => res.json())
      .then((data) => {
        if (data && data.name) setBrand(data);
      })
      .catch(() => {});
  }, []);

  const handleLogout = async () => {
    try {
      await fetch("/api/auth/logout", { method: "POST" });
      router.push("/login");
      router.refresh();
    } catch (e) {
      console.error(e);
    }
  };

  const navItems = [
    {
      name: "Tableau de Bord",
      href: "/dashboard",
      icon: LayoutDashboard,
      adminOnly: false,
    },
    {
      name: "Nouveau Dépôt (POS)",
      href: "/depots/nouveau",
      icon: PlusCircle,
      adminOnly: false,
      highlight: true,
    },
    {
      name: "Suivi & Atelier",
      href: "/commandes",
      icon: Shirt,
      adminOnly: false,
    },
    {
      name: "Catalogue des Tarifs",
      href: "/tarifs",
      icon: Tag,
      adminOnly: true,
    },
    {
      name: "Base Clients",
      href: "/clients",
      icon: Users,
      adminOnly: false,
    },
    {
      name: "Clôture de Caisse",
      href: "/caisse",
      icon: Coins,
      adminOnly: false,
    },
    {
      name: "Paramètres",
      href: "/parametres",
      icon: Settings,
      adminOnly: true,
    },
  ];

  return (
    <aside className="w-64 bg-slate-900 text-slate-200 flex flex-col flex-shrink-0 min-h-screen border-r border-slate-800 no-print">
      {/* Logo & Marque */}
      <div className="p-5 border-b border-slate-800/80">
        <a href="/dashboard" className="flex items-center gap-3">
          {brand?.logoUrl ? (
            <img
              src={brand.logoUrl}
              alt="Logo Pressing"
              className="w-10 h-10 rounded-xl object-cover bg-white shadow-md"
            />
          ) : (
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-brand-600 to-teal-400 flex items-center justify-center text-white shadow-md shadow-teal-500/20">
              <Sparkles className="w-5 h-5" />
            </div>
          )}
          <div className="overflow-hidden">
            <h1 className="font-extrabold text-sm text-white tracking-tight leading-tight truncate">
              {brand?.name ? brand.name.split("&")[0].trim() : "Ivoire Pressing"}
            </h1>
            <p className="text-[10px] text-teal-300/80 font-medium tracking-wide truncate">
              {brand?.slogan || "Élégance & Blanchisserie"}
            </p>
          </div>
        </a>

        {/* Badge Utilisateur */}
        {user && (
          <div className="mt-4 p-2.5 rounded-xl bg-slate-800/60 border border-slate-700/60 flex items-center justify-between">
            <div className="flex items-center gap-2 overflow-hidden">
              <div className="w-7 h-7 rounded-lg bg-teal-500/20 text-teal-300 flex items-center justify-center text-xs font-bold flex-shrink-0">
                {user.name.charAt(0)}
              </div>
              <div className="overflow-hidden">
                <p className="text-xs font-medium text-slate-100 truncate">{user.name.split(" ")[0]}</p>
                <span
                  className={`inline-flex items-center gap-1 text-[10px] font-semibold px-1.5 py-0.2 rounded ${
                    user.role === "ADMIN"
                      ? "bg-purple-900/60 text-purple-300 border border-purple-700/50"
                      : "bg-emerald-900/60 text-emerald-300 border border-emerald-700/50"
                  }`}
                >
                  {user.role === "ADMIN" ? (
                    <>
                      <Shield className="w-2.5 h-2.5" /> Gérant
                    </>
                  ) : (
                    <>
                      <UserCheck className="w-2.5 h-2.5" /> Caissière
                    </>
                  )}
                </span>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Navigation */}
      <nav className="flex-1 p-4 space-y-1.5 overflow-y-auto">
        {navItems.map((item) => {
          // Si réservé à l'admin et que l'utilisateur est caissier, afficher avec badge ou masquer
          const isRestricted = item.adminOnly && user?.role !== "ADMIN";
          const isActive = pathname === item.href || (item.href !== "/dashboard" && pathname.startsWith(item.href));
          const Icon = item.icon;

          if (isRestricted) {
            return null; // Masqué pour les non-admins
          }

          if (item.highlight) {
            return (
              <a
                key={item.href}
                href={item.href}
                className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold transition shadow-sm ${
                  isActive
                    ? "bg-brand-500 text-slate-950 shadow-brand-500/20"
                    : "bg-teal-500/10 hover:bg-teal-500/20 text-teal-300 border border-teal-500/30"
                }`}
              >
                <Icon className="w-4 h-4 flex-shrink-0" />
                <span>{item.name}</span>
              </a>
            );
          }

          return (
            <a
              key={item.href}
              href={item.href}
              className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition ${
                isActive
                  ? "bg-slate-800 text-teal-300 border-l-4 border-teal-400 font-semibold"
                  : "text-slate-400 hover:text-slate-100 hover:bg-slate-800/60"
              }`}
            >
              <Icon className="w-4 h-4 flex-shrink-0" />
              <span>{item.name}</span>
            </a>
          );
        })}
      </nav>

      {/* Footer / Déconnexion */}
      <div className="p-4 border-t border-slate-800/80">
        <button
          onClick={handleLogout}
          className="w-full flex items-center justify-center gap-2 py-2 px-3 rounded-xl bg-slate-800/40 hover:bg-red-500/10 hover:text-red-400 text-slate-400 text-xs font-medium border border-slate-800 hover:border-red-500/30 transition"
        >
          <LogOut className="w-3.5 h-3.5" />
          <span>Fermer la session</span>
        </button>

        <div className="mt-3 text-center text-[10px] text-slate-500">
          Ivoire Pressing v1.0 • Franc CFA (FCFA)
        </div>
      </div>
    </aside>
  );
}
