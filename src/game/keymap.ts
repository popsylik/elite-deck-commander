/**
 * Correspondance entre les noms de touches des fichiers .binds d'Elite Dangerous
 * et les codes physiques (scan codes) du clavier.
 *
 * Le jeu nomme une touche d'après le caractère qu'elle produit dans la disposition
 * du fichier (<KeyboardLayout>), alors que Windows attend sa position physique.
 *
 * Adapté de streamdeck-elite, Copyright (c) 2019 mhwlng, licence MIT.
 */

export type ScanCode = {
	/** Code physique de la touche. */
	code: number;
	/** Vrai pour les touches « étendues » (flèches, Ctrl droit, Entrée du pavé...). */
	extended: boolean;
};

/** Touches dont la position ne dépend pas de la disposition du clavier. */
const COMMON: Record<string, number> = {
	Escape: 0x01, Backspace: 0x0e, Tab: 0x0f, Enter: 0x1c, Space: 0x39, CapsLock: 0x3a,
	LeftControl: 0x1d, LeftShift: 0x2a, RightShift: 0x36, LeftAlt: 0x38,
	F1: 0x3b, F2: 0x3c, F3: 0x3d, F4: 0x3e, F5: 0x3f, F6: 0x40, F7: 0x41, F8: 0x42, F9: 0x43, F10: 0x44,
	F11: 0x57, F12: 0x58,
	NumLock: 0x45, ScrollLock: 0x46,
	Numpad_7: 0x47, Numpad_8: 0x48, Numpad_9: 0x49, Numpad_Subtract: 0x4a,
	Numpad_4: 0x4b, Numpad_5: 0x4c, Numpad_6: 0x4d, Numpad_Add: 0x4e,
	Numpad_1: 0x4f, Numpad_2: 0x50, Numpad_3: 0x51, Numpad_0: 0x52,
	Numpad_Decimal: 0x53, Numpad_Multiply: 0x37
};

const EXTENDED: Record<string, number> = {
	Numpad_Enter: 0x1c, Numpad_Divide: 0x35, RightControl: 0x1d, RightAlt: 0x38,
	Home: 0x47, UpArrow: 0x48, PageUp: 0x49, LeftArrow: 0x4b, RightArrow: 0x4d,
	End: 0x4f, DownArrow: 0x50, PageDown: 0x51, Insert: 0x52, Delete: 0x53
};

/** Positions physiques des rangées principales, de gauche à droite. */
const ROWS = [
	[0x29, 0x02, 0x03, 0x04, 0x05, 0x06, 0x07, 0x08, 0x09, 0x0a, 0x0b, 0x0c, 0x0d],
	[0x10, 0x11, 0x12, 0x13, 0x14, 0x15, 0x16, 0x17, 0x18, 0x19, 0x1a, 0x1b],
	[0x1e, 0x1f, 0x20, 0x21, 0x22, 0x23, 0x24, 0x25, 0x26, 0x27, 0x28, 0x2b],
	[0x56, 0x2c, 0x2d, 0x2e, 0x2f, 0x30, 0x31, 0x32, 0x33, 0x34, 0x35]
];

const LAYOUTS: Record<string, string[]> = {
	"fr-FR": [
		"SuperscriptTwo Ampersand é DoubleQuote Apostrophe LeftParenthesis Minus è Underline ç à RightParenthesis Equals",
		"A Z E R T Y U I O P Circumflex Dollar",
		"Q S D F G H J K L M ù Asterisk",
		"LessThan W X C V B N Comma SemiColon Colon ExclamationPoint"
	],
	"en-US": [
		"Grave 1 2 3 4 5 6 7 8 9 0 Minus Equals",
		"Q W E R T Y U I O P LeftBracket RightBracket",
		"A S D F G H J K L SemiColon Apostrophe BackSlash",
		"LessThan Z X C V B N M Comma Period Slash"
	]
};

const normalize = (name: string): string => name.normalize("NFC").toLowerCase();

function buildTable(layout: string[]): Map<string, ScanCode> {
	const table = new Map<string, ScanCode>();
	for (const [name, code] of Object.entries(COMMON)) table.set(normalize(name), { code, extended: false });
	for (const [name, code] of Object.entries(EXTENDED)) table.set(normalize(name), { code, extended: true });
	layout.forEach((row, r) => row.split(" ").forEach((name, i) => table.set(normalize(name), { code: ROWS[r][i], extended: false })));
	return table;
}

const TABLES = new Map(Object.entries(LAYOUTS).map(([name, rows]) => [name, buildTable(rows)]));

/**
 * Trouve le code physique d'une touche.
 * @param key Nom de la touche tel qu'écrit par le jeu, par exemple « Key_Dollar ».
 * @param layout Disposition indiquée par le même fichier .binds, par exemple « fr-FR ».
 * @returns Le code, ou undefined si la touche ou la disposition est inconnue.
 */
export function findScanCode(key: string, layout: string): ScanCode | undefined {
	return TABLES.get(layout)?.get(normalize(key.replace(/^Key_/, "")));
}
