import koffi from "koffi";

import type { ScanCode } from "./keymap";

const INPUT_KEYBOARD = 1;
const KEYEVENTF_EXTENDEDKEY = 0x1;
const KEYEVENTF_KEYUP = 0x2;
const KEYEVENTF_SCANCODE = 0x8;

const MOUSEINPUT = koffi.struct("MOUSEINPUT", {
	dx: "int32_t",
	dy: "int32_t",
	mouseData: "uint32_t",
	dwFlags: "uint32_t",
	time: "uint32_t",
	dwExtraInfo: "uintptr_t"
});
const KEYBDINPUT = koffi.struct("KEYBDINPUT", {
	wVk: "uint16_t",
	wScan: "uint16_t",
	dwFlags: "uint32_t",
	time: "uint32_t",
	dwExtraInfo: "uintptr_t"
});
const INPUT = koffi.struct("INPUT", {
	type: "uint32_t",
	u: koffi.union({ mi: MOUSEINPUT, ki: KEYBDINPUT })
});

type SendInput = (count: number, inputs: object[], size: number) => number;
let sendInput: SendInput | undefined;

function send(key: ScanCode, down: boolean): void {
	sendInput ??= koffi
		.load("user32.dll")
		.func("unsigned int __stdcall SendInput(unsigned int cInputs, INPUT *pInputs, int cbSize)") as unknown as SendInput;

	const dwFlags = KEYEVENTF_SCANCODE | (key.extended ? KEYEVENTF_EXTENDEDKEY : 0) | (down ? 0 : KEYEVENTF_KEYUP);
	const event = { type: INPUT_KEYBOARD, u: { ki: { wVk: 0, wScan: key.code, dwFlags, time: 0, dwExtraInfo: 0 } } };

	if (sendInput(1, [event], koffi.sizeof(INPUT)) !== 1) {
		throw new Error(`Windows a refusé la touche 0x${key.code.toString(16)}`);
	}
}

const wait = (ms: number): Promise<void> => new Promise((resolve) => setTimeout(resolve, ms));

/** Durée minimale d'un appui : le jeu peut manquer un appui plus bref. */
const MIN_HOLD_MS = 50;

/**
 * Enfonce des touches, modificateurs d'abord.
 * @returns Fonction qui les relâche dans l'ordre inverse, une seule fois.
 */
export function holdKeys(keys: ScanCode[]): () => Promise<void> {
	const pressedAt = Date.now();
	const pressed: ScanCode[] = [];
	const releaseAll = (): void => {
		while (pressed.length > 0) send(pressed.pop()!, false);
	};

	try {
		for (const key of keys) {
			send(key, true);
			pressed.push(key);
		}
	} catch (err) {
		releaseAll();
		throw err;
	}

	return async () => {
		await wait(Math.max(0, MIN_HOLD_MS - (Date.now() - pressedAt)));
		releaseAll();
	};
}

/** Les appuis brefs passent un par un, pour que deux boutons ne mélangent pas leurs touches. */
let queue: Promise<void> = Promise.resolve();

/** Appuie sur des touches puis les relâche aussitôt. */
export function pressKeys(keys: ScanCode[]): Promise<void> {
	const press = queue.then(async () => {
		await holdKeys(keys)();
		await wait(20);
	});
	queue = press.catch(() => undefined);
	return press;
}
