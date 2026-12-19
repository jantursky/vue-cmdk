import { mount, type VueWrapper } from '@vue/test-utils'
import { afterEach, describe, expect, it } from 'vitest'
import { nextTick } from 'vue'

import CommandPalette from '../../src/components/CommandPalette.vue'
import type { Command, Scope } from '../../src/core/types'
import { DEFAULT_LABELS } from '../../src/core/labels'
import { action } from '../fixtures'

const wrappers: VueWrapper[] = []

const SCOPES: Scope[] = [
  { id: 'docs', label: 'Docs' },
  { id: 'api', label: 'API' },
]

const COMMANDS: Command[] = [
  action('a', 'Alpha', { scope: 'docs' }),
  action('b', 'Beta', { scope: 'docs' }),
  action('c', 'Gamma', { scope: 'api' }),
  action('d', 'Delta'),
]

const render = () => {
  const wrapper = mount(CommandPalette, {
    props: { recents: false, commands: COMMANDS, scopes: SCOPES },
    attachTo: document.body,
  })
  wrappers.push(wrapper)
  return wrapper
}

afterEach(() => {
  wrappers.splice(0).forEach((wrapper) => wrapper.unmount())
})

describe('scope bar', () => {
  it('shows one chip for All and one per scope, each with its count', () => {
    const wrapper = render()
    const toolbar = wrapper.find('[data-cmdk-scopes]')
    expect(toolbar.attributes('role')).toBe('toolbar')
    expect(toolbar.attributes('aria-label')).toBe(DEFAULT_LABELS.scope)
    const chips = wrapper.findAll('[data-cmdk-chip]')
    expect(chips).toHaveLength(3)
    expect(chips[0]!.text()).toContain(DEFAULT_LABELS.all)
    expect(chips[0]!.find('[data-cmdk-chip-count]').text()).toBe('4')
    expect(chips[1]!.text()).toContain('Docs')
    expect(chips[1]!.find('[data-cmdk-chip-count]').text()).toBe('2')
    expect(chips[2]!.find('[data-cmdk-chip-count]').text()).toBe('1')
    expect(chips[0]!.attributes('aria-pressed')).toBe('true')
    expect(wrapper.find('[data-cmdk-scopes-hint]').attributes('aria-hidden')).toBe('true')
  })

  it('narrows the list to a scope when its chip is clicked, and restores All', async () => {
    const wrapper = render()
    const chips = wrapper.findAll('[data-cmdk-chip]')

    await chips[2]!.trigger('click')
    await nextTick()
    expect(chips[2]!.attributes('aria-pressed')).toBe('true')
    expect(chips[2]!.attributes('data-active')).toBe('true')
    expect(chips[0]!.attributes('aria-pressed')).toBe('false')
    expect(wrapper.findAll('[data-cmdk-item]').map((row) => row.text())).toEqual([expect.stringContaining('Gamma')])

    await chips[0]!.trigger('click')
    await nextTick()
    expect(chips[0]!.attributes('aria-pressed')).toBe('true')
    expect(wrapper.findAll('[data-cmdk-item]')).toHaveLength(4)
  })

  it('keeps focus in the field when a chip is pressed', () => {
    const wrapper = render()
    for (const chip of wrapper.findAll('[data-cmdk-chip]')) {
      const press = new MouseEvent('mousedown', { bubbles: true, cancelable: true })
      chip.element.dispatchEvent(press)
      expect(press.defaultPrevented).toBe(true)
    }
  })

  it('shows zero for a scope with no matching commands', () => {
    const wrapper = mount(CommandPalette, {
      props: { recents: false, commands: COMMANDS, scopes: [...SCOPES, { id: 'empty', label: 'Empty' }] },
      attachTo: document.body,
    })
    wrappers.push(wrapper)
    const chips = wrapper.findAll('[data-cmdk-chip]')
    expect(chips[3]!.find('[data-cmdk-chip-count]').text()).toBe('0')
  })
})
