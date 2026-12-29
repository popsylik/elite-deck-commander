import { EventEmitter } from "node:events";
import path from "node:path";

import type { JournalEntry, JournalWatcher } from "./journal";
import { gameDataFolder, JsonFile } from "./json-file";
import { bit, Flag } from "./states";
import type { Status, StatusWatcher } from "./status";

type Item = { Name: string; Name_Localised?: string; Count: number };
type Position = [number, number, number];
type RouteStep = { StarSystem: string; StarPos: Position };

export type RankName = "Combat" | "Trade" | "Explore" | "CQC" | "Soldier" | "Exobiologist" | "Federation" | "Empire";

/** Nom affiché par le jeu, dans sa langue. Un nom interne sans traduction est écarté. */
const text = (entry: Record<string, unknown>, field: string): string | undefined => {
	const value = (entry[`${field}_Localised`] ?? entry[field]) as string | undefined;
	return value && !value.startsWith("$") ? value : undefined;
};

/** Ce que le plugin sait de la partie, rassemblé depuis tous les fichiers du jeu. */
export class GameState extends EventEmitter<{ change: [] }> {
	/** Vaisseau, gardé pendant une sortie à pied ou en VRS. */
	ship: { name?: string; fuelCapacity?: number; cargoCapacity?: number; jumpRange?: number; rebuy?: number; hull?: number } = {};
	fuel: Status["Fuel"];
	cargo: number | undefined;

	system: { name?: string; position?: Position; security?: string; allegiance?: string; government?: string; economy?: string; population?: number; faction?: string; power?: string } = {};
	target: { name?: string; star?: string; jumps?: number } = {};
	station: { name?: string; type?: string; distance?: number } = {};
	pad: number | undefined;
	jump: { distance?: number; fuel?: number } = {};
	scan: { bodies?: number; signals?: number; progress?: number; biological?: number; geological?: number } = {};
	/** Vaisseau ciblé, tel que le jeu l'écrit. */
	enemy: JournalEntry | undefined;

	missions = new Set<number>();
	missionsKnown = false;
	merits: number | undefined;
	ranks: Partial<Record<RankName, number>> = {};
	progress: Partial<Record<RankName, number>> = {};
	materials = new Map<string, { label: string; count: number }>();
	/** Heure de lancement du jeu, ou undefined quand il est fermé. */
	startedAt: number | undefined;

	private readonly cargoFile: JsonFile<{ Vessel?: string; Inventory?: Item[] }>;
	private readonly backpackFile: JsonFile<{ Consumables?: Item[] }>;
	private readonly routeFile: JsonFile<{ Route?: RouteStep[] }>;
	private limpetCount: number | undefined;

	constructor(
		private readonly statusFile: StatusWatcher,
		journal: JournalWatcher,
		folder = gameDataFolder()
	) {
		super();
		this.cargoFile = new JsonFile(path.join(folder, "Cargo.json"));
		this.backpackFile = new JsonFile(path.join(folder, "Backpack.json"));
		this.routeFile = new JsonFile(path.join(folder, "NavRoute.json"));

		statusFile.on("change", () => {
			const status = this.status!;
			if (bit(status.Flags, Flag.InMainShip)) {
				this.fuel = status.Fuel ?? this.fuel;
				this.cargo = status.Cargo ?? this.cargo;
			}
			this.emit("change");
		});
		this.cargoFile.on("change", () => {
			const { Vessel, Inventory } = this.cargoFile.current!;
			// En VRS, ce fichier décrit la soute du VRS.
			if (Vessel === "Ship") this.limpetCount = countOf(Inventory, "drones");
			this.emit("change");
		});
		this.backpackFile.on("change", () => this.emit("change"));
		this.routeFile.on("change", () => this.emit("change"));
		journal.on("entry", (entry) => this.apply(entry));
		journal.on("change", () => this.emit("change"));
	}

	start(): void {
		this.cargoFile.start();
		this.backpackFile.start();
		this.routeFile.start();
	}

	get status(): Status | undefined {
		return this.statusFile.current;
	}

	get limpets(): number | undefined {
		return this.limpetCount;
	}

	get finalStep(): RouteStep | undefined {
		return this.routeFile.current?.Route?.at(-1);
	}

	/** Nombre d'objets d'un type dans le sac à dos. */
	backpack(...names: string[]): number | undefined {
		const items = this.backpackFile.current?.Consumables;
		return items && names.reduce((total, name) => total + countOf(items, name), 0);
	}

	private apply(entry: JournalEntry): void {
		switch (entry.event) {
			case "Fileheader":
				if (entry.part === 1) this.startedAt = Date.parse(entry.timestamp);
				break;
			case "Shutdown":
				this.startedAt = undefined;
				break;

			case "Loadout":
				this.ship = {
					name: [entry.ShipName, entry.ShipIdent, entry.Ship].map((name?: string) => name?.trim()).find(Boolean),
					fuelCapacity: entry.FuelCapacity?.Main,
					cargoCapacity: entry.CargoCapacity,
					jumpRange: entry.MaxJumpRange,
					rebuy: entry.Rebuy,
					hull: entry.HullHealth
				};
				break;
			case "HullDamage":
				if (entry.PlayerPilot && !entry.Fighter) this.ship.hull = entry.Health;
				break;
			case "RepairAll":
				this.ship.hull = 1;
				break;
			case "Repair":
				if ([entry.Item, ...(entry.Items ?? [])].some((item) => /^(all|hull)$/i.test(item ?? ""))) this.ship.hull = 1;
				break;

			case "Location":
			case "FSDJump":
			case "CarrierJump":
				this.arrive(entry);
				break;
			case "FSDTarget":
				this.target = { name: entry.Name, star: entry.StarClass, jumps: entry.RemainingJumpsInRoute };
				break;
			case "NavRouteClear":
				this.target = {};
				break;
			case "Docked":
				this.dock(entry);
				break;
			case "Undocked":
				this.station = {};
				this.pad = undefined;
				break;
			case "DockingGranted":
				this.pad = entry.LandingPad;
				break;
			case "DockingCancelled":
			case "DockingTimeout":
			case "SupercruiseEntry":
				this.pad = undefined;
				break;

			case "FSSDiscoveryScan":
				this.scan = { ...this.scan, bodies: entry.BodyCount, signals: entry.NonBodyCount, progress: entry.Progress };
				break;
			case "FSSAllBodiesFound":
				this.scan.progress = 1;
				break;
			case "FSSBodySignals":
			case "SAASignalsFound":
				this.scan.biological = signalsOf(entry, "Biological");
				this.scan.geological = signalsOf(entry, "Geological");
				break;

			case "ShipTargeted":
				this.enemy = entry.TargetLocked ? entry : undefined;
				break;

			case "Missions":
				this.missions = new Set((entry.Active ?? []).map(({ MissionID }: { MissionID: number }) => MissionID));
				this.missionsKnown = true;
				break;
			case "MissionAccepted":
				this.missions.add(entry.MissionID);
				break;
			case "MissionCompleted":
				for (const { Name, Category, Count, ...names } of entry.MaterialsReward ?? []) if (Category) this.addMaterial(Name, Count, names.Name_Localised);
				this.missions.delete(entry.MissionID);
				break;
			case "MissionFailed":
			case "MissionAbandoned":
				this.missions.delete(entry.MissionID);
				break;

			case "Powerplay":
				this.merits = entry.Merits;
				break;
			case "PowerplayMerits":
				this.merits = entry.TotalMerits;
				break;
			case "PowerplayLeave":
				this.merits = undefined;
				break;
			case "Rank":
				this.ranks = entry as Partial<Record<RankName, number>>;
				break;
			case "Progress":
				this.progress = entry as Partial<Record<RankName, number>>;
				break;
			case "Promotion":
				for (const rank of Object.keys(this.ranks) as RankName[]) {
					if (typeof entry[rank] !== "number") continue;
					this.ranks[rank] = entry[rank];
					this.progress[rank] = 0;
				}
				break;

			case "Materials":
				this.materials.clear();
				for (const { Name, Name_Localised, Count } of [...(entry.Raw ?? []), ...(entry.Manufactured ?? []), ...(entry.Encoded ?? [])] as Item[]) {
					this.addMaterial(Name, Count, Name_Localised);
				}
				break;
			case "MaterialCollected":
				this.addMaterial(entry.Name, entry.Count, entry.Name_Localised);
				break;
			case "MaterialDiscarded":
				this.addMaterial(entry.Name, -entry.Count);
				break;
			case "MaterialTrade":
				this.addMaterial(entry.Paid.Material, -entry.Paid.Quantity);
				this.addMaterial(entry.Received.Material, entry.Received.Quantity, entry.Received.Material_Localised);
				break;
			case "EngineerCraft":
			case "Synthesis":
			case "TechnologyBroker":
				for (const { Name, Count } of (entry.Ingredients ?? entry.Materials ?? []) as Item[]) this.addMaterial(Name, -Count);
				break;
			case "EngineerContribution":
				if (entry.Type === "Materials") this.addMaterial(entry.Material, -entry.Quantity);
				break;
			case "ScientificResearch":
				this.addMaterial(entry.Name, -entry.Count);
				break;
		}
	}

	private arrive(entry: JournalEntry): void {
		const jumped = entry.event !== "Location";
		if (jumped || this.system.name !== entry.StarSystem) this.scan = {};
		if (jumped) {
			this.enemy = undefined;
			// Le prochain système de la route a pu être annoncé avant l'arrivée.
			if (this.target.name === entry.StarSystem) this.target = {};
		}
		if (entry.event === "FSDJump") this.jump = { distance: entry.JumpDist, fuel: entry.FuelUsed };
		this.system = {
			name: entry.StarSystem,
			position: entry.StarPos,
			security: text(entry, "SystemSecurity"),
			allegiance: text(entry, "SystemAllegiance"),
			government: text(entry, "SystemGovernment"),
			economy: text(entry, "SystemEconomy"),
			population: entry.Population,
			faction: entry.SystemFaction?.Name,
			power: entry.ControllingPower
		};
		if (entry.Docked) this.dock(entry);
		else {
			this.station = {};
			this.pad = undefined;
		}
	}

	private dock(entry: JournalEntry): void {
		this.station = { name: text(entry, "StationName"), type: entry.StationType, distance: entry.DistFromStarLS };
	}

	private addMaterial(name: string, count: number, label?: string): void {
		const id = name.toLowerCase();
		const known = this.materials.get(id);
		const fallback = id[0].toUpperCase() + id.slice(1);
		this.materials.set(id, { label: known?.label ?? label ?? fallback, count: Math.max(0, (known?.count ?? 0) + count) });
	}
}

const countOf = (items: Item[] | undefined, name: string): number =>
	(items ?? []).reduce((total, item) => total + (item.Name.toLowerCase() === name ? item.Count : 0), 0);

const signalsOf = ({ Signals }: JournalEntry, type: string): number =>
	((Signals ?? []) as { Type: string; Count: number }[]).find((signal) => signal.Type === `$SAA_SignalType_${type};`)?.Count ?? 0;
