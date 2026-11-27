import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Non autorisé" }, { status: 401 });
  }

  try {
    const now = new Date();
    // Début de la journée en heure locale (00:00:00)
    const startOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0);
    const endOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59);

    // 1. Chiffre d'affaires encaissé aujourd'hui (Somme des paiements)
    const paymentsToday = await prisma.payment.findMany({
      where: {
        createdAt: {
          gte: startOfDay,
          lte: endOfDay,
        },
      },
    });
    const caAujourdhui = paymentsToday.reduce((sum, p) => sum + p.amount, 0);

    // 2. Reste à encaisser global (Créances clients sur commandes non annulées et non soldées)
    const uncollectedOrders = await prisma.order.findMany({
      where: {
        status: { notIn: ["LIVRE", "ANNULE"] },
        remainingAmount: { gt: 0 },
      },
      select: { remainingAmount: true },
    });
    const resteAEncaisser = uncollectedOrders.reduce((sum, o) => sum + o.remainingAmount, 0);

    // 3. Nombre de dépôts du jour
    const depotsAujourdhuiCount = await prisma.order.count({
      where: {
        depositDate: {
          gte: startOfDay,
          lte: endOfDay,
        },
      },
    });

    // 4. Commandes prêtes en attente de retrait
    const pretsAttenteCount = await prisma.order.count({
      where: { status: "PRET" },
    });

    // 5. Commandes en retard (date estimée dépassée et pas encore livrées)
    const enRetardCount = await prisma.order.count({
      where: {
        status: { notIn: ["LIVRE", "ANNULE"] },
        estimatedPickupDate: { lt: now },
      },
    });

    // 6. Historique des encaissements des 7 derniers jours
    const sevenDaysAgo = new Date(now.getTime() - 7 * 24 * 3600 * 1000);
    const recentPayments = await prisma.payment.findMany({
      where: { createdAt: { gte: sevenDaysAgo } },
      orderBy: { createdAt: "asc" },
    });

    const dailyBreakdown: Record<string, number> = {};
    for (let i = 6; i >= 0; i--) {
      const d = new Date(now.getTime() - i * 24 * 3600 * 1000);
      const key = d.toLocaleDateString("fr-FR", { weekday: "short", day: "numeric", month: "short" });
      dailyBreakdown[key] = 0;
    }

    recentPayments.forEach((p) => {
      const key = new Date(p.createdAt).toLocaleDateString("fr-FR", { weekday: "short", day: "numeric", month: "short" });
      if (dailyBreakdown[key] !== undefined) {
        dailyBreakdown[key] += p.amount;
      }
    });

    const chartData = Object.entries(dailyBreakdown).map(([date, montant]) => ({
      date,
      montant,
    }));

    // 7. Répartition par mode de paiement (Tous paiements récents)
    const paymentMethodsSummary: Record<string, number> = {
      ESPECES: 0,
      WAVE: 0,
      ORANGE_MONEY: 0,
      MTN_MOMO: 0,
      MOOV_MONEY: 0,
      CARTE_VIREMENT: 0,
    };

    const allPayments = await prisma.payment.findMany();
    allPayments.forEach((p) => {
      if (paymentMethodsSummary[p.paymentMethod] !== undefined) {
        paymentMethodsSummary[p.paymentMethod] += p.amount;
      }
    });

    // 8. Commandes Express / Urgentes
    const expressOrders = await prisma.order.findMany({
      where: {
        isExpress: true,
        status: { notIn: ["LIVRE", "ANNULE"] },
      },
      include: {
        customer: true,
        items: true,
      },
      orderBy: { estimatedPickupDate: "asc" },
      take: 5,
    });

    // 9. Derniers dépôts enregistrés
    const recentOrders = await prisma.order.findMany({
      take: 6,
      orderBy: { createdAt: "desc" },
      include: {
        customer: true,
        items: true,
        user: { select: { name: true } },
      },
    });

    return NextResponse.json({
      kpis: {
        caAujourdhui,
        resteAEncaisser,
        depotsAujourdhuiCount,
        pretsAttenteCount,
        enRetardCount,
      },
      chartData,
      paymentMethodsSummary,
      expressOrders,
      recentOrders,
    });
  } catch (error) {
    console.error("Erreur Dashboard:", error);
    return NextResponse.json({ error: "Impossible de charger les KPIs" }, { status: 500 });
  }
}
