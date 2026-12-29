import fs from "node:fs/promises";
import path from "node:path";

const MIME_TYPES: Record<string, string> = {
	".png": "image/png",
	".jpg": "image/jpeg",
	".jpeg": "image/jpeg",
	".svg": "image/svg+xml"
};

/**
 * Lit une icône choisie par le joueur. Stream Deck n'accepte un chemin que dans le dossier du plugin :
 * une image rangée ailleurs doit lui être envoyée avec son contenu.
 */
export async function loadIcon(file: string): Promise<string> {
	const type = MIME_TYPES[path.extname(file).toLowerCase()];
	if (!type) throw new Error(`format d'image non pris en charge : ${file}`);
	return `data:${type};base64,${(await fs.readFile(file)).toString("base64")}`;
}
