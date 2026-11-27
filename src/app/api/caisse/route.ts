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
    const startOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0);
    const endOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59);

    // 1. Session active de l'utilisateur (ou la dernière session ouverte)
    let currentSession = await prisma.cashSession.findFirst({
      where: {
        ...(user.role === "ADMIN" ? {} : { userId: user.id }),
        status: "OUVERTE",
      },
      include: {
        user: { select: { name: true, email: true } },
        payments: {
          include: {
            order: {
              include: { customer: true },
            },
          },
          orderBy: { createdAt: "desc" },
        },
      },
      orderBy: { openedAt: "desc" },
    });

    // 2. Tous les paiements enregistrés aujourd'hui
    const paymentsToday = await prisma.payment.findMany({
      where: {
        createdAt: {
          gte: startOfDay,
          lte: endOfDay,
        },
      },
      include: {
        user: { select: { name: true } },
        order: {
          select: {
            ticketNumber: true,
            customer: { select: { fullName: true } },
          },
        },
      },
      orderBy: { createdAt: "desc" },
    });

    // 3. Répartition des montants par mode de paiement
    const methodTotals: Record<string, number> = {
      ESPECES: 0,
      WAVE: 0,
      ORANGE_MONEY: 0,
      MTN_MOMO: 0,
      MOOV_MONEY: 0,
      CARTE_VIREMENT: 0,
    };

    paymentsToday.forEach((p) => {
      if (methodTotals[p.paymentMethod] !== undefined) {
        methodTotals[p.paymentMethod] += p.amount;
      }
    });

    const totalCashDay = methodTotals.ESPECES || 0;
    const totalMobileMoneyDay =
      (methodTotals.WAVE || 0) +
      (methodTotals.ORANGE_MONEY || 0) +
      (methodTotals.MTN_MOMO || 0) +
      (methodTotals.MOOV_MONEY || 0);
    const totalGeneralDay = paymentsToday.reduce((sum, p) => sum + p.amount, 0);

    // 4. Historique des sessions antérieures clôturées
    const pastSessions = await prisma.cashSession.findMany({
      where: { status: "CLOTUREE" },
      include: {
        user: { select: { name: true } },
        _count: { select: { payments: true } },
      },
      orderBy: { closedAt: "desc" },
      take: 10,
    });

    return NextResponse.json({
      currentSession,
      paymentsToday,
      methodTotals,
      totalCashDay,
      totalMobileMoneyDay,
      totalGeneralDay,
      pastSessions,
    });
  } catch (error) {
    console.error("Erreur caisse:", error);
    return NextResponse.json({ error: "Erreur récupération caisse" }, { status: 500 });
  }
}

// Ouvrir une nouvelle session de caisse
export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Non autorisé" }, { status: 401 });
  }

  try {
    const { action, openingAmount, closingAmount, notes } = await request.json();

    if (action === "OPEN") {
      // Vérifier s'il y a déjà une session ouverte
      const existingOpen = await prisma.cashSession.findFirst({
        where: { userId: user.id, status: "OUVERTE" },
      });

      if (existingOpen) {
        return NextResponse.json(
          { error: "Une session de caisse est déjà active pour votre compte." },
          { status: 400 }
        );
      }

      const session = await prisma.cashSession.create({
        data: {
          userId: user.id,
          openingAmount: Number(openingAmount) || 0,
          status: "OUVERTE",
          notes: notes?.trim() || "Ouverture de caisse",
        },
      });

      return NextResponse.json({ success: true, session });
    }

    if (action === "CLOSE") {
      const { sessionId } = await request.json();
      const session = await prisma.cashSession.findUnique({
        where: { id: sessionId },
        include: { payments: true },
      });

      if (!session || session.status !== "OUVERTE") {
        return NextResponse.json({ error: "Session introuvable ou déjà clôturée" }, { status: 400 });
      }

      // Calcul des espèces encaissées dans cette session
      const cashPayments = session.payments
        .filter((p) => p.paymentMethod === "ESPECES")
        .reduce((sum, p) => sum + p.amount, 0);

      const expectedAmount = session.openingAmount + cashPayments;
      const counted = Number(closingAmount) || 0;
      const difference = counted - expectedAmount;

      const closed = await prisma.cashSession.update({
        where: { id: session.id },
        data: {
          status: "CLOTUREE",
          closingAmount: counted,
          expectedAmount,
          difference,
          closedAt: new Date(),
          notes: notes?.trim() || session.notes,
        },
      });

      return NextResponse.json({ success: true, session: closed });
    }

    return NextResponse.json({ error: "Action inconnue" }, { status: 400 });
  } catch (error: any) {
    console.error("Erreur action caisse:", error);
    return NextResponse.json({ error: error.message || "Erreur de traitement" }, { status: 500 });
  }
}
