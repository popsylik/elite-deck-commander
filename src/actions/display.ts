import streamDeck, { type KeyAction } from "@elgato/streamdeck";

import { play } from "./animation";
import type { Frame } from "./gif";
import { loadIcon } from "./icon-file";

type State = 0 | 1;

/** Image d'un bouton : celle de l'état en cours, fixe ou animée. À remplacer quand les réglages changent. */
export class KeyImage {
	private state: State | undefined;
	private icons: (Frame[] | undefined)[] = [];
	private stopAnimation: (() => void) | undefined;
	private stopped = false;

	// eslint-disable-next-line @typescript-eslint/no-explicit-any
	constructor(private readonly action: KeyAction<any>) {}

	/**
	 * Affiche les icônes du joueur, ou les images du plugin s'il n'en a pas choisi.
	 * @param files Chemin de l'icône de chaque état du bouton.
	 * @returns Vrai si au moins une icône du joueur est affichée.
	 */
	async load(...files: (string | undefined)[]): Promise<boolean> {
		const icons = await Promise.all(files.map(readIcon));
		// Les réglages ont pu changer pendant la lecture des fichiers : ces images ne sont alors plus les bonnes.
		if (this.stopped) return false;
		this.icons = icons;
		await Promise.all(icons.map((frames, state) => this.action.setImage(frames?.[0].image, { state: state as State })));
		this.animate();
		return icons.some((frames) => frames !== undefined);
	}

	/** Passe à l'image d'un état, seulement si elle change. */
	async setState(state: State): Promise<void> {
		if (state === this.state) return;
		this.state = state;
		await this.action.setState(state);
		this.animate();
	}

	stop(): void {
		this.stopped = true;
		this.stopAnimation?.();
	}

	/** Seule l'image visible est animée. */
	private animate(): void {
		this.stopAnimation?.();
		this.stopAnimation = undefined;
		const state = this.state ?? 0;
		const frames = this.icons[state];
		if (this.stopped || !frames || frames.length < 2) return;
		this.stopAnimation = play(frames, (image) => this.action.setImage(image, { state }));
	}
}

async function readIcon(file: string | undefined): Promise<Frame[] | undefined> {
	if (!file) return undefined;
	try {
		return await loadIcon(file);
	} catch (err) {
		streamDeck.logger.warn(`Icône illisible : ${file}`, err);
		return undefined;
	}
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
