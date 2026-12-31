import type { Frame } from "./gif";

/**
 * Montre une image fixe, ou fait défiler en boucle celles d'une animation.
 * @returns Fonction qui arrête l'animation.
 */
export function play(frames: Frame[], show: (image: string) => Promise<void>): () => void {
	let timer: NodeJS.Timeout | undefined;
	let stopped = false;
	const next = async (index: number): Promise<void> => {
		const started = Date.now();
		// Une image perdue ne doit pas arrêter l'animation.
		await show(frames[index].image).catch(() => undefined);
		if (stopped || frames.length < 2) return;
		timer = setTimeout(() => void next((index + 1) % frames.length), Math.max(0, frames[index].ms - (Date.now() - started)));
	};
	if (frames.length) void next(0);
	return () => {
		stopped = true;
		clearTimeout(timer);
	};
}
