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
| **Alerts** | Lights up on interdiction, attack, shields down, overheat, low fuel or mass lock. |
| **Information** | Shows a live value: fuel, cargo, route, station, target, ranks, materials and more. |

You can choose your own icons (PNG, JPG or SVG) for every action.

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

Inspired by [streamdeck-elite](https://github.com/mhwlng/streamdeck-elite) by mhwlng.

This is an unofficial fan project. It is not affiliated with or endorsed by Frontier Developments or Elgato.

## License

[MIT](LICENSE)
