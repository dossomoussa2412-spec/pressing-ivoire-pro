import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Non autorisé" }, { status: 401 });
  }

  try {
    const services = await prisma.serviceItem.findMany({
      where: { active: true },
      orderBy: [{ category: "asc" }, { name: "asc" }],
    });
    return NextResponse.json(services);
  } catch (error) {
    console.error("Erreur services:", error);
    return NextResponse.json({ error: "Erreur récupération tarifs" }, { status: 500 });
  }
}

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user || user.role !== "ADMIN") {
    return NextResponse.json({ error: "Accès réservé au Gérant/Admin" }, { status: 403 });
  }

  try {
    const body = await request.json();
    const { name, category, defaultService, priceStandard, priceExpress, delayHours } = body;

    if (!name || !priceStandard) {
      return NextResponse.json(
        { error: "Le nom de l'article et le prix standard sont obligatoires." },
        { status: 400 }
      );
    }

    const calculatedExpress = priceExpress ? Number(priceExpress) : Math.round(Number(priceStandard) * 1.5);

    const service = await prisma.serviceItem.create({
      data: {
        name: name.trim(),
        category: category || "MIXTE",
        defaultService: defaultService || "LAVAGE_REPASSAGE",
        priceStandard: Number(priceStandard),
        priceExpress: calculatedExpress,
        delayHours: delayHours ? Number(delayHours) : 48,
        active: true,
      },
    });

    return NextResponse.json(service, { status: 201 });
  } catch (error: any) {
    console.error("Erreur création service:", error);
    return NextResponse.json({ error: error.message || "Erreur création tarif" }, { status: 500 });
  }
}

export async function PUT(request: Request) {
  const user = await getCurrentUser();
  if (!user || user.role !== "ADMIN") {
    return NextResponse.json({ error: "Accès réservé au Gérant/Admin" }, { status: 403 });
  }

  try {
    const body = await request.json();
    const { id, name, category, defaultService, priceStandard, priceExpress, delayHours, active } = body;

    if (!id) {
      return NextResponse.json({ error: "ID de l'article manquant" }, { status: 400 });
    }

    const updated = await prisma.serviceItem.update({
      where: { id },
      data: {
        ...(name && { name: name.trim() }),
        ...(category && { category }),
        ...(defaultService && { defaultService }),
        ...(priceStandard !== undefined && { priceStandard: Number(priceStandard) }),
        ...(priceExpress !== undefined && { priceExpress: Number(priceExpress) }),
        ...(delayHours !== undefined && { delayHours: Number(delayHours) }),
        ...(active !== undefined && { active: Boolean(active) }),
      },
    });

    return NextResponse.json(updated);
  } catch (error: any) {
    console.error("Erreur modification service:", error);
    return NextResponse.json({ error: error.message || "Erreur modification" }, { status: 500 });
  }
}
