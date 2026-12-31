import { createHash } from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

import koffi from "koffi";

/** Windows ne signale pas la fin d'un son sans fenêtre : le plugin la guette. */
const POLL_MS = 100;
/** Au-delà de sa durée, un son est considéré comme fini même si Windows ne le dit pas. */
const END_MARGIN_MS = 300;
/** Windows refuse d'ouvrir un son dont le chemin est trop long. */
const MAX_PATH_LENGTH = 120;

type SendString = (command: string, answer: Buffer | null, length: number, window: null) => number;
let sendString: SendString | undefined;
let count = 0;

/** Envoie une commande au lecteur multimédia de Windows, qui lit les fichiers WAV et MP3. */
function mci(command: string): string {
	sendString ??= koffi
		.load("winmm.dll")
		.func("unsigned int __stdcall mciSendStringW(const char16_t *command, _Out_ void *answer, unsigned int length, void *window)") as unknown as SendString;
	const answer = Buffer.alloc(256);
	const error = sendString(command, answer, answer.length / 2, null);
	if (error) throw new Error(`erreur ${error} du lecteur de Windows`);
	return answer.toString("utf16le").split("\0")[0];
}

/**
 * Joue un fichier WAV ou MP3, une fois ou en boucle.
 * @param onEnd Appelée une seule fois, quand le son se termine ou est arrêté.
 * @returns Fonction qui arrête le son.
 */
export function playSound(file: string, loop: boolean, onEnd: () => void): () => void {
	const name = `edec${++count}`;
	mci(`open "${shortPath(file)}" type mpegvideo alias ${name}`);
	let timer: NodeJS.Timeout | undefined;
	let ended = false;
	const stop = (): void => {
		if (ended) return;
		ended = true;
		clearInterval(timer);
		try {
			mci(`close ${name}`);
		} catch {
			// Le son est déjà fermé, par exemple si la sortie audio a été débranchée.
		}
		onEnd();
	};
	let length = 0;
	let started = Date.now();
	try {
		mci(`set ${name} time format milliseconds`);
		length = Number(mci(`status ${name} length`));
		mci(`play ${name}`);
	} catch (err) {
		mci(`close ${name}`);
		throw err;
	}
	timer = setInterval(() => {
		try {
			const overdue = length > 0 && Date.now() - started > length + END_MARGIN_MS;
			if (!overdue && mci(`status ${name} mode`) !== "stopped") return;
			if (!loop) return stop();
			mci(`play ${name} from 0`);
			started = Date.now();
		} catch {
			stop();
		}
	}, POLL_MS);
	return stop;
}

/** Donne un chemin que Windows accepte, en copiant si besoin le son dans le dossier temporaire. */
function shortPath(file: string): string {
	const { size, mtimeMs } = fs.statSync(file);
	if (file.length <= MAX_PATH_LENGTH) return file;
	const id = createHash("sha1").update(`${file} ${size} ${mtimeMs}`).digest("hex").slice(0, 12);
	const copy = path.join(os.tmpdir(), `edec-${id}${path.extname(file)}`);
	if (!fs.existsSync(copy)) fs.copyFileSync(file, copy);
	return copy;
}
