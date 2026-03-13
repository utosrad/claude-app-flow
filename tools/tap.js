const { exec } = require('child_process');
const { screenshot } = require('./screenshot');

const IDB = '/Users/umardarsot/Library/Python/3.9/bin/idb';

function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

async function tapCoords(x, y, udid) {
  return new Promise((resolve, reject) => {
    const targetFlag = udid ? `--udid ${udid}` : '';
    exec(`${IDB} ui tap ${targetFlag} ${x} ${y}`, async (err, stdout, stderr) => {
      if (err) return reject(new Error(stderr || err.message));
      await sleep(800);
      const img = await screenshot(udid);
      resolve({ tapped: { x, y }, screenshot: img });
    });
  });
}

module.exports = { tapCoords };
