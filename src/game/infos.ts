import type { GameState, RankName } from "./game-state";

/** Une valeur du jeu à afficher. `read` renvoie undefined quand le jeu ne la donne pas en ce moment. */
export type Info = { id: string; label: string; group: string; read: (game: GameState, material?: string) => string | undefined };

export const MATERIAL_INFO = "Info.Material";

const number = (value: number | undefined, digits = 0, unit = ""): string | undefined =>
	value === undefined ? undefined : `${value.toFixed(digits)}${unit}`;

/** Ratio de 0 à 1 en pourcentage. */
const percent = (value: number | undefined): string | undefined => number(value === undefined ? undefined : value * 100, 0, " %");

const ratio = (value: number | undefined, total: number | undefined): number | undefined =>
	value === undefined || !total ? undefined : value / total;

/** Grand nombre raccourci : 152.3 M. */
function short(value: number | undefined): string | undefined {
	if (value === undefined) return undefined;
	const [size, unit] = value >= 1e9 ? [1e9, " B"] : value >= 1e6 ? [1e6, " M"] : value >= 1e4 ? [1e3, " K"] : [1, ""];
	return `${(value / size).toFixed(size === 1 ? 0 : 1)}${unit}`;
}

function star(type: string | undefined): string | undefined {
	if (!type) return undefined;
	// Seules les étoiles K, G, B, F, O, A et M permettent de faire le plein. « A_BlueWhiteSuperGiant » aussi, « DA » non.
	return `${type.split("_")[0]}\n${/^[KGBFOAM](_|$)/.test(type) ? "scoopable" : "no fuel"}`;
}

function distanceToEnd({ system, finalStep }: GameState): number | undefined {
	if (!system.position || !finalStep?.StarPos) return undefined;
	return Math.hypot(...system.position.map((value, axis) => value - finalStep.StarPos[axis]));
}

function altitude(metres: number | undefined): string | undefined {
	if (metres === undefined) return undefined;
	return metres < 1000 ? `${Math.round(metres)} m` : `${(metres / 1000).toFixed(metres < 100_000 ? 1 : 0)} km`;
}

function coordinates({ status }: GameState): string | undefined {
	if (status?.Latitude === undefined || status.Longitude === undefined) return undefined;
	return `${status.Latitude.toFixed(2)}\n${status.Longitude.toFixed(2)}`;
}

function destination({ status }: GameState): string | undefined {
	const name = status?.Destination?.Name_Localised || status?.Destination?.Name;
	return name && !name.startsWith("$") ? name : undefined;
}

function session({ startedAt }: GameState): string | undefined {
	if (startedAt === undefined) return undefined;
	const minutes = Math.max(0, Math.floor((Date.now() - startedAt) / 60_000));
	// Si le jeu s'est arrêté brutalement, il n'a pas écrit la fin de la partie.
	return minutes < 24 * 60 ? `${Math.floor(minutes / 60)} h ${String(minutes % 60).padStart(2, "0")}` : undefined;
}

function subsystem({ enemy }: GameState): string | undefined {
	const name = enemy?.Subsystem_Localised ?? enemy?.Subsystem;
	return name && [name, number(enemy?.SubsystemHealth, 0, " %")].filter(Boolean).join("\n");
}

const ELITE = ["Elite", "Elite I", "Elite II", "Elite III", "Elite IV", "Elite V"];
const RANKS: Record<RankName, { label: string; names: string[] }> = {
	Combat: { label: "Combat", names: ["Harmless", "Mostly Harmless", "Novice", "Competent", "Expert", "Master", "Dangerous", "Deadly", ...ELITE] },
	Trade: { label: "Trade", names: ["Penniless", "Mostly Penniless", "Peddler", "Dealer", "Merchant", "Broker", "Entrepreneur", "Tycoon", ...ELITE] },
	Explore: { label: "Exploration", names: ["Aimless", "Mostly Aimless", "Scout", "Surveyor", "Trailblazer", "Pathfinder", "Ranger", "Pioneer", ...ELITE] },
	Exobiologist: { label: "Exobiology", names: ["Directionless", "Mostly Directionless", "Compiler", "Collector", "Cataloguer", "Taxonomist", "Ecologist", "Geneticist", ...ELITE] },
	Soldier: { label: "Mercenary", names: ["Defenceless", "Mostly Defenceless", "Rookie", "Soldier", "Gunslinger", "Warrior", "Gladiator", "Deadeye", ...ELITE] },
	CQC: { label: "CQC", names: ["Helpless", "Mostly Helpless", "Amateur", "Semi Professional", "Professional", "Champion", "Hero", "Legend", ...ELITE] },
	Federation: { label: "Federation", names: ["None", "Recruit", "Cadet", "Midshipman", "Petty Officer", "Chief Petty Officer", "Warrant Officer", "Ensign", "Lieutenant", "Lieutenant Commander", "Post Commander", "Post Captain", "Rear Admiral", "Vice Admiral", "Admiral"] },
	Empire: { label: "Empire", names: ["None", "Outsider", "Serf", "Master", "Squire", "Knight", "Lord", "Baron", "Viscount", "Count", "Earl", "Marquis", "Duke", "Prince", "King"] }
};

function rank({ ranks, progress }: GameState, name: RankName): string | undefined {
	const level = ranks[name];
	if (level === undefined) return undefined;
	return [RANKS[name].names[level] ?? String(level), number(progress[name], 0, " %")].filter(Boolean).join("\n");
}

type Row = [id: string, label: string, read: Info["read"]];
const group = (name: string, rows: Row[]): Info[] => rows.map(([id, label, read]) => ({ id: `Info.${id}`, label, group: name, read }));

export const INFOS: Info[] = [
	...group("Fuel and cargo", [
		["FuelPercent", "Fuel %", ({ fuel, ship }) => percent(ratio(fuel?.FuelMain, ship.fuelCapacity))],
		["FuelQuantity", "Fuel quantity", ({ fuel, ship }) => fuel && `${fuel.FuelMain.toFixed(1)}${ship.fuelCapacity ? ` / ${ship.fuelCapacity}` : ""} t`],
		["FuelReserve", "Reserve tank", ({ fuel }) => number(fuel?.FuelReservoir, 2, " t")],
		["CargoFree", "Cargo free", ({ cargo, ship }) => (cargo === undefined || ship.cargoCapacity === undefined ? undefined : `${ship.cargoCapacity - cargo} t`)],
		["CargoUsed", "Cargo used", ({ cargo, ship }) => (cargo === undefined ? undefined : `${cargo}${ship.cargoCapacity === undefined ? "" : ` / ${ship.cargoCapacity}`} t`)],
		["Limpets", "Limpets", ({ limpets }) => number(limpets)]
	]),
	...group("Travel", [
		["System", "Current system", ({ system }) => system.name],
		["NextSystem", "Next system", ({ target }) => target.name],
		["NextStar", "Next star", ({ target }) => star(target.star)],
		["Jumps", "Jumps remaining", ({ target }) => number(target.jumps)],
		["FinalSystem", "Final system", ({ finalStep }) => finalStep?.StarSystem],
		["FinalDistance", "Distance to final system", (game) => number(distanceToEnd(game), 0, " ly")],
		["Destination", "Destination", destination],
		["Station", "Station", ({ station }) => station.name],
		["StationType", "Station type", ({ station }) => station.type],
		["StationDistance", "Station distance", ({ station }) => number(station.distance, 0, " ls")],
		["Pad", "Landing pad", ({ pad }) => number(pad)],
		["JumpDistance", "Last jump distance", ({ jump }) => number(jump.distance, 1, " ly")],
		["JumpFuel", "Last jump fuel", ({ jump }) => number(jump.fuel, 2, " t")],
		["JumpRange", "Max jump range", ({ ship }) => number(ship.jumpRange, 1, " ly")]
	]),
	...group("System", [
		["Security", "System security", ({ system }) => system.security],
		["Allegiance", "System allegiance", ({ system }) => system.allegiance],
		["Government", "System government", ({ system }) => system.government],
		["Economy", "System economy", ({ system }) => system.economy],
		["Population", "System population", ({ system }) => short(system.population)],
		["Faction", "System faction", ({ system }) => system.faction],
		["Power", "Powerplay system", ({ system }) => system.power]
	]),
	...group("Near a planet", [
		["Body", "Body", ({ status }) => status?.BodyName],
		["Altitude", "Altitude", ({ status }) => altitude(status?.Altitude)],
		["Heading", "Heading", ({ status }) => number(status?.Heading, 0, "°")],
		["Coordinates", "Coordinates", coordinates]
	]),
	...group("Exploration", [
		["Bodies", "Bodies in system", ({ scan }) => number(scan.bodies)],
		["FssProgress", "FSS progress", ({ scan }) => percent(scan.progress)],
		["Signals", "Signals in system", ({ scan }) => number(scan.signals)],
		["Biological", "Biological signals", ({ scan }) => number(scan.biological)],
		["Geological", "Geological signals", ({ scan }) => number(scan.geological)]
	]),
	...group("Ship", [
		["Pips", "Power pips", ({ status }) => status?.Pips?.map((half) => half / 2).join(" / ")],
		["FireGroup", "Fire group", ({ status }) => (status?.FireGroup === undefined ? undefined : String.fromCharCode(65 + status.FireGroup))],
		["Hull", "Hull", ({ ship }) => percent(ship.hull)],
		["ShipName", "Ship name", ({ ship }) => ship.name],
		["Rebuy", "Rebuy cost", ({ ship }) => short(ship.rebuy)]
	]),
	...group("Target", [
		["TargetShip", "Target ship", ({ enemy }) => enemy?.Ship_Localised ?? enemy?.Ship],
		["TargetPilot", "Target pilot", ({ enemy }) => [enemy?.PilotName_Localised ?? enemy?.PilotName, enemy?.PilotRank].filter(Boolean).join("\n") || undefined],
		["TargetShield", "Target shield", ({ enemy }) => number(enemy?.ShieldHealth, 0, " %")],
		["TargetHull", "Target hull", ({ enemy }) => number(enemy?.HullHealth, 0, " %")],
		["TargetBounty", "Target bounty", ({ enemy }) => short(enemy?.Bounty)],
		["TargetLegal", "Target legal status", ({ enemy }) => enemy?.LegalStatus],
		["TargetSubsystem", "Target subsystem", subsystem]
	]),
	...group("Commander", [
		["Legal", "Legal status", ({ status }) => status?.LegalState?.replace(/([a-z])([A-Z])/g, "$1 $2")],
		["Credits", "Credits", ({ status }) => short(status?.Balance)],
		["Missions", "Active missions", ({ missions, missionsKnown }) => (missionsKnown ? String(missions.size) : undefined)],
		["Merits", "Powerplay merits", ({ merits }) => short(merits)],
		["Material", "Material count", ({ materials }, material) => (material ? String(materials.get(material)?.count ?? 0) : undefined)],
		["GameTime", "Game time (UTC)", () => new Date().toISOString().slice(11, 16)],
		["Session", "Session time", session]
	]),
	...group("Ranks", (Object.keys(RANKS) as RankName[]).map((name): Row => [`Rank${name}`, `${RANKS[name].label} rank`, (game) => rank(game, name)])),
	...group("On foot", [
		["Oxygen", "Oxygen", ({ status }) => percent(status?.Oxygen)],
		["Health", "Health", ({ status }) => percent(status?.Health)],
		["Temperature", "Suit temperature", ({ status }) => number(status?.Temperature === undefined ? undefined : status.Temperature - 273.15, 0, " °C")],
		["Weapon", "Selected weapon", ({ status }) => [status?.SelectedWeapon_Localised, status?.SelectedWeapon].find((name) => name && !name.startsWith("$"))],
		["Gravity", "Gravity", ({ status }) => number(status?.Gravity, 2, " g")],
		["Medkits", "Medkits", (game) => number(game.backpack("healthpack"))],
		["EnergyCells", "Energy cells", (game) => number(game.backpack("energycell"))],
		["Grenades", "Grenades", (game) => number(game.backpack("amm_grenade_emp", "amm_grenade_frag", "amm_grenade_shield"))]
	])
];

const BY_ID = new Map(INFOS.map((info) => [info.id, info]));

export const findInfo = (id: string | undefined): Info | undefined => BY_ID.get(id ?? "");
