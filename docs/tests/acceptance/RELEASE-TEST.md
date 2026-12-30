---
type: "[[reference]]"
title: "Section order — the sections Drawing Guides releases are tested in"
status: active
owner: user:edwin
created: 2026-12-17
updated: 2026-12-22
gallery: ""
length_limits: {error: false}
---

# Section order

Drawing Guides is tested on one platform, the Supernote. The build to test is 2.1.0. Only the section "Ovals and landscape notes" is written for it. The other sections were written for build 1.2.46, which became 2.0.0, and still name that build. The plugin was called Perspective Guides until 2026-12-22. Its ledger is `docs/releases/ledgers/WORKING-supernote.json`. What a release test does with this file is stated once in `tools/instructions/TESTING.md`, "The release test".

Walk the sections from top to bottom in one session. "Installing Drawing Guides" must be first: it needs the old plugins, and they are gone after it. The other sections reuse the pages of the sections before them.

There is no `gallery:` command. The screens can only be captured on the tablet, so no command on the computer can regenerate the pictures.

The sections name their checks by id under `checks:`. Most checks start on the same screen, the guides screen, so a list by screen would put them all in one section. The two `surfaces:` lists only place the lines about what changed.

The length check reports warnings, not errors (`length_limits: {error: false}`). No line of this session is over its limit. The device checks outside this session still have long lines, and those are shortened when the checks are next run.

### Installing Drawing Guides

```yaml
surfaces: ["Toolbar and lasso menu"]
checks: ["TST-0018"]
state: "The old Perspective Guides 1.2.x and the separate Composition Guides plugin are installed. Build 1.2.46 of Drawing Guides is in the folder MyStyle and is not installed yet."
bench: ["The Supernote with both old plugins installed", "DrawingGuides.snplg, build 1.2.46, in the folder MyStyle", "A PDF on the Supernote"]
```

### The new look

```yaml
checks: ["TST-0022", "TST-0023"]
state: "Drawing Guides 1.2.46 is installed. Page 1 of the copied note still has the two crosses in a panel."
bench: ["The Supernote with Drawing Guides 1.2.46", "A USB cable to the computer, so the agent can take screenshots"]
```

### Guides on the tablet

```yaml
surfaces: ["Fan screen"]
checks: ["TST-0003", "TST-0004", "TST-0005", "TST-0017"]
state: "Drawing Guides 1.2.46 is installed. No page with the template of four horizontal boxes has been opened with it yet."
bench: ["The Supernote with Drawing Guides 1.2.46", "A USB cable to the computer, so the agent can read the tablet's log"]
```

### Panel edges and line width

```yaml
checks: ["TST-0007", "TST-0009", "TST-0010"]
state: "Drawing Guides 1.2.46 is installed. The page with the guides that Perspective Guides 1.2.0 drew on 17 December is still there."
bench: ["The Supernote with Drawing Guides 1.2.46", "A USB cable to the computer, so the agent can take screenshots"]
```

### Other fixes of 2.0.0

```yaml
checks: ["TST-0020"]
state: "Drawing Guides 1.2.46 and the Figure Guides plugin are installed. The pages of the last section are still there."
bench: ["The Supernote with Drawing Guides 1.2.46 and Figure Guides", "A USB cable to the computer, taken out for the last group of steps"]
```

### Composition guides

```yaml
checks: ["TST-0019"]
state: "Drawing Guides 1.2.46 is installed, and the separate Composition Guides plugin is not."
bench: ["The Supernote with Drawing Guides 1.2.46", "A USB cable to the computer, so the agent can read the tablet's log"]
```

### A recognition note

```yaml
checks: ["TST-0016"]
state: "Drawing Guides 1.2.46 is installed, and a real-time recognition note is open."
bench: ["The Supernote with Drawing Guides 1.2.46", "A USB cable to the computer, so the agent can read the tablet's log"]
```

### Guides as pen strokes

```yaml
checks: ["TST-0021"]
state: "Drawing Guides 1.2.46 is installed. The page with guides of the old Perspective Guides version, prepared in the first section, is still there."
bench: ["The Supernote with Drawing Guides 1.2.46", "A USB cable to the computer, so the agent can read the tablet's log"]
```

### Ovals and landscape notes

```yaml
surfaces: ["Oval screen"]
checks: ["TST-0024", "TST-0025"]
state: "Drawing Guides 2.1.0 is installed. A landscape note and a portrait note each have an empty page."
bench: ["The Supernote with Drawing Guides 2.1.0", "A USB cable to the computer, so the agent can read the tablet's log"]
```
