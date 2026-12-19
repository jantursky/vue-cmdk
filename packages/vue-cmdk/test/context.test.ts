import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import { defineComponent, h } from 'vue'

import { COMMAND_PALETTE_KEY, useCommandPaletteContext } from '../src/context'
import type { UseCommandPaletteReturn } from '../src/composables/useCommandPalette'

describe('useCommandPaletteContext', () => {
  it('throws a clear error when used outside the palette', () => {
    const Orphan = defineComponent({
      setup() {
        useCommandPaletteContext()
        return () => h('span')
      },
    })
    expect(() => mount(Orphan)).toThrow('useCommandPaletteContext() must be used inside <CommandPalette>.')
  })

  it('returns the palette provided by the surrounding component', () => {
    const palette = { marker: 'palette' } as unknown as UseCommandPaletteReturn
    let seen: unknown
    const Child = defineComponent({
      setup() {
        seen = useCommandPaletteContext()
        return () => h('span')
      },
    })
    mount(Child, { global: { provide: { [COMMAND_PALETTE_KEY as symbol]: palette } } })
    expect(seen).toBe(palette)
  })
})
