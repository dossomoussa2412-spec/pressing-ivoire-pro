# Ivoire Pressing Pro 🇨🇮✨

Solution web complète, ultra-rapide et professionnelle de gestion de pressing et blanchisserie, conçue spécifiquement pour le marché en **Côte d'Ivoire (Abidjan)** avec devise en **Franc CFA (FCFA)** et intégration des paiements mobiles locaux (**Wave**, **Orange Money**, **MTN MoMo**, **Moov Money**, **Espèces**).

---

## 🚀 Lancement Rapide en 1 Clic (Windows 10)

Sur votre Bureau Windows, double-cliquez simplement sur le fichier :
👉 **`Lancer_Pressing.bat`**

Le serveur démarre immédiatement et votre navigateur web s'ouvre automatiquement sur :
🔗 **`http://localhost:3000/login`**

---

## 🔑 Comptes de Démonstration (Pré-remplis)

| Rôle | Email | Mot de passe | Permissions |
| :--- | :--- | :--- | :--- |
| **Gérant / Administrateur** | `admin@pressing.ci` | `admin123` | Accès total : KPIs, Grille tarifaire, Dérogations, Clôture de caisse, Gestion des clients. |
| **Caissière / Accueil** | `caisse@pressing.ci` | `caisse123` | Comptoir POS, Dépôts rapides, Remarques d'état, Encaissement soldes, Impression tickets, WhatsApp. |

> 💡 *Sur la page de connexion (`/login`), deux boutons "Comptes Démo en 1 Clic" vous permettent de vous connecter instantanément sans saisir le mot de passe.*

---

## 🌟 Fonctionnalités & Règles Métiers (Côte d'Ivoire)

### 1. Dépôt Rapide au Comptoir POS (`/depots/nouveau`)
- **Recherche Client en direct** par nom ou numéro `+225` ou création instantanée d'un nouveau client sans recharger la page.
- **Grille tarifaire rapide** : Costumes 2 et 3 pièces, Robes de soirée, Pagnes traditionnels (Kita, Baoulé, Wax), Grands Bazins, Couettes 2 places, Draps, Chemises, etc.
- **Services pris en charge** :
  - *Lavage + Repassage*
  - *Nettoyage à sec*
  - *Repassage seul*
  - *Lavage simple*
  - *Blanchisserie au kilo*
- **Option Express (+50 %)** : Bascule en 1 clic avec calcul immédiat des nouveaux prix.
- **Protection Anti-Litige Client** : Tags d'état cliquables sur chaque vêtement (*Tache tenace, Bouton manquant, Déchirure, Décoloration, Fermeture défectueuse, etc.*).
- **Règlement flexible** :
  - Paiement total au dépôt
  - Acompte / Avance au dépôt avec calcul en direct du reste à payer
  - Paiement intégral au retrait (avance = 0 FCFA)
- **Génération automatique du numéro de ticket unique** : format `PRS-2026-0001`.
- **Alerte WhatsApp en 1 Clic** : Ouvre directement `wa.me/+225...` avec le récapitulatif pré-rempli en français.

### 2. Suivi des Commandes & Atelier Kanban (`/commandes`)
- **Vue Atelier Kanban** en 5 étapes fluides :
  1. `DEPOSE` (Reçu au comptoir)
  2. `EN_LAVAGE` (Lavage / Nettoyage)
  3. `EN_REPASSAGE` (Séchage / Repassage)
  4. `PRET` (Prêt pour retrait client)
  5. `LIVRE` (Retiré et soldé)
- **Changement de statut en 1 clic** avec boutons contextuels.
- **Recherche instantanée** par numéro de ticket ou téléphone.
- **Vue Liste tabulaire** pour les exports et le tri.

### 3. Fiche Commande & Impression Ticket (`/commandes/[id]`)
- **Format d'impression thermique 80mm & A4** : Prêt pour imprimante ticket de caisse (XPrinter, Epson) ou imprimante de bureau standard.
- **Conditions légales ivoiriennes** : Délai de garde maximal de 30 jours, vérification des vêtements à la sortie.
- **Blocage de la remise** : *Impossible de clôturer ou remettre les vêtements tant que le solde n'est pas réglé à 0 FCFA (seul le Gérant/Admin peut forcer la remise).*
- **Encaissement du solde** : Enregistrement de paiement partiel ou total par Espèces, Wave, Orange Money, MTN MoMo, Moov Money.

### 4. Catalogue des Tarifs (`/tarifs`) — *Admin uniquement*
- Pré-rempli avec **16 articles courants de pressing en Côte d'Ivoire**.
- Gestion complète (CRUD) des prestations, prix standard FCFA, prix express et délais moyens en heures.

### 5. Base Clients CRM (`/clients`)
- Suivi du total des commandes, des dépenses cumulées en FCFA et des créances impayées.
- Bouton direct WhatsApp vers le client.

### 6. Clôture de Caisse & Trésorerie (`/caisse`)
- Ouverture de caisse avec fond de caisse initial en FCFA.
- Suivi en temps réel des espèces dans le tiroir et des réceptions Mobile Money (Wave, OM, MTN).
- Arrêté de caisse avec saisie du comptage physique et **calcul automatique des écarts (excédent ou déficit en FCFA)**.
- Impression du bordereau de clôture journalière.

---

## 🛠️ Stack Technique

- **Framework** : Next.js 14 (App Router, React 18, TypeScript)
- **Style & UI** : Tailwind CSS, Lucide React (Design épuré et responsive)
- **Base de données** : SQLite local (par défaut, 0 configuration) & PostgreSQL / Neon.tech (compatible)
- **ORM** : Prisma 5
- **Sécurité** : Hachage de mot de passe `bcryptjs`, sessions signées HMAC SHA-256

---

## 🗄️ Configuration de la Base de Données (.env)

Par défaut, l'application fonctionne avec **SQLite** (`DATABASE_URL="file:./dev.db"`), ce qui vous permet de l'utiliser immédiatement sans installer de serveur PostgreSQL externe.

Pour basculer sur un PostgreSQL en ligne (ex: **Neon.tech** ou Supabase) :
1. Ouvrez `prisma/schema.prisma` et remplacez `provider = "sqlite"` par `provider = "postgresql"` (ou copiez `prisma/schema.postgresql.prisma`).
2. Dans `.env`, renseignez votre URL Neon :
   ```env
   DATABASE_URL="postgresql://user:password@ep-xxxxxx.eu-central-1.aws.neon.tech/pressing_ci?sslmode=require"
   ```
3. Exécutez :
   ```bash
   npx prisma db push
   npx tsx prisma/seed.ts
   ```

---

## 📋 Commandes Utiles

- Lancer en mode développement :
  ```bash
  npm run dev
  ```
- Réinitialiser la base de données avec les données de test ivoiriennes :
  ```bash
  npm run prisma:seed
  ```
- Ouvrir le studio visuel de base de données :
  ```bash
  npx prisma studio
  ```
