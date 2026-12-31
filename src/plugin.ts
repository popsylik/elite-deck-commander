import streamDeck from "@elgato/streamdeck";

import { AlertsAction } from "./actions/alerts";
import { CommandAction } from "./actions/command";
import { InformationAction } from "./actions/information";
import { PowerAction } from "./actions/power";
import { Alarm } from "./game/alarm";
import { Alerts } from "./game/alerts";
import { Bindings } from "./game/bindings";
import { GameState } from "./game/game-state";
import { JournalWatcher } from "./game/journal";
import { StatusWatcher } from "./game/status";

streamDeck.logger.setLevel("info");

const bindings = new Bindings();
bindings.on("change", () => {
	const ids = bindings.ids;
	streamDeck.logger.info(`${ids.length} commandes lues, dont ${ids.filter((id) => bindings.find(id)?.codes).length} avec une touche de clavier`);
});
bindings.on("error", (err) => streamDeck.logger.error("Lecture des commandes du jeu impossible", err));

const status = new StatusWatcher();
status.once("change", () => streamDeck.logger.info("État du jeu lu dans Status.json"));

const journal = new JournalWatcher();
const alerts = new Alerts(status, journal);
const alarm = new Alarm(alerts);
alarm.on("error", (file, err) => streamDeck.logger.warn(`Son illisible : ${file}`, err));
const game = new GameState(status, journal);

streamDeck.actions.registerAction(new CommandAction(bindings, status));
streamDeck.actions.registerAction(new PowerAction(bindings, status));
streamDeck.actions.registerAction(new AlertsAction(alerts, alarm));
streamDeck.actions.registerAction(new InformationAction(game));

bindings.start();
status.start();
journal.start();
game.start();
streamDeck.connect();
