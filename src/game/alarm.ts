import { EventEmitter } from "node:events";

import { ALERTS, type Alerts } from "./alerts";
import { playSound } from "./sound";

/** Son choisi pour une alerte. */
export type AlarmSound = { file: string; loop: boolean };

/** Sons des alertes. Chaque alerte sonne une fois par apparition, puis se réarme quand elle disparaît. */
export class Alarm extends EventEmitter<{ change: []; error: [file: string, err: unknown] }> {
	/** Sons des boutons affichés. */
	private readonly sounds = new Map<string, { alert: string; sound: AlarmSound }>();
	/** Alertes en cours qui ont déjà sonné ou qui ont été acquittées. */
	private readonly handled = new Set<string>();
	/** Sons en cours, par alerte. */
	private readonly playing = new Map<string, { stop: () => void; loop: boolean }>();
	private ready = false;

	constructor(private readonly alerts: Alerts) {
		super();
		alerts.on("change", () => {
			// Une alerte déjà là au démarrage du plugin ne sonne pas : le jeu a pu se fermer sans l'effacer.
			if (!this.ready) this.handleAll();
			this.ready = true;
			this.update();
		});
	}

	/** Vrai si un son d'alerte est en cours. */
	get isSounding(): boolean {
		return this.playing.size > 0;
	}

	/** Donne le son d'un bouton, à son affichage et à chaque changement de ses réglages. */
	setSound(button: string, alert: string | undefined, sound: AlarmSound | undefined): void {
		if (alert && sound) this.sounds.set(button, { alert, sound });
		else this.sounds.delete(button);
		this.update();
	}

	/** Fait sonner de nouveau une alerte en cours, pour entendre un son qui vient d'être changé. */
	rearm(alert: string): void {
		this.playing.get(alert)?.stop();
		this.handled.delete(alert);
	}

	/** Coupe tous les sons. Les alertes en cours ne sonneront plus avant d'avoir disparu. */
	acknowledge(): void {
		this.handleAll();
		for (const { stop } of [...this.playing.values()]) stop();
	}

	private handleAll(): void {
		for (const { id } of ALERTS) if (this.alerts.isActive(id)) this.handled.add(id);
	}

	private update(): void {
		for (const { id } of ALERTS) {
			if (!this.alerts.isActive(id)) {
				this.handled.delete(id);
				// Un son joué une seule fois va jusqu'au bout.
				if (this.playing.get(id)?.loop) this.playing.get(id)!.stop();
			} else if (!this.handled.has(id)) {
				const sound = [...this.sounds.values()].find(({ alert }) => alert === id)?.sound;
				if (sound) this.start(id, sound);
			}
		}
	}

	private start(alert: string, { file, loop }: AlarmSound): void {
		this.handled.add(alert);
		this.playing.get(alert)?.stop();
		try {
			const stop = playSound(file, loop, () => {
				this.playing.delete(alert);
				this.emit("change");
			});
			this.playing.set(alert, { stop, loop });
			this.emit("change");
		} catch (err) {
			this.emit("error", file, err);
		}
	}
}
