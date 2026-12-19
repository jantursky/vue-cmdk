<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { CommandPaletteDialog, type Command } from 'vue-cmdk-palette'

type Look = 'default' | 'sepia' | 'ocean'

const LOOKS: { id: Look; label: string }[] = [
  { id: 'default', label: 'Default' },
  { id: 'sepia', label: 'Sepia' },
  { id: 'ocean', label: 'Ocean' },
]

const idOf = (look: Look): string => `look-${look}`
const lookOf = (id: string | null | undefined): Look | null => LOOKS.find((look) => idOf(look.id) === id)?.id ?? null

// `committed` is what the page shows; the highlighted row previews a look while the palette is open.
// The dialog teleports into the stage, which must be in the document first, so it mounts after the first render.
const ready = ref(false)
onMounted(() => {
  ready.value = true
})

const committed = ref<Look>('default')
const highlighted = ref<string | null>(null)
const open = ref(false)

const shown = computed<Look>(() => (open.value ? (lookOf(highlighted.value) ?? committed.value) : committed.value))

const commands: Command[] = LOOKS.map((look) => ({
  kind: 'action',
  id: idOf(look.id),
  label: `Look: ${look.label}`,
  group: 'Look',
  perform: () => undefined,
}))

const onSelect = (command: Command): void => {
  const look = lookOf(command.id)
  if (look !== null) committed.value = look
}

const onOpenChange = (value: boolean): void => {
  open.value = value
  // Closing without choosing leaves `committed` alone, so the previous look returns.
  if (!value) highlighted.value = null
}
</script>

<template>
  <div class="preview">
    <div id="theme-preview-stage" class="stage" :data-look="shown">
      <p class="sample">A sample page. The palette below previews each look as you arrow through it.</p>
    </div>
    <p class="note">Current look: {{ committed }}</p>
    <button type="button" @click="onOpenChange(true)">Pick a look</button>
  </div>

  <CommandPaletteDialog
    v-if="ready"
    v-model:selected="highlighted"
    :open="open"
    :commands="commands"
    to="#theme-preview-stage"
    :default-selected="idOf(committed)"
    :hotkey="false"
    :show-detail="false"
    @update:open="onOpenChange"
    @select="onSelect"
  />
</template>

<style scoped>
.preview {
  display: grid;
  gap: 0.75rem;
  justify-items: start;
}

.stage {
  width: 100%;
  padding: 1rem;
  border-radius: 12px;
  background: #ffffff;
  color: #1a1a1a;
}

.stage[data-look='sepia'] {
  --cmdk-bg: #f4ecd8;
  --cmdk-fg: #5b4636;
  --cmdk-fg-muted: #8a6f58;
  --cmdk-bg-hover: #e8dcc0;
  --cmdk-border: #d9c9a6;
  --cmdk-accent: #9c5a2b;
  --cmdk-accent-fg: #ffffff;
  background: #f4ecd8;
  color: #5b4636;
}

.stage[data-look='ocean'] {
  --cmdk-bg: #0b2a3c;
  --cmdk-fg: #d9f0ff;
  --cmdk-fg-muted: #8fb8cc;
  --cmdk-bg-hover: #15405a;
  --cmdk-border: #1d4a5e;
  --cmdk-accent: #2bb3c0;
  --cmdk-accent-fg: #04202b;
  background: #0b2a3c;
  color: #d9f0ff;
}

.sample {
  margin: 0;
}

.note {
  margin: 0;
}
</style>
