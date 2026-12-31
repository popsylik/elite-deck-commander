import fs from "node:fs/promises";
import path from "node:path";

import type { Frame } from "./gif";
import { loadIcon } from "./icon-file";

/** Couleurs pour 1 PIP, pour 2 ou 3 PIP, et pour 4 PIP. */
export type PipColors = { low: string; mid: string; max: string };

/** Côté de l'image, en unités de dessin. */
const SIZE = 144;
const PIP_COUNT = 4;
const PIP_SIZE = 20;
const PIP_GAP = 6;
const EMPTY_COLOR = "#303030";

const DEFAULT_BACKGROUND = `<rect width="${SIZE}" height="${SIZE}" fill="#101418"/><rect x="5" y="5" width="134" height="134" rx="14" fill="none" stroke="#3a424c" stroke-width="6"/>`;

/** Prépare le fond du bouton, animé ou non : l'icône du joueur, ou celui du plugin s'il n'en a pas choisi. */
export async function loadBackground(file: string | undefined): Promise<Frame[]> {
	if (!file) return [{ image: DEFAULT_BACKGROUND, ms: 0 }];
	if (path.extname(file).toLowerCase() === ".svg") return [{ image: inlineSvg(await fs.readFile(file, "utf8")), ms: 0 }];
	return (await loadIcon(file)).map(({ image, ms }) => ({
		image: `<image width="${SIZE}" height="${SIZE}" xlink:href="${image}" href="${image}"/>`,
		ms
	}));
}

/**
 * Dessine l'icône et, au centre, un carré par PIP possible.
 * @param halves Énergie en demi-PIP, de 0 à 8, ou undefined pour ne dessiner aucun carré.
 */
export function drawPips(background: string, halves: number | undefined, colors: PipColors): string {
	const squares = halves === undefined ? "" : Array.from({ length: PIP_COUNT }, (_, index) => square(index, halves, pickColor(halves, colors))).join("");
	const svg = `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="${SIZE}" height="${SIZE}" viewBox="0 0 ${SIZE} ${SIZE}">${background}${squares}</svg>`;
	return `data:image/svg+xml;base64,${Buffer.from(svg).toString("base64")}`;
}

/** Tous les carrés remplis ont la même couleur, choisie d'après le nombre de PIP entiers. */
function pickColor(halves: number, { low, mid, max }: PipColors): string {
	if (halves >= PIP_COUNT * 2) return max;
	return halves >= 4 ? mid : low;
}

function square(index: number, halves: number, color: string): string {
	const width = PIP_COUNT * PIP_SIZE + (PIP_COUNT - 1) * PIP_GAP;
	const x = (SIZE - width) / 2 + index * (PIP_SIZE + PIP_GAP);
	const y = (SIZE - PIP_SIZE) / 2;
	// Un demi-PIP remplit la moitié gauche de son carré.
	const filled = Math.min(2, Math.max(0, halves - index * 2)) / 2;
	const fill = filled ? `<rect x="${x}" y="${y}" width="${PIP_SIZE * filled}" height="${PIP_SIZE}" fill="${color}"/>` : "";
	// Le contour sombre garde les carrés lisibles sur une icône claire.
	return `<rect x="${x}" y="${y}" width="${PIP_SIZE}" height="${PIP_SIZE}" fill="${EMPTY_COLOR}"/>${fill}<rect x="${x}" y="${y}" width="${PIP_SIZE}" height="${PIP_SIZE}" fill="none" stroke="#000000" stroke-width="2"/>`;
}

/** Recopie le dessin d'un fichier SVG à la taille du bouton : une image SVG dans une autre n'est pas affichée partout. */
function inlineSvg(text: string): string {
	const root = /<svg\b([^>]*)>([\s\S]*)<\/svg>/i.exec(text);
	if (!root) throw new Error("fichier SVG illisible");
	const [, attributes, content] = root;
	const read = (name: string) => new RegExp(`\\s${name}\\s*=\\s*["']([^"']*)["']`).exec(attributes)?.[1];
	const [x, y, width, height] = read("viewBox")?.trim().split(/[\s,]+/).map(Number) ?? [0, 0, parseFloat(read("width") ?? ""), parseFloat(read("height") ?? "")];
	if (!(width > 0 && height > 0)) throw new Error("fichier SVG sans dimensions");
	const scale = SIZE / Math.max(width, height);
	const left = (SIZE - width * scale) / 2 - x * scale;
	const top = (SIZE - height * scale) / 2 - y * scale;
	// La couleur ou le trait peuvent être définis pour tout le dessin.
	const style = attributes.replace(/\s(?:xmlns|width|height|viewBox|x|y|version|id|class|preserveAspectRatio)\s*=\s*(?:"[^"]*"|'[^']*')/g, "");
	return `<g${style} transform="translate(${left} ${top}) scale(${scale})">${content}</g>`;
}
