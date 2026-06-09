# Sequence — Multiplayer Web App Plan

A step-by-step roadmap for building a multiplayer web app version of the board game **Sequence**, starting from scratch and growing phase by phase.

---

## Tech Stack

- **Node.js + Express** — web server
- **Socket.IO** — real-time client↔server communication (WebSockets under the hood)
- **HTML / CSS / vanilla JavaScript** — frontend (no framework)
- **VS Code** (or any editor) — code editor
- **Git** — version control

**Why this stack for a beginner:**
- JavaScript runs on both server and client → only one language to learn
- Socket.IO hides the tricky parts of WebSockets
- No frontend framework to wrestle with early on
- Huge ecosystem of tutorials and examples

---

## Core Architectural Idea

> **The server is the source of truth.**

Clients send a request ("I want to do X") → server validates, mutates game state, and broadcasts the new state to all relevant players. This pattern shows up in every phase.

Never trust the client. Never let a client decide game outcomes — only the server does.

---

## Roadmap Overview

| Phase | What you build | What you learn |
|---|---|---|
| **0. Setup** | Install Node, init project, folder structure, first git commit | npm, project layout, basics of version control |
| **1. Chat Room** ⬅️ *start here* | Real-time messages + "who's online" list | WebSockets, Socket.IO client↔server events |
| **2. Lobby** | Username, create/join a room (with a room code), host starts game | Multiple rooms, player tracking, host privileges |
| **3. The Board** | Render the 10×10 grid, free corners, card layout | CSS Grid, visualizing game state |
| **4. Card Dealing** | Server holds 2 decks (minus jacks = 96 cards), deals to players, shows your hand | Server-authoritative state, hidden information |
| **5. Coin Placement (no Jacks)** | Play a card → place a chip → draw a card; turn rotation | Turn enforcement, move validation |
| **6. Sequence Detection** | Detect 5-in-a-row after each move, declare winner | Win-condition logic |
| **7. Jacks** | Two-eyed jack = wild placement, one-eyed jack = remove opponent chip | Special-card rules |
| **8. Polish** | Reconnect on disconnect, animations, mobile-friendly layout, sound effects | Production-readiness, UX |

---

## Phase 0 — Setup

- Install Node.js (LTS version) from nodejs.org
- Create a project folder: `mkdir sequence-game && cd sequence-game`
- Initialize npm: `npm init -y`
- Install dependencies: `npm install express socket.io`
- Create the folder structure:

```
sequence-game/
├── server.js
├── package.json
├── package-lock.json
├── .gitignore
└── public/
    ├── index.html
    ├── style.css
    └── client.js
```

- Initialize git: `git init`
- Add `.gitignore` (at minimum: `node_modules/`)
- First commit: `git add . && git commit -m "Initial project setup"`

---

## Phase 1 — Multiplayer Chat Room

**Goal:** Prove that real-time bidirectional communication works between clients and server. This becomes the template you copy/extend for every later phase.

**Files to create:**

- `server.js` — Express app + Socket.IO server
  - Serves the static `public/` folder
  - Listens for `connection`, `disconnect`, and `chat message` events
  - Maintains a set of connected users
  - Broadcasts new messages and updated user lists
- `public/index.html` — single page with:
  - A `<ul>` for the messages list
  - A `<ul>` for the online users list
  - A `<form>` with a name input + message input + send button
- `public/style.css` — basic styling (a centered card layout works great)
- `public/client.js` — client-side logic:
  - Connect to Socket.IO
  - Emit `chat message` when form is submitted
  - Listen for `chat message` and `user list` events and update the DOM

**Core events (the vocabulary you'll reuse later):**
- `connection` — server-side, fires when a new client connects
- `disconnect` — server-side, fires when a client drops
- `user list` — server → client, current online users
- `chat message` — bidirectional, the chat text

**How to run / test:**
- Start the server: `node server.js`
- Open `http://localhost:3000` in two browser windows (or two different browsers)
- Type messages in one — they should appear in the other
- Close one window — the other should update the user list

**What you've built when this phase is done:**
A working real-time multiplayer foundation. Every later phase plugs new event types into this same skeleton.

---

## Phase 2 — Lobby & Start Screen

- A `<form>` on page load asks for a username
- Two buttons: **Create Room** (generates a 4-letter room code) and **Join Room** (asks for a code)
- Server tracks rooms (a `Map` of roomCode → roomState)
- Lobby view shows players in the current room with a "Waiting for host…" message
- Host gets a **Start Game** button; only visible when 2+ players have joined
- On start, all clients in the room navigate to the game view

**New events:**
- `create room`, `join room`, `room state`, `start game`

---

## Phase 3 — The Board

- Render the Sequence board as a 10×10 CSS Grid
- The four corners are free spaces (visualized distinctly, e.g. with a star or different color)
- The other 96 spaces show the card at that position
- Use the standard Sequence card layout (2 each of every card, in the official pattern)
- A side panel shows player info (username, color, card count, sequences made)
- Static for now — no interaction

**Tip:** Store the board layout as a constant array in a shared file (e.g. `shared/board.js`) that both server and client can `require` / include.

---

## Phase 4 — Card Distribution

- Server holds a deck of **96 cards** (2 standard 52-card decks, minus the 8 Jacks — 4 jacks per deck)
- Shuffle on game start
- Deal cards based on player count:
  - 2 players → 7 cards each
  - 3 players → 6 cards each
  - 4 players → 6 cards each
  - 6 players → 5 cards each
  - 8 players → 4 cards each
  - 9 players → 4 cards each
  - 10 players → 3 cards each
  - 12 players → 3 cards each
- Each player sees only their own hand (server sends private events, or includes hand data only in that player's game-state payload)
- Empty spaces on the board are filled with the remaining deck (or you can just shuffle and lay them out at game start — they don't change)

**New events:**
- `game state` — server → each client with their hand + public board state
- Server reshuffles discards back into the deck when it runs out

---

## Phase 5 — Coin Placement (No Jacks)

- Turn rotation: server keeps a `currentPlayerIndex`, advances after each valid move
- On your turn, you may:
  1. Play one card from your hand
  2. Place a chip of your color on the matching board space
  3. Draw one card from the deck
- Special space rules (no-jacks version):
  - **Empty space** → place your chip
  - **Has your own chip** → invalid move (you can only have one of your own chips per space, and only your second chip completes a sequence)
  - **Has an opponent's chip (2-3 player free-for-all only)** → can you remove it? → for the no-jack version, **no**, this rule comes in Phase 7
  - **Free corner** → place your chip (no card needed for corners in some rules — confirm in the official PDF)
- After each move, server validates, updates state, broadcasts new game state

**New events:**
- `play card` (client → server)
- `game state` (server → all clients in room)

---

## Phase 6 — Sequence Detection

- After each move, server checks for any 5-in-a-row of one color
- Uses the 5-chip sequence rule: a sequence is 5 connected spaces in a row (horizontal, vertical, or diagonal)
- Highlight completed sequences on the board (a glowing border of that color)
- A player/team needs **2 sequences** to win (or 1 in the 2-3 player free-for-all variant — confirm in rules)
- Server announces a winner and locks further moves

**New events:**
- `sequence completed` (server → all, includes which player and the sequence coords)
- `game over` (server → all, with winner info)

---

## Phase 7 — Jacks

- **Two-eyed Jacks (♦ J, ♣ J)** — wild card
  - Can be played to place a chip on ANY empty space (including free corners if rules allow)
  - Add a UI mode where you click a space to choose where to place
- **One-eyed Jacks (♥ J, ♠ J)** — anti-wild
  - Can be played to REMOVE one opponent's chip from the board
  - The removed chip is gone for the rest of the game
  - Cannot remove a chip that is part of a completed sequence
  - Add a UI mode where you click an opponent's chip to remove it

**New events:**
- (Reuses `play card` — the card's identity just changes the UI/server behavior)

---

## Phase 8 — Polish

- Reconnection: if a player disconnects, allow them to rejoin the same room within a grace period
- Animations: card plays, chip placements, sequence completion
- Sound effects (toggleable)
- Mobile-friendly layout (the board needs to remain readable on small screens — pinch-to-zoom is a good first step)
- Persistent usernames (localStorage)
- Player avatars / colors
- Spectator mode for full rooms

---

## Testing Strategy

- **Phase 1:** Open two browser windows, verify messages sync
- **Phase 2:** Create a room in one window, join from another using the code
- **Phase 3–4:** Open as different players, verify each sees the same board but their own hand
- **Phase 5+:** Play through a full game in 2+ browser windows, verify turn order and state sync

Tip: Chrome DevTools' Network tab → WS filter lets you watch Socket.IO frames in real time. Super useful for debugging.

---

## Helpful References

- Socket.IO docs: https://socket.io/docs/v4/
- Express docs: https://expressjs.com/
- Sequence official rules (PDF): https://images-na.ssl-images-amazon.com/images/I/81c4gCJTojL.pdf
- MDN (HTML/CSS/JS reference): https://developer.mozilla.org/

---

## When You're Ready to Start

Reply with **"let's start phase 1"** and I'll walk you through it line by line — explaining what each piece does so you actually learn, not just copy-paste. We'll go slow enough that the concepts stick.
