// "use client" — This tells Next.js this component runs in the BROWSER
// Without it, Next.js assumes it's a Server Component (runs at build time)
// We need "use client" because we use useState, useEffect, keyboard events
"use client";

import { useState, useEffect, useCallback } from "react";
import {
  generateFloor,
  processMove,
  MAP_WIDTH,
  MAP_HEIGHT,
  MAX_FLOOR,
} from "@/game/dungeon";
import type { GameState, Entity } from "@/game/dungeon";

// ---- TILE RENDERING ----
// Determines what emoji/character to show for each grid cell
function getTileDisplay(
  x: number,
  y: number,
  state: GameState,
  playerX: number,
  playerY: number
): { char: string; className: string } {
  // Is there an entity here?
  const entity = state.entities.find((e) => e.x === x && e.y === y);
  if (entity) {
    if (entity.type === "player") {
      return { char: entity.emoji, className: "text-base" };
    }
    // Only show entities near the player (fog of war — 6 tile radius)
    const dist = Math.abs(x - playerX) + Math.abs(y - playerY);
    if (dist <= 6) {
      return { char: entity.emoji, className: "text-base" };
    }
  }

  const tile = state.grid[y][x];
  const dist = Math.abs(x - playerX) + Math.abs(y - playerY);

  // Fog of war — only show tiles near the player
  if (dist > 7) {
    return { char: " ", className: "bg-slate-950" };
  }
  if (dist > 5) {
    // Dim far tiles
    if (tile === "wall") return { char: " ", className: "bg-slate-800" };
    if (tile === "stairs") return { char: "🪜", className: "bg-slate-800/50 text-sm" };
    return { char: "·", className: "text-slate-700 bg-slate-850" };
  }

  // Near tiles — full visibility
  if (tile === "wall") return { char: " ", className: "bg-slate-700" };
  if (tile === "stairs") return { char: "🪜", className: "bg-amber-900/30 text-sm" };
  return { char: "·", className: "text-slate-600" };
}

// ---- HEALTH BAR COMPONENT ----
function HealthBar({ hp, maxHp }: { hp: number; maxHp: number }) {
  const pct = Math.max(0, (hp / maxHp) * 100);
  const color =
    pct > 60 ? "bg-emerald-500" : pct > 30 ? "bg-yellow-500" : "bg-red-500";

  return (
    <div className="flex items-center gap-2">
      <div className="w-32 h-3 bg-slate-700 rounded-full overflow-hidden">
        <div
          className={`h-full ${color} transition-all duration-300`}
          style={{ width: `${pct}%` }}
        />
      </div>
      <span className="text-sm font-mono">
        {hp}/{maxHp}
      </span>
    </div>
  );
}

// ---- MAIN GAME COMPONENT ----
export default function Home() {
  const [game, setGame] = useState<GameState | null>(null);
  const [started, setStarted] = useState(false);

  // Start a new game
  function startGame() {
    setGame(generateFloor(1));
    setStarted(true);
  }

  // Handle keyboard input
  const handleKeyDown = useCallback(
    (e: KeyboardEvent) => {
      if (!game || game.gameOver) return;

      let dx = 0;
      let dy = 0;
      switch (e.key) {
        case "ArrowUp":
        case "w":
          dy = -1;
          break;
        case "ArrowDown":
        case "s":
          dy = 1;
          break;
        case "ArrowLeft":
        case "a":
          dx = -1;
          break;
        case "ArrowRight":
        case "d":
          dx = 1;
          break;
        default:
          return;
      }
      e.preventDefault();
      setGame((prev) => (prev ? processMove(prev, dx, dy) : prev));
    },
    [game?.gameOver]
  );

  useEffect(() => {
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [handleKeyDown]);

  // ---- TITLE SCREEN ----
  if (!started) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4">
        <div className="text-center space-y-6">
          <div className="text-6xl mb-4">🏰</div>
          <h1 className="text-4xl font-bold bg-gradient-to-r from-amber-400 to-red-400 bg-clip-text text-transparent">
            Dungeon Crawler
          </h1>
          <p className="text-slate-400 max-w-md mx-auto">
            Explore procedurally generated dungeons. Fight monsters, collect
            loot, and descend {MAX_FLOOR} floors to victory!
          </p>
          <div className="space-y-2 text-sm text-slate-500">
            <p>🧙 You &nbsp; 👺💀🐉 Enemies &nbsp; 🧪 Potion &nbsp; 💰 Treasure &nbsp; 🪜 Stairs</p>
            <p>Arrow keys or WASD to move</p>
          </div>
          <button
            onClick={startGame}
            className="px-8 py-4 bg-amber-500 text-slate-900 font-bold text-lg rounded-xl
                       hover:bg-amber-400 transition-colors cursor-pointer"
          >
            Enter the Dungeon
          </button>
        </div>
      </div>
    );
  }

  if (!game) return null;

  // Count remaining enemies
  const enemyCount = game.entities.filter(
    (e) => e.type === "goblin" || e.type === "skeleton" || e.type === "dragon"
  ).length;

  // ---- GAME SCREEN ----
  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-2 select-none">
      {/* HUD — player stats */}
      <div className="w-full max-w-2xl mb-2 flex items-center justify-between bg-slate-800/50 rounded-lg px-4 py-2 border border-slate-700">
        <div className="flex items-center gap-4">
          <span className="text-lg">🧙</span>
          <div>
            <p className="text-xs text-slate-500">HP</p>
            <HealthBar hp={game.player.hp || 0} maxHp={game.player.maxHp || 30} />
          </div>
        </div>
        <div className="flex gap-6 text-sm">
          <div className="text-center">
            <p className="text-xs text-slate-500">ATK</p>
            <p className="font-bold text-red-400">{game.player.attack}</p>
          </div>
          <div className="text-center">
            <p className="text-xs text-slate-500">DEF</p>
            <p className="font-bold text-blue-400">{game.player.defense}</p>
          </div>
          <div className="text-center">
            <p className="text-xs text-slate-500">Floor</p>
            <p className="font-bold text-amber-400">
              {game.floor}/{MAX_FLOOR}
            </p>
          </div>
          <div className="text-center">
            <p className="text-xs text-slate-500">Foes</p>
            <p className="font-bold text-rose-400">{enemyCount}</p>
          </div>
        </div>
      </div>

      {/* DUNGEON MAP */}
      <div
        className="border border-slate-700 rounded-lg overflow-hidden leading-none"
        style={{ fontSize: "0px" }}
      >
        {game.grid.map((row, y) => (
          <div key={y} className="flex">
            {row.map((_, x) => {
              const { char, className } = getTileDisplay(
                x,
                y,
                game,
                game.player.x,
                game.player.y
              );
              return (
                <div
                  key={x}
                  className={`w-4 h-4 flex items-center justify-center ${className}`}
                  style={{ fontSize: "10px", lineHeight: "16px" }}
                >
                  {char}
                </div>
              );
            })}
          </div>
        ))}
      </div>

      {/* GAME LOG */}
      <div className="w-full max-w-2xl mt-2 bg-slate-800/50 rounded-lg px-4 py-2 border border-slate-700 h-28 overflow-y-auto">
        {game.log.map((msg, i) => (
          <p
            key={i}
            className={`text-sm ${
              i === game.log.length - 1 ? "text-slate-200" : "text-slate-500"
            }`}
          >
            {msg}
          </p>
        ))}
      </div>

      {/* GAME OVER / VICTORY */}
      {game.gameOver && (
        <div className="mt-4 text-center space-y-4">
          <p
            className={`text-2xl font-bold ${
              game.won ? "text-amber-400" : "text-red-400"
            }`}
          >
            {game.won ? "🏆 Victory! You conquered the dungeon!" : "💀 Game Over"}
          </p>
          <button
            onClick={startGame}
            className="px-6 py-3 bg-amber-500 text-slate-900 font-bold rounded-xl
                       hover:bg-amber-400 transition-colors cursor-pointer"
          >
            Try Again
          </button>
        </div>
      )}

      {/* MOBILE CONTROLS */}
      <div className="mt-4 grid grid-cols-3 gap-1 w-32 md:hidden">
        <div />
        <button
          onClick={() => setGame((prev) => prev ? processMove(prev, 0, -1) : prev)}
          className="p-3 bg-slate-800 rounded text-center cursor-pointer active:bg-slate-700"
        >
          ▲
        </button>
        <div />
        <button
          onClick={() => setGame((prev) => prev ? processMove(prev, -1, 0) : prev)}
          className="p-3 bg-slate-800 rounded text-center cursor-pointer active:bg-slate-700"
        >
          ◀
        </button>
        <button
          onClick={() => setGame((prev) => prev ? processMove(prev, 0, 1) : prev)}
          className="p-3 bg-slate-800 rounded text-center cursor-pointer active:bg-slate-700"
        >
          ▼
        </button>
        <button
          onClick={() => setGame((prev) => prev ? processMove(prev, 1, 0) : prev)}
          className="p-3 bg-slate-800 rounded text-center cursor-pointer active:bg-slate-700"
        >
          ▶
        </button>
      </div>
    </div>
  );
}
