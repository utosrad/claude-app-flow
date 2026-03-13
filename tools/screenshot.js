const { exec } = require('child_process');
const fs = require('fs');
const path = require('path');

const IDB = '/Users/umardarsot/Library/Python/3.9/bin/idb';
const TMP = '/tmp/idb_qa_screen.png';

async function screenshot(udid) {
  return new Promise((resolve, reject) => {
    const targetFlag = udid ? `--udid ${udid}` : '';
    exec(`${IDB} screenshot ${targetFlag} ${TMP}`, (err, stdout, stderr) => {
      if (err) return reject(new Error(stderr || err.message));
      try {
        const data = fs.readFileSync(TMP);
        resolve(data.toString('base64'));
      } catch (e) {
        reject(new Error('Failed to read screenshot: ' + e.message));
      }
    });
  });
}

module.exports = { screenshot };
