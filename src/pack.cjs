// Bundle only the workbench's own sources and the two vendored libraries.
const fs = require('node:fs');
const path = require('node:path');

if (process.argv.length > 3) throw Error('用法：node pack.cjs [输出 HTML 路径]');
const output = path.resolve(process.argv[2] || 'distribution/playable-workbench.html');
if (!/\.html?$/i.test(output)) throw Error('输出文件需要使用 HTML 扩展名');
if (fs.existsSync(output)) {
  const existing = fs.readFileSync(output, 'utf8');
  if (!existing.includes('window.reviewPackage = ') || !existing.includes('id="stage-well"')) {
    throw Error('此路径已有其他文件，请选择新的工作台输出路径');
  }
}

const read = name => fs.readFileSync(path.join(__dirname, name), 'utf8').replace(/\r\n/g, '\n');
const {version, repository} = JSON.parse(read('release-config.json'));
if (!/^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/.test(version)) throw Error('无效的工作台版本');
const material = ['shader-uniforms.js', 'material-driver.js'];
const runtime = [...material, 'params-runtime.js', 'dom-script-info.js', 'world-camera.js', 'cocos-adapter.js', 'capture.js', 'runtime.js'];
const modules = [...material, 'params-runtime.js', 'source.js', 'shell-media.js', 'asset-workspace.js', 'shell-ui.js',
  'param-fields.js', 'params-panel.js', 'workbench.js',
  'hierarchy-icons.js', 'gizmo.js', 'brush.js', 'world-controls.js', 'editor.js', 'update.js'];
const styles = ['editor.css', 'gizmo.css', 'shell.css', 'update.css'];
const data = {
  release: {version, repository},
  runtimeBase64: Buffer.from(runtime.map(read).join('\n;\n'), 'utf8').toString('base64'),
};
const zip = '/* fflate 0.8.2\n' + read('../vendor/fflate/LICENSE') + '*/\n' + read('../vendor/fflate/fflate-0.8.2.min.js');
const parser = '/* Acorn 8.14.1\n' + read('../vendor/acorn/LICENSE') + '*/\n' + read('../vendor/acorn/acorn-8.14.1.js');
const config = 'window.reviewPackage = ' + JSON.stringify(data).replace(/</g, '\\u003c') + ';';
const script = [zip, parser, config, ...modules.map(read)].join('\n;\n');

let html = read('editor.html');
for (const [token, contents] of [
  ['<!-- REVIEW_VERSION -->', '<meta name="playable-review-version" content="' + version + '">'],
  ['<!-- REVIEW_STYLES -->', '<style>\n' + styles.map(read).join('\n') + '\n</style>'],
  ['<!-- REVIEW_SCRIPTS -->', '<script>\n' + script.replace(/<\/script/gi, '<\\/script') + '\n</script>'],
]) {
  if (html.split(token).length !== 2) throw Error('工作台模板需要唯一插槽 ' + token);
  html = html.replace(token, () => contents);
}
fs.mkdirSync(path.dirname(output), {recursive: true});
fs.writeFileSync(output, html);
console.log('已生成 ' + output + '（' + Buffer.byteLength(html) + ' 字节）');
