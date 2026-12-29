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
import { findCommand, type Page } from "../game/commands";
import { holdKeys, pressKeys } from "../game/keyboard";
import { hasState, isActive } from "../game/states";
import type { StatusWatcher } from "../game/status";
import { showIcon, wrapTitle } from "./display";
import { findCodes, NO_KEY_MARK } from "./shortcut";

const DATA_SOURCE = "getCommands";
/** Commandes ajoutées par une mise à jour du jeu, pas encore classées. */
const OTHER_GROUP = "Other commands";
/** Indique à la page de réglages les choix utiles pour la commande. */
const LAYOUT_EVENT = "layout";
const DEFAULT_PAGE: Page = "Ship";

/** Envoie une commande du jeu. La touche reste enfoncée tant que le bouton l'est. */
@action({ UUID: "com.popsylik.elite-deck-commander.command" })
export class CommandAction extends SingletonAction<CommandSettings> {
	/** Touches actuellement enfoncées, par bouton. */
	private readonly held = new Map<string, () => Promise<void>>();

	/** Boutons visibles, avec la dernière image demandée. */
	private readonly visible = new Map<string, VisibleKey>();

	constructor(
		private readonly bindings: Bindings,
		private readonly status: StatusWatcher
	) {
		super();
		status.on("change", () => this.visible.forEach((key) => void this.showState(key)));
		// La liste ouverte dans les réglages suit les changements faits dans le jeu.
		bindings.on("change", () => {
			const key = this.visible.get(streamDeck.ui.action?.id ?? "");
			if (key) void this.sendCommands(key.settings);
		});
	}

	override async onWillAppear(ev: WillAppearEvent<CommandSettings>): Promise<void> {
		const { settings } = ev.payload;
		// Un bouton créé avant l'ajout des pages s'ouvre sur la page de sa commande.
		if (settings.command && !settings.page) {
			settings.page = findCommand(settings.command)?.page ?? DEFAULT_PAGE;
			await ev.action.setSettings(settings);
		}
		await this.show(ev);
	}

	override async onDidReceiveSettings(ev: DidReceiveSettingsEvent<CommandSettings>): Promise<void> {
		const previous = this.visible.get(ev.action.id)?.settings;
		await this.show(ev);
		const { command, feedback, page, filter } = ev.payload.settings;
		if (previous?.command !== command || previous?.feedback !== feedback) await this.sendLayout(ev.payload.settings);
		if (previous?.page !== page || previous?.filter !== filter) await this.sendCommands(ev.payload.settings);
	}

	override async onKeyDown(ev: KeyDownEvent<CommandSettings>): Promise<void> {
		const { command } = ev.payload.settings;
		try {
			const codes = findCodes(this.bindings, command);
			if (ev.payload.isInMultiAction) {
				await pressKeys(codes);
			} else {
				await this.release(ev.action.id);
				this.held.set(ev.action.id, holdKeys(codes));
			}
		} catch (err) {
			streamDeck.logger.warn(`Commande ${command ?? "vide"} non envoyée : ${err instanceof Error ? err.message : err}`);
			await ev.action.showAlert();
		}
	}

	override onKeyUp(ev: KeyUpEvent<CommandSettings>): Promise<void> {
		return this.release(ev.action.id);
	}

	/** Un changement de page pendant l'appui ne doit pas laisser une touche enfoncée. */
	override onWillDisappear(ev: WillDisappearEvent<CommandSettings>): Promise<void> {
		this.visible.delete(ev.action.id);
		return this.release(ev.action.id);
	}

	override async onSendToPlugin(ev: SendToPluginEvent<JsonValue, CommandSettings>): Promise<void> {
		if ((ev.payload as { event?: string } | null)?.event === DATA_SOURCE) {
			const settings = await ev.action.getSettings();
			await this.sendLayout(settings);
			await this.sendCommands(settings);
		}
	}

	private async release(id: string): Promise<void> {
		const release = this.held.get(id);
		this.held.delete(id);
		await release?.();
	}

	private async show(ev: WillAppearEvent<CommandSettings> | DidReceiveSettingsEvent<CommandSettings>): Promise<void> {
		if (!ev.action.isKey()) return;
		const { settings } = ev.payload;
		const { command } = settings;
		let hasIcon = false;
		// Une action placée dans une multi-action n'a pas d'image à tenir à jour.
		if (!ev.payload.isInMultiAction) {
			const key: VisibleKey = { action: ev.action, settings, state: undefined };
			this.visible.set(ev.action.id, key);
			await this.showState(key);
			const isCurrent = () => this.visible.get(key.action.id) === key;
			const shown = await Promise.all([
				showIcon(key.action, 0, settings.imageOff, isCurrent),
				showIcon(key.action, 1, followsState(settings) ? settings.imageOn : undefined, isCurrent)
			]);
			hasIcon = shown.includes(true);
		}
		// Une icône personnelle remplace le nom. Un titre saisi dans Stream Deck reste toujours affiché.
		const name = command ? wrapTitle(findCommand(command)?.label ?? command) : "Choose";
		await ev.action.setTitle(hasIcon ? "" : name);
	}

	/** Affiche l'image « actif » ou « inactif », seulement si elle change. */
	private async showState(key: VisibleKey): Promise<void> {
		const { command } = key.settings;
		const state = command && followsState(key.settings) && isActive(command, this.status.current) ? 1 : 0;
		if (state === key.state) return;
		key.state = state;
		await key.action.setState(state);
	}

	/** Sans retour d'état, une seule image suffit. */
	private sendLayout(settings: CommandSettings): Promise<void> {
		return streamDeck.ui.sendToPropertyInspector({
			event: LAYOUT_EVENT,
			feedbackItem: hasState(settings.command ?? ""),
			twoImages: followsState(settings)
		});
	}

	private sendCommands({ command: chosen, page = DEFAULT_PAGE, filter = "all" }: CommandSettings): Promise<void> {
		const groups = new Map<string, { value: string; label: string }[]>();
		for (const id of this.bindings.ids) {
			const command = findCommand(id);
			const matches =
				!command?.movement && (command?.page ?? DEFAULT_PAGE) === page && (filter === "all" || hasState(id) === (filter === "state"));
			// La commande déjà choisie reste dans la liste, même si elle n'y est plus proposée.
			if (!matches && id !== chosen) continue;
			const group = command?.group ?? OTHER_GROUP;
			if (!groups.has(group)) groups.set(group, []);
			groups.get(group)!.push({ value: id, label: `${command?.label ?? id}${this.bindings.find(id) ? "" : NO_KEY_MARK}` });
		}
		return streamDeck.ui.sendToPropertyInspector({
			event: DATA_SOURCE,
			items: [...groups].map(([label, children]) => ({ label, children }))
		});
	}
}

/** Vrai si l'image du bouton suit l'état du jeu. */
const followsState = ({ command, feedback }: CommandSettings): boolean => feedback !== "off" && hasState(command ?? "");

type CommandSettings = {
	command?: string;
	/** Retour d'état du jeu sur l'image du bouton. Actif par défaut. */
	feedback?: "on" | "off";
	/** Chemins des icônes du joueur, pour l'état inactif et l'état actif. */
	imageOff?: string;
	imageOn?: string;
	/** Page des réglages du jeu proposée dans la liste. */
	page?: Page;
	/** Commandes proposées dans la liste : toutes, avec état ou sans état. */
	filter?: "all" | "state" | "simple";
};

type VisibleKey = {
	action: KeyAction<CommandSettings>;
	settings: CommandSettings;
	state: 0 | 1 | undefined;
};
