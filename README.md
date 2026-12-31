# Elite DEck Commander (EDEC)

A Stream Deck plugin for Elite Dangerous: send game commands and see live game info on your keys.

> Beta version. Please report problems in the Issues tab.

## Requirements

- Windows 10 or later
- Stream Deck 7.1 or later
- Elite Dangerous (tested with Odyssey on Steam)

## Install

1. Download the `.streamDeckPlugin` file from the Releases page.
2. Double-click it and accept the installation in Stream Deck.
3. The actions appear in the **Elite DEck Commander** category.

## Actions

| Action | What it does |
| --- | --- |
| **Command** | Sends a game command. The plugin finds the key in your Elite Dangerous bindings. Some commands also show their on/off state. |
| **Power** | Sends power to weapons, engines or systems, or resets it, and shows the pips. Hold the key for maximum power. |
| **Alerts** | Lights up on interdiction, attack, shields down, overheat, low fuel or mass lock. Can also play your own sound. Choose **Acknowledge** in the same list to make a key that silences the alert sounds. |
| **Information** | Shows a live value: fuel, cargo, route, station, target, ranks, materials and more. |

You can choose your own icons (PNG, JPG, SVG or animated GIF) for every action.

### Animated GIFs

- 5 MB maximum. A bigger file is not shown.
- Best results: 144 x 144 pixels, 5 seconds or less, under 500 KB.
- GIFs play at up to 10 images per second, the limit set by Elgato.

### Alert sounds

- Choose a WAV or MP3 file for each alert, played once or in a loop while the alert is active.
- A sound starts only if its alert key is on the page shown on your Stream Deck. A sound already playing continues when you change page.
- The **Acknowledge** key works like a master caution button: it silences every alert sound, the alert lights stay on, and a new alert sounds again.
- An acknowledged alert stays silent until it ends, then it is ready to sound again.

## The ⚠ sign

⚠ means that the command is not bound to a keyboard key, so the plugin cannot send it.
Add a key in Elite Dangerous: Options > Controls. The secondary slot works, so you can keep your joystick binding.

## Build from source

Requires Node.js 24 or later.

```
npm install
npm run build
npx streamdeck link com.popsylik.elite-deck-commander.sdPlugin
```

## Credits

Created by Popsylik with [Claude](https://claude.com), the AI assistant from Anthropic, which wrote the code from my ideas, choices and in-game tests.

Inspired by [streamdeck-elite](https://github.com/mhwlng/streamdeck-elite) by mhwlng.

This is an unofficial fan project. It is not affiliated with or endorsed by Frontier Developments, Elgato or Anthropic.

## License

[MIT](LICENSE)
