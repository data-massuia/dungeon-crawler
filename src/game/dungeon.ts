// Dungeon Generator — procedurally creates random dungeon floors
// Uses a simple room-placement algorithm:
// 1. Start with a grid of walls
// 2. Place random rectangular rooms
// 3. Connect rooms with corridors
// 4. Scatter enemies, items, and stairs

// ---- TYPES ----
// TypeScript lets us define the SHAPE of our data
// This catches bugs at build time instead of runtime

export type TileType = "wall" | "floor" | "stairs";

export type EntityType =
  | "player"
  | "skeleton"
  | "goblin"
  | "dragon"
  | "potion"
  | "treasure"
  | "sword"
  | "shield";

export interface Entity {
  type: EntityType;
  x: number;
  y: number;
  hp?: number;
  maxHp?: number;
  attack?: number;
  defense?: number;
  name: string;
  emoji: string;
}

export interface GameState {
  grid: TileType[][];
  entities: Entity[];
  player: Entity;
  floor: number;
  log: string[];
  gameOver: boolean;
  won: boolean;
}

// ---- CONSTANTS ----
const MAP_WIDTH = 40;
const MAP_HEIGHT = 24;
const MIN_ROOM_SIZE = 4;
const MAX_ROOM_SIZE = 8;
const MAX_ROOMS = 8;
const MAX_FLOOR = 5;

interface Room {
  x: number;
  y: number;
  w: number;
  h: number;
}

// ---- MONSTER DEFINITIONS ----
// Monsters get tougher on deeper floors
function getMonsters(floor: number): Omit<Entity, "x" | "y">[] {
  const base = [
    { type: "goblin" as EntityType, hp: 8 + floor * 3, maxHp: 8 + floor * 3, attack: 2 + floor, defense: 0, name: "Goblin", emoji: "👺" },
    { type: "skeleton" as EntityType, hp: 12 + floor * 4, maxHp: 12 + floor * 4, attack: 3 + floor, defense: 1, name: "Skeleton", emoji: "💀" },
  ];
  if (floor >= 3) {
    base.push({ type: "dragon" as EntityType, hp: 25 + floor * 5, maxHp: 25 + floor * 5, attack: 5 + floor, defense: 3, name: "Dragon", emoji: "🐉" });
  }
  return base;
}

// ---- DUNGEON GENERATION ----

function createEmptyGrid(): TileType[][] {
  // Start with ALL walls
  const grid: TileType[][] = [];
  for (let y = 0; y < MAP_HEIGHT; y++) {
    grid[y] = [];
    for (let x = 0; x < MAP_WIDTH; x++) {
      grid[y][x] = "wall";
    }
  }
  return grid;
}

function carveRoom(grid: TileType[][], room: Room) {
  // Turn wall tiles into floor tiles inside the room
  for (let y = room.y; y < room.y + room.h; y++) {
    for (let x = room.x; x < room.x + room.w; x++) {
      grid[y][x] = "floor";
    }
  }
}

function carveCorridor(grid: TileType[][], x1: number, y1: number, x2: number, y2: number) {
  // L-shaped corridor: go horizontal first, then vertical
  let x = x1;
  let y = y1;

  // Horizontal
  while (x !== x2) {
    if (y >= 0 && y < MAP_HEIGHT && x >= 0 && x < MAP_WIDTH) {
      grid[y][x] = "floor";
    }
    x += x2 > x1 ? 1 : -1;
  }
  // Vertical
  while (y !== y2) {
    if (y >= 0 && y < MAP_HEIGHT && x >= 0 && x < MAP_WIDTH) {
      grid[y][x] = "floor";
    }
    y += y2 > y1 ? 1 : -1;
  }
}

function roomsOverlap(a: Room, b: Room, padding: number = 1): boolean {
  return (
    a.x - padding < b.x + b.w + padding &&
    a.x + a.w + padding > b.x - padding &&
    a.y - padding < b.y + b.h + padding &&
    a.y + a.h + padding > b.y - padding
  );
}

function generateRooms(): Room[] {
  const rooms: Room[] = [];
  let attempts = 0;

  while (rooms.length < MAX_ROOMS && attempts < 200) {
    attempts++;
    const w = MIN_ROOM_SIZE + Math.floor(Math.random() * (MAX_ROOM_SIZE - MIN_ROOM_SIZE));
    const h = MIN_ROOM_SIZE + Math.floor(Math.random() * (MAX_ROOM_SIZE - MIN_ROOM_SIZE));
    const x = 1 + Math.floor(Math.random() * (MAP_WIDTH - w - 2));
    const y = 1 + Math.floor(Math.random() * (MAP_HEIGHT - h - 2));

    const newRoom: Room = { x, y, w, h };
    const overlaps = rooms.some((r) => roomsOverlap(r, newRoom));
    if (!overlaps) {
      rooms.push(newRoom);
    }
  }

  return rooms;
}

function getRandomFloorTile(grid: TileType[][], entities: Entity[]): { x: number; y: number } | null {
  // Find a random floor tile that isn't occupied
  const floorTiles: { x: number; y: number }[] = [];
  for (let y = 0; y < MAP_HEIGHT; y++) {
    for (let x = 0; x < MAP_WIDTH; x++) {
      if (grid[y][x] === "floor") {
        const occupied = entities.some((e) => e.x === x && e.y === y);
        if (!occupied) floorTiles.push({ x, y });
      }
    }
  }
  if (floorTiles.length === 0) return null;
  return floorTiles[Math.floor(Math.random() * floorTiles.length)];
}

// ---- PUBLIC: Generate a new floor ----
export function generateFloor(floor: number, player?: Entity): GameState {
  const grid = createEmptyGrid();
  const rooms = generateRooms();

  // Carve rooms
  rooms.forEach((room) => carveRoom(grid, room));

  // Connect rooms with corridors (connect each room to the next)
  for (let i = 1; i < rooms.length; i++) {
    const prev = rooms[i - 1];
    const curr = rooms[i];
    const prevCenterX = Math.floor(prev.x + prev.w / 2);
    const prevCenterY = Math.floor(prev.y + prev.h / 2);
    const currCenterX = Math.floor(curr.x + curr.w / 2);
    const currCenterY = Math.floor(curr.y + curr.h / 2);
    carveCorridor(grid, prevCenterX, prevCenterY, currCenterX, currCenterY);
  }

  const entities: Entity[] = [];

  // Place player in the first room
  const firstRoom = rooms[0];
  const playerEntity: Entity = player
    ? { ...player, x: firstRoom.x + 1, y: firstRoom.y + 1 }
    : {
        type: "player",
        x: firstRoom.x + 1,
        y: firstRoom.y + 1,
        hp: 30,
        maxHp: 30,
        attack: 5,
        defense: 2,
        name: "Hero",
        emoji: "🧙",
      };
  entities.push(playerEntity);

  // Place stairs in the LAST room (unless final floor)
  if (floor < MAX_FLOOR) {
    const lastRoom = rooms[rooms.length - 1];
    const stairsX = Math.floor(lastRoom.x + lastRoom.w / 2);
    const stairsY = Math.floor(lastRoom.y + lastRoom.h / 2);
    grid[stairsY][stairsX] = "stairs";
  }

  // Place monsters (more on deeper floors)
  const monsterCount = 3 + floor * 2;
  const monsterTypes = getMonsters(floor);
  for (let i = 0; i < monsterCount; i++) {
    const pos = getRandomFloorTile(grid, entities);
    if (!pos) break;
    const template = monsterTypes[Math.floor(Math.random() * monsterTypes.length)];
    entities.push({ ...template, x: pos.x, y: pos.y });
  }

  // Place potions
  const potionCount = 2 + Math.floor(Math.random() * 2);
  for (let i = 0; i < potionCount; i++) {
    const pos = getRandomFloorTile(grid, entities);
    if (!pos) break;
    entities.push({ type: "potion", x: pos.x, y: pos.y, name: "Health Potion", emoji: "🧪" });
  }

  // Place treasure
  const treasureCount = 1 + Math.floor(Math.random() * 2);
  for (let i = 0; i < treasureCount; i++) {
    const pos = getRandomFloorTile(grid, entities);
    if (!pos) break;
    entities.push({ type: "treasure", x: pos.x, y: pos.y, name: "Treasure", emoji: "💰" });
  }

  // Place a weapon or shield on some floors
  if (floor >= 2 && Math.random() > 0.5) {
    const pos = getRandomFloorTile(grid, entities);
    if (pos) {
      if (Math.random() > 0.5) {
        entities.push({ type: "sword", x: pos.x, y: pos.y, name: "Sword", emoji: "⚔️", attack: 2 });
      } else {
        entities.push({ type: "shield", x: pos.x, y: pos.y, name: "Shield", emoji: "🛡️", defense: 2 });
      }
    }
  }

  return {
    grid,
    entities,
    player: playerEntity,
    floor,
    log: floor === 1
      ? ["Welcome to the dungeon! Use arrow keys to move.", "Find the stairs 🪜 to go deeper..."]
      : floor >= MAX_FLOOR
        ? [`Descended to floor ${floor} — the FINAL floor!`, "Defeat all enemies to escape the dungeon!"]
        : [`Descended to floor ${floor}. It feels dangerous here...`],
    gameOver: false,
    won: false,
  };
}

// ---- PUBLIC: Process a move ----
export function processMove(
  state: GameState,
  dx: number,
  dy: number
): GameState {
  if (state.gameOver) return state;

  const newX = state.player.x + dx;
  const newY = state.player.y + dy;

  // Out of bounds?
  if (newX < 0 || newX >= MAP_WIDTH || newY < 0 || newY >= MAP_HEIGHT) {
    return state;
  }

  // Wall?
  if (state.grid[newY][newX] === "wall") {
    return state;
  }

  // Check for entity at target position
  const entityAtTarget = state.entities.find(
    (e) => e.x === newX && e.y === newY && e !== state.player
  );

  const newLog = [...state.log];
  let newEntities = [...state.entities];
  let newPlayer = { ...state.player };
  let gameOver = false;
  let won = false;

  if (entityAtTarget) {
    if (entityAtTarget.type === "goblin" || entityAtTarget.type === "skeleton" || entityAtTarget.type === "dragon") {
      // ---- COMBAT ----
      const enemy = { ...entityAtTarget };

      // Player attacks
      const playerDamage = Math.max(1, (newPlayer.attack || 5) - (enemy.defense || 0) + Math.floor(Math.random() * 3));
      enemy.hp = (enemy.hp || 0) - playerDamage;
      newLog.push(`You hit ${enemy.name} for ${playerDamage} damage!`);

      if (enemy.hp! <= 0) {
        // Enemy dies — remove from entities
        newLog.push(`${enemy.name} defeated!`);
        newEntities = newEntities.filter((e) => e !== entityAtTarget);

        // Move player to that tile
        newPlayer.x = newX;
        newPlayer.y = newY;

        // Check if all enemies dead on final floor
        const remainingMonsters = newEntities.filter(
          (e) => e.type === "goblin" || e.type === "skeleton" || e.type === "dragon"
        );
        if (state.floor >= MAX_FLOOR && remainingMonsters.length === 0) {
          won = true;
          gameOver = true;
          newLog.push("🎉 You cleared the dungeon! Victory!");
        }
      } else {
        // Enemy survives — update it in the array
        newEntities = newEntities.map((e) =>
          e === entityAtTarget ? enemy : e
        );

        // Enemy attacks back
        const enemyDamage = Math.max(1, (enemy.attack || 3) - (newPlayer.defense || 0) + Math.floor(Math.random() * 2));
        newPlayer.hp = (newPlayer.hp || 0) - enemyDamage;
        newLog.push(`${enemy.name} hits you for ${enemyDamage} damage!`);

        if (newPlayer.hp! <= 0) {
          gameOver = true;
          newLog.push("💀 You have been slain... Game over!");
        }
        // Player doesn't move (attacking is a turn)
      }
    } else if (entityAtTarget.type === "potion") {
      // ---- PICKUP POTION ----
      const heal = 10 + Math.floor(Math.random() * 5);
      newPlayer.hp = Math.min((newPlayer.maxHp || 30), (newPlayer.hp || 0) + heal);
      newPlayer.x = newX;
      newPlayer.y = newY;
      newEntities = newEntities.filter((e) => e !== entityAtTarget);
      newLog.push(`Found a health potion! Healed ${heal} HP.`);
    } else if (entityAtTarget.type === "treasure") {
      // ---- PICKUP TREASURE ----
      newPlayer.x = newX;
      newPlayer.y = newY;
      newEntities = newEntities.filter((e) => e !== entityAtTarget);
      newLog.push("Found treasure! 💰 (+50 XP)");
    } else if (entityAtTarget.type === "sword") {
      // ---- PICKUP SWORD ----
      newPlayer.attack = (newPlayer.attack || 5) + (entityAtTarget.attack || 2);
      newPlayer.x = newX;
      newPlayer.y = newY;
      newEntities = newEntities.filter((e) => e !== entityAtTarget);
      newLog.push(`Found a ${entityAtTarget.name}! Attack increased!`);
    } else if (entityAtTarget.type === "shield") {
      // ---- PICKUP SHIELD ----
      newPlayer.defense = (newPlayer.defense || 2) + (entityAtTarget.defense || 2);
      newPlayer.x = newX;
      newPlayer.y = newY;
      newEntities = newEntities.filter((e) => e !== entityAtTarget);
      newLog.push(`Found a ${entityAtTarget.name}! Defense increased!`);
    }
  } else {
    // Empty floor or stairs — just move
    newPlayer.x = newX;
    newPlayer.y = newY;

    // Stairs?
    if (state.grid[newY][newX] === "stairs") {
      // Generate next floor, keeping player stats
      return generateFloor(state.floor + 1, newPlayer);
    }
  }

  // Update player reference in entities array
  newEntities = newEntities.map((e) =>
    e.type === "player" ? newPlayer : e
  );

  // Keep only the last 6 log messages
  while (newLog.length > 6) newLog.shift();

  return {
    ...state,
    entities: newEntities,
    player: newPlayer,
    log: newLog,
    gameOver,
    won,
  };
}

export { MAP_WIDTH, MAP_HEIGHT, MAX_FLOOR };
