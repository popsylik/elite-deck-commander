import commonjs from "@rollup/plugin-commonjs";
import nodeResolve from "@rollup/plugin-node-resolve";
import terser from "@rollup/plugin-terser";
import typescript from "@rollup/plugin-typescript";
import fs from "node:fs";
import path from "node:path";
import url from "node:url";

const isWatching = !!process.env.ROLLUP_WATCH;
const sdPlugin = "com.popsylik.elite-deck-commander.sdPlugin";

// koffi contient un module natif Windows : il ne peut pas être fondu dans plugin.js, on le copie donc à côté.
const nativePackages = ["koffi", "@koromix/koffi-win32-x64"];

function copyNativePackages() {
	for (const name of nativePackages) {
		const from = path.join("node_modules", name);
		const to = path.join(sdPlugin, "node_modules", name);
		const versionOf = (dir) => {
			const file = path.join(dir, "package.json");
			return fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, "utf8")).version : undefined;
		};
		if (!versionOf(from)) throw new Error(`${name} est absent : lance "npm install".`);
		// Windows verrouille le module pendant que le plugin tourne : ne copier que si la version change.
		if (versionOf(from) === versionOf(to)) continue;
		const skipped = ["vendor", "doc", "lib"].map((dir) => path.join(from, dir));
		fs.cpSync(from, to, { recursive: true, filter: (file) => !skipped.includes(path.normalize(file)) });
	}
}

/**
 * @type {import('rollup').RollupOptions}
 */
const config = {
	input: "src/plugin.ts",
	external: ["koffi"],
	output: {
		file: `${sdPlugin}/bin/plugin.js`,
		sourcemap: isWatching,
		sourcemapPathTransform: (relativeSourcePath, sourcemapPath) => {
			return url.pathToFileURL(path.resolve(path.dirname(sourcemapPath), relativeSourcePath)).href;
		}
	},
	plugins: [
		{
			name: "copy-native-packages",
			writeBundle: copyNativePackages
		},
		{
			name: "watch-externals",
			buildStart: function () {
				this.addWatchFile(`${sdPlugin}/manifest.json`);
			},
		},
		typescript({
			mapRoot: isWatching ? "./" : undefined
		}),
		nodeResolve({
			browser: false,
			exportConditions: ["node"],
			preferBuiltins: true
		}),
		commonjs(),
		!isWatching && terser(),
		{
			name: "emit-module-package-file",
			generateBundle() {
				this.emitFile({ fileName: "package.json", source: `{ "type": "module" }`, type: "asset" });
			}
		}
	]
};

export default config;
