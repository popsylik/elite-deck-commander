import { XMLParser } from "fast-xml-parser";
import { EventEmitter } from "node:events";
import fs from "node:fs";
import path from "node:path";

import { COMMANDS, findCommand, PAGES, type Page } from "./commands";
import { findControlSchemes } from "./game-folder";
import { findScanCode, type ScanCode } from "./keymap";

/** Raccourci clavier d'une commande : la touche précédée de ses modificateurs. */
export type Shortcut = {
	/** Noms donnés par le jeu, modificateurs d'abord. */
	names: string[];
	/** Codes à envoyer, dans le même ordre. Undefined si une touche est inconnue. */
	codes: ScanCode[] | undefined;
};

type Slot = { Device?: string; Key?: string; Modifier?: Slot[] };
type BindsFile = { layout: string; commands: Map<string, Slot[]> };

/** Le préréglage d'origine du jeu n'indique pas de disposition : ses touches sont nommées en clavier américain. */
const DEFAULT_LAYOUT = "en-US";
const KEYBOARD = "Keyboard";

const parser = new XMLParser({ ignoreAttributes: false, attributeNamePrefix: "", isArray: (name) => name === "Modifier" });

export function parseBinds(xml: string): BindsFile {
	const root = parser.parse(xml.replace(/^\uFEFF/, "")).Root;
	if (!root) throw new Error("fichier de commandes illisible");

	const commands = new Map<string, Slot[]>();
	for (const [id, value] of Object.entries<Record<string, Slot>>(root)) {
		// Une commande présente deux fois donne un tableau : le jeu n'utilise que la première.
		const entry = Array.isArray(value) ? value[0] : value;
		if (typeof entry === "object" && (entry.Primary || entry.Secondary)) {
			commands.set(id, [entry.Primary, entry.Secondary].filter(Boolean));
		}
	}
	return { layout: root.KeyboardLayout || DEFAULT_LAYOUT, commands };
}

export function readShortcut(file: BindsFile, id: string): Shortcut | undefined {
	for (const slot of file.commands.get(id) ?? []) {
		const modifiers = slot.Modifier ?? [];
		// Un raccourci qui mélange clavier et joystick ne peut pas être envoyé en entier.
		if (slot.Device !== KEYBOARD || !slot.Key || modifiers.some((m) => m.Device !== KEYBOARD)) continue;

		const names = [...modifiers.map((m) => m.Key ?? ""), slot.Key];
		const codes = names.map((name) => findScanCode(name, file.layout));
		return { names, codes: codes.every((code) => code !== undefined) ? codes : undefined };
	}
	return undefined;
}

/** Nom du fichier le plus récent d'un préréglage : « Custom.4.2.binds » passe avant « Custom.3.0.binds ». */
export function latestBindsFile(files: string[], preset: string): string | undefined {
	const versions = files.flatMap((file) => {
		if (!file.toLowerCase().startsWith(`${preset.toLowerCase()}.`)) return [];
		const match = /^\.(?:(\d+)\.(\d+)\.)?binds$/i.exec(file.slice(preset.length));
		return match ? [{ file, version: Number(match[1] ?? 0) * 1000 + Number(match[2] ?? 0) }] : [];
	});
	return versions.sort((a, b) => b.version - a.version)[0]?.file;
}

const listFiles = (folder: string): string[] => (fs.existsSync(folder) ? fs.readdirSync(folder) : []);

/** Commandes réglées dans le jeu, tenues à jour quand le joueur les modifie. */
export class Bindings extends EventEmitter<{ change: []; error: [Error] }> {
	private readonly presets = new Map<Page, BindsFile>();
	private reloadTimer: NodeJS.Timeout | undefined;

	constructor(
		private readonly folder = path.join(process.env.LOCALAPPDATA ?? "", "Frontier Developments", "Elite Dangerous", "Options", "Bindings"),
		private readonly controlSchemes: () => string | undefined = findControlSchemes
	) {
		super();
	}

	start(): void {
		this.reload();
		if (!fs.existsSync(this.folder)) {
			// Le jeu crée ce dossier à la première modification des commandes.
			setTimeout(() => this.start(), 30_000).unref();
			return;
		}
		// Le jeu réécrit les fichiers en plusieurs fois : attendre qu'il ait fini.
		const watcher = fs.watch(this.folder, () => this.scheduleReload(500));
		watcher.on("error", (err) => this.emit("error", err));
	}

	/** Identifiants des commandes connues du jeu, dans l'ordre d'affichage. */
	get ids(): string[] {
		const present = new Set([...this.presets.values()].flatMap((file) => [...file.commands.keys()]));
		const known = COMMANDS.map(({ id }) => id).filter((id) => present.has(id));
		// Une mise à jour du jeu peut ajouter des commandes que le plugin ne nomme pas encore.
		const custom = this.presets.get("Ship");
		const unknown = [...(custom?.commands.keys() ?? [])].filter((id) => !findCommand(id));
		return [...known, ...unknown];
	}

	find(id: string): Shortcut | undefined {
		const file = this.fileOf(id);
		return file && readShortcut(file, id);
	}

	private fileOf(id: string): BindsFile | undefined {
		const own = this.presets.get(findCommand(id)?.preset ?? "Ship");
		if (own?.commands.has(id)) return own;
		return [...this.presets.values()].find((file) => file.commands.has(id));
	}

	private scheduleReload(delay: number): void {
		clearTimeout(this.reloadTimer);
		this.reloadTimer = setTimeout(() => this.reload(), delay);
	}

	private reload(): void {
		try {
			const files = listFiles(this.folder);
			const start = ["StartPreset.4.start", "StartPreset.start"].find((name) => files.includes(name));
			if (!start) throw new Error(`Aucun préréglage de commandes dans ${this.folder}`);

			const names = fs.readFileSync(path.join(this.folder, start), "utf8").split(/\r?\n/).map((n) => n.trim()).filter(Boolean);
			const loaded = new Map<string, BindsFile>();
			const next = new Map<Page, BindsFile>();
			PAGES.forEach((preset, i) => {
				// Une seule ligne : le même préréglage sert partout.
				const name = names[i] ?? names[0];
				if (!name) return;
				const file = loaded.get(name) ?? this.load(name, files);
				loaded.set(name, file);
				next.set(preset, file);
			});

			this.presets.clear();
			next.forEach((file, preset) => this.presets.set(preset, file));
			this.emit("change");
		} catch (err) {
			// Garder les commandes déjà lues : un fichier en cours d'écriture est relu au changement suivant.
			this.emit("error", err instanceof Error ? err : new Error(String(err)));
		}
	}

	private load(preset: string, files: string[]): BindsFile {
		const own = latestBindsFile(files, preset);
		if (own) return parseBinds(fs.readFileSync(path.join(this.folder, own), "utf8"));

		const schemes = this.controlSchemes();
		const stock = schemes && latestBindsFile(listFiles(schemes), preset);
		if (!schemes || !stock) throw new Error(`Préréglage « ${preset} » introuvable`);
		return parseBinds(fs.readFileSync(path.join(schemes, stock), "utf8"));
	}
}
