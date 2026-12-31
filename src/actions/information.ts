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

import type { GameState } from "../game/game-state";
import { findInfo, INFOS, MATERIAL_INFO } from "../game/infos";
import { KeyImage, wrapTitle } from "./display";

const INFO_SOURCE = "getInfos";
const MATERIAL_SOURCE = "getMaterials";
/** Indique à la page de réglages les choix utiles pour la valeur choisie. */
const LAYOUT_EVENT = "layout";
/** Affiché quand le jeu ne donne pas la valeur, par exemple l'altitude loin d'une planète. */
const NO_VALUE = "–";
/** L'heure et la durée de la partie avancent sans que le jeu écrive quoi que ce soit. */
const CLOCK_MS = 1000;

/** Affiche une valeur du jeu. L'appui sur le bouton ne fait rien. */
@action({ UUID: "com.popsylik.elite-deck-commander.information" })
export class InformationAction extends SingletonAction<InformationSettings> {
	private readonly visible = new Map<string, VisibleKey>();

	constructor(private readonly game: GameState) {
		super();
		const refresh = () => this.visible.forEach((key) => void this.showValue(key));
		game.on("change", refresh);
		setInterval(refresh, CLOCK_MS);
	}

	override onWillAppear(ev: WillAppearEvent<InformationSettings>): Promise<void> {
		return this.show(ev);
	}

	override async onDidReceiveSettings(ev: DidReceiveSettingsEvent<InformationSettings>): Promise<void> {
		await this.show(ev);
		await this.sendLayout(ev.payload.settings);
	}

	override onWillDisappear(ev: WillDisappearEvent<InformationSettings>): void {
		this.visible.get(ev.action.id)?.image.stop();
		this.visible.delete(ev.action.id);
	}

	override async onSendToPlugin(ev: SendToPluginEvent<JsonValue, InformationSettings>): Promise<void> {
		const source = (ev.payload as { event?: string } | null)?.event;
		if (source === INFO_SOURCE) {
			await this.sendLayout(await ev.action.getSettings());
			await this.sendInfos();
		} else if (source === MATERIAL_SOURCE) {
			await this.sendMaterials(await ev.action.getSettings());
		}
	}

	private async show(ev: WillAppearEvent<InformationSettings> | DidReceiveSettingsEvent<InformationSettings>): Promise<void> {
		if (!ev.action.isKey() || ev.payload.isInMultiAction) return;
		const { settings } = ev.payload;
		this.visible.get(ev.action.id)?.image.stop();
		const key: VisibleKey = { action: ev.action, settings, image: new KeyImage(ev.action), hasIcon: false, title: undefined };
		this.visible.set(ev.action.id, key);
		key.hasIcon = await key.image.load(settings.image);
		if (this.visible.get(ev.action.id) === key) await this.showValue(key);
	}

	/** Met à jour le texte, seulement s'il change. */
	private async showValue(key: VisibleKey): Promise<void> {
		const title = this.title(key);
		if (title === key.title) return;
		key.title = title;
		await key.action.setTitle(title);
	}

	/** Une icône personnelle remplace le nom : il ne reste que la valeur au centre. */
	private title({ settings, hasIcon }: VisibleKey): string {
		const info = findInfo(settings.info);
		if (!info) return "Choose";
		const value = wrapTitle(info.read(this.game, settings.material) ?? NO_VALUE);
		if (hasIcon) return value;
		const label = info.id === MATERIAL_INFO ? this.game.materials.get(settings.material ?? "")?.label : undefined;
		return `${wrapTitle(label ?? info.label)}\n${value}`;
	}

	private sendLayout({ info }: InformationSettings): Promise<void> {
		return streamDeck.ui.sendToPropertyInspector({ event: LAYOUT_EVENT, materialItem: info === MATERIAL_INFO });
	}

	private sendInfos(): Promise<void> {
		const groups = Map.groupBy(INFOS, ({ group }) => group);
		return streamDeck.ui.sendToPropertyInspector({
			event: INFO_SOURCE,
			items: [...groups].map(([label, infos]) => ({ label, children: infos.map((info) => ({ value: info.id, label: info.label })) }))
		});
	}

	private sendMaterials({ material }: InformationSettings): Promise<void> {
		const items = [...this.game.materials].map(([value, { label }]) => ({ value, label }));
		// Le choix du joueur reste visible même si le journal du jeu n'a pas encore été lu.
		if (material && !this.game.materials.has(material)) items.push({ value: material, label: material });
		items.sort((a, b) => a.label.localeCompare(b.label));
		return streamDeck.ui.sendToPropertyInspector({ event: MATERIAL_SOURCE, items });
	}
}

type InformationSettings = {
	/** Valeur affichée. */
	info?: string;
	/** Matériau compté, pour « Material count ». */
	material?: string;
	/** Chemin de l'icône du joueur. */
	image?: string;
};

type VisibleKey = {
	action: KeyAction<InformationSettings>;
	settings: InformationSettings;
	image: KeyImage;
	hasIcon: boolean;
	title: string | undefined;
};
