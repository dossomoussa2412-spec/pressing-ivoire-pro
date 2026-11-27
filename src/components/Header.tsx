"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Search, Plus, Calendar, Clock, Sparkles } from "lucide-react";
import { SessionUser } from "@/lib/auth";

interface HeaderProps {
  user: SessionUser | null;
}

export default function Header({ user }: HeaderProps) {
  const router = useRouter();
  const [searchQuery, setSearchQuery] = useState("");
  const [currentDateTime, setCurrentDateTime] = useState("");

  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      const formatted = new Intl.DateTimeFormat("fr-FR", {
        weekday: "short",
        day: "numeric",
        month: "short",
        hour: "2-digit",
        minute: "2-digit",
        timeZone: "Africa/Abidjan",
      }).format(now);
      setCurrentDateTime(formatted);
    };

    updateTime();
    const interval = setInterval(updateTime, 30000);
    return () => clearInterval(interval);
  }, []);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchQuery.trim()) return;
    router.push(`/commandes?q=${encodeURIComponent(searchQuery.trim())}`);
  };

  return (
    <header className="bg-white border-b border-slate-200 h-16 flex items-center justify-between px-6 flex-shrink-0 no-print z-10">
      {/* Recherche rapide */}
      <form onSubmit={handleSearch} className="flex-1 max-w-md relative">
        <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
          <Search className="w-4 h-4" />
        </div>
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Rechercher ticket (ex: PRS-2026-0001) ou tél client..."
          className="w-full pl-10 pr-4 py-2 bg-slate-50 hover:bg-slate-100/80 focus:bg-white border border-slate-200 rounded-xl text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-transparent transition"
        />
      </form>

      {/* Côté Droit : Date & Heure, Devise FCFA, Actions */}
      <div className="flex items-center gap-4">
        {/* Date & Heure Abidjan */}
        <div className="hidden md:flex items-center gap-2 text-xs text-slate-500 bg-slate-50 py-1.5 px-3 rounded-lg border border-slate-100">
          <Calendar className="w-3.5 h-3.5 text-teal-600" />
          <span className="font-medium capitalize">{currentDateTime || "Abidjan, CI"}</span>
        </div>

        {/* Badge Monnaie */}
        <div className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1 bg-amber-50 text-amber-800 border border-amber-200/60 rounded-lg text-xs font-bold">
          <span>Devise :</span>
          <span className="text-amber-900">FCFA</span>
        </div>

        {/* Bouton Nouveau Dépôt rapide */}
        <a
          href="/depots/nouveau"
          className="inline-flex items-center gap-2 bg-gradient-to-r from-brand-600 to-teal-600 hover:from-brand-700 hover:to-teal-700 text-white font-medium text-xs px-4 py-2 rounded-xl shadow-sm transition"
        >
          <Plus className="w-4 h-4" />
          <span className="hidden sm:inline">Nouveau Dépôt</span>
        </a>
      </div>
    </header>
  );
}
