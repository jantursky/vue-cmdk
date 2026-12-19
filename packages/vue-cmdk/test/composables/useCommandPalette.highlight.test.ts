import { afterEach, describe, expect, it, vi } from 'vitest'
import { effectScope, nextTick, ref } from 'vue'

import { useCommandPalette, type UseCommandPaletteOptions } from '../../src/composables/useCommandPalette'
import { action, labels, page } from '../fixtures'

const scopes: (() => void)[] = []

const setup = (options: Partial<UseCommandPaletteOptions> & { commands: UseCommandPaletteOptions['commands'] }) => {
  const scope = effectScope()
  const palette = scope.run(() => useCommandPalette({ recents: false, ...options }))!
  scopes.push(() => scope.stop())
  return palette
}

const key = (init: KeyboardEventInit) => new KeyboardEvent('keydown', { cancelable: true, ...init })
const ctrl = (k: string) => key({ key: k, code: `Key${k.toUpperCase()}`, ctrlKey: true })

afterEach(() => {
  scopes.splice(0).forEach((stop) => stop())
  localStorage.clear()
})

const rows = [action('a', 'Alpha'), action('b', 'Beta'), action('c', 'Gamma')]

describe('highlight model', () => {
  it('writes the highlighted id on every move', () => {
    const selected = ref<string | null | undefined>(undefined)
    const palette = setup({ commands: rows, selected })
    palette.move(1)
    palette.move(1)
    expect(selected.value).toBe('c')
  })

  it('highlights the row named by the model, from outside', async () => {
    const selected = ref<string | null | undefined>(undefined)
    const palette = setup({ commands: rows, selected })
    selected.value = 'b'
    await nextTick()
    expect(palette.selected.value?.command.id).toBe('b')
  })

  it('treats an id that is not listed as no highlight, without throwing', async () => {
    const selected = ref<string | null | undefined>(undefined)
    const palette = setup({ commands: rows, selected })
    expect(() => {
      selected.value = 'missing'
    }).not.toThrow()
    await nextTick()
    expect(palette.selected.value).toBeUndefined()
  })

  it('highlights nothing when the model is null', async () => {
    const selected = ref<string | null | undefined>('a')
    const palette = setup({ commands: rows, selected })
    selected.value = null
    await nextTick()
    expect(palette.selected.value).toBeUndefined()
  })

  it('applies a model value present at setup', () => {
    const palette = setup({ commands: rows, selected: ref<string | null | undefined>('c') })
    expect(palette.selected.value?.command.id).toBe('c')
  })

  it('follows the highlight when the palette is uncontrolled', () => {
    const palette = setup({ commands: rows })
    palette.move(1)
    expect(palette.selected.value?.command.id).toBe('b')
  })

  it('moves the highlight to the first displayed row when the command list changes', async () => {
    // Rows are listed by label, so 'Beta' comes before 'Zulu' whatever the order given.
    const selected = ref<string | null | undefined>(undefined)
    const commands = ref([action('a', 'Alpha'), action('b', 'Beta')])
    const palette = setup({ commands, selected })
    palette.move(1)
    commands.value = [action('z', 'Zulu'), action('b', 'Beta')]
    await nextTick()
    expect(palette.selected.value?.command.id).toBe('b')
    expect(selected.value).toBe('b')
  })
})

describe('defaultSelected', () => {
  it('highlights the listed, enabled default instead of the first row', () => {
    const selected = ref<string | null | undefined>(undefined)
    const palette = setup({ commands: rows, defaultSelected: 'b', selected })
    expect(palette.selected.value?.command.id).toBe('b')
    expect(selected.value).toBe('b')
  })

  it('falls back to the first row when the default is not listed', () => {
    const palette = setup({ commands: rows, defaultSelected: 'missing' })
    expect(palette.selected.value?.command.id).toBe('a')
  })

  it('skips a default that is disabled', () => {
    const palette = setup({
      commands: [action('a', 'Alpha'), action('b', 'Beta', { disabled: 'Not here' })],
      defaultSelected: 'b',
    })
    expect(palette.selected.value?.command.id).toBe('a')
  })
})

describe('autoSelect none', () => {
  it('highlights nothing at open, and after a query change', async () => {
    const palette = setup({ commands: rows, autoSelect: 'none' })
    expect(palette.selected.value).toBeUndefined()
    palette.query.value = 'a'
    await nextTick()
    expect(palette.selected.value).toBeUndefined()
  })

  it('highlights the first enabled row on ArrowDown', () => {
    const palette = setup({ commands: rows, autoSelect: 'none' })
    palette.onFieldKeydown(key({ key: 'ArrowDown' }))
    expect(palette.selected.value?.command.id).toBe('a')
  })

  it('highlights the last row on ArrowUp', () => {
    const palette = setup({ commands: rows, autoSelect: 'none' })
    palette.onFieldKeydown(key({ key: 'ArrowUp' }))
    expect(palette.selected.value?.command.id).toBe('c')
  })

  it('does nothing on Enter while no row is highlighted', async () => {
    const onSelect = vi.fn()
    const palette = setup({ commands: rows, autoSelect: 'none', onSelect })
    palette.onFieldKeydown(key({ key: 'Enter' }))
    await new Promise((resolve) => setTimeout(resolve, 0))
    expect(onSelect).not.toHaveBeenCalled()
  })
})

describe('vim bindings', () => {
  it('moves the highlight with Ctrl+N, Ctrl+J, Ctrl+P and Ctrl+K when on', () => {
    const palette = setup({ commands: rows, vimBindings: true })
    const down = ctrl('n')
    palette.onFieldKeydown(down)
    expect(down.defaultPrevented).toBe(true)
    expect(palette.selected.value?.command.id).toBe('b')
    palette.onFieldKeydown(ctrl('j'))
    expect(palette.selected.value?.command.id).toBe('c')
    palette.onFieldKeydown(ctrl('p'))
    expect(palette.selected.value?.command.id).toBe('b')
    palette.onFieldKeydown(ctrl('k'))
    expect(palette.selected.value?.command.id).toBe('a')
  })

  it('wraps like the arrow keys', () => {
    const palette = setup({ commands: rows, vimBindings: true })
    palette.onFieldKeydown(ctrl('k'))
    expect(palette.selected.value?.command.id).toBe('c')
  })

  it('leaves the keys alone when off', () => {
    const palette = setup({ commands: rows })
    const event = ctrl('n')
    palette.onFieldKeydown(event)
    expect(event.defaultPrevented).toBe(false)
    expect(palette.selected.value?.command.id).toBe('a')
  })

  it('does not treat Shift or Alt combinations as movement', () => {
    const palette = setup({ commands: rows, vimBindings: true })
    palette.onFieldKeydown(key({ key: 'N', code: 'KeyN', ctrlKey: true, shiftKey: true }))
    palette.onFieldKeydown(key({ key: 'n', code: 'KeyN', ctrlKey: true, altKey: true }))
    expect(palette.selected.value?.command.id).toBe('a')
  })
})

describe('showAt', () => {
  it('opens at a scope, with its chip active', async () => {
    const palette = setup({
      commands: [action('a', 'Alpha', { scope: 'run' }), action('b', 'Beta')],
      scopes: [{ id: 'run', label: 'Run' }],
    })
    await palette.showAt({ scope: 'run' })
    expect(palette.list.value.scope).toBe('run')
  })

  it('ignores an unknown scope', async () => {
    const palette = setup({ commands: rows, scopes: [{ id: 'run', label: 'Run' }] })
    await palette.showAt({ scope: 'nope' })
    expect(palette.list.value.scope).toBeNull()
  })

  it('opens with a starting query', async () => {
    const palette = setup({ commands: [action('a', 'Theme dark'), action('b', 'Beta')] })
    await palette.showAt({ query: 'theme' })
    expect(palette.query.value).toBe('theme')
    expect(labels(palette.list.value.rows)).toEqual(['Theme dark'])
  })

  it('opens inside a page, with its breadcrumb', async () => {
    const palette = setup({ commands: [page('lang', 'Switch language', [action('en', 'English')])] })
    await palette.showAt({ page: 'lang' })
    expect(palette.breadcrumb.value).toEqual(['Switch language'])
    expect(labels(palette.list.value.rows)).toEqual(['English'])
  })

  it('opens at the root for a page id without children', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    const palette = setup({ commands: rows })
    await palette.showAt({ page: 'missing' })
    expect(palette.breadcrumb.value).toEqual([])
    expect(warn).toHaveBeenCalled()
    warn.mockRestore()
  })

  it('applies the query after a page, since opening a page clears it', async () => {
    const palette = setup({
      commands: [page('lang', 'Switch language', [action('en', 'English'), action('fr', 'French')])],
    })
    await palette.showAt({ page: 'lang', query: 'fr' })
    expect(palette.query.value).toBe('fr')
    expect(labels(palette.list.value.rows)).toEqual(['French'])
  })
})
