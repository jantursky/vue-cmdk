<script setup lang="ts">
import { computed } from 'vue'
import { useRecents, usePins, type Command } from 'vue-cmdk-palette'

// Reads the same storage the palette writes to. It mounts fresh each time the
// dialog closes (see SlotsExample), so it always shows what was saved.
const props = defineProps<{ commands: readonly Command[] }>()

const recents = useRecents(() => ({}))
const pins = usePins(() => ({}))

const label = (id: string): string => props.commands.find((command) => command.id === id)?.label ?? id
const recentIds = computed(() => recents.entries.value.map((entry) => entry.id))
</script>

<template>
  <section class="picks" aria-label="Saved picks">
    <h3>Recent</h3>
    <ul v-if="recentIds.length > 0">
      <li v-for="id in recentIds" :key="id">{{ label(id) }}</li>
    </ul>
    <p v-else class="none">Nothing yet. Run a command to see it here.</p>
    <button type="button" :disabled="recentIds.length === 0" @click="recents.clear()">Clear recents</button>

    <h3>Pinned</h3>
    <ul v-if="pins.ids.value.length > 0">
      <li v-for="id in pins.ids.value" :key="id">
        <button type="button" @click="pins.unpin(id)">Unpin {{ label(id) }}</button>
      </li>
    </ul>
    <p v-else class="none">Press Mod+D in the palette to pin a command.</p>
  </section>
</template>

<style scoped>
.picks ul {
  margin: 0.25rem 0 0.75rem;
  padding-left: 1.25rem;
}
.picks h3 {
  margin: 0.75rem 0 0.25rem;
  font-size: 0.95rem;
}
.none {
  margin: 0.25rem 0;
  opacity: 0.7;
}
</style>
