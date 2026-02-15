# Dungeon Crawler

A roguelike dungeon crawler with procedurally generated floors, turn-based combat, fog of war, and permadeath. Built with Next.js and TypeScript.

![Screenshot placeholder](screenshot.png)

## Live Demo

https://data-massuia.github.io/dungeon-crawler/

## How to Play

1. Click **Enter the Dungeon** to begin
2. Use **arrow keys** or **WASD** to move your wizard 🧙
3. Walk into enemies to attack them — they fight back!
4. Pick up potions 🧪 (heal), treasure 💰, weapons ⚔️, and shields 🛡️
5. Find the stairs 🪜 to descend to the next floor
6. Survive all 5 floors and defeat every enemy on the final floor to win!

## Features

- Procedurally generated dungeons — every run is different
- Fog of war — only see tiles near your character
- Turn-based combat with ATK/DEF stats
- Enemies scale in difficulty per floor (Goblins → Skeletons → Dragons)
- Collectible weapons and shields that boost your stats
- Health potions and treasure scattered throughout
- Mobile touch controls
- Permadeath — die and start over!

## Tech Stack

- **Framework:** Next.js 16 (App Router)
- **Language:** TypeScript
- **Styling:** Tailwind CSS v4
- **Deployment:** GitHub Pages (static export)

## What I Learned

- **Next.js App Router** — file-based routing with the `app/` directory
- **Client vs Server Components** — `"use client"` for browser-side interactivity
- **TypeScript** — type annotations, interfaces, and type safety
- **Static export** — `output: "export"` to build plain HTML for GitHub Pages
- **`@/` import alias** — clean absolute imports instead of relative paths
- **Procedural generation** — random room placement, corridor connections, entity scattering
- **Fog of war** — Manhattan distance-based visibility system

## Project Structure

```
dungeon-crawler/
├── src/
│   ├── app/
│   │   ├── layout.tsx     # Server Component — page shell + metadata
│   │   ├── page.tsx       # Client Component — game UI, keyboard input
│   │   └── globals.css    # Tailwind import
│   └── game/
│       └── dungeon.ts     # Dungeon generation + game logic (TypeScript)
├── next.config.ts         # Static export + base path config
└── package.json
```

---

Project 10 of 12 in my game dev learning journey.
