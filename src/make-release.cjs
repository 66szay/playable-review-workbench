// Run after packing the HTML. The manifest hashes the exact bytes distributed by Git.
const fs = require('node:fs');
const path = require('node:path');
const {createHash} = require('node:crypto');
const {version} = require('./release-config.json');
const [htmlFile, manifestFile] = process.argv.slice(2);

if (!htmlFile || !manifestFile || path.resolve(htmlFile).toLowerCase() === path.resolve(manifestFile).toLowerCase()) {
  throw new Error('用法：node make-release.cjs <工作台 HTML> <发行清单 JSON>');
}
if (!/^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/.test(version)) {
  throw new Error('version 须为稳定版三段数字版本号');
}
const bytes = fs.readFileSync(htmlFile);
if (!bytes.subarray(0, 4096).toString('utf8').includes(`<meta name="playable-review-version" content="${version}">`)) {
  throw new Error('HTML 中的版本与 release-config.json 不匹配，请重新构建');
}
const sha256 = createHash('sha256').update(bytes).digest('hex');
fs.mkdirSync(path.dirname(manifestFile), {recursive: true});
fs.writeFileSync(manifestFile, JSON.stringify({version, sha256}, null, 2) + '\n');
console.log(`v${version}  SHA-256 ${sha256}`);
