const { exec } = require('child_process');

const IDB = process.env.IDB_PATH || 'idb';

async function describeUI(bundleId, udid) {
  return new Promise((resolve, reject) => {
    const targetFlag = udid ? `--udid ${udid}` : '';
    exec(`${IDB} ui describe-all ${targetFlag} --json`, { maxBuffer: 10 * 1024 * 1024 }, (err, stdout, stderr) => {
      if (err) return reject(new Error(stderr || err.message));
      try {
        const tree = JSON.parse(stdout);
        resolve(tree);
      } catch {
        resolve(stdout); // return raw if not JSON
      }
    });
  });
}

module.exports = { describeUI };
