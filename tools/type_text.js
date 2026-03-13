const { exec } = require('child_process');
const { screenshot } = require('./screenshot');

const IDB = '/Users/umardarsot/Library/Python/3.9/bin/idb';

function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

async function typeText(text, udid) {
  return new Promise((resolve, reject) => {
    const targetFlag = udid ? `--udid ${udid}` : '';
    // Escape text for shell
    const escaped = text.replace(/'/g, "'\\''");
    exec(`${IDB} ui text ${targetFlag} '${escaped}'`, async (err, stdout, stderr) => {
      if (err) return reject(new Error(stderr || err.message));
      await sleep(500);
      const img = await screenshot(udid);
      resolve({ typed: text, screenshot: img });
    });
  });
}

module.exports = { typeText };
