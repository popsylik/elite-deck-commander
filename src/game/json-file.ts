import { EventEmitter } from "node:events";
import fs from "node:fs/promises";
import path from "node:path";

import { findSavedGames } from "./game-folder";

const POLL_MS = 250;

/** Dossier où le jeu écrit son état et son journal. */
export const gameDataFolder = (): string => path.join(findSavedGames(), "Frontier Developments", "Elite Dangerous");

/** Fichier JSON que le jeu réécrit en entier à chaque changement. */
export class JsonFile<T> extends EventEmitter<{ change: [] }> {
	/** Dernier contenu lu, ou undefined tant que le jeu n'en a pas donné. */
	current: T | undefined;
	private lastText = "";

	constructor(private readonly file: string) {
		super();
	}

	/** Relit le petit fichier à intervalle régulier : plus sûr que les notifications de Windows, qui peuvent se perdre. */
	start(): void {
		void this.read().finally(() => setTimeout(() => this.start(), POLL_MS));
	}

	private async read(): Promise<void> {
		try {
			const text = await fs.readFile(this.file, "utf8");
			if (text === this.lastText) return;
			// Un fichier lu pendant son écriture est incomplet : JSON.parse échoue et le prochain passage le relit.
			this.current = JSON.parse(text) as T;
			this.lastText = text;
		} catch {
			// Fichier absent ou incomplet : garder l'état connu.
			return;
		}
		this.emit("change");
	}
}
