# ios-qa MCP

Gives Claude tools to control the iOS Simulator — tap, swipe, type, screenshot, read the UI tree. Claude acts as a remote QA engineer.

---

## How it works

```
You (Claude Desktop / mobile via Tailscale)
        ↓  MCP protocol (stdin/stdout)
  index.js  ←  tools/
        ↓  shell commands
      idb  (Facebook IDB CLI)
        ↓  companion socket
  iPhone 17 Pro Simulator
        ↓
  com.meatspace.dapp.debug  (Dapital)
```

1. Claude Desktop loads the MCP server on startup via `claude_desktop_config.json`
2. When Claude calls a tool (e.g. `tap_coords`), the server runs the corresponding `idb ui` command
3. Every interaction tool auto-captures a screenshot and returns it so Claude can see the result

---

## Setup (already done)

| Step | What |
|------|------|
| `brew install idb-companion` | Native binary that talks to the simulator |
| `pip3 install fb-idb` | Python CLI that wraps the companion |
| `npm install` in this folder | MCP SDK for Node |
| `claude_desktop_config.json` | Tells Claude Desktop to run this server |

---

## Tools

| Tool | What it does |
|------|-------------|
| `screenshot` | Capture current screen |
| `describe_ui` | List all accessibility elements on screen |
| `tap_element` | Tap by accessibility label (looks up coords automatically) |
| `tap_coords` | Tap by x,y pixel coordinates |
| `type_text` | Type into the focused field |
| `swipe` | Scroll or drag |
| `launch_app` | Open Dapital (or any app by bundle ID) |
| `terminate_app` | Kill an app |
| `list_apps` | Show installed apps + bundle IDs |
| `list_targets` | Show available simulators + UDIDs |
| `key_press` | Press hardware key (e.g. Home = 3) |
| `boot_simulator` | Boot a simulator by UDID |

---

## Before you leave your desk

```bash
~/scripts/start-sim.sh
```

This boots the simulator and launches Dapital. Claude can then control it remotely via Tailscale.

---

## Key values

| Thing | Value |
|-------|-------|
| Default simulator | iPhone 17 Pro |
| UDID | `52116DBB-F9BA-4E71-9D7C-7342CE861121` |
| Bundle ID | `com.meatspace.dapp.debug` |
| idb binary | `/Users/umardarsot/Library/Python/3.9/bin/idb` |

---

## Example prompts

```
Take a screenshot of the current Dapital screen.

Launch com.meatspace.dapp.debug, describe the UI, then tap the "Trade" button.

Navigate to the perps view, set leverage to 10x, and screenshot each step.
```
