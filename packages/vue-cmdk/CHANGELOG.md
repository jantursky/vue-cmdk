# Changelog

All notable changes to `vue-cmdk` are listed here. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and versions follow [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [1.8.0] - 2026-12-19

### Added

- `v-model:selected` on `CommandPalette` and `CommandPaletteDialog` reads and sets the highlighted command's id, and `null` means no row is highlighted. `useCommandPalette` takes the same as `selected`.
- `auto-select` (`'first'` by default, or `'none'`) decides whether the first row is highlighted when the palette opens. `default-selected` sets the id highlighted at start.
- `show({ page, scope, query })` on the dialog and the inline palette opens the palette at a page, scope or query. The composable offers the same as `showAt(start?)`.
- `vim-bindings` adds Ctrl+N and Ctrl+J for down, and Ctrl+P and Ctrl+K for up, to the search field. Off by default.
- A "Live preview" card in the demo. Arrowing through the looks previews each one on the stage, Escape restores the committed look, and Enter keeps the highlighted one.

### Changed

- The main entry's size budget rises from 14.25 kB to 14.75 kB gzipped, because the highlight and open options add about 0.5 kB. The bundle is now about 14.6 kB.
- With `vim-bindings` on, Ctrl+K moves the selection up while the dialog is open instead of closing it. Ctrl+K still opens the dialog when it is closed.

### Fixed

- `default-selected` applies when the palette opens even while `v-model:selected` is `null`. Before, a `null` model blocked it.

## [1.7.0] - 2026-12-19

### Added

- The browser and accessibility suites run in Chromium, Firefox and WebKit on every pull request, with the Playwright browsers cached between runs.
- Every public export is mentioned in the docs or the README, types included. `bun run check:docs` fails when a new export is mentioned nowhere, and `bun run check` runs it.
- A "Why a data-driven list" note in the search guide and the README.
- A "Slots and options" example in the demo. It fills the input prefix, group heading, empty, loading, detail, footer and breadcrumb slots, sets `max-results` and `dismissible`, and shows the recents and pins read through `useRecents` and `usePins`.

### Fixed

- When the `commands` list changes while the palette is open, the selection moves to the first enabled row, as it does after a query change. A fresh array with the same commands keeps the selection.
- The list height follows the visual viewport from the moment the palette opens, not only after the next keyboard or viewport change.

### Changed

- The build prints the exact gzip byte count it compares against each size budget.
- The bundle size in the README and docs is the measured one: about 14 kB for the whole entry, about 13.5 kB for an app that imports only `CommandPaletteDialog`. The earlier figure, about 11 kB, was wrong.

## [1.6.0] - 2026-11-25

### Added

- New entry `vue-cmdk-palette/nuxt`: a Nuxt module (config key `cmdk`) that registers the components globally, auto-imports the composables, adds the stylesheet and installs one command registry per app instance. Options: `css`, `registry` and `prefix`. It needs Nuxt 3.13 or later, and `@nuxt/kit` is an optional peer dependency.
- The search field sets `enterkeyhint="go"`.
- While the dialog is open, its list height follows the visual viewport, so an on-screen keyboard shrinks the list instead of covering it.
- The default theme hides the footer key hints and quick-select digits on touch-only devices, gives rows at least 44 px of height there, and uses the full width of screens up to 520 px, with safe-area insets.

### Changed

- Only mouse and pen movement changes the selection on hover. A finger dragged across rows to scroll no longer selects them. Tapping a row still activates it.
- While the dialog is open, a touch drag outside the list no longer scrolls the page behind it, including on iOS Safari. A drag on the list stops at the list's end.
- `--cmdk-max-height` defaults to `560px` instead of `min(560px, 100vh - 160px)`, and the list is also capped at the visible viewport height while open. Overrides keep working.

## [1.5.0] - 2026-11-15

### Added

- `results` and `searching` props and composable options: commands matched elsewhere (a server, say) are listed after the local matches on the root page, without the built-in or custom filter, and `searching` keeps the loading state instead of the empty one while no row is listed.
- New entry `vue-cmdk-palette/sources` with `useCommandSources(query, sources, options)`: debounced, minimum length, per-source limit and default group, aborted stale requests, a small per-source cache and per-source error isolation. The entry has its own 2 kB size budget.

## [1.4.0] - 2026-11-06

### Added

- `confirm` on `action` and `link` commands (`true` or a prompt string): the first activation arms the row and shows the prompt, the second runs the command. Moving the selection, typing, Escape or closing disarms it, with no timeout. New `armed` item slot prop, `data-armed` row attribute and `--cmdk-armed-bg` / `--cmdk-armed-fg` theme variables.
- `argument` on `action` commands (`{ placeholder?, initial?, validate? }`): activating the command opens an input step with one row, and `perform` receives the trimmed text as `ctx.value`. `validate` can refuse the text with a message.
- `pins` prop and composable option: Mod+D pins or unpins the selected row, and pinned commands show first in a "Pinned" group for an empty query. They are stored in `localStorage` under `vue-cmdk:pins` or in a custom `PinsAdapter`. Off by default.
- `usePins()`, `createPinsStorageAdapter()`, and the `PinsAdapter`, `PinsOptions` and `CommandArgument` types.
- `pin(id)`, `unpin(id)` and `togglePin(id)` on the composable and on both components, plus `armed`, `argumentCommand`, `pinned` and `arm(command)` on the composable. The `pinned` and `prompt` item slot props and the `data-pinned` row attribute.
- New labels: `confirm`, `pinned`, `pin`, `unpin` and `argumentEmpty`.
- With `bindShortcuts`, the shortcut of a `confirm` command opens the dialog with the row armed, and the shortcut of an `argument` command opens its input step. Neither runs before the user activates it.

### Changed

- Escape disarms an armed row first, and leaves an argument step like a child page. Backspace on an empty field also leaves the step.
- Pinned commands are left out of the Recent group, and the next recents fill their places.

## [1.3.0] - 2026-10-28

### Added

- `createCommandRegistry()`, `provideCommandRegistry()` and `useRegisterCommands()`: components add commands to the palette while they are mounted, and the commands are removed when the component unmounts. A palette lists its own `commands` first, then the registered ones.
- A `registry` option on `useCommandPalette`, for headless palettes.
- A `bindShortcuts` prop on `<CommandPaletteDialog>`: while the dialog is closed, a command's chord-string `shortcut` (such as `'mod+shift+c'`) runs that command. Array shortcuts stay display-only.
- `useCommandShortcuts(commands, { run, enabled })`, the same binding for headless and inline palettes.
- Development warnings for two commands bound to one chord, and for a command chord equal to the dialog's `hotkey`, which always wins.

### Changed

- The `commands` prop and option are optional and default to an empty list.

## [1.2.2] - 2026-10-24

### Fixed

- The package README states the measured bundle size, about 11 kB minified and gzipped, instead of about 10 kB. The library code is unchanged.

## [1.2.1] - 2026-10-24

### Changed

- The package keywords include `headless`. The library code and the bundle are unchanged.

## [1.2.0] - 2026-10-23

### Added

- Shift+Delete removes the selected row from the Recent group. Apple keyboards have no Delete key, so Shift+Backspace does the same there. The selection stays in place, the footer shows the key while a recent row is selected, and the live region announces the removal.
- `forgetRecent(id)` and `clearRecents()` on `useCommandPalette` and on the template refs of `<CommandPalette>` and `<CommandPaletteDialog>`, plus `forget(id)` and `clear()` on `useRecents`. They save through the configured storage, and the dialog's methods also work while it's closed, so a settings page can offer "Clear history".
- A `no-results` event (`onNoResults` in the composable) with the query and the scope, fired once for a query that matched nothing and stayed unchanged for 500 ms, or right away if the palette closes first.
- Labels `forget` and `forgotten`, and `isRecent(row)` on the composable.

### Fixed

- Search parses the query once per keystroke instead of once per command, which halves the time to filter a long list.

## [1.1.0] - 2026-10-23

### Added

- Search ignores accents: `resume` finds `Résumé`, and `café` finds `Cafe`. The highlight marks the label as written. Labels stored in decomposed form, such as macOS file names, match too.
- A query with several words matches when every word appears in the label, keywords or hint, in any order, so `file new` finds `New file`. The query typed as one run still ranks first, and every matched word is highlighted.
- The build prints the size of an app that imports only `CommandPaletteDialog`, next to the size of the whole entry.

### Changed

- The size budget for the main entry is now 14 kB minified and gzipped, up from 12 kB, to leave room for the next features.
- `matchQuery` marks every query word it finds, and `rankMatch` ranks multi-word queries. Single-word results are unchanged.

### Fixed

- Highlights after a letter whose lower case is longer, such as `İ`, no longer mark the wrong characters.

## [1.0.1] - 2026-10-22

### Fixed

- The default theme now meets the WCAG AA contrast ratio of 4.5:1. The faint text (the result count, the `esc` key, the detail verb) is darker in both modes, and the light accent is a darker teal, `#0a7369`, so white text on it and the active scope chip stay readable.

## [1.0.0] - 2026-10-21

The first version.

### Added

- `<CommandPaletteDialog>`: a modal palette with a global hotkey (`mod+k` by default), optional `/` to open, a focus trap, focus restore and a scroll lock. Shortcuts with ⌥/Alt match the physical key, so they also work on a Mac.
- `<CommandPalette>`: the same palette rendered inline.
- `useCommandPalette()`: the headless state machine, with attribute getters for the WAI-ARIA combobox and listbox pattern.
- Three kinds of command: `action`, `link` (with a new-tab alternate action) and `page` (nested lists, loaded from an array or a sync or async function).
- Substring search over labels, keywords and hints, ranked label prefix, label infix, keyword, then hint. Typographic quotes and dashes match their keyboard forms. A custom `filter` can replace the matcher.
- Scope chips, with Tab and Shift+Tab to cycle and optional typed prefixes such as `>`.
- Recents ranked by frequency and recency, stored in `localStorage` (versioned and namespaced) or through a custom adapter.
- A detail panel, quick-select with ⌘/Ctrl+1-9, layered Escape, and a live region that announces the result count.
- Slots for rows, group headings, the empty and loading states, the detail panel, the footer, the breadcrumb and the field prefix.
- Replaceable labels for every built-in string.
- An optional theme at `vue-cmdk-palette/style.css`, built on `--cmdk-*` variables, with light and dark modes and reduced-motion support.

[1.8.0]: https://www.npmjs.com/package/vue-cmdk-palette/v/1.8.0
[1.7.0]: https://www.npmjs.com/package/vue-cmdk-palette/v/1.7.0
[1.6.0]: https://www.npmjs.com/package/vue-cmdk-palette/v/1.6.0
[1.5.0]: https://www.npmjs.com/package/vue-cmdk-palette/v/1.5.0
[1.4.0]: https://www.npmjs.com/package/vue-cmdk-palette/v/1.4.0
[1.3.0]: https://www.npmjs.com/package/vue-cmdk-palette/v/1.3.0
[1.2.2]: https://www.npmjs.com/package/vue-cmdk-palette/v/1.2.2
[1.2.1]: https://www.npmjs.com/package/vue-cmdk-palette/v/1.2.1
[1.2.0]: https://www.npmjs.com/package/vue-cmdk-palette/v/1.2.0
[1.1.0]: https://www.npmjs.com/package/vue-cmdk-palette/v/1.1.0
[1.0.1]: https://www.npmjs.com/package/vue-cmdk-palette/v/1.0.1
[1.0.0]: https://www.npmjs.com/package/vue-cmdk-palette/v/1.0.0
