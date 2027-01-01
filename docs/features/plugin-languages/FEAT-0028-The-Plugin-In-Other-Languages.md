---
type: "[[feature]]"
id: FEAT-0028
title: "The plugin's texts in other languages (for a later release)"
status: backlog
phase:
owner: user:edwin
created: 2027-01-01
updated: 2027-01-01
source: ["Edwin, 2027-01-01: \"Btw. can we provide different languages for the plugin?\"", "Edwin, 2027-01-01: \"create a feature for the languages, leave it for later\""]
goal: "Someone whose Supernote is set to a language other than English reads the plugin's screens, messages and help in that language."
requirements: []
tasks: []
release: ""
acceptance_exception: ""
acceptance: ""
design: ""
reviewed_by: ""
review_date: ""
review_verdict: ""
review_round: ""
related: ["[[FEAT-0022-A-Help-Page-Behind-A-Question-Mark]]", "[[FEAT-0019-Perspective-And-Composition-Guides-In-One-Plugin]]"]
---

# The plugin's texts in other languages (for a later release)

All texts of Drawing Guides are in English. This feature shows the screens, the messages and the help in the language the Supernote is set to. Nothing is built until Edwin starts it.

> [!quote] As asked (Edwin, 2027-01-01)
> "Btw. can we provide different languages for the plugin?"
>
> "create a feature for the languages, leave it for later"

## Findings
Read on 2027-01-01 in Supernote's documentation and in the code of `sn-plugin-lib`. Nothing was tried on a tablet.
- **Four languages are named.** The page of [registerLangListener](https://docs.supernote.com/en/api-reference/supernote-plugin/plugin-manager/register-lang-listener.md) lists `en`, `ja`, `zh_CN` and `zh_TW`: English, Japanese, Simplified Chinese and Traditional Chinese. It does not say whether the list is complete.
- **The plugin hears when the language changes.** `PluginManager.registerLangListener` passes on the new language code. The library does not repeat the last code to a listener that registers later, so the listener alone does not give the language at the start.
- **No documented call gives the language at the start.** React Native's `I18nManager` may give it (`localeIdentifier`). This needs a test on the tablet.
- **Names and description have one value each.** `PluginConfig.json` has one `name` and one `desc`, and `registerButton` takes one `name`. Perhaps `index.js` can choose the button names when the plugin starts. This needs a test too.
- **InkHub.** The documentation says nothing about a listing in several languages.
- **Amount of text.** A rough count of `src` gives at most about 700 texts with 4,000 words. Most stand in the code itself, not in one list.
- **Shared files.** Some texts stand in files that are the same in several plugins, such as `src/PanelPicker.tsx` and `src/HelpPage.tsx`. Those plugins need the same way of choosing a text.

## Open questions
- Which languages, and in which order? The proposal is Japanese first, because it is on Supernote's list and comic drawing suits these guides. That is a guess: nobody knows which languages the users speak.
- Who reads the translations? Someone who speaks the language should check them, above all words such as "vanishing point" and "lasso".
- Do the button names change too, or do they stay "Perspective", "Composition" and "Oval"?
- Do the other four plugins follow in the same way?

## To keep in mind when it is built
- English is shown for every text that has no translation.
- The messages must fit their two lines in each language, in all six window sizes.
- Every later change of a text then needs its translations too.
