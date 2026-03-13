const { exec } = require('child_process');
const { screenshot } = require('./screenshot');

const IDB = '/Users/umardarsot/Library/Python/3.9/bin/idb';

function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

async function launchApp(bundleId, udid) {
  return new Promise((resolve, reject) => {
    const targetFlag = udid ? `--udid ${udid}` : '';
    exec(`${IDB} launch ${targetFlag} ${bundleId}`, async (err, stdout, stderr) => {
      if (err) return reject(new Error(stderr || err.message));
      await sleep(2000); // wait for app to launch
      const img = await screenshot(udid);
      resolve({ launched: bundleId, screenshot: img });
    });
  });
}

async function terminateApp(bundleId, udid) {
  return new Promise((resolve, reject) => {
    const targetFlag = udid ? `--udid ${udid}` : '';
    exec(`${IDB} terminate ${targetFlag} ${bundleId}`, (err, stdout, stderr) => {
      if (err) return reject(new Error(stderr || err.message));
      resolve({ terminated: bundleId });
    });
  });
}

async function listApps(udid) {
  return new Promise((resolve, reject) => {
    const targetFlag = udid ? `--udid ${udid}` : '';
    exec(`${IDB} list-apps ${targetFlag}`, (err, stdout, stderr) => {
      if (err) return reject(new Error(stderr || err.message));
      resolve(stdout);
    });
  });
}

module.exports = { launchApp, terminateApp, listApps };
