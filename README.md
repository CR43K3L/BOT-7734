# Bot Discord communaute

Base de bot Discord en Node.js avec `discord.js`.

## Fonctions incluses

- Message de bienvenue quand un membre rejoint le serveur.
- Attribution automatique d'un role membre si `MEMBER_ROLE_ID` est configure.
- Commandes slash:
  - `/ping`
  - `/server`
  - `/say`
  - `/kick`
  - `/ban`
  - `/clear`
  - `/ticket`
  - `/close`
  - `/poll`
  - `/pollclose`
- Sondages avec boutons:
  - jusqu'a 5 choix
  - 1 vote par membre
  - changement de vote possible
  - resultats mis a jour directement dans l'embed
  - fermeture manuelle avec `/pollclose`
- Logs simples dans un salon si `LOG_CHANNEL_ID` est configure.
- Logs complets et propres:
  - arrivees et departs
  - kicks, bans et debans
  - messages supprimes et modifies
  - roles ajoutes ou retires
  - pseudos serveur modifies
  - timeouts ajoutes ou retires
  - salons et roles crees/modifies/supprimes
  - entrees, sorties et deplacements vocaux
  - tickets ouverts/fermes
  - commandes slash utilisees

## Installation

1. Installe les dependances:

```bash
npm.cmd install
```

2. Copie `.env.example` en `.env`, puis remplis les valeurs:

```env
DISCORD_TOKEN=...
CLIENT_ID=...
GUILD_ID=...
WELCOME_CHANNEL_ID=...
LOG_CHANNEL_ID=...
TICKET_CATEGORY_ID=...
MEMBER_ROLE_ID=...
MODO_ROLE_ID=...
```

3. Enregistre les commandes slash sur ton serveur:

```bash
npm.cmd run deploy
```

4. Lance le bot:

```bash
npm.cmd start
```

## Permissions a activer

Dans le portail Discord Developer:

- Bot token: cree un bot et copie son token dans `.env`.
- Privileged Gateway Intents:
  - Server Members Intent
  - Message Content Intent

Invite le bot avec les scopes:

- `bot`
- `applications.commands`

Permissions conseillees:

- Manage Roles
- Kick Members
- Ban Members
- Manage Messages
- Manage Channels
- View Audit Log
- Send Messages
- Read Message History

Important: le role du bot doit etre au-dessus des roles qu'il doit donner, kick ou bannir.
