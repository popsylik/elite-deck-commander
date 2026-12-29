import streamDeck, {
	action,
	type DidReceiveSettingsEvent,
	type KeyAction,
	type SendToPluginEvent,
	SingletonAction,
	type WillAppearEvent,
	type WillDisappearEvent
} from "@elgato/streamdeck";
import type { JsonValue } from "@elgato/utils";

import { ALERTS, type Alerts, findAlert } from "../game/alerts";
import { showIcon, wrapTitle } from "./display";

const DATA_SOURCE = "getAlerts";

/** S'allume quand une alerte du jeu est active. L'appui sur le bouton ne fait rien. */
@action({ UUID: "com.popsylik.elite-deck-commander.alerts" })
export class AlertsAction extends SingletonAction<AlertsSettings> {
	private readonly visible = new Map<string, VisibleKey>();

	constructor(private readonly alerts: Alerts) {
		super();
		alerts.on("change", () => this.visible.forEach((key) => void this.showState(key)));
	}

	override onWillAppear(ev: WillAppearEvent<AlertsSettings>): Promise<void> {
		return this.show(ev);
	}

	override onDidReceiveSettings(ev: DidReceiveSettingsEvent<AlertsSettings>): Promise<void> {
		return this.show(ev);
	}

	override onWillDisappear(ev: WillDisappearEvent<AlertsSettings>): void {
		this.visible.delete(ev.action.id);
	}

	override async onSendToPlugin(ev: SendToPluginEvent<JsonValue, AlertsSettings>): Promise<void> {
		if ((ev.payload as { event?: string } | null)?.event !== DATA_SOURCE) return;
		await streamDeck.ui.sendToPropertyInspector({ event: DATA_SOURCE, items: ALERTS.map(({ id, label }) => ({ value: id, label })) });
	}

	private async show(ev: WillAppearEvent<AlertsSettings> | DidReceiveSettingsEvent<AlertsSettings>): Promise<void> {
		if (!ev.action.isKey() || ev.payload.isInMultiAction) return;
		const { settings } = ev.payload;
		const key: VisibleKey = { action: ev.action, settings, state: undefined };
		this.visible.set(ev.action.id, key);
		await this.showState(key);
		const isCurrent = () => this.visible.get(key.action.id) === key;
		const shown = await Promise.all([
			showIcon(key.action, 0, settings.imageOff, isCurrent),
			showIcon(key.action, 1, settings.imageOn, isCurrent)
		]);
		// Une icône personnelle remplace le nom.
		if (isCurrent()) await key.action.setTitle(shown.includes(true) ? "" : wrapTitle(findAlert(settings.alert)?.label ?? "Choose"));
	}

	/** Affiche l'image « actif » ou « inactif », seulement si elle change. */
	private async showState(key: VisibleKey): Promise<void> {
		const state = this.alerts.isActive(key.settings.alert ?? "") ? 1 : 0;
		if (state === key.state) return;
		key.state = state;
		await key.action.setState(state);
	}
}

type AlertsSettings = {
	alert?: string;
	/** Chemins des icônes du joueur, pour l'alerte éteinte et allumée. */
	imageOff?: string;
	imageOn?: string;
};

type VisibleKey = {
	action: KeyAction<AlertsSettings>;
	settings: AlertsSettings;
	state: 0 | 1 | undefined;
};
