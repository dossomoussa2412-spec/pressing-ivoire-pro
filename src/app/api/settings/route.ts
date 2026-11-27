import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";

export async function GET() {
  try {
    let settings = await prisma.parametresPressing.findUnique({
      where: { id: "default" },
    });

    if (!settings) {
      settings = await prisma.parametresPressing.create({
        data: {
          id: "default",
          name: "PRESSING ÉLÉGANCE CI & BLANCHISSERIE",
          slogan: "Nettoyage à sec & Blanchisserie Haute Qualité",
          address: "Cocody Angré 8ème Tranche, Boulevard Latrille",
          city: "Abidjan, Côte d'Ivoire",
          phone: "+225 07 00 11 22 33",
          altPhone: "+225 05 05 44 55 66",
          ticketFooter:
            "1. Délai de garde maximal : 30 jours à compter de la date de retrait estimée.\n2. Tout vêtement non réclamé après 60 jours sera cédé à des œuvres sociales.\n3. Veuillez vérifier vos vêtements lors de la remise. Aucune réclamation après sortie.",
        },
      });
    }

    return NextResponse.json(settings);
  } catch (error) {
    console.error("Erreur récupération paramètres:", error);
    return NextResponse.json({ error: "Erreur serveur" }, { status: 500 });
  }
}

export async function PUT(request: Request) {
  const user = await getCurrentUser();
  if (!user || user.role !== "ADMIN") {
    return NextResponse.json({ error: "Accès réservé au Gérant / Admin" }, { status: 403 });
  }

  try {
    const body = await request.json();
    const { name, slogan, address, city, phone, altPhone, ticketFooter, logoUrl } = body;

    const updated = await prisma.parametresPressing.upsert({
      where: { id: "default" },
      update: {
        ...(name !== undefined && { name: name.trim() }),
        ...(slogan !== undefined && { slogan: slogan.trim() }),
        ...(address !== undefined && { address: address.trim() }),
        ...(city !== undefined && { city: city.trim() }),
        ...(phone !== undefined && { phone: phone.trim() }),
        ...(altPhone !== undefined && { altPhone: altPhone.trim() }),
        ...(ticketFooter !== undefined && { ticketFooter }),
        ...(logoUrl !== undefined && { logoUrl }),
      },
      create: {
        id: "default",
        name: name?.trim() || "PRESSING ÉLÉGANCE CI & BLANCHISSERIE",
        slogan: slogan?.trim() || "Nettoyage à sec & Blanchisserie Haute Qualité",
        address: address?.trim() || "Cocody Angré 8ème Tranche, Boulevard Latrille",
        city: city?.trim() || "Abidjan, Côte d'Ivoire",
        phone: phone?.trim() || "+225 07 00 11 22 33",
        altPhone: altPhone?.trim() || "+225 05 05 44 55 66",
        ticketFooter: ticketFooter || "",
        logoUrl: logoUrl || null,
      },
    });

    return NextResponse.json(updated);
  } catch (error: any) {
    console.error("Erreur mise à jour paramètres:", error);
    return NextResponse.json({ error: error.message || "Erreur de sauvegarde" }, { status: 500 });
  }
}
