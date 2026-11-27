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

  try {
    const customers = await prisma.customer.findMany({
      where: q
        ? {
            OR: [
              { fullName: { contains: q } },
              { phone: { contains: q } },
              { code: { contains: q } },
            ],
          }
        : undefined,
      include: {
        _count: {
          select: { orders: true },
        },
        orders: {
          select: {
            totalAmount: true,
            paidAmount: true,
            remainingAmount: true,
          },
        },
      },
      orderBy: { updatedAt: "desc" },
      take: 20,
    });

    // Calculer les statistiques du client (dépenses totales, solde impayé)
    const formatted = customers.map((c) => {
      const totalSpent = c.orders.reduce((sum, o) => sum + o.paidAmount, 0);
      const totalDebt = c.orders.reduce((sum, o) => sum + o.remainingAmount, 0);
      return {
        id: c.id,
        code: c.code,
        fullName: c.fullName,
        phone: c.phone,
        altPhone: c.altPhone,
        address: c.address,
        notes: c.notes,
        ordersCount: c._count.orders,
        totalSpent,
        totalDebt,
        createdAt: c.createdAt,
      };
    });

    return NextResponse.json(formatted);
  } catch (error) {
    console.error("Erreur clients:", error);
    return NextResponse.json({ error: "Erreur récupération clients" }, { status: 500 });
  }
}

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Non autorisé" }, { status: 401 });
  }

  try {
    const body = await request.json();
    const { fullName, phone, altPhone, address, notes } = body;

    if (!fullName || !phone) {
      return NextResponse.json(
        { error: "Le nom complet et le numéro de téléphone (+225) sont obligatoires." },
        { status: 400 }
      );
    }

    // Vérifier si le numéro de téléphone existe déjà
    const existing = await prisma.customer.findUnique({
      where: { phone: phone.trim() },
    });

    if (existing) {
      return NextResponse.json(existing);
    }

    // Générer un code client séquentiel CLT-XXX
    const count = await prisma.customer.count();
    const code = `CLT-${String(count + 1).padStart(3, "0")}`;

    const newCustomer = await prisma.customer.create({
      data: {
        code,
        fullName: fullName.trim(),
        phone: phone.trim(),
        altPhone: altPhone?.trim() || null,
        address: address?.trim() || null,
        notes: notes?.trim() || null,
      },
    });

    return NextResponse.json(newCustomer, { status: 201 });
  } catch (error: any) {
    console.error("Erreur création client:", error);
    return NextResponse.json(
      { error: error.message || "Erreur lors de la création du client" },
      { status: 500 }
    );
  }
}
