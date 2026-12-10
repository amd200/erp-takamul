// Run by `npm run desktop:dist:beta`: a beta needs its own version, or it would share a release tag with a normal one.
const { version } = require("./package.json")

if (!/^\d+\.\d+\.\d+-beta\.\d+$/.test(version)) {
  console.error(`Beta build: the version in desktop/package.json must look like 1.1.0-beta.1 (it is ${version}).`)
  process.exit(1)
}
