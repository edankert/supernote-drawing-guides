/**
 * The files shared with the sibling plugins, kept as byte copies.
 * - src/panels.ts and src/pixels.ts (FEAT-0009, TASK-0074) are the files that Comic Panels shares, so both plugins pick
 *   panels by the same rules. The rules are in supernote-plugins-common, docs/reference/REF-0012-Picking-A-Panel.md.
 * - src/DropDown.tsx and its test __tests__/dropDown.test.tsx (TASK-0113) are the drop-down control the plugins share. The rule for
 *   when a row is a drop-down is in supernote-plugins-common, docs/reference/REF-0008-Screens-Shared-By-The-Plugins.md, "The
 *   drop-down: one value from a list, picked in place". The test is covered too, because a copy whose test drifted from the
 *   siblings' would no longer prove the same behaviour.
 *
 * (a) The hash of each copy is written here with the date it was copied, so CI fails when someone edits a copy in this repo.
 * (b) When the sibling repo is on this computer, each copy must be identical to the file at the same path there. CI does not
 *     have it, so that part prints a line and skips.
 *
 * src/PanelPicker.tsx and src/geometry.ts (TASK-0120) came in with the composition guides.
 *
 * DELIBERATE_DIFFERENCES is empty. If a copy ever has to differ, name the file here with the reason, and write it in the note of
 * the feature that copied it (FEAT-0009 "Shared picking code" for the panel files, FEAT-0010 for the drop-down).
 */
import {createHash} from 'crypto';
import {existsSync, readFileSync} from 'fs';
import {join} from 'path';

/** Each copy by its path from the repo root, with the date it was last copied from a sibling repo (and found identical in the other one). */
const COPIES: {path: string; copiedOn: string; sha256: string}[] = [
  {path: 'src/panels.ts', copiedOn: '2026-12-22', sha256: '1b854f2c9635901c7c35b45169de05218660911873f5c29ce87ac63aab02e09c'},
  {path: 'src/pixels.ts', copiedOn: '2026-12-21', sha256: '0903876302d2855df02dc3052d18635c867650804182833ea7bd8eda79213f5c'},
  {path: 'src/DropDown.tsx', copiedOn: '2026-12-19', sha256: '1e09111ceffbe96b9d42a58f28ca5b36fcdf15f61267daf3a002ad15e38ea9c8'},
  {path: 'src/PanelPicker.tsx', copiedOn: '2026-12-22', sha256: 'd7fabdb7e2f5bbc220ff22daa407264574df858b4870d19cbf53a1a687b9bd0f'},
  {path: 'src/geometry.ts', copiedOn: '2026-12-22', sha256: '0af5d79f4831abf03ba0bd9cbe7f656061cd20516e61513caa45959ec13caf0f'},
  {path: '__tests__/dropDown.test.tsx', copiedOn: '2026-12-19', sha256: '17f29f46bec33d3735b1f8fc1313caa82d9479c0b392f2f775a51c9412f63391'},
];
const DELIBERATE_DIFFERENCES: {path: string; reason: string}[] = [];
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
