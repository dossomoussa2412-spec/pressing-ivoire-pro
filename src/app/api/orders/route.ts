import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";

export async function GET(request: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Non autorisé" }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const q = searchParams.get("q")?.trim() || "";
  const status = searchParams.get("status")?.trim() || "";

  try {
    const orders = await prisma.order.findMany({
      where: {
        ...(status && status !== "ALL" ? { status } : {}),
        ...(q
          ? {
              OR: [
                { ticketNumber: { contains: q } },
                { customer: { fullName: { contains: q } } },
                { customer: { phone: { contains: q } } },
              ],
            }
          : {}),
      },
      include: {
        customer: true,
        items: true,
        payments: true,
        user: { select: { name: true } },
      },
      orderBy: { createdAt: "desc" },
    });

    return NextResponse.json(orders);
  } catch (error) {
    console.error("Erreur commandes:", error);
    return NextResponse.json({ error: "Erreur récupération commandes" }, { status: 500 });
  }
}

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Non autorisé" }, { status: 401 });
  }

  try {
    const body = await request.json();
    const {
      customerId,
      items,
      isExpress,
      discountAmount = 0,
      advanceAmount = 0,
      paymentMethod = "ESPECES",
      transactionRef,
      generalNotes,
      customEstimatedHours,
    } = body;

    if (!customerId || !items || !Array.isArray(items) || items.length === 0) {
      return NextResponse.json(
        { error: "Veuillez sélectionner un client et au moins un article." },
        { status: 400 }
      );
    }

    // 1. Calcul du sous-total des articles
    let subtotal = 0;
    const orderItemsData = items.map((item: any) => {
      const quantity = Math.max(1, Number(item.quantity) || 1);
      const unitPrice = Number(item.unitPrice) || 0;
      const totalPrice = quantity * unitPrice;
      subtotal += totalPrice;

      return {
        serviceItemId: item.serviceItemId || null,
        itemName: item.itemName,
        serviceType: item.serviceType || "LAVAGE_REPASSAGE",
        quantity,
        unitPrice,
        totalPrice,
        color: item.color || null,
        conditionNotes: item.conditionNotes || null,
      };
    });

    const netDiscount = Math.max(0, Number(discountAmount) || 0);
    const totalAmount = Math.max(0, subtotal - netDiscount);
    const paidAdvance = Math.min(totalAmount, Math.max(0, Number(advanceAmount) || 0));
    const remainingAmount = Math.max(0, totalAmount - paidAdvance);

    let paymentStatus = "IMPAYE";
    if (paidAdvance >= totalAmount && totalAmount > 0) {
      paymentStatus = "SOLDE";
    } else if (paidAdvance > 0) {
      paymentStatus = "ACOMPTE";
    }

    // 2. Calcul de la date estimée de retrait
    const now = new Date();
    const currentYear = now.getFullYear();
    const delayHours = customEstimatedHours ? Number(customEstimatedHours) : isExpress ? 24 : 48;
    const estimatedPickupDate = new Date(now.getTime() + delayHours * 3600 * 1000);

    // 3. Génération du numéro de ticket séquentiel (ex: PRS-2026-0006)
    const countThisYear = await prisma.order.count({
      where: {
        createdAt: {
          gte: new Date(currentYear, 0, 1),
          lte: new Date(currentYear, 11, 31, 23, 59, 59),
        },
      },
    });
    const ticketNumber = `PRS-${currentYear}-${String(countThisYear + 1).padStart(4, "0")}`;

    // 4. Récupérer la session de caisse ouverte pour l'utilisateur
    let activeCashSession = await prisma.cashSession.findFirst({
      where: {
        userId: user.id,
        status: "OUVERTE",
      },
      orderBy: { openedAt: "desc" },
    });

    // Si aucune session n'est ouverte et qu'un paiement est effectué, on en crée une automatique
    if (!activeCashSession && paidAdvance > 0) {
      activeCashSession = await prisma.cashSession.create({
        data: {
          userId: user.id,
          openingAmount: 0,
          status: "OUVERTE",
          notes: "Session de caisse automatique ouverte lors du dépôt",
        },
      });
    }

    // 5. Création de la commande avec ses lignes et le paiement d'avance éventuel
    const newOrder = await prisma.order.create({
      data: {
        ticketNumber,
        customerId,
        userId: user.id,
        status: "DEPOSE",
        isExpress: Boolean(isExpress),
        totalAmount,
        discountAmount: netDiscount,
        paidAmount: paidAdvance,
        remainingAmount,
        paymentStatus,
        depositDate: now,
        estimatedPickupDate,
        generalNotes: generalNotes?.trim() || null,
        items: {
          create: orderItemsData,
        },
        ...(paidAdvance > 0
          ? {
              payments: {
                create: [
                  {
                    userId: user.id,
                    cashSessionId: activeCashSession ? activeCashSession.id : null,
                    amount: paidAdvance,
                    paymentMethod,
                    paymentType: paidAdvance === totalAmount ? "TOTAL_DEPOT" : "ACOMPTE",
                    transactionRef: transactionRef?.trim() || null,
                    notes: `Paiement au dépôt (${paymentMethod})`,
                  },
                ],
              },
            }
          : {}),
      },
      include: {
        customer: true,
        items: true,
        payments: true,
      },
    });

    return NextResponse.json(newOrder, { status: 201 });
  } catch (error: any) {
    console.error("Erreur création dépôt:", error);
    return NextResponse.json(
      { error: error.message || "Erreur lors de la création du dépôt" },
      { status: 500 }
    );
  }
}
