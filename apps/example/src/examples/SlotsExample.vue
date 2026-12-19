<script setup lang="ts">
import { ref } from 'vue'
import { CommandPaletteDialog, type Command, type CommandContext } from 'vue-cmdk-palette'

import StoredPicks from './StoredPicks.vue'

const last = ref('nothing yet')
const open = ref(false)
const dismissible = ref(true)
// Bumped on close so StoredPicks remounts and reloads what the palette saved.
const session = ref(0)

const run = (context: CommandContext): void => {
  last.value = context.command.label
}

const commands: Command[] = [
  {
    kind: 'action',
    id: 'deploy',
    label: 'Deploy to production',
    group: 'Project',
    hint: 'Takes about a minute',
    perform: run,
  },
  { kind: 'action', id: 'preview', label: 'Create a preview', group: 'Project', perform: run },
  { kind: 'action', id: 'logs', label: 'Open logs', group: 'Project', hint: 'Last 24 hours', perform: run },
  { kind: 'action', id: 'invite', label: 'Invite a teammate', group: 'Team', perform: run },
  { kind: 'action', id: 'export', label: 'Export invoices', group: 'Team', disabled: 'Admins only', perform: run },
  {
    // Children load after a short delay, so the loading slot shows while they arrive.
    kind: 'page',
    id: 'settings',
    label: 'Settings',
    group: 'Team',
    children: async () => {
      await new Promise((resolve) => setTimeout(resolve, 900))
      return [
        { kind: 'action', id: 'theme', label: 'Theme', perform: run },
        { kind: 'action', id: 'locale', label: 'Language', perform: run },
      ]
    },
  },
]

const onOpenChange = (value: boolean): void => {
  open.value = value
  if (!value) session.value += 1
}
</script>

<template>
  <div class="slots-demo">
    <div class="controls">
      <button type="button" @click="onOpenChange(true)">Open the palette</button>
      <label><input v-model="dismissible" type="checkbox" /> Dismissible</label>
    </div>
    <p class="note">Last command: {{ last }}</p>
    <StoredPicks :key="session" :commands="commands" />
  </div>

  <CommandPaletteDialog
    :open="open"
    :commands="commands"
    :max-results="5"
    :dismissible="dismissible"
    show-detail
    pins
    :hotkey="false"
    @update:open="onOpenChange"
    @select="(command) => (last = command.label)"
  >
    <template #input-prefix><span class="prefix">Find</span></template>
    <template #group-heading="{ heading, count }">
      <span class="heading">{{ heading }}</span>
      <span class="count">{{ count }}</span>
    </template>
    <template #empty="{ query }">
      <p>No command matches “{{ query }}”. Try “deploy”.</p>
    </template>
    <template #loading><p>Fetching…</p></template>
    <template #detail="{ row }">
      <p v-if="row">
        <strong>{{ row.command.label }}</strong> {{ row.command.hint ?? 'No hint' }}
      </p>
    </template>
    <template #footer="{ list }">
      <span>{{ list.rows.length }} of {{ list.total }} shown</span>
    </template>
    <template #breadcrumb="{ trail }">
      <span v-if="trail.length">{{ trail.join(' / ') }}</span>
    </template>
  </CommandPaletteDialog>
</template>

<style scoped>
.controls {
  display: flex;
  gap: 1rem;
  align-items: center;
  flex-wrap: wrap;
}
.note {
  margin: 0.75rem 0;
}
</style>
