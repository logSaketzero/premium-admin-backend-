const fs = require("fs/promises");
const path = require("path");

// Deletes every regular file in `dir` whose mtime is older than `cutoffMs`
// (epoch ms). Mirrors the CI3 cleanup scripts' scandir + filemtime + unlink
// loop: skips subdirectories, tolerates a missing directory (the upload
// category may not exist in this environment yet) by logging and returning
// 0 rather than throwing, and returns the count of files actually removed.
async function deleteFilesOlderThan(dir, cutoffMs) {
  let entries;
  try {
    entries = await fs.readdir(dir);
  } catch (error) {
    if (error.code === "ENOENT") {
      console.warn(`[fileCleanup] directory does not exist, nothing to clean: ${dir}`);
      return 0;
    }
    throw error;
  }

  let deleted = 0;
  for (const entry of entries) {
    const filePath = path.join(dir, entry);
    const stats = await fs.stat(filePath);
    if (!stats.isFile()) continue;
    if (stats.mtimeMs < cutoffMs) {
      await fs.unlink(filePath);
      deleted += 1;
    }
  }
  return deleted;
}

module.exports = { deleteFilesOlderThan };
