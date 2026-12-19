<script setup lang="ts">
import CompactExample from './CompactExample.vue'
import compactSource from './CompactExample.vue?raw'
import ExampleCard from './ExampleCard.vue'
import FullExample from './FullExample.vue'
import fullSource from './FullExample.vue?raw'
import HeadlessExample from './HeadlessExample.vue'
import headlessSource from './HeadlessExample.vue?raw'
import MinimalExample from './MinimalExample.vue'
import minimalSource from './MinimalExample.vue?raw'
import SlotsExample from './SlotsExample.vue'
import slotsSource from './SlotsExample.vue?raw'
import storedPicksSource from './StoredPicks.vue?raw'
import ThemePreviewExample from './ThemePreviewExample.vue'
import themePreviewSource from './ThemePreviewExample.vue?raw'
import TerminalExample from './TerminalExample.vue'
import terminalSource from './TerminalExample.vue?raw'
import ThemedExample from './ThemedExample.vue'
import themedSource from './ThemedExample.vue?raw'

const setup = `import { createApp } from 'vue'
// Optional: the default theme. Leave it out and nothing is styled.
import 'vue-cmdk-palette/style.css'

import App from './App.vue'

createApp(App).mount('#app')`
</script>

<template>
  <section class="examples" aria-labelledby="examples-title">
    <header class="examples-head">
      <p class="eyebrow">Examples</p>
      <h2 id="examples-title" class="section-title">Eight palettes, <span class="accent">one</span> library.</h2>
      <p>
        Each example is one self-contained component. Open <em>View source</em> to read the exact file that runs on this
        page.
      </p>
      <nav class="examples-nav" aria-label="Examples">
        <a href="#example-minimal">Minimal</a>
        <a href="#example-compact">Compact</a>
        <a href="#example-full">Full</a>
        <a href="#example-theme">Theme variables</a>
        <a href="#example-terminal">Custom CSS</a>
        <a href="#example-headless">Headless</a>
        <a href="#example-slots">Slots and options</a>
        <a href="#example-preview">Live preview</a>
      </nav>
    </header>

    <div class="examples-grid">
      <ExampleCard
        id="example-minimal"
        title="Minimal"
        :files="[
          { name: 'MinimalExample.vue', code: minimalSource },
          { name: 'main.ts', code: setup },
        ]"
      >
        <template #description>
          <p>Three commands and the ready-made dialog with its defaults. This is all a palette needs.</p>
        </template>
        <MinimalExample />
      </ExampleCard>

      <ExampleCard id="example-compact" title="Compact" :files="[{ name: 'CompactExample.vue', code: compactSource }]">
        <template #description>
          <p>A dense inline palette for a toolbar or sidebar: tighter rows, no footer, no quick-select digits.</p>
        </template>
        <CompactExample />
      </ExampleCard>

      <ExampleCard id="example-full" title="Full" :files="[{ name: 'FullExample.vue', code: fullSource }]">
        <template #description>
          <p>
            Scopes with <code>&gt;</code> and <code>@</code> prefixes, an async nested page, links, disabled and hidden
            rows, shortcuts, badges, the detail panel, recents, and the <code>select</code> and
            <code>error</code> events.
          </p>
        </template>
        <FullExample />
      </ExampleCard>

      <ExampleCard
        id="example-theme"
        title="Theme variables"
        :files="[{ name: 'ThemedExample.vue', code: themedSource }]"
      >
        <template #description>
          <p>
            Restyled with <code>--cmdk-*</code> variables only. Set them on <code>:root</code> for the whole app, or on
            a wrapper as here.
          </p>
        </template>
        <ThemedExample />
      </ExampleCard>

      <ExampleCard
        id="example-terminal"
        title="Custom CSS"
        :files="[{ name: 'TerminalExample.vue', code: terminalSource }]"
      >
        <template #description>
          <p>
            Variables plus a few rules aimed at the <code>data-cmdk-*</code> hooks and the
            <code>data-selected</code> and <code>data-disabled</code> states.
          </p>
        </template>
        <TerminalExample />
      </ExampleCard>

      <ExampleCard
        id="example-headless"
        title="Headless"
        :files="[{ name: 'HeadlessExample.vue', code: headlessSource }]"
      >
        <template #description>
          <p>
            <code>useCommandPalette()</code> with your own input and list. The composable gives the ranking, the
            selection and the ARIA ids, and the markup stays yours.
          </p>
        </template>
        <HeadlessExample />
      </ExampleCard>

      <ExampleCard
        id="example-slots"
        title="Slots and options"
        :files="[
          { name: 'SlotsExample.vue', code: slotsSource },
          { name: 'StoredPicks.vue', code: storedPicksSource },
        ]"
      >
        <template #description>
          <p>
            A dialog with its slots filled (input prefix, group headings, empty, loading, detail, footer, breadcrumb),
            five rows at a time, and <code>dismissible</code> turned off with the checkbox. The panel lists the recents
            and pins the palette saves, read through <code>useRecents</code> and <code>usePins</code>.
          </p>
        </template>
        <SlotsExample />
      </ExampleCard>

      <ExampleCard
        id="example-preview"
        title="Live preview"
        :files="[{ name: 'ThemePreviewExample.vue', code: themePreviewSource }]"
      >
        <template #description>
          <p>
            Arrow through the looks and the sample previews each one, bound with <code>v-model:selected</code>. Enter
            keeps the look; Escape brings back the one that was there.
          </p>
        </template>
        <ThemePreviewExample />
      </ExampleCard>
    </div>
  </section>
</template>
