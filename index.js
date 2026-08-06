#!/usr/bin/env node
const { McpServer } = require('@modelcontextprotocol/sdk/server/mcp.js');
const { StdioServerTransport } = require('@modelcontextprotocol/sdk/server/stdio.js');
const { z } = require('zod');
const { exec } = require('child_process');

const { screenshot } = require('./tools/screenshot');
const { tapCoords } = require('./tools/tap');
const { swipe } = require('./tools/swipe');
const { typeText } = require('./tools/type_text');
const { describeUI } = require('./tools/describe_ui');
const { launchApp, terminateApp, listApps } = require('./tools/launch_app');

const IDB = process.env.IDB_PATH || 'idb';

// Set SIM_UDID so tool calls can omit `udid`. Find yours with `idb list-targets`
// or the `list_targets` tool.
const DEFAULT_UDID = process.env.SIM_UDID || '';

// idb targets the sole booted simulator when --udid is omitted.
const udidFlag = (udid) => (udid ? `--udid ${udid}` : '');

function idbExec(cmd) {
  return new Promise((resolve, reject) => {
    exec(cmd, { maxBuffer: 50 * 1024 * 1024 }, (err, stdout, stderr) => {
      if (err) return reject(new Error(stderr || err.message));
      resolve(stdout);
    });
  });
}

const server = new McpServer({
  name: 'ios-qa',
  version: '1.0.0',
});

// ── screenshot ──────────────────────────────────────────────────────────────
server.tool(
  'screenshot',
  'Take a screenshot of the iOS Simulator and return it as a base64 PNG',
  { udid: z.string().optional().describe('Simulator UDID (defaults to SIM_UDID, or the booted simulator)') },
  async ({ udid }) => {
    const img = await screenshot(udid || DEFAULT_UDID);
    return {
      content: [{ type: 'image', data: img, mimeType: 'image/png' }],
    };
  }
);

// ── describe_ui ─────────────────────────────────────────────────────────────
server.tool(
  'describe_ui',
  'Return the full accessibility tree of the current screen. Use this to find element labels before tapping.',
  {
    bundle_id: z.string().optional().describe('App bundle ID, e.g. com.example.myapp'),
    udid: z.string().optional(),
  },
  async ({ bundle_id, udid }) => {
    const tree = await describeUI(bundle_id, udid || DEFAULT_UDID);
    return {
      content: [{ type: 'text', text: typeof tree === 'string' ? tree : JSON.stringify(tree, null, 2) }],
    };
  }
);

// ── tap_coords ───────────────────────────────────────────────────────────────
server.tool(
  'tap_coords',
  'Tap at specific x,y coordinates on the simulator screen. Always call screenshot first to confirm coordinates.',
  {
    x: z.number().describe('X coordinate'),
    y: z.number().describe('Y coordinate'),
    udid: z.string().optional(),
  },
  async ({ x, y, udid }) => {
    const result = await tapCoords(x, y, udid || DEFAULT_UDID);
    return {
      content: [
        { type: 'text', text: `Tapped (${x}, ${y})` },
        { type: 'image', data: result.screenshot, mimeType: 'image/png' },
      ],
    };
  }
);

// ── tap_element ──────────────────────────────────────────────────────────────
server.tool(
  'tap_element',
  'Tap a UI element by its accessibility label. More stable than coordinate tapping.',
  {
    label: z.string().describe('Accessibility label of the element to tap'),
    bundle_id: z.string().optional(),
    udid: z.string().optional(),
  },
  async ({ label, bundle_id, udid }) => {
    const targetUdid = udid || DEFAULT_UDID;
    const targetFlag = udidFlag(targetUdid);
    // describe-all returns a flat array of elements
    const raw = await idbExec(`${IDB} ui describe-all ${targetFlag} --json`);
    let elements;
    try { elements = JSON.parse(raw); } catch { throw new Error('Could not parse UI tree'); }
    if (!Array.isArray(elements)) throw new Error('Unexpected UI tree format');

    const el = elements.find(e => e.AXLabel === label || e.AXUniqueId === label || e.title === label);
    if (!el) throw new Error(`Element with label "${label}" not found. Available labels: ${elements.map(e => e.AXLabel).filter(Boolean).slice(0, 20).join(', ')}`);

    const f = el.frame || {};
    const cx = Math.round((f.x || 0) + (f.width || 0) / 2);
    const cy = Math.round((f.y || 0) + (f.height || 0) / 2);

    await idbExec(`${IDB} ui tap ${targetFlag} ${cx} ${cy}`);
    await new Promise(r => setTimeout(r, 800));
    const img = await screenshot(targetUdid);
    return {
      content: [
        { type: 'text', text: `Tapped element: "${label}" at (${cx}, ${cy})` },
        { type: 'image', data: img, mimeType: 'image/png' },
      ],
    };
  }
);

// ── type_text ────────────────────────────────────────────────────────────────
server.tool(
  'type_text',
  'Type text into the currently focused input field',
  {
    text: z.string().describe('Text to type'),
    udid: z.string().optional(),
  },
  async ({ text, udid }) => {
    const result = await typeText(text, udid || DEFAULT_UDID);
    return {
      content: [
        { type: 'text', text: `Typed: "${text}"` },
        { type: 'image', data: result.screenshot, mimeType: 'image/png' },
      ],
    };
  }
);

// ── swipe ────────────────────────────────────────────────────────────────────
server.tool(
  'swipe',
  'Swipe from one point to another (e.g. scroll or slider adjustment)',
  {
    x1: z.number(),
    y1: z.number(),
    x2: z.number(),
    y2: z.number(),
    duration: z.number().optional().describe('Swipe duration in seconds (default 0.3)'),
    udid: z.string().optional(),
  },
  async ({ x1, y1, x2, y2, duration, udid }) => {
    const result = await swipe(x1, y1, x2, y2, duration, udid || DEFAULT_UDID);
    return {
      content: [
        { type: 'text', text: `Swiped (${x1},${y1}) → (${x2},${y2})` },
        { type: 'image', data: result.screenshot, mimeType: 'image/png' },
      ],
    };
  }
);

// ── launch_app ───────────────────────────────────────────────────────────────
server.tool(
  'launch_app',
  'Launch an app on the simulator by bundle ID',
  {
    bundle_id: z.string().describe('App bundle ID, e.g. com.example.myapp'),
    udid: z.string().optional(),
  },
  async ({ bundle_id, udid }) => {
    const result = await launchApp(bundle_id, udid || DEFAULT_UDID);
    return {
      content: [
        { type: 'text', text: `Launched ${bundle_id}` },
        { type: 'image', data: result.screenshot, mimeType: 'image/png' },
      ],
    };
  }
);

// ── terminate_app ────────────────────────────────────────────────────────────
server.tool(
  'terminate_app',
  'Terminate a running app on the simulator',
  {
    bundle_id: z.string(),
    udid: z.string().optional(),
  },
  async ({ bundle_id, udid }) => {
    await terminateApp(bundle_id, udid || DEFAULT_UDID);
    return { content: [{ type: 'text', text: `Terminated ${bundle_id}` }] };
  }
);

// ── list_apps ────────────────────────────────────────────────────────────────
server.tool(
  'list_apps',
  'List all installed apps on the simulator',
  { udid: z.string().optional() },
  async ({ udid }) => {
    const apps = await listApps(udid || DEFAULT_UDID);
    return { content: [{ type: 'text', text: apps }] };
  }
);

// ── list_targets ──────────────────────────────────────────────────────────────
server.tool(
  'list_targets',
  'List all available iOS Simulator targets with their UDIDs and boot state',
  {},
  async () => {
    const out = await idbExec(`${IDB} list-targets`);
    return { content: [{ type: 'text', text: out }] };
  }
);

// ── key_press ────────────────────────────────────────────────────────────────
server.tool(
  'key_press',
  'Press a hardware key (e.g. home button). Key codes: 3=home, 4=back',
  {
    key_code: z.number().describe('HID key code'),
    udid: z.string().optional(),
  },
  async ({ key_code, udid }) => {
    const targetFlag = udidFlag(udid || DEFAULT_UDID);
    await idbExec(`${IDB} ui key ${targetFlag} ${key_code}`);
    await new Promise(r => setTimeout(r, 500));
    const img = await screenshot(udid || DEFAULT_UDID);
    return {
      content: [
        { type: 'text', text: `Pressed key ${key_code}` },
        { type: 'image', data: img, mimeType: 'image/png' },
      ],
    };
  }
);

// ── boot_simulator ────────────────────────────────────────────────────────────
server.tool(
  'boot_simulator',
  'Boot a simulator by UDID if it is not already running',
  { udid: z.string().describe('Simulator UDID to boot') },
  async ({ udid }) => {
    await idbExec(`xcrun simctl boot ${udid}`).catch(() => {}); // ignore already-booted error
    await idbExec(`${IDB} connect localhost --udid ${udid}`).catch(() => {});
    return { content: [{ type: 'text', text: `Booted simulator ${udid}` }] };
  }
);

// ── Start server ─────────────────────────────────────────────────────────────
async function main() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
  process.stderr.write('ios-qa MCP server running\n');
}

main().catch(err => {
  process.stderr.write('Fatal: ' + err.message + '\n');
  process.exit(1);
});
