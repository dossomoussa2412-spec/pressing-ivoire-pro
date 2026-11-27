"use client";

import { useEffect, useState } from "react";
import { useRouter, usePathname } from "next/navigation";
import Sidebar from "./Sidebar";
import Header from "./Header";
import { SessionUser } from "@/lib/auth";
import { Loader2 } from "lucide-react";

interface AppShellProps {
  children: React.ReactNode;
  initialUser?: SessionUser | null;
}

export default function AppShell({ children, initialUser }: AppShellProps) {
  const router = useRouter();
  const pathname = usePathname();
  const [user, setUser] = useState<SessionUser | null>(initialUser || null);
  const [loading, setLoading] = useState(!initialUser);

  useEffect(() => {
    if (!initialUser) {
      fetch("/api/auth/me")
        .then((res) => {
          if (!res.ok) throw new Error("Non connecté");
          return res.json();
        })
        .then((data) => {
          if (data.authenticated && data.user) {
            setUser(data.user);
          } else {
            router.push("/login");
          }
        })
        .catch(() => {
          router.push("/login");
        })
        .finally(() => {
          setLoading(false);
        });
    }
  }, [initialUser, router]);

  // Si on est sur la page /login, on affiche les enfants directement sans l'AppShell
  if (pathname === "/login") {
    return <>{children}</>;
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-900 flex items-center justify-center">
        <div className="flex flex-col items-center gap-3 text-teal-300">
          <Loader2 className="w-8 h-8 animate-spin" />
          <p className="text-sm">Chargement de votre session Ivoire Pressing...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen bg-slate-50">
      <Sidebar user={user} />
      <div className="flex-1 flex flex-col min-w-0">
        <Header user={user} />
        <main className="flex-1 p-6 overflow-y-auto">{children}</main>
      </div>
    </div>
  );
}
