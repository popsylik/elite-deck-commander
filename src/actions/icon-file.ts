import fs from "node:fs/promises";
import path from "node:path";

import { type Frame, readGif } from "./gif";

const MIME_TYPES: Record<string, string> = {
	".png": "image/png",
	".jpg": "image/jpeg",
	".jpeg": "image/jpeg",
	".svg": "image/svg+xml"
};

/** Taille maximale d'un GIF. Au-delà, sa lecture ralentirait le plugin. */
const MAX_GIF_BYTES = 5 * 1024 * 1024;

/** GIF déjà découpés : le même sert souvent à plusieurs boutons, et revient à chaque changement de page. */
const gifs = new Map<string, { version: string; frames: Promise<Frame[]> }>();

/**
 * Lit une icône choisie par le joueur : plusieurs images pour un GIF animé, une seule sinon.
 * Stream Deck n'accepte un chemin que dans le dossier du plugin : une image rangée ailleurs doit lui être envoyée avec son contenu.
 */
export async function loadIcon(file: string): Promise<Frame[]> {
	const extension = path.extname(file).toLowerCase();
	if (extension === ".gif") return loadGif(file);
	const type = MIME_TYPES[extension];
	if (!type) throw new Error(`format d'image non pris en charge : ${file}`);
	return [{ image: `data:${type};base64,${(await fs.readFile(file)).toString("base64")}`, ms: 0 }];
}

async function loadGif(file: string): Promise<Frame[]> {
	const { size, mtimeMs } = await fs.stat(file);
	if (size > MAX_GIF_BYTES) throw new Error(`GIF trop lourd : ${(size / 1024 / 1024).toFixed(1)} Mo, maximum 5 Mo`);
	const version = `${size} ${mtimeMs}`;
	const known = gifs.get(file);
	if (known?.version === version) return known.frames;
	const frames = fs.readFile(file).then(readGif);
	gifs.set(file, { version, frames });
	return frames;
}
