import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const PRODUCTS = ["elite-dangerous-odyssey-64", "elite-dangerous-64", "FORC-FDEV-DO-38-IN-40"];

function readRegistry(key: string, value: string): string | undefined {
	try {
		const output = execFileSync("reg", ["query", key, "/v", value], { encoding: "utf8", windowsHide: true, stdio: ["ignore", "pipe", "ignore"] });
		return /REG_(?:EXPAND_)?SZ\s+(.+)/.exec(output)?.[1].trim();
	} catch {
		return undefined;
	}
}

function steamGames(): string[] {
	const steam = readRegistry("HKLM\\SOFTWARE\\WOW6432Node\\Valve\\Steam", "InstallPath") ?? "C:\\Program Files (x86)\\Steam";
	const list = path.join(steam, "steamapps", "libraryfolders.vdf");
	const text = fs.existsSync(list) ? fs.readFileSync(list, "utf8") : "";
	const libraries = [...text.matchAll(/"path"\s+"([^"]+)"/g)].map((match) => match[1].replaceAll("\\\\", "\\"));
	return [steam, ...libraries].map((library) => path.join(library, "steamapps", "common", "Elite Dangerous"));
}

function epicGames(): string[] {
	const manifests = path.join(process.env.PROGRAMDATA ?? "", "Epic", "EpicGamesLauncher", "Data", "Manifests");
	if (!fs.existsSync(manifests)) return [];
	return fs.readdirSync(manifests).filter((file) => file.endsWith(".item")).flatMap((file) => {
		try {
			const { DisplayName = "", InstallLocation = "" } = JSON.parse(fs.readFileSync(path.join(manifests, file), "utf8"));
			return /elite.*dangerous/i.test(DisplayName) ? [InstallLocation] : [];
		} catch {
			return [];
		}
	});
}

let cached: string | undefined;

/** Dossier des préréglages fournis avec le jeu, qu'il soit installé par Steam ou Epic. */
export function findControlSchemes(): string | undefined {
	cached ??= [...steamGames(), ...epicGames()]
		.flatMap((game) => PRODUCTS.map((product) => path.join(game, "Products", product, "ControlSchemes")))
		.find((folder) => fs.existsSync(folder));
	return cached;
}

/** Dossier « Parties enregistrées » de Windows, que le joueur a pu déplacer sur un autre disque. */
export function findSavedGames(): string {
	const key = "HKCU\\Software\\Microsoft\\Windows\\CurrentVersion\\Explorer\\User Shell Folders";
	const folder = readRegistry(key, "{4C5C32FF-BB9D-43B0-B5B4-2D72E54EAAA4}");
	return folder?.replace(/%([^%]+)%/g, (_, name: string) => process.env[name] ?? "") ?? path.join(os.homedir(), "Saved Games");
}
