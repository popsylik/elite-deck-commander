import { EventEmitter } from "node:events";

import type { JournalWatcher } from "./journal";
import { bit, Flag, inShip, inSrv } from "./states";
import type { Status, StatusWatcher } from "./status";

/** Le jeu annonce une attaque mais pas sa fin : l'alerte s'éteint après ce délai sans nouvelle annonce. */
const ATTACK_MS = 10_000;

const UNDER_ATTACK = "Alert.UnderAttack";

/** Alertes proposées, de la plus grave à la moins grave. */
export const ALERTS = [
	{ id: "Alert.Interdiction", label: "Interdiction" },
	{ id: UNDER_ATTACK, label: "Under attack" },
	{ id: "Alert.ShieldsDown", label: "Shields down" },
	{ id: "Alert.Overheat", label: "Overheat" },
	{ id: "Alert.LowFuel", label: "Low fuel" },
	{ id: "Alert.MassLock", label: "Mass lock" }
] as const;

const CHECKS: Record<string, (status: Status) => boolean> = {
	"Alert.Interdiction": ({ Flags }) => bit(Flags, Flag.BeingInterdicted),
	// Le bit dit « boucliers levés ». Hors d'un véhicule, son absence ne veut rien dire.
	"Alert.ShieldsDown": (status) => (inShip(status) || inSrv(status)) && !bit(status.Flags, Flag.ShieldsUp),
	"Alert.Overheat": ({ Flags }) => bit(Flags, Flag.Overheating),
	"Alert.LowFuel": ({ Flags }) => bit(Flags, Flag.LowFuel),
	"Alert.MassLock": ({ Flags }) => bit(Flags, Flag.MassLocked)
};

export const findAlert = (id: string | undefined) => ALERTS.find((alert) => alert.id === id);

/** Alertes du jeu en direct. */
export class Alerts extends EventEmitter<{ change: [] }> {
	private attackTimer: NodeJS.Timeout | undefined;

	constructor(
		private readonly status: StatusWatcher,
		journal: JournalWatcher
	) {
		super();
		status.on("change", () => this.emit("change"));
		journal.on("entry", ({ event }, live) => {
			if (live && event === "UnderAttack") this.startAttack();
		});
	}

	isActive(id: string): boolean {
		if (id === UNDER_ATTACK) return this.attackTimer !== undefined;
		return this.status.current !== undefined && (CHECKS[id]?.(this.status.current) ?? false);
	}

	private startAttack(): void {
		clearTimeout(this.attackTimer);
		this.attackTimer = setTimeout(() => {
			this.attackTimer = undefined;
			this.emit("change");
		}, ATTACK_MS);
		this.emit("change");
	}
}
