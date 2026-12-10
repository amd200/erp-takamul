// The installer without the local backend: electron-builder.yml as it is, minus the local-api resources.
// It updates a computer that has the backend without touching it (installer.nsh keeps resources\local-api).
const fs = require("node:fs")
const path = require("node:path")
const yaml = require("js-yaml")

const config = yaml.load(fs.readFileSync(path.join(__dirname, "electron-builder.yml"), "utf8"))

config.extraResources = config.extraResources.filter((entry) => entry.to !== "local-api")
// Its own folder: the files have the same names as the build with the backend.
config.directories.output = "release/nobackend"

module.exports = config
