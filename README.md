# ios-qa MCP

An MCP server that hands Claude the iOS Simulator: tap, swipe, type, screenshot, and read the accessibility tree. Claude drives your app the way a QA engineer would.

Twelve tools over stdio, backed by Facebook's `idb` CLI. Every interaction tool returns a fresh screenshot with its result, so Claude sees what its last action did instead of guessing.

## Requirements

macOS with Xcode and at least one iOS Simulator, plus:

```bash
brew install idb-companion
pip3 install fb-idb
```

Node 18 or newer.

## Quickstart

```bash
git clone https://github.com/utosrad/claude-app-flow.git && cd claude-app-flow
npm ci
node index.js    # prints "ios-qa MCP server running", then waits on stdio
```

The server speaks MCP over stdin/stdout, so running it directly just confirms it starts. To actually use it, register it with a client.

### Claude Desktop

Add to `~/Library/Application Support/Claude/claude_desktop_config.json`:

```json
{
  "mcpServers": {
    "ios-qa": {
      "command": "node",
      "args": ["/absolute/path/to/claude-app-flow/index.js"],
      "env": {
        "SIM_UDID": "00000000-0000-0000-0000-000000000000"
      }
    }
  }
}
```

Restart Claude Desktop. The server name is `ios-qa`, which is what shows up in the tool list.

### Claude Code

```bash
claude mcp add ios-qa --env SIM_UDID=<your-udid> -- node /absolute/path/to/claude-app-flow/index.js
```

Or commit a `.mcp.json` in your app's repo with the same `mcpServers` block as above, so the whole team gets it.

### Environment

| Variable | Default | Purpose |
|---|---|---|
| `IDB_PATH` | `idb` on `PATH` | Absolute path to the idb binary, if pip installed it somewhere unusual |
| `SIM_UDID` | none | Target simulator. Omit it and idb uses the sole booted simulator. Get the value from `idb list-targets` or the `list_targets` tool |

## Tools

| Tool | What it does |
|---|---|
| `screenshot` | Capture the current screen as a PNG |
| `describe_ui` | Dump every accessibility element on screen |
| `tap_element` | Tap by accessibility label, resolving coordinates from the tree |
| `tap_coords` | Tap at raw x,y |
| `type_text` | Type into the focused field |
| `swipe` | Drag from one point to another, with optional duration |
| `key_press` | Press a hardware key by HID code (3 = home) |
| `launch_app` | Launch by bundle ID |
| `terminate_app` | Kill an app |
| `list_apps` | Installed apps and their bundle IDs |
| `list_targets` | Available simulators, UDIDs, and boot state |
| `boot_simulator` | Boot a UDID and connect the idb companion |

Prefer `tap_element` over `tap_coords`. Label lookup survives layout changes; pixel coordinates do not.

## How it works

```
Claude Desktop / Claude Code
        │  MCP over stdio
        ▼
    index.js            tool schemas (zod), argument plumbing
        │
        ▼
    tools/*.js          one module per idb subcommand
        │  child_process.exec
        ▼
      idb               Facebook IDB CLI
        │  companion socket
        ▼
   iOS Simulator
```

`tap_element` is the only tool with real logic: it runs `idb ui describe-all --json`, finds the element whose `AXLabel`, `AXUniqueId`, or `title` matches, computes the center of its frame, taps there, waits 800ms for the UI to settle, and screenshots. When no element matches it lists the first 20 available labels in the error, so Claude can correct itself in one turn.

## Example prompts

```
Launch com.example.myapp, describe the UI, then tap the "Trade" button.

Screenshot the current screen and tell me what is misaligned.

Walk through signup: tap "Create account", type a test email, submit, screenshot each step.
```

## Known limitations

- macOS and the iOS Simulator only. No physical devices, no Android.
- Commands are shelled out with string interpolation. Fine for local dev against your own simulator, not something to expose to untrusted input.
- No retry or wait-for-element primitive. Timing is a fixed sleep after taps.

## License

MIT. See [LICENSE](LICENSE).
