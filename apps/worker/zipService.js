const { execFile } = require("child_process");
const fs = require("fs");
const path = require("path");

function createZip() {
  return new Promise((resolve, reject) => {
    const clipsDir = path.join(__dirname, "clips");
    const zipFile = path.join(__dirname, "clips.zip");

    if (fs.existsSync(zipFile)) fs.unlinkSync(zipFile);

    // execFile with cwd option instead of `cd X && zip ...` shell string —
    // avoids shell injection and is simpler.
    execFile("zip", ["-r", zipFile, "."], { cwd: clipsDir }, (err) => {
      if (err) return reject(new Error(err.message));
      resolve(zipFile);
    });
  });
}

module.exports = { createZip };
