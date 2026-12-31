import { setTimeout as delay } from "node:timers/promises";

import streamDeck, {
	action,
	type DidReceiveSettingsEvent,
	type KeyAction,
	type KeyDownEvent,
	type KeyUpEvent,
	type SendToPluginEvent,
	SingletonAction,
	type WillAppearEvent,
	type WillDisappearEvent
} from "@elgato/streamdeck";
import type { JsonValue } from "@elgato/utils";

import type { Bindings } from "../game/bindings";
import { pressKeys } from "../game/keyboard";
import { inSrv } from "../game/states";
import type { StatusWatcher } from "../game/status";
import { play } from "./animation";
import type { Frame } from "./gif";
import { drawPips, loadBackground, type PipColors } from "./pips-image";
import { findCodes, NO_KEY_MARK } from "./shortcut";

const DATA_SOURCE = "getPowers";
/** Un appui plus long envoie toute l'énergie possible, comme dans l'ancien plugin. */
const LONG_PRESS_MS = 500;
/** Un appui donne un PIP : quatre suffisent toujours pour atteindre le maximum. */
const PRESSES_TO_MAX = 4;

type Power = { id: string; label: string; command: string; /** Place dans Status.Pips. */ pips?: 0 | 1 | 2 };

const POWERS: Power[] = [
	{ id: "reset", label: "Reset", command: "ResetPowerDistribution" },
	{ id: "weapons", label: "Weapons", command: "IncreaseWeaponsPower", pips: 2 },
	{ id: "engines", label: "Engines", command: "IncreaseEnginesPower", pips: 1 },
	{ id: "systems", label: "Systems", command: "IncreaseSystemsPower", pips: 0 }
];

const DEFAULT_COLORS: PipColors = { low: "#ff3b30", mid: "#ffb000", max: "#34c759" };

/** Répartit l'énergie du vaisseau ou du VRS et affiche les PIP alloués. */
@action({ UUID: "com.popsylik.elite-deck-commander.power" })
export class PowerAction extends SingletonAction<PowerSettings> {
	private readonly visible = new Map<string, VisibleKey>();
	/** Appuis en cours, par bouton. */
	private readonly presses = new Map<string, AbortController>();

	constructor(
		private readonly bindings: Bindings,
		private readonly status: StatusWatcher
	) {
		super();
		status.on("change", () => this.visible.forEach((key) => this.draw(key)));
		bindings.on("change", () => {
			if (this.visible.has(streamDeck.ui.action?.id ?? "")) void this.sendPowers();
		});
	}

	override onWillAppear(ev: WillAppearEvent<PowerSettings>): Promise<void> {
		return this.show(ev);
	}

	override onDidReceiveSettings(ev: DidReceiveSettingsEvent<PowerSettings>): Promise<void> {
		return this.show(ev);
	}

	override onWillDisappear(ev: WillDisappearEvent<PowerSettings>): void {
		this.visible.get(ev.action.id)?.stopAnimation?.();
		this.visible.delete(ev.action.id);
		this.presses.get(ev.action.id)?.abort();
	}

	override async onSendToPlugin(ev: SendToPluginEvent<JsonValue, PowerSettings>): Promise<void> {
		if ((ev.payload as { event?: string } | null)?.event === DATA_SOURCE) await this.sendPowers();
	}

	override async onKeyDown(ev: KeyDownEvent<PowerSettings>): Promise<void> {
		const power = findPower(ev.payload.settings.power);
		const press = new AbortController();
		this.presses.get(ev.action.id)?.abort();
		this.presses.set(ev.action.id, press);
		try {
			const srv = this.status.current !== undefined && inSrv(this.status.current);
			const codes = findCodes(this.bindings, power && `${power.command}${srv ? "_Buggy" : ""}`);
			await pressKeys(codes);
			// Une multi-action n'a pas d'appui long.
			if (power?.pips === undefined || ev.payload.isInMultiAction) return;
			await delay(LONG_PRESS_MS, undefined, { signal: press.signal }).catch(() => undefined);
			for (let count = 1; count < PRESSES_TO_MAX && !press.signal.aborted; count++) await pressKeys(codes);
		} catch (err) {
			streamDeck.logger.warn(`Énergie ${power?.id ?? "vide"} non envoyée : ${err instanceof Error ? err.message : err}`);
			await ev.action.showAlert();
		}
	}

	override onKeyUp(ev: KeyUpEvent<PowerSettings>): void {
		this.presses.get(ev.action.id)?.abort();
		this.presses.delete(ev.action.id);
	}

	private async show(ev: WillAppearEvent<PowerSettings> | DidReceiveSettingsEvent<PowerSettings>): Promise<void> {
		if (!ev.action.isKey() || ev.payload.isInMultiAction) return;
		const { settings } = ev.payload;
		this.visible.get(ev.action.id)?.stopAnimation?.();
		const key: VisibleKey = { action: ev.action, settings, background: [], pips: undefined, stopAnimation: undefined };
		this.visible.set(ev.action.id, key);
		let hasIcon = settings.image !== undefined && settings.image !== "";
		let background: Frame[];
		try {
			background = await loadBackground(settings.image);
		} catch (err) {
			streamDeck.logger.warn(`Icône illisible : ${settings.image}`, err);
			hasIcon = false;
			background = await loadBackground(undefined);
		}
		// Les réglages ont pu changer pendant la lecture du fichier.
		if (this.visible.get(key.action.id) !== key) return;
		key.background = background;
		this.draw(key);
		// Une icône personnelle remplace le nom : il ne reste que les carrés.
		await key.action.setTitle(hasIcon ? "" : (findPower(settings.power)?.label ?? "Choose"));
	}

	/** Redessine le bouton, seulement si l'énergie change. */
	private draw(key: VisibleKey): void {
		if (!key.background.length) return;
		const { settings } = key;
		const index = findPower(settings.power)?.pips;
		const pips = index === undefined ? undefined : (this.status.current?.Pips?.[index] ?? 0);
		if (key.stopAnimation && pips === key.pips) return;
		key.pips = pips;
		const colors = {
			low: color(settings.lowColor, DEFAULT_COLORS.low),
			mid: color(settings.midColor, DEFAULT_COLORS.mid),
			max: color(settings.maxColor, DEFAULT_COLORS.max)
		};
		// Une animation déjà en cours continue avec les nouveaux carrés.
		if (key.stopAnimation && key.background.length > 1) return;
		key.stopAnimation?.();
		key.stopAnimation = play(key.background, (image) => key.action.setImage(drawPips(image, key.pips, colors)));
	}

	private sendPowers(): Promise<void> {
		return streamDeck.ui.sendToPropertyInspector({
			event: DATA_SOURCE,
			items: POWERS.map(({ id, label, command }) => ({ value: id, label: `${label}${this.bindings.find(command) ? "" : NO_KEY_MARK}` }))
		});
	}
}

const findPower = (id: string | undefined): Power | undefined => POWERS.find((power) => power.id === id);

const color = (value: string | undefined, fallback: string): string => (/^#[0-9a-f]{6}$/i.test(value ?? "") ? value! : fallback);

type PowerSettings = {
	power?: string;
	/** Chemin de l'icône du joueur. */
	image?: string;
	/** Couleurs des carrés pour 1 PIP, pour 2 ou 3 PIP, et pour 4 PIP. */
	lowColor?: string;
	midColor?: string;
	maxColor?: string;
};

type VisibleKey = {
	action: KeyAction<PowerSettings>;
	settings: PowerSettings;
	/** Fond du bouton : une seule image, ou celles d'un GIF. */
	background: Frame[];
	/** Énergie affichée, en demi-PIP. */
	pips: number | undefined;
	stopAnimation: (() => void) | undefined;
};
