# IlmQuest - Quiz Islamique Mobile

Application mobile React Native (Expo) de quiz islamique multijoueur en français.

## Fonctionnalités

- **250+ questions** couvrant le Coran, les prophètes, les compagnons, la jurisprudence islamique
- **Multijoueur en temps réel** — jusqu'à 4 joueurs via Socket.IO
- **25 niveaux** × 5 questions chacun (facile → moyen → difficile)
- **Interface rose** moderne et fluide avec animations
- **Podium** et classement en fin de partie

## Démarrage rapide

### 1. Application mobile

```bash
cd IlmQuestMobile
npm install
npx expo start
```

Scanner le QR code avec **Expo Go** (iOS/Android) ou lancer dans un simulateur.

### 2. Serveur Socket.IO

```bash
cd server
npm install
npm run dev
```

Le serveur tourne par défaut sur le port 8080.

### 3. Configuration réseau

Dans `src/lib/socket.ts`, modifier `SERVER_URL` pour pointer vers l'adresse IP de votre machine :

```ts
const SERVER_URL = __DEV__
  ? "http://VOTRE_IP:8080"
  : "https://votre-serveur.com";
```

## Structure du projet

```
IlmQuestMobile/
├── App.tsx                     # Point d'entrée
├── src/
│   ├── navigation/             # React Navigation
│   ├── screens/                # HomeScreen, RoomScreen
│   ├── components/             # QuestionCard, RoomLobby, WelcomeOverlay
│   ├── data/questions.ts       # 250+ questions
│   └── lib/                    # theme, socket, roomStore types
├── server/
│   └── src/                    # Serveur Express + Socket.IO
└── assets/                     # Icônes et splash
```

## Déploiement

### Application (EAS Build)

```bash
npm install -g eas-cli
eas build --platform all
eas submit
```

### Serveur (Render / Railway / Fly.io)

Le serveur dans `server/` peut être déployé sur n'importe quel hébergeur Node.js.
Configurer la variable `PORT` si nécessaire.

## Technologies

- React Native + Expo SDK 54
- React Navigation
- Socket.IO (client + serveur)
- TypeScript
- Express
