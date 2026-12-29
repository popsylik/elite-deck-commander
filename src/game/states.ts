import type { Status } from "./status";

/** Bits de Status.Flags. */
export const Flag = {
	LandingGear: 2,
	ShieldsUp: 3,
	Supercruise: 4,
	FlightAssistOff: 5,
	Hardpoints: 6,
	Lights: 8,
	CargoScoop: 9,
	SilentRunning: 10,
	SrvHandbrake: 12,
	SrvTurret: 13,
	SrvDriveAssist: 15,
	MassLocked: 16,
	FsdCharging: 17,
	LowFuel: 19,
	Overheating: 20,
	BeingInterdicted: 23,
	InMainShip: 24,
	InFighter: 25,
	InSrv: 26,
	AnalysisMode: 27,
	NightVision: 28,
	FsdJump: 30
} as const;

/** Bits de Status.Flags2. */
const HYPERDRIVE_CHARGING = 19;

/** Valeurs de Status.GuiFocus. */
const Gui = { Internal: 1, External: 2, Comms: 3, Role: 4, GalaxyMap: 6, SystemMap: 7, Orrery: 8, Fss: 9, Codex: 11 } as const;

export const bit = (value: number | undefined, index: number): boolean => (((value ?? 0) >>> index) & 1) === 1;

type Check = (status: Status) => boolean;
const flag = (index: number): Check => (status) => bit(status.Flags, index);
const gui = (...screens: number[]): Check => (status) => screens.includes(status.GuiFocus ?? 0);

export const inShip: Check = (status) => bit(status.Flags, Flag.InMainShip) || bit(status.Flags, Flag.InFighter);
export const inSrv: Check = flag(Flag.InSrv);

const PANELS = {
	GalaxyMapOpen: gui(Gui.GalaxyMap),
	SystemMapOpen: gui(Gui.SystemMap, Gui.Orrery),
	FocusLeftPanel: gui(Gui.External),
	FocusRightPanel: gui(Gui.Internal),
	FocusCommsPanel: gui(Gui.Comms),
	FocusRadarPanel: gui(Gui.Role),
	OpenCodexGoToDiscovery: gui(Gui.Codex),
	PlayerHUDModeToggle: flag(Flag.AnalysisMode),
	ToggleCargoScoop: flag(Flag.CargoScoop)
};

const SHIP: Record<string, Check> = {
	...PANELS,
	LandingGearToggle: flag(Flag.LandingGear),
	DeployHardpointToggle: flag(Flag.Hardpoints),
	ShipSpotLightToggle: flag(Flag.Lights),
	NightVisionToggle: flag(Flag.NightVision),
	ToggleFlightAssist: (status) => !bit(status.Flags, Flag.FlightAssistOff),
	ToggleButtonUpInput: flag(Flag.SilentRunning),
	Supercruise: flag(Flag.Supercruise),
	Hyperspace: (status) => bit(status.Flags, Flag.FsdJump) || bit(status.Flags2, HYPERDRIVE_CHARGING),
	HyperSuperCombination: (status) => [Flag.Supercruise, Flag.FsdCharging, Flag.FsdJump].some((index) => bit(status.Flags, index)),
	ExplorationFSSEnter: gui(Gui.Fss),
	ExplorationFSSQuit: gui(Gui.Fss)
};

const SRV: Record<string, Check> = {
	...Object.fromEntries(Object.entries(PANELS).map(([id, check]) => [`${id}_Buggy`, check])),
	ToggleDriveAssist: flag(Flag.SrvDriveAssist),
	AutoBreakBuggyButton: flag(Flag.SrvHandbrake),
	ToggleBuggyTurretButton: flag(Flag.SrvTurret),
	HeadlightsBuggyButton: flag(Flag.Lights)
};

/** Vrai si le jeu publie un état actif ou inactif pour cette commande. */
export const hasState = (id: string): boolean => Object.hasOwn(SHIP, id) || Object.hasOwn(SRV, id);

/** Indique si la commande est active. Toujours faux hors du véhicule concerné, par exemple les phares du VRS en vol. */
export function isActive(id: string, status: Status | undefined): boolean {
	if (!status) return false;
	if (Object.hasOwn(SHIP, id)) return inShip(status) && SHIP[id](status);
	if (Object.hasOwn(SRV, id)) return inSrv(status) && SRV[id](status);
	return false;
}
