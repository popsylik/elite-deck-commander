import streamDeck, { type KeyAction } from "@elgato/streamdeck";

import { loadIcon } from "./icon-file";

/**
 * Affiche l'icône du joueur pour un état, ou l'image du plugin s'il n'en a pas choisi.
 * @param isCurrent Faux si les réglages ont changé pendant la lecture du fichier : l'image n'est alors plus la bonne.
 * @returns Vrai si l'icône du joueur est affichée.
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export async function showIcon(action: KeyAction<any>, state: 0 | 1, file: string | undefined, isCurrent: () => boolean): Promise<boolean> {
	let image: string | undefined;
	if (file) {
		try {
			image = await loadIcon(file);
		} catch (err) {
			streamDeck.logger.warn(`Icône illisible : ${file}`, err);
		}
	}
	if (isCurrent()) await action.setImage(image, { state });
	return image !== undefined;
}

/** Répartit un texte sur plusieurs lignes pour qu'il tienne sur un bouton. */
export function wrapTitle(label: string, width = 11): string {
	return label.split("\n").map((line) => wrapLine(line, width)).join("\n");
}

function wrapLine(label: string, width: number): string {
	const lines: string[] = [];
	for (const word of label.split(" ")) {
		const last = lines.at(-1);
		if (last !== undefined && last.length + word.length < width) lines[lines.length - 1] = `${last} ${word}`;
		else lines.push(word);
	}
	return lines.join("\n");
}
