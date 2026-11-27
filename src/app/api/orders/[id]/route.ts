import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";

export async function GET(
  request: Request,
  { params }: { params: { id: string } }
) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Non autorisé" }, { status: 401 });
  }

  try {
    const order = await prisma.order.findUnique({
      where: { id: params.id },
      include: {
        customer: true,
        items: {
          include: { serviceItem: true },
        },
        payments: {
          include: { user: { select: { name: true } } },
          orderBy: { createdAt: "desc" },
        },
        user: { select: { id: true, name: true, role: true } },
      },
    });

    if (!order) {
      return NextResponse.json({ error: "Commande introuvable" }, { status: 404 });
    }

    return NextResponse.json(order);
  } catch (error) {
    console.error("Erreur commande detail:", error);
    return NextResponse.json({ error: "Erreur serveur" }, { status: 500 });
  }
}

export async function PATCH(
  request: Request,
  { params }: { params: { id: string } }
) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Non autorisé" }, { status: 401 });
  }

  try {
    const body = await request.json();
    const { status, generalNotes } = body;

    const currentOrder = await prisma.order.findUnique({
      where: { id: params.id },
    });

    if (!currentOrder) {
      return NextResponse.json({ error: "Commande introuvable" }, { status: 404 });
    }

    // Règle métier Côte d'Ivoire : Blocage de la remise si reste à payer > 0
    if (status === "LIVRE") {
      if (currentOrder.remainingAmount > 0 && user.role !== "ADMIN") {
        return NextResponse.json(
          {
            error: `Blocage de remise : Il reste ${currentOrder.remainingAmount.toLocaleString("fr-FR")} FCFA à solder sur ce ticket. Veuillez d'abord enregistrer le paiement du solde ou demander une dérogation Gérant.`,
          },
          { status: 400 }
        );
      }
    }

    const updated = await prisma.order.update({
      where: { id: params.id },
      data: {
        ...(status && { status }),
        ...(status === "LIVRE" ? { actualPickupDate: new Date() } : {}),
        ...(generalNotes !== undefined && { generalNotes }),
      },
      include: {
        customer: true,
        items: true,
        payments: true,
      },
    });

    return NextResponse.json(updated);
  } catch (error: any) {
    console.error("Erreur maj statut:", error);
    return NextResponse.json({ error: error.message || "Erreur de mise à jour" }, { status: 500 });
  }
}

// Enregistrement d'un paiement (Acompte ou Solde)
export async function POST(
  request: Request,
  { params }: { params: { id: string } }
) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Non autorisé" }, { status: 401 });
  }

  try {
    const body = await request.json();
    const { amount, paymentMethod, transactionRef, notes } = body;

    const payAmount = Number(amount);
    if (!payAmount || payAmount <= 0) {
      return NextResponse.json({ error: "Le montant du paiement doit être supérieur à 0 FCFA." }, { status: 400 });
    }

    const order = await prisma.order.findUnique({
      where: { id: params.id },
    });

    if (!order) {
      return NextResponse.json({ error: "Commande introuvable" }, { status: 404 });
    }

    if (order.remainingAmount <= 0) {
      return NextResponse.json({ error: "Cette commande est déjà intégralement soldée." }, { status: 400 });
    }

    const finalPayAmount = Math.min(payAmount, order.remainingAmount);
    const newPaidAmount = order.paidAmount + finalPayAmount;
    const newRemainingAmount = Math.max(0, order.totalAmount - newPaidAmount);
    const newPaymentStatus = newRemainingAmount === 0 ? "SOLDE" : "ACOMPTE";

    // Récupérer la session de caisse
    let activeCashSession = await prisma.cashSession.findFirst({
      where: {
        userId: user.id,
        status: "OUVERTE",
      },
      orderBy: { openedAt: "desc" },
    });

    if (!activeCashSession) {
      activeCashSession = await prisma.cashSession.create({
        data: {
          userId: user.id,
          openingAmount: 0,
          status: "OUVERTE",
          notes: "Session de caisse ouverte automatiquement lors d'un encaissement",
        },
      });
    }

    // Créer le paiement et mettre à jour la commande
    const payment = await prisma.payment.create({
      data: {
        orderId: order.id,
        userId: user.id,
        cashSessionId: activeCashSession.id,
        amount: finalPayAmount,
        paymentMethod: paymentMethod || "ESPECES",
        paymentType: newRemainingAmount === 0 ? "SOLDE" : "ACOMPTE",
        transactionRef: transactionRef?.trim() || null,
        notes: notes?.trim() || `Règlement (${paymentMethod})`,
      },
    });

    const updatedOrder = await prisma.order.update({
      where: { id: order.id },
      data: {
        paidAmount: newPaidAmount,
        remainingAmount: newRemainingAmount,
        paymentStatus: newPaymentStatus,
      },
      include: {
        customer: true,
        items: true,
        payments: {
          include: { user: { select: { name: true } } },
          orderBy: { createdAt: "desc" },
        },
      },
    });

    return NextResponse.json({
      success: true,
      payment,
      order: updatedOrder,
      message: `Paiement de ${finalPayAmount.toLocaleString("fr-FR")} FCFA enregistré avec succès.`,
    });
  } catch (error: any) {
    console.error("Erreur enregistrement paiement:", error);
    return NextResponse.json({ error: error.message || "Erreur de paiement" }, { status: 500 });
  }
}
