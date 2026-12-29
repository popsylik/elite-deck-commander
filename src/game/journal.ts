import { EventEmitter } from "node:events";
import fs from "node:fs/promises";
import path from "node:path";

import { gameDataFolder } from "./json-file";

/** Une ligne du journal de jeu. Les champs dépendent de l'événement. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type JournalEntry = { timestamp: string; event: string } & Record<string, any>;

type JournalEvents = {
	/** `live` est faux pour ce qui était déjà écrit au démarrage du plugin. */
	entry: [entry: JournalEntry, live: boolean];
	/** Une série de lignes vient d'être lue. */
	change: [];
};

const POLL_MS = 500;
const JOURNAL_NAME = /^(Journal\.\d{4}-.+)\.\d+\.log$/;

/** Lit le journal de la partie en cours, puis suit ce que le jeu y ajoute. */
export class JournalWatcher extends EventEmitter<JournalEvents> {
	private file: string | undefined;
	private position = 0;
	private live = false;

	constructor(private readonly folder = gameDataFolder()) {
		super();
	}

	start(): void {
		void this.read().finally(() => setTimeout(() => this.start(), POLL_MS));
	}

	private async read(): Promise<void> {
		try {
			// La date est dans le nom : le dernier par ordre alphabétique est le plus récent.
			const files = (await fs.readdir(this.folder)).filter((name) => JOURNAL_NAME.test(name)).sort();
			const latest = files.at(-1);
			if (!latest) {
				this.live = true;
				return;
			}
			if (!this.live) {
				// Une longue partie est découpée en plusieurs fichiers : le début contient le vaisseau et les matériaux.
				const game = JOURNAL_NAME.exec(latest)![1];
				for (const file of files.filter((name) => JOURNAL_NAME.exec(name)![1] === game)) await this.follow(file);
				this.live = true;
			} else {
				// Finir le fichier précédent avant de passer au nouveau.
				if (this.file && this.file !== latest) await this.follow(this.file);
				await this.follow(latest);
			}
		} catch {
			// Dossier absent ou fichier occupé : le prochain passage réessaie.
		}
	}

	private async follow(name: string): Promise<void> {
		if (name !== this.file) {
			this.file = name;
			this.position = 0;
		}
		const file = path.join(this.folder, name);
		const { size } = await fs.stat(file);
		if (size <= this.position) return;
		const handle = await fs.open(file);
		let lines: string[];
		try {
			const { buffer, bytesRead } = await handle.read(Buffer.alloc(size - this.position), 0, size - this.position, this.position);
			// La dernière ligne peut être en cours d'écriture : elle attend le prochain passage.
			const end = buffer.subarray(0, bytesRead).lastIndexOf("\n") + 1;
			this.position += end;
			lines = buffer.toString("utf8", 0, end).split("\n").filter((line) => line.trim());
		} finally {
			await handle.close();
		}
		for (const line of lines) this.emitLine(line);
		if (lines.length) this.emit("change");
	}

	private emitLine(line: string): void {
		let entry: JournalEntry;
		try {
			entry = JSON.parse(line) as JournalEntry;
		} catch {
			return;
		}
		this.emit("entry", entry, this.live);
	}
}
