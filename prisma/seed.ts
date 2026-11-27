import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  console.log("🌱 Début du remplissage de la base de données Ivoire Pressing...");

  // Nettoyage préalable
  await prisma.payment.deleteMany();
  await prisma.orderItem.deleteMany();
  await prisma.order.deleteMany();
  await prisma.cashSession.deleteMany();
  await prisma.serviceItem.deleteMany();
  await prisma.customer.deleteMany();
  await prisma.user.deleteMany();

  // 1. Création des utilisateurs avec mot de passe haché
  const adminPassword = await bcrypt.hash("admin123", 10);
  const caissePassword = await bcrypt.hash("caisse123", 10);

  const adminUser = await prisma.user.create({
    data: {
      name: "Kouassi Jean-Marc (Gérant)",
      email: "admin@pressing.ci",
      password: adminPassword,
      role: "ADMIN",
      phone: "+225 07 07 11 22 33",
      active: true,
    },
  });

  const caissierUser = await prisma.user.create({
    data: {
      name: "Awa Traoré (Accueil/Caisse)",
      email: "caisse@pressing.ci",
      password: caissePassword,
      role: "CAISSIER",
      phone: "+225 05 05 44 55 66",
      active: true,
    },
  });

  console.log("✅ Utilisateurs créés (admin@pressing.ci / caisse@pressing.ci)");

  // 2. Création des articles du catalogue (Marché de Côte d'Ivoire)
  const catalogueArticles = [
    {
      name: "Costume 2 pièces (Veste + Pantalon)",
      category: "HOMME",
      defaultService: "NETTOYAGE_SEC",
      priceStandard: 3500,
      priceExpress: 5000,
      delayHours: 48,
    },
    {
      name: "Costume 3 pièces (Veste + Gilet + Pantalon)",
      category: "HOMME",
      defaultService: "NETTOYAGE_SEC",
      priceStandard: 4500,
      priceExpress: 6500,
      delayHours: 48,
    },
    {
      name: "Chemise manche longue",
      category: "HOMME",
      defaultService: "LAVAGE_REPASSAGE",
      priceStandard: 1000,
      priceExpress: 1500,
      delayHours: 24,
    },
    {
      name: "Chemise manche courte",
      category: "HOMME",
      defaultService: "LAVAGE_REPASSAGE",
      priceStandard: 800,
      priceExpress: 1200,
      delayHours: 24,
    },
    {
      name: "Pantalon tissu / Jean",
      category: "MIXTE",
      defaultService: "LAVAGE_REPASSAGE",
      priceStandard: 1000,
      priceExpress: 1500,
      delayHours: 24,
    },
    {
      name: "Pagne traditionnel 3 morceaux (Kita / Baoulé / Wax)",
      category: "TRADITIONNEL",
      defaultService: "NETTOYAGE_SEC",
      priceStandard: 3000,
      priceExpress: 4500,
      delayHours: 48,
    },
    {
      name: "Ensemble Boubou Homme / Grand Bazin riche",
      category: "TRADITIONNEL",
      defaultService: "NETTOYAGE_SEC",
      priceStandard: 4000,
      priceExpress: 6000,
      delayHours: 48,
    },
    {
      name: "Robe de soirée / Cérémonie",
      category: "FEMME",
      defaultService: "NETTOYAGE_SEC",
      priceStandard: 3500,
      priceExpress: 5000,
      delayHours: 48,
    },
    {
      name: "Robe simple / Robe chemisier",
      category: "FEMME",
      defaultService: "LAVAGE_REPASSAGE",
      priceStandard: 1500,
      priceExpress: 2500,
      delayHours: 24,
    },
    {
      name: "Jupe tailleur / Plissée",
      category: "FEMME",
      defaultService: "LAVAGE_REPASSAGE",
      priceStandard: 1200,
      priceExpress: 1800,
      delayHours: 24,
    },
    {
      name: "Couette grand format (2 places)",
      category: "MAISON",
      defaultService: "LAVAGE_SIMPLE",
      priceStandard: 5000,
      priceExpress: 7500,
      delayHours: 72,
    },
    {
      name: "Drap 2 places + 2 Taies d'oreiller",
      category: "MAISON",
      defaultService: "LAVAGE_REPASSAGE",
      priceStandard: 2000,
      priceExpress: 3000,
      delayHours: 48,
    },
    {
      name: "Rideaux / Voilages (la paire)",
      category: "MAISON",
      defaultService: "LAVAGE_REPASSAGE",
      priceStandard: 4000,
      priceExpress: 6000,
      delayHours: 72,
    },
    {
      name: "Veste seule / Blazer",
      category: "HOMME",
      defaultService: "NETTOYAGE_SEC",
      priceStandard: 2500,
      priceExpress: 3500,
      delayHours: 48,
    },
    {
      name: "Blanchisserie au kilo (Vrac)",
      category: "MIXTE",
      defaultService: "BLANCHISSERIE_KILO",
      priceStandard: 1500,
      priceExpress: 2500,
      delayHours: 24,
    },
    {
      name: "T-shirt / Polo / Débardeur",
      category: "MIXTE",
      defaultService: "LAVAGE_REPASSAGE",
      priceStandard: 700,
      priceExpress: 1000,
      delayHours: 24,
    },
  ];

  const createdServices: Record<string, string> = {};
  for (const art of catalogueArticles) {
    const s = await prisma.serviceItem.create({ data: art });
    createdServices[art.name] = s.id;
  }
  console.log(`✅ ${catalogueArticles.length} articles de pressing ajoutés au catalogue`);

  // 3. Création des clients ivoiriens
  const clientsData = [
    {
      code: "CLT-001",
      fullName: "Amadou Bakayoko",
      phone: "+225 07 08 12 34 56",
      address: "Cocody Riviera Palmeraie, près du carrefour Guiraud",
      notes: "Client régulier - Préfère le pliage des chemises",
    },
    {
      code: "CLT-002",
      fullName: "Marie-Estelle Konan",
      phone: "+225 05 44 88 99 00",
      address: "Marcory Zone 4, Rue du 7 Décembre",
      notes: "Attention particulière aux soies et broderies",
    },
    {
      code: "CLT-003",
      fullName: "Ibrahim Diallo",
      phone: "+225 01 23 45 67 89",
      address: "Le Plateau, Immeuble CCIA",
      notes: "Dépôts express fréquents le vendredi",
    },
    {
      code: "CLT-004",
      fullName: "Fatoumata Touré",
      phone: "+225 07 77 88 99 11",
      address: "Yopougon Maroc, face Pharmacie Bel Air",
      notes: "Lavage couettes et draps de famille",
    },
  ];

  const createdClients = [];
  for (const c of clientsData) {
    const cust = await prisma.customer.create({ data: c });
    createdClients.push(cust);
  }
  console.log(`✅ ${createdClients.length} clients ivoiriens créés`);

  // 4. Session de caisse active pour Awa Traoré
  const cashSession = await prisma.cashSession.create({
    data: {
      userId: caissierUser.id,
      openingAmount: 25000, // 25 000 FCFA de fond de caisse
      openedAt: new Date(),
      status: "OUVERTE",
      notes: "Ouverture du matin par Awa Traoré - Fond de caisse vérifié",
    },
  });

  // 5. Création de commandes types
  const now = new Date();
  const inTwoDays = new Date(now.getTime() + 48 * 3600 * 1000);
  const inThreeDays = new Date(now.getTime() + 72 * 3600 * 1000);
  const yesterday = new Date(now.getTime() - 24 * 3600 * 1000);

  // Commande 1 : DEPOSE avec acompte Wave
  const order1 = await prisma.order.create({
    data: {
      ticketNumber: "PRS-2026-0001",
      customerId: createdClients[0].id,
      userId: caissierUser.id,
      status: "DEPOSE",
      isExpress: false,
      totalAmount: 8500,
      paidAmount: 5000,
      remainingAmount: 3500,
      paymentStatus: "ACOMPTE",
      depositDate: now,
      estimatedPickupDate: inTwoDays,
      generalNotes: "Attention au costume gris, tache de café sur la manche droite",
      items: {
        create: [
          {
            serviceItemId: createdServices["Costume 2 pièces (Veste + Pantalon)"],
            itemName: "Costume 2 pièces (Veste + Pantalon)",
            serviceType: "NETTOYAGE_SEC",
            quantity: 1,
            unitPrice: 3500,
            totalPrice: 3500,
            color: "Gris anthracite",
            conditionNotes: "Tache tenace sur la manche droite, bouton veste légèrement lâche",
          },
          {
            serviceItemId: createdServices["Chemise manche longue"],
            itemName: "Chemise manche longue",
            serviceType: "LAVAGE_REPASSAGE",
            quantity: 3,
            unitPrice: 1000,
            totalPrice: 3000,
            color: "Blanc, Bleu ciel, Rayée",
            conditionNotes: "Cols bien amidonnés demandés",
          },
          {
            serviceItemId: createdServices["Drap 2 places + 2 Taies d'oreiller"],
            itemName: "Drap 2 places + 2 Taies d'oreiller",
            serviceType: "LAVAGE_REPASSAGE",
            quantity: 1,
            unitPrice: 2000,
            totalPrice: 2000,
            color: "Blanc",
            conditionNotes: "État normal",
          },
        ],
      },
      payments: {
        create: [
          {
            userId: caissierUser.id,
            cashSessionId: cashSession.id,
            amount: 5000,
            paymentMethod: "WAVE",
            paymentType: "ACOMPTE",
            transactionRef: "WAV-CI-8890214",
            notes: "Avance reçue via Wave",
          },
        ],
      },
    },
  });

  // Commande 2 : PRET (Prête au retrait) avec reste à payer
  const order2 = await prisma.order.create({
    data: {
      ticketNumber: "PRS-2026-0002",
      customerId: createdClients[1].id,
      userId: caissierUser.id,
      status: "PRET",
      isExpress: true,
      totalAmount: 11000,
      paidAmount: 6000,
      remainingAmount: 5000,
      paymentStatus: "ACOMPTE",
      depositDate: yesterday,
      estimatedPickupDate: now,
      generalNotes: "Traitement express pour mariage le week-end",
      items: {
        create: [
          {
            serviceItemId: createdServices["Robe de soirée / Cérémonie"],
            itemName: "Robe de soirée / Cérémonie",
            serviceType: "NETTOYAGE_SEC",
            quantity: 1,
            unitPrice: 5000,
            totalPrice: 5000,
            color: "Dorée avec paillettes",
            conditionNotes: "Délicat, perles cousues main",
            status: "TERMINE",
          },
          {
            serviceItemId: createdServices["Pagne traditionnel 3 morceaux (Kita / Baoulé / Wax)"],
            itemName: "Pagne traditionnel 3 morceaux (Kita / Baoulé / Wax)",
            serviceType: "NETTOYAGE_SEC",
            quantity: 1,
            unitPrice: 4500,
            totalPrice: 4500,
            color: "Kita Baoulé traditionnel",
            conditionNotes: "Tissu précieux, pas d'eau chaude",
            status: "TERMINE",
          },
          {
            serviceItemId: createdServices["Chemise manche longue"],
            itemName: "Chemise manche longue",
            serviceType: "LAVAGE_REPASSAGE",
            quantity: 1,
            unitPrice: 1500,
            totalPrice: 1500,
            color: "Ivoire",
            conditionNotes: "Sans accroc",
            status: "TERMINE",
          },
        ],
      },
      payments: {
        create: [
          {
            userId: caissierUser.id,
            cashSessionId: cashSession.id,
            amount: 6000,
            paymentMethod: "ORANGE_MONEY",
            paymentType: "ACOMPTE",
            transactionRef: "OM-CI-7734129",
            notes: "Avance Orange Money",
          },
        ],
      },
    },
  });

  // Commande 3 : EN_LAVAGE
  const order3 = await prisma.order.create({
    data: {
      ticketNumber: "PRS-2026-0003",
      customerId: createdClients[2].id,
      userId: caissierUser.id,
      status: "EN_LAVAGE",
      isExpress: false,
      totalAmount: 7000,
      paidAmount: 7000,
      remainingAmount: 0,
      paymentStatus: "SOLDE",
      depositDate: now,
      estimatedPickupDate: inTwoDays,
      generalNotes: "Payé en totalité au dépôt",
      items: {
        create: [
          {
            serviceItemId: createdServices["Costume 2 pièces (Veste + Pantalon)"],
            itemName: "Costume 2 pièces (Veste + Pantalon)",
            serviceType: "NETTOYAGE_SEC",
            quantity: 2,
            unitPrice: 3500,
            totalPrice: 7000,
            color: "Noir et Bleu nuit",
            conditionNotes: "Légère usure sur le revers du pantalon bleu",
            status: "TRAITE",
          },
        ],
      },
      payments: {
        create: [
          {
            userId: caissierUser.id,
            cashSessionId: cashSession.id,
            amount: 7000,
            paymentMethod: "ESPECES",
            paymentType: "TOTAL_DEPOT",
            notes: "Règlement complet en espèces au dépôt",
          },
        ],
      },
    },
  });

  // Commande 4 : EN_REPASSAGE
  const order4 = await prisma.order.create({
    data: {
      ticketNumber: "PRS-2026-0004",
      customerId: createdClients[3].id,
      userId: adminUser.id,
      status: "EN_REPASSAGE",
      isExpress: false,
      totalAmount: 9000,
      paidAmount: 4000,
      remainingAmount: 5000,
      paymentStatus: "ACOMPTE",
      depositDate: yesterday,
      estimatedPickupDate: inTwoDays,
      generalNotes: "Grand Bazin à repasser avec grande netteté",
      items: {
        create: [
          {
            serviceItemId: createdServices["Ensemble Boubou Homme / Grand Bazin riche"],
            itemName: "Ensemble Boubou Homme / Grand Bazin riche",
            serviceType: "NETTOYAGE_SEC",
            quantity: 1,
            unitPrice: 4000,
            totalPrice: 4000,
            color: "Blanc éclatant",
            conditionNotes: "Amidonner légèrement",
            status: "TRAITE",
          },
          {
            serviceItemId: createdServices["Couette grand format (2 places)"],
            itemName: "Couette grand format (2 places)",
            serviceType: "LAVAGE_SIMPLE",
            quantity: 1,
            unitPrice: 5000,
            totalPrice: 5000,
            color: "Bleu imprimé",
            conditionNotes: "Lavage antibactérien",
            status: "TRAITE",
          },
        ],
      },
      payments: {
        create: [
          {
            userId: adminUser.id,
            cashSessionId: cashSession.id,
            amount: 4000,
            paymentMethod: "MTN_MOMO",
            paymentType: "ACOMPTE",
            transactionRef: "MTN-CI-5520198",
            notes: "Avance MTN Mobile Money",
          },
        ],
      },
    },
  });

  // Commande 5 : LIVRE (Commande clôturée et retirée hier)
  const order5 = await prisma.order.create({
    data: {
      ticketNumber: "PRS-2026-0005",
      customerId: createdClients[0].id,
      userId: caissierUser.id,
      status: "LIVRE",
      isExpress: false,
      totalAmount: 4500,
      paidAmount: 4500,
      remainingAmount: 0,
      paymentStatus: "SOLDE",
      depositDate: new Date(now.getTime() - 4 * 24 * 3600 * 1000),
      estimatedPickupDate: yesterday,
      actualPickupDate: yesterday,
      generalNotes: "Retiré par le client hier avec satisfaction",
      items: {
        create: [
          {
            serviceItemId: createdServices["Costume 2 pièces (Veste + Pantalon)"],
            itemName: "Costume 2 pièces (Veste + Pantalon)",
            serviceType: "NETTOYAGE_SEC",
            quantity: 1,
            unitPrice: 3500,
            totalPrice: 3500,
            color: "Bleu marine",
            status: "TERMINE",
          },
          {
            serviceItemId: createdServices["Chemise manche longue"],
            itemName: "Chemise manche longue",
            serviceType: "LAVAGE_REPASSAGE",
            quantity: 1,
            unitPrice: 1000,
            totalPrice: 1000,
            color: "Rose pâle",
            status: "TERMINE",
          },
        ],
      },
      payments: {
        create: [
          {
            userId: caissierUser.id,
            amount: 2000,
            paymentMethod: "WAVE",
            paymentType: "ACOMPTE",
            transactionRef: "WAV-CI-1100223",
            notes: "Avance Wave au dépôt",
            createdAt: new Date(now.getTime() - 4 * 24 * 3600 * 1000),
          },
          {
            userId: caissierUser.id,
            amount: 2500,
            paymentMethod: "ESPECES",
            paymentType: "SOLDE",
            notes: "Solde espèces au retrait",
            createdAt: yesterday,
          },
        ],
      },
    },
  });

  console.log("✅ 5 commandes tests générées avec articles et paiements multi-canaux (Espèces, Wave, OM, MTN)");
  console.log("🎉 Remplissage terminé avec succès !");
}

main()
  .catch((e) => {
    console.error("❌ Erreur pendant le seed :", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
