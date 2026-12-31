import { setImmediate as nextTurn } from "node:timers/promises";
import zlib from "node:zlib";

import { GifReader } from "omggif";

/** Une image à montrer pendant une durée donnée. */
export type Frame = { image: string; ms: number };

/** Elgato demande de ne pas changer l'image d'une touche plus de 10 fois par seconde. */
const MIN_FRAME_MS = 100;
/** Un GIF très long est joué avec moins d'images par seconde, pour limiter la mémoire. */
const MAX_FRAMES = 100;
/** Côté d'une touche sur les Stream Deck les plus précis. */
const MAX_SIZE = 144;
/** Sans durée utilisable, les navigateurs affichent chaque image pendant 100 ms. */
const DEFAULT_DELAY_MS = 100;

const CLEAR_FRAME = 2;
const RESTORE_PREVIOUS = 3;

/** Stream Deck n'anime pas une image envoyée par un plugin : le GIF est découpé en images fixes, que le plugin envoie tour à tour. */
export async function readGif(file: Buffer): Promise<Frame[]> {
	const gif = new GifReader(file);
	const { width, height } = gif;
	const count = gif.numFrames();
	const delayOf = (index: number): number => {
		const ms = gif.frameInfo(index).delay * 10;
		return ms > 10 ? ms : DEFAULT_DELAY_MS;
	};
	let total = 0;
	for (let index = 0; index < count; index++) total += delayOf(index);
	const step = Math.max(MIN_FRAME_MS, total / MAX_FRAMES);

	const canvas = new Uint8Array(width * height * 4);
	const shown: { image: string; start: number }[] = [];
	let start = 0;
	for (let index = 0; index < count; index++) {
		const info = gif.frameInfo(index);
		const before = info.disposal === RESTORE_PREVIOUS ? canvas.slice() : undefined;
		gif.decodeAndBlitFrameRGBA(index, canvas);

		const last = shown.at(-1);
		if (!last || start - last.start >= step) shown.push({ image: toPng(canvas, width, height), start });
		// Une image trop rapprochée est sautée, sauf si elle doit rester affichée longtemps.
		else if (delayOf(index) >= step) last.image = toPng(canvas, width, height);
		start += delayOf(index);

		if (before) canvas.set(before);
		else if (info.disposal === CLEAR_FRAME) {
			for (let y = info.y; y < info.y + info.height; y++) canvas.fill(0, (y * width + info.x) * 4, (y * width + info.x + info.width) * 4);
		}
		// Laisse passer les appuis sur les touches pendant la lecture d'un gros fichier.
		await nextTurn();
	}
	return shown.map(({ image, start }, index) => ({ image, ms: (shown[index + 1]?.start ?? total) - start }));
}

/** Réduit l'image à la taille d'une touche, centrée dans un carré transparent, et l'encode en PNG. */
function toPng(pixels: Uint8Array, width: number, height: number): string {
	const longest = Math.max(width, height);
	const size = Math.min(MAX_SIZE, longest);
	const scale = longest / size;
	const left = (longest - width) / 2;
	const top = (longest - height) / 2;
	const range = (index: number, offset: number, limit: number): [number, number] => {
		const from = Math.floor(index * scale - offset);
		return [Math.max(0, from), Math.min(limit, Math.max(from + 1, Math.floor((index + 1) * scale - offset)))];
	};
	// Chaque ligne d'un PNG commence par un octet de filtre, ici 0.
	const rows = Buffer.alloc(size * (size * 4 + 1));
	for (let y = 0; y < size; y++) {
		const [y0, y1] = range(y, top, height);
		for (let x = 0; x < size; x++) {
			const [x0, x1] = range(x, left, width);
			let [red, green, blue, opaque, seen] = [0, 0, 0, 0, 0];
			for (let sy = y0; sy < y1; sy++) {
				for (let sx = x0; sx < x1; sx++) {
					const at = (sy * width + sx) * 4;
					seen++;
					if (!pixels[at + 3]) continue;
					opaque++;
					red += pixels[at];
					green += pixels[at + 1];
					blue += pixels[at + 2];
				}
			}
			if (opaque) rows.set([red / opaque, green / opaque, blue / opaque, (255 * opaque) / seen], y * (size * 4 + 1) + 1 + x * 4);
		}
	}
	const header = Buffer.alloc(13);
	header.writeUInt32BE(size, 0);
	header.writeUInt32BE(size, 4);
	header.set([8, 6], 8); // 8 bits par couleur, avec transparence
	const signature = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
	const png = Buffer.concat([signature, chunk("IHDR", header), chunk("IDAT", zlib.deflateSync(rows)), chunk("IEND", Buffer.alloc(0))]);
	return `data:image/png;base64,${png.toString("base64")}`;
}

function chunk(type: string, data: Buffer): Buffer {
	const body = Buffer.concat([Buffer.from(type, "latin1"), data]);
	const result = Buffer.alloc(body.length + 8);
	result.writeUInt32BE(data.length, 0);
	body.copy(result, 4);
	result.writeUInt32BE(zlib.crc32(body), body.length + 4);
	return result;
}
