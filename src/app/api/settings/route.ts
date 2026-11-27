import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";

export const dynamic = "force-dynamic";
export const maxDuration = 30;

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

    return NextResponse.json(settings, { status: 200 });
  } catch (error: any) {
    console.error("Erreur serveur de récupération des paramètres:", error);
    return NextResponse.json(
      { error: error?.message || "Erreur serveur de récupération des paramètres" },
      { status: 500 }
    );
  }
}

export async function PUT(request: Request) {
  try {
    const user = await getCurrentUser();
    if (!user || user.role !== "ADMIN") {
      return NextResponse.json(
        { error: "Accès non autorisé : réservé au Gérant / Admin" },
        { status: 403 }
      );
    }

    let body: any = null;
    try {
      body = await request.json();
    } catch (parseError) {
      console.error("Erreur lecture/parsing JSON du corps de requête:", parseError);
      return NextResponse.json(
        { error: "Données de formulaire invalides ou charge utile trop volumineuse" },
        { status: 400 }
      );
    }

    if (!body || typeof body !== "object") {
      return NextResponse.json(
        { error: "Corps de requête manquant ou invalide" },
        { status: 400 }
      );
    }

    const { name, slogan, address, city, phone, altPhone, ticketFooter, logoUrl } = body;

    const updated = await prisma.parametresPressing.upsert({
      where: { id: "default" },
      update: {
        ...(name !== undefined && { name: String(name).trim() }),
        ...(slogan !== undefined && { slogan: String(slogan).trim() }),
        ...(address !== undefined && { address: String(address).trim() }),
        ...(city !== undefined && { city: String(city).trim() }),
        ...(phone !== undefined && { phone: String(phone).trim() }),
        ...(altPhone !== undefined && { altPhone: String(altPhone).trim() }),
        ...(ticketFooter !== undefined && { ticketFooter: String(ticketFooter) }),
        ...(logoUrl !== undefined && { logoUrl: logoUrl ? String(logoUrl) : null }),
      },
      create: {
        id: "default",
        name: name ? String(name).trim() : "PRESSING ÉLÉGANCE CI & BLANCHISSERIE",
        slogan: slogan ? String(slogan).trim() : "Nettoyage à sec & Blanchisserie Haute Qualité",
        address: address ? String(address).trim() : "Cocody Angré 8ème Tranche, Boulevard Latrille",
        city: city ? String(city).trim() : "Abidjan, Côte d'Ivoire",
        phone: phone ? String(phone).trim() : "+225 07 00 11 22 33",
        altPhone: altPhone ? String(altPhone).trim() : "+225 05 05 44 55 66",
        ticketFooter: ticketFooter ? String(ticketFooter) : "",
        logoUrl: logoUrl ? String(logoUrl) : null,
      },
    });

    return NextResponse.json(updated, { status: 200 });
  } catch (error: any) {
    console.error("Erreur serveur de sauvegarde:", error);
    return NextResponse.json(
      { error: error?.message || "Erreur serveur de sauvegarde" },
      { status: 500 }
    );
  }
}
