import type { Bindings } from "../game/bindings";
import type { ScanCode } from "../game/keymap";

/** Signale une commande sans touche de clavier dans le jeu : le plugin ne peut pas l'envoyer. */
export const NO_KEY_MARK = " ⚠";

/** Touches à envoyer pour une commande. Échoue avec la raison si le plugin ne peut pas les envoyer. */
export function findCodes(bindings: Bindings, command: string | undefined): ScanCode[] {
	if (!command) throw new Error("aucune commande choisie");
	const shortcut = bindings.find(command);
	if (!shortcut) throw new Error("aucune touche de clavier dans le jeu");
	if (!shortcut.codes) throw new Error(`touche inconnue du plugin : ${shortcut.names.join(" + ")}`);
	return shortcut.codes;
}
