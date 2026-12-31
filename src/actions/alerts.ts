import streamDeck, {
	action,
	type DidReceiveSettingsEvent,
	type KeyDownEvent,
	type SendToPluginEvent,
	SingletonAction,
	type WillAppearEvent,
	type WillDisappearEvent
} from "@elgato/streamdeck";
import type { JsonValue } from "@elgato/utils";

import type { Alarm, AlarmSound } from "../game/alarm";
import { ALERTS, type Alerts, findAlert } from "../game/alerts";
import { playSound } from "../game/sound";
import { KeyImage, wrapTitle } from "./display";

const DATA_SOURCE = "getAlerts";
const TEST_SOUND = "testSound";
/** Indique à la page de réglages les choix utiles pour l'alerte. */
const LAYOUT_EVENT = "layout";

/** Choix de la liste qui coupe le son des alertes sans éteindre leurs voyants. S'allume tant qu'un son est en cours. */
const ACKNOWLEDGE = { id: "Acknowledge", label: "Acknowledge (silence sounds)", title: "Silence alarms" } as const;

/** S'allume quand une alerte du jeu est active. L'appui ne sert qu'au choix « Acknowledge ». */
@action({ UUID: "com.popsylik.elite-deck-commander.alerts" })
export class AlertsAction extends SingletonAction<AlertsSettings> {
	private readonly visible = new Map<string, VisibleKey>();

	/** Arrête l'essai de son demandé dans les réglages. */
	private stopTest: (() => void) | undefined;

	constructor(
		private readonly alerts: Alerts,
		private readonly alarm: Alarm
	) {
		super();
		const showAll = (): void => this.visible.forEach((key) => void this.showState(key));
		alerts.on("change", showAll);
		alarm.on("change", showAll);
	}

	override onWillAppear(ev: WillAppearEvent<AlertsSettings>): Promise<void> {
		return this.show(ev);
	}

	override onKeyDown(ev: KeyDownEvent<AlertsSettings>): void {
		if (isAcknowledge(ev.payload.settings)) this.alarm.acknowledge();
	}

	override async onDidReceiveSettings(ev: DidReceiveSettingsEvent<AlertsSettings>): Promise<void> {
		const previous = this.visible.get(ev.action.id)?.settings;
		const { alert, sound, soundMode } = ev.payload.settings;
		// Un nouveau son se fait entendre tout de suite si son alerte est en cours.
		if (previous?.alert && (previous.alert !== alert || previous.sound !== sound || previous.soundMode !== soundMode)) this.alarm.rearm(previous.alert);
		await this.show(ev);
		if (previous?.alert !== alert) await this.sendLayout(ev.payload.settings);
	}

	override onWillDisappear(ev: WillDisappearEvent<AlertsSettings>): void {
		this.visible.get(ev.action.id)?.image.stop();
		this.visible.delete(ev.action.id);
		// Un son déjà lancé continue : changer de page ne doit pas faire taire une alarme.
		this.alarm.setSound(ev.action.id, undefined, undefined);
	}

	override async onSendToPlugin(ev: SendToPluginEvent<JsonValue, AlertsSettings>): Promise<void> {
		const source = (ev.payload as { event?: string } | null)?.event;
		if (source === TEST_SOUND) return this.testSound(ev);
		if (source !== DATA_SOURCE) return;
		await this.sendLayout(await ev.action.getSettings());
		await streamDeck.ui.sendToPropertyInspector({
			event: DATA_SOURCE,
			items: [...ALERTS, ACKNOWLEDGE].map(({ id, label }) => ({ value: id, label }))
		});
	}

	/** « Acknowledge » n'a pas de son à lui. */
	private sendLayout(settings: AlertsSettings): Promise<void> {
		const acknowledge = isAcknowledge(settings);
		return streamDeck.ui.sendToPropertyInspector({
			event: LAYOUT_EVENT,
			acknowledgeNote: acknowledge,
			soundItem: !acknowledge,
			soundModeItem: !acknowledge,
			soundNote: !acknowledge
		});
	}

	/** Joue le son une fois, ou l'arrête s'il est déjà en cours d'essai. */
	private async testSound(ev: SendToPluginEvent<JsonValue, AlertsSettings>): Promise<void> {
		if (this.stopTest) return this.stopTest();
		const { sound } = await ev.action.getSettings();
		if (!sound) return;
		try {
			this.stopTest = playSound(sound, false, () => (this.stopTest = undefined));
		} catch (err) {
			streamDeck.logger.warn(`Son illisible : ${sound}`, err);
			if (ev.action.isKey()) await ev.action.showAlert();
		}
	}

	private async show(ev: WillAppearEvent<AlertsSettings> | DidReceiveSettingsEvent<AlertsSettings>): Promise<void> {
		if (!ev.action.isKey() || ev.payload.isInMultiAction) return;
		const { settings } = ev.payload;
		this.visible.get(ev.action.id)?.image.stop();
		const key: VisibleKey = { settings, image: new KeyImage(ev.action) };
		this.visible.set(ev.action.id, key);
		this.alarm.setSound(ev.action.id, settings.alert, isAcknowledge(settings) ? undefined : readSound(settings));
		await this.showState(key);
		const hasIcon = await key.image.load(settings.imageOff, settings.imageOn);
		// Une icône personnelle remplace le nom.
		const name = isAcknowledge(settings) ? ACKNOWLEDGE.title : (findAlert(settings.alert)?.label ?? "Choose");
		if (this.visible.get(ev.action.id) === key) await ev.action.setTitle(hasIcon ? "" : wrapTitle(name));
	}

	/** Affiche l'image « actif » ou « inactif », seulement si elle change. */
	private showState({ settings, image }: VisibleKey): Promise<void> {
		const active = isAcknowledge(settings) ? this.alarm.isSounding : this.alerts.isActive(settings.alert ?? "");
		return image.setState(active ? 1 : 0);
	}
}

const isAcknowledge = ({ alert }: AlertsSettings): boolean => alert === ACKNOWLEDGE.id;

const readSound = ({ sound, soundMode }: AlertsSettings): AlarmSound | undefined => (sound ? { file: sound, loop: soundMode === "loop" } : undefined);

type AlertsSettings = {
	alert?: string;
	/** Chemins des icônes du joueur, pour l'alerte éteinte et allumée. */
	imageOff?: string;
	imageOn?: string;
	/** Chemin du son joué quand l'alerte s'allume. */
	sound?: string;
	/** Une fois par défaut, ou en boucle tant que l'alerte est active. */
	soundMode?: "once" | "loop";
};

type VisibleKey = {
	settings: AlertsSettings;
	image: KeyImage;
};
