import path from "node:path";

import { gameDataFolder, JsonFile } from "./json-file";

/** Contenu de Status.json. Le jeu n'écrit que les champs utiles à la situation du joueur. */
export type Status = {
	Flags: number;
	Flags2?: number;
	/** Énergie systèmes, moteurs, armes, en demi-points. */
	Pips?: [number, number, number];
	FireGroup?: number;
	GuiFocus?: number;
	/** Carburant en tonnes. */
	Fuel?: { FuelMain: number; FuelReservoir: number };
	/** Chargement en tonnes. */
	Cargo?: number;
	LegalState?: string;
	Balance?: number;
	Destination?: { Name?: string; Name_Localised?: string };
	BodyName?: string;
	Latitude?: number;
	Longitude?: number;
	/** Hauteur en mètres. */
	Altitude?: number;
	Heading?: number;
	/** De 0 à 1. */
	Oxygen?: number;
	Health?: number;
	/** En kelvins. */
	Temperature?: number;
	Gravity?: number;
	SelectedWeapon?: string;
	SelectedWeapon_Localised?: string;
};

/** État du jeu en direct. */
export class StatusWatcher extends JsonFile<Status> {
	constructor(folder = gameDataFolder()) {
		super(path.join(folder, "Status.json"));
	}
}
