const { exec } = require('child_process');
const { screenshot } = require('./screenshot');

const IDB = '/Users/umardarsot/Library/Python/3.9/bin/idb';

function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

async function swipe(x1, y1, x2, y2, duration, udid) {
  return new Promise((resolve, reject) => {
    const targetFlag = udid ? `--udid ${udid}` : '';
    const dur = duration || 0.3;
    exec(`${IDB} ui swipe ${targetFlag} ${x1} ${y1} ${x2} ${y2} --duration ${dur}`, async (err, stdout, stderr) => {
      if (err) return reject(new Error(stderr || err.message));
      await sleep(800);
      const img = await screenshot(udid);
      resolve({ swiped: { x1, y1, x2, y2 }, screenshot: img });
    });
  });
}

module.exports = { swipe };
