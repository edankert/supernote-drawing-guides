/**
 * The package must hold exactly one .bundle (TASK-0122). The Supernote runs the first one it finds, and build/generated
 * keeps files from earlier builds, so a bundle under an old package name would be packaged with the new one. These tests
 * run the two functions of buildPlugin.sh on temporary folders, without a build.
 */
const {execFileSync, spawnSync} = require('child_process');
const fs = require('fs');
const os = require('os');
const path = require('path');

const script: string = fs.readFileSync(path.join(__dirname, '..', 'buildPlugin.sh'), 'utf8');

/** The text of one shell function of the script. */
function shellFunction(name: string): string {
  const found = new RegExp(`^${name}\\(\\) \\{\\n[\\s\\S]*?\\n\\}$`, 'm').exec(script);
  if (!found) {
    throw new Error(`buildPlugin.sh has no function ${name}`);
  }
  return found[0];
}

/** Runs one function of the script with one argument. */
function run(name: string, arg: string): {status: number; out: string} {
  const code = ['set -euo pipefail', shellFunction('write_color_output'), shellFunction(name), `${name} "$1"`].join('\n');
  const res = spawnSync('bash', ['-c', code, 'bash', arg], {encoding: 'utf8'});
  return {status: res.status, out: res.stdout + res.stderr};
}

let dir: string;
beforeEach(() => {
  dir = fs.mkdtempSync(path.join(os.tmpdir(), 'bundle-'));
});
afterEach(() => {
  fs.rmSync(dir, {recursive: true, force: true});
});

/** A zip of a folder holding these files. */
function packageOf(names: string[]): string {
  const source = path.join(dir, 'generated');
  fs.mkdirSync(source);
  for (const name of names) {
    fs.writeFileSync(path.join(source, name), name);
  }
  const zip = path.join(dir, 'package.zip');
  execFileSync('zip', ['-qr', zip, '.'], {cwd: source});
  return zip;
}

test.each([
  [0, ['PluginConfig.json'], 1],
  [1, ['PluginConfig.json', 'DrawingGuides.bundle'], 0],
  [2, ['PluginConfig.json', 'DrawingGuides.bundle', 'PerspectiveGuides.bundle'], 1],
])('a package with %i bundle files is accepted or refused', (_count, names, status) => {
  expect(run('verify_package_has_one_bundle', packageOf(names)).status).toBe(status);
});

test('old bundles are removed and every other file stays', () => {
  for (const name of ['PerspectiveGuides.bundle', 'DrawingGuides.bundle', 'app.npk', 'PluginConfig.json']) {
    fs.writeFileSync(path.join(dir, name), name);
  }
  expect(run('remove_old_bundles', dir).status).toBe(0);
  expect(fs.readdirSync(dir).sort()).toEqual(['PluginConfig.json', 'app.npk']);
});

test('the build removes old bundles before it writes the new one, and checks the package before naming it', () => {
  const main = shellFunction('main');
  const order = ['remove_old_bundles "', 'build_react_native_bundle "', 'new_zip_package "', 'verify_package_has_one_bundle "$zip_path" || exit 1', 'rename_to_snplg_file "'];
  const at = order.map(step => main.indexOf(step));
  expect(at.every(i => i >= 0)).toBe(true);
  expect([...at].sort((a, b) => a - b)).toEqual(at);
});
