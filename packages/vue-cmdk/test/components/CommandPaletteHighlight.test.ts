import { mount, type VueWrapper } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { nextTick, ref } from 'vue'

import CommandPalette from '../../src/components/CommandPalette.vue'
import CommandPaletteDialog from '../../src/components/CommandPaletteDialog.vue'
import type { Command, Scope } from '../../src/core/types'
import { action, page } from '../fixtures'

const wrappers: VueWrapper[] = []
const flush = () => new Promise((resolve) => setTimeout(resolve, 0))

const COMMANDS: Command[] = [action('a', 'Alpha'), action('b', 'Beta'), action('c', 'Gamma')]

const mountInline = (props: Record<string, unknown>) => {
  const wrapper = mount(CommandPalette, {
    props: { recents: false, commands: COMMANDS, ...props },
    attachTo: document.body,
  })
  wrappers.push(wrapper)
  return wrapper
}

const mountDialog = (props: Record<string, unknown>) => {
  const wrapper = mount(CommandPaletteDialog, {
    props: { recents: false, commands: COMMANDS, ...props },
    attachTo: document.body,
  })
  wrappers.push(wrapper)
  return wrapper
}

const highlighted = (root: ParentNode = document) =>
  root.querySelector<HTMLElement>('[data-cmdk-item][data-selected="true"]')?.textContent.trim() ?? ''

const key = (wrapper: VueWrapper, init: KeyboardEventInit) => {
  const field = wrapper.find('[data-cmdk-input]')
  return field.trigger('keydown', init)
}

afterEach(() => {
  wrappers.splice(0).forEach((wrapper) => wrapper.unmount())
  document.body.innerHTML = ''
  localStorage.clear()
  vi.restoreAllMocks()
})

describe('inline highlight model', () => {
  it('highlights the row the parent binds, and reports every move', async () => {
    const onUpdate = vi.fn()
    const wrapper = mountInline({ selected: 'b', 'onUpdate:selected': onUpdate })
    await nextTick()
    expect(highlighted(wrapper.element)).toContain('Beta')
    await key(wrapper, { key: 'ArrowDown' })
    expect(onUpdate).toHaveBeenLastCalledWith('c')
  })

  it('tracks the highlight itself when the parent does not bind it', async () => {
    const onUpdate = vi.fn()
    const wrapper = mountInline({ 'onUpdate:selected': onUpdate })
    await key(wrapper, { key: 'ArrowDown' })
    await nextTick()
    expect(highlighted(wrapper.element)).toContain('Beta')
    expect(onUpdate).toHaveBeenLastCalledWith('b')
  })

  it('starts with no row highlighted when auto-select is none', async () => {
    const wrapper = mountInline({ autoSelect: 'none' })
    await nextTick()
    expect(wrapper.find('[data-cmdk-item][data-selected="true"]').exists()).toBe(false)
    await key(wrapper, { key: 'ArrowDown' })
    await nextTick()
    expect(highlighted(wrapper.element)).toContain('Alpha')
  })

  it('highlights the default id when the palette mounts', async () => {
    const wrapper = mountInline({ defaultSelected: 'c' })
    await nextTick()
    expect(highlighted(wrapper.element)).toContain('Gamma')
  })

  it('moves with Ctrl+N only when vim bindings are on', async () => {
    const on = mountInline({ vimBindings: true })
    await key(on, { key: 'n', ctrlKey: true })
    await nextTick()
    expect(highlighted(on.element)).toContain('Beta')

    const off = mountInline({})
    await key(off, { key: 'n', ctrlKey: true })
    await nextTick()
    expect(highlighted(off.element)).toContain('Alpha')
  })
})

describe('inline show', () => {
  const SCOPED: Scope[] = [{ id: 'run', label: 'Run' }]

  it('opens at a scope, with its chip active', async () => {
    const wrapper = mountInline({
      commands: [action('a', 'Alpha', { scope: 'run' }), action('b', 'Beta')],
      scopes: SCOPED,
    })
    ;(wrapper.vm as unknown as { show: (start?: object) => void }).show({ scope: 'run' })
    await nextTick()
    expect(wrapper.find('[data-cmdk-chip][data-active="true"]').text()).toContain('Run')
  })

  it('does nothing when called without a start state', async () => {
    const wrapper = mountInline({ scopes: SCOPED })
    const input = wrapper.find<HTMLInputElement>('[data-cmdk-input]')
    await input.setValue('al')
    ;(wrapper.vm as unknown as { show: () => void }).show()
    await nextTick()
    expect(input.element.value).toBe('al')
  })

  it('opens inside a page', async () => {
    const wrapper = mountInline({ commands: [page('lang', 'Switch language', [action('en', 'English')])] })
    ;(wrapper.vm as unknown as { show: (start?: object) => void }).show({ page: 'lang' })
    await flush()
    await nextTick()
    expect(wrapper.find('[data-cmdk-breadcrumb-row]').text()).toContain('Switch language')
  })
})

describe('dialog show', () => {
  it('applies default-selected on each open when the model is null', async () => {
    const selected = ref<string | null>(null)
    const wrapper = mountDialog({
      selected: selected.value,
      'onUpdate:selected': (id: string | null) => {
        selected.value = id
      },
      defaultSelected: 'b',
    })
    opener(wrapper).show()
    await flush()
    await nextTick()
    expect(highlighted()).toContain('Beta')
    expect(selected.value).toBe('b')
  })

  const opener = (wrapper: VueWrapper) => wrapper.vm as unknown as { show: (start?: object) => void }

  it('opens bare with show(), as before', async () => {
    const wrapper = mountDialog({})
    opener(wrapper).show()
    await nextTick()
    expect(document.querySelector('[role="dialog"]')).not.toBeNull()
  })

  it('opens with a starting query in the field', async () => {
    const wrapper = mountDialog({})
    opener(wrapper).show({ query: 'alp' })
    await flush()
    await nextTick()
    const input = document.querySelector<HTMLInputElement>('[data-cmdk-input]')!
    expect(input.value).toBe('alp')
    expect(highlighted()).toContain('Alpha')
  })

  it('opens inside a page, with its breadcrumb', async () => {
    const wrapper = mountDialog({ commands: [page('lang', 'Switch language', [action('en', 'English')])] })
    opener(wrapper).show({ page: 'lang' })
    await flush()
    await nextTick()
    expect(document.querySelector('[data-cmdk-breadcrumb-row]')?.textContent).toContain('Switch language')
  })
})

describe('dialog vim bindings', () => {
  it('moves the highlight up with Ctrl+K and keeps the dialog open when on', async () => {
    const open = ref(true)
    mountDialog({
      open: true,
      vimBindings: true,
      'onUpdate:open': (value: boolean) => (open.value = value),
    })
    await flush()
    await nextTick()
    const input = document.querySelector<HTMLInputElement>('[data-cmdk-input]')!
    input.focus()
    input.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'k', code: 'KeyK', ctrlKey: true, bubbles: true, cancelable: true }),
    )
    await nextTick()
    expect(open.value).toBe(true)
    expect(highlighted()).toContain('Gamma')
  })

  it('keeps Ctrl+K as the dialog chord when vim bindings are off', async () => {
    const open = ref(true)
    mountDialog({ open: true, 'onUpdate:open': (value: boolean) => (open.value = value) })
    await flush()
    await nextTick()
    const input = document.querySelector<HTMLInputElement>('[data-cmdk-input]')!
    input.focus()
    input.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'k', code: 'KeyK', ctrlKey: true, bubbles: true, cancelable: true }),
    )
    await nextTick()
    expect(open.value).toBe(false)
  })
})
