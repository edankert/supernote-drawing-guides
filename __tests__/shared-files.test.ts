/**
 * The files shared with the sibling plugins, kept as byte copies.
 * - src/panels.ts and src/pixels.ts (FEAT-0009, TASK-0074) are the files that Comic Panels shares, so both plugins pick
 *   panels by the same rules. The rules are in supernote-plugins-common, docs/reference/REF-0012-Picking-A-Panel.md.
 * - src/DropDown.tsx and its test __tests__/dropDown.test.tsx (TASK-0113) are the drop-down control the plugins share. The rule for
 *   when a row is a drop-down is in supernote-plugins-common, docs/reference/REF-0008-Screens-Shared-By-The-Plugins.md, "The
 *   drop-down: one value from a list, picked in place". The test is covered too, because a copy whose test drifted from the
 *   siblings' would no longer prove the same behaviour.
 *
 * - src/Look.tsx and its test __tests__/look.test.tsx (TASK-0131) are the title bar, status band and ticks every plugin takes
 *   over. They were written here, and the other plugins copy them unchanged.
 *
 * (a) The hash of each copy is written here with the date it was copied, so CI fails when someone edits a copy in this repo.
 * (b) When the sibling repo is on this computer, each copy must be identical to the file at the same path there. CI does not
 *     have it, so that part prints a line and skips.
 *
 * src/PanelPicker.tsx and src/geometry.ts (TASK-0120) came in with the composition guides.
 * src/HelpPage.tsx is shared with Comic Panels too; a figure may carry pictures since TASK-0170.
 *
 * DELIBERATE_DIFFERENCES holds the files of TASK-0131 until the sibling has taken them over. When a copy has to differ, name the file here with the reason, and write it in the note of
 * the feature that copied it (FEAT-0009 "Shared picking code" for the panel files, FEAT-0010 for the drop-down).
 */
import {createHash} from 'crypto';
import {existsSync, readFileSync} from 'fs';
import {join} from 'path';

/** Each copy by its path from the repo root, with the date it was last copied from a sibling repo (and found identical in the other one), or for the files of this look, the date they were changed here. */
const COPIES: {path: string; copiedOn: string; sha256: string}[] = [
  {path: 'src/panels.ts', copiedOn: '2026-12-22', sha256: '1b854f2c9635901c7c35b45169de05218660911873f5c29ce87ac63aab02e09c'},
  {path: 'src/pixels.ts', copiedOn: '2026-12-29', sha256: '02ad831e693262f187f70a054ecaba6389f20413de11de670cd4b55237d4ff50'},
  {path: 'src/DropDown.tsx', copiedOn: '2026-12-30', sha256: '4c39c74cee799566c5549c0e83db4204eb6f782350db1dea35b1b74d26a95292'},
  {path: 'src/PanelPicker.tsx', copiedOn: '2026-12-30', sha256: '215b6d135419fb038660a062502a39e81678ef4d65997f47fe0cc3473f316d7e'},
  {path: 'src/geometry.ts', copiedOn: '2026-12-22', sha256: '0af5d79f4831abf03ba0bd9cbe7f656061cd20516e61513caa45959ec13caf0f'},
  {path: '__tests__/dropDown.test.tsx', copiedOn: '2026-12-30', sha256: '923465e7922db8e77637d9fedc400fcc127308117c062cd0490f8dbd024fbe3f'},
  {path: 'src/Look.tsx', copiedOn: '2026-12-29', sha256: 'c05dad49e1c3b254ad5d63558ef0e6da9b8f881d423cae09761f9e26d0d357af'},
  {path: '__tests__/look.test.tsx', copiedOn: '2026-12-29', sha256: 'ee3e38bf40a4511bd22253a8363ba2226fa550395e4aef36db347ceb8bd2a17f'},
  {path: 'src/HelpPage.tsx', copiedOn: '2026-12-29', sha256: '6e2f663468cc0807f7594e0c58a3d37e7094e4b35fa0b79c6ae11800ffa0f614'},
];
/** The files of Supernote's look (FEAT-0021, TASK-0131) were changed or written here first. */
const TAKES_OVER = 'Changed here first for the look of Supernote\'s own plugin. FEAT-0012 of supernote-comic-panels takes this file over.';
const DELIBERATE_DIFFERENCES: {path: string; reason: string}[] = [
  'src/Look.tsx',
  '__tests__/look.test.tsx',
  'src/PanelPicker.tsx',
  'src/DropDown.tsx',
  '__tests__/dropDown.test.tsx',
].map(path => ({path, reason: TAKES_OVER}));
const SIBLINGS = ['supernote-comic-panels'];

const sha = (buf: Buffer) => createHash('sha256').update(buf).digest('hex');
const here = (path: string) => join(__dirname, '..', path);

describe('the shared files', () => {
  for (const {path, copiedOn, sha256} of COPIES) {
    it(`${path} is the copy made on ${copiedOn}`, () => {
      expect({path, sha256: sha(readFileSync(here(path)))}).toEqual({path, sha256});
    });
  }

  for (const repo of SIBLINGS) {
    const root = join(__dirname, '..', '..', repo);
    if (!existsSync(join(root, 'src'))) {
      it(`is the same as ${repo} (skipped: the repo is not on this computer)`, () => {
        console.log(`shared-files: ${repo} is not next to this repo, so the copies were not compared with it.`);
      });
      continue;
    }
    for (const {path} of COPIES) {
      const exception = DELIBERATE_DIFFERENCES.find(d => d.path === path);
      it(`${path} is identical to ${repo}/${path}`, () => {
        if (exception) {
          return;
        }
        const theirs = sha(readFileSync(join(root, path)));
        expect({repo, path, same: theirs === sha(readFileSync(here(path)))}).toEqual({repo, path, same: true});
      });
    }
  }
});
