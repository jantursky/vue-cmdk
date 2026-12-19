import { afterEach, describe, expect, it } from 'vitest'
import { effectScope, nextTick, ref } from 'vue'

import { useRecents, type RecentsOptions } from '../../src/composables/useRecents'
import type { RecentEntry, RecentsAdapter } from '../../src/core/types'

const stops: (() => void)[] = []
const setup = (options: () => RecentsOptions | false) => {
  const scope = effectScope()
  const recents = scope.run(() => useRecents(options))!
  stops.push(() => scope.stop())
  return recents
}

const entry = (id: string): RecentEntry => ({ id, lastUsedAt: Date.now(), hitCount: 1 })

afterEach(() => {
  stops.splice(0).forEach((stop) => stop())
  localStorage.clear()
})

describe('useRecents', () => {
  it('reports whether recents are on', () => {
    expect(setup(() => false).enabled.value).toBe(false)
    expect(setup(() => ({ storage: { load: () => [], save: () => {} } })).enabled.value).toBe(true)
  })

  it('starts empty and keeps working when the adapter load throws', () => {
    const saved: RecentEntry[][] = []
    const storage: RecentsAdapter = {
      load: () => {
        throw new Error('denied')
      },
      save: (entries) => void saved.push([...entries]),
    }
    const recents = setup(() => ({ storage }))
    expect(recents.entries.value).toEqual([])
    recents.record('a')
    expect(recents.entries.value.map((e) => e.id)).toEqual(['a'])
    expect(saved).toHaveLength(1)
  })

  it('keeps working in memory and saves later picks after an async load rejects', async () => {
    const saved: RecentEntry[][] = []
    let fail!: (error: Error) => void
    const load = new Promise<RecentEntry[]>((_, reject) => (fail = reject))
    const recents = setup(() => ({ storage: { load: () => load, save: (entries) => void saved.push([...entries]) } }))
    recents.record('during')
    fail(new Error('down'))
    await load.catch(() => undefined)
    await nextTick()
    expect(saved).toEqual([])
    recents.record('after')
    expect(recents.entries.value.map((e) => e.id).sort()).toEqual(['after', 'during'])
    expect(saved).toHaveLength(1)
  })

  it('ignores a rejected load of a namespace that was switched away from', async () => {
    let fail!: (error: Error) => void
    const slow = new Promise<RecentEntry[]>((_, reject) => (fail = reject))
    const namespace = ref('a')
    const recents = setup(() => {
      const current = namespace.value
      return { storage: { load: () => (current === 'a' ? slow : [entry('b-recent')]), save: () => {} } }
    })
    namespace.value = 'b'
    await nextTick()
    fail(new Error('down'))
    await slow.catch(() => undefined)
    await nextTick()
    expect(recents.entries.value.map((e) => e.id)).toEqual(['b-recent'])
  })
})
