import { mount, type VueWrapper } from '@vue/test-utils'
import { afterEach, describe, expect, expectTypeOf, it, vi } from 'vitest'
import { defineComponent, h, nextTick, ref, useTemplateRef } from 'vue'

import CommandPaletteDialog from '../../src/components/CommandPaletteDialog.vue'
import type { CommandPaletteEmits } from '../../src/components/types'
import { useFocusTrap } from '../../src/composables/useFocusTrap'
import { useHotkey } from '../../src/composables/useHotkey'
import { useScrollLock } from '../../src/composables/useScrollLock'
import { isApplePlatform } from '../../src/core/keys'
import type { RecentEntry, RecentsAdapter } from '../../src/core/types'
import { createCommandRegistry } from '../../src/registry'
import { action, page } from '../fixtures'

const wrappers: VueWrapper[] = []
const flush = () => new Promise((resolve) => setTimeout(resolve, 0))
const mod = () => (isApplePlatform() ? { metaKey: true } : { ctrlKey: true })
const press = (init: KeyboardEventInit, target: EventTarget = document) => {
  const event = new KeyboardEvent('keydown', { bubbles: true, cancelable: true, ...init })
  target.dispatchEvent(event)
  return event
}

const COMMANDS = [action('a', 'Alpha'), action('b', 'Beta')]

const render = (props: Record<string, unknown> = {}) => {
  const wrapper = mount(CommandPaletteDialog, {
    props: { commands: COMMANDS, recents: false, ...props },
    attachTo: document.body,
  })
  wrappers.push(wrapper)
  return wrapper
}

const dialog = () => document.querySelector<HTMLElement>('[role="dialog"]')
const input = () => document.querySelector<HTMLInputElement>('[data-cmdk-input]')

afterEach(() => {
  wrappers.splice(0).forEach((wrapper) => wrapper.unmount())
  document.body.innerHTML = ''
  document.body.removeAttribute('style')
  vi.restoreAllMocks()
})

describe('open state', () => {
  it('toggles with the global chord and emits update:open', async () => {
    const wrapper = render()
    const event = press({ key: 'k', ...mod() })
    await nextTick()
    expect(event.defaultPrevented).toBe(true)
    expect(dialog()).not.toBeNull()
    expect(wrapper.emitted('update:open')?.[0]).toEqual([true])
    press({ key: 'k', ...mod() }, input()!)
    await nextTick()
    expect(dialog()).toBeNull()
  })

  it('prints its hotkey in the footer unless a chord is given', async () => {
    render({ open: true })
    await nextTick()
    expect(document.querySelector('[data-cmdk-footer]')?.textContent).toContain('open / close')
    wrappers.splice(0).forEach((wrapper) => wrapper.unmount())
    render({ open: true, hotkey: false })
    await nextTick()
    expect(document.querySelector('[data-cmdk-footer]')?.textContent).not.toContain('open / close')
  })

  it('opens on an Option chord even though macOS types a symbol for it', async () => {
    render({ hotkey: 'alt+k' })
    press({ key: '˚', code: 'KeyK', altKey: true })
    await nextTick()
    expect(dialog()).not.toBeNull()
  })

  it('ignores the chord when hotkey is false', async () => {
    render({ hotkey: false })
    const event = press({ key: 'k', ...mod() })
    await nextTick()
    expect(dialog()).toBeNull()
    expect(event.defaultPrevented).toBe(false)
  })

  it('does not emit update:open when the parent closes it', async () => {
    const wrapper = render({ open: true })
    await nextTick()
    expect(dialog()).not.toBeNull()
    await wrapper.setProps({ open: false })
    expect(dialog()).toBeNull()
    expect(wrapper.emitted('update:open')).toBeUndefined()
  })

  it('opens on slash, but not while typing in a field', async () => {
    render({ openOnSlash: true })
    const textarea = document.body.appendChild(document.createElement('textarea'))
    const typed = press({ key: '/' }, textarea)
    await nextTick()
    expect(typed.defaultPrevented).toBe(false)
    expect(dialog()).toBeNull()
    press({ key: '/' }, document.body)
    await nextTick()
    expect(dialog()).not.toBeNull()
  })

  it('closes on backdrop press unless not dismissible', async () => {
    render({ open: true })
    await nextTick()
    document.querySelector('[data-cmdk-overlay]')!.dispatchEvent(new Event('pointerdown', { bubbles: true }))
    await nextTick()
    expect(wrappers[0]!.emitted('update:open')?.[0]).toEqual([false])
    expect(dialog()).toBeNull()

    const sticky = render({ open: true, dismissible: false })
    await nextTick()
    document.querySelector('[data-cmdk-overlay]')!.dispatchEvent(new Event('pointerdown', { bubbles: true }))
    await nextTick()
    expect(sticky.emitted('update:open')).toBeUndefined()
    expect(dialog()).not.toBeNull()
  })

  it('closes after an action runs', async () => {
    const wrapper = render({ open: true })
    await flush()
    press({ key: 'Enter' }, input()!)
    await flush()
    expect(wrapper.emitted('select')?.[0]?.[0]).toMatchObject({ id: 'a' })
    expect(wrapper.emitted('update:open')?.at(-1)).toEqual([false])
  })
})

describe('Escape', () => {
  it('clears, then pops a page, then closes', async () => {
    const wrapper = render({ commands: [page('lang', 'Lang', [action('fr', 'Français')])] })
    press({ key: 'k', ...mod() })
    await flush()
    press({ key: 'Enter' }, input()!)
    await flush()
    const field = input()!
    field.value = 'fr'
    field.dispatchEvent(new Event('input'))
    await nextTick()

    press({ key: 'Escape' }, input()!)
    await nextTick()
    expect(input()!.value).toBe('')
    expect(document.querySelector('[data-cmdk-breadcrumb]')).not.toBeNull()

    press({ key: 'Escape' }, input()!)
    await nextTick()
    expect(document.querySelector('[data-cmdk-breadcrumb]')).toBeNull()

    press({ key: 'Escape' }, input()!)
    await nextTick()
    expect(dialog()).toBeNull()
    expect(wrapper.emitted('update:open')?.at(-1)).toEqual([false])
  })
})

describe('Escape with confirmation and arguments', () => {
  const typeInto = async (value: string) => {
    const field = input()!
    field.value = value
    field.dispatchEvent(new Event('input'))
    await nextTick()
  }

  it('disarms first and keeps the query', async () => {
    render({ commands: [action('del', 'Delete project', { confirm: true })] })
    press({ key: 'k', ...mod() })
    await flush()
    await typeInto('del')
    press({ key: 'Enter' }, input()!)
    await nextTick()
    expect(document.querySelector('[data-armed="true"]')).not.toBeNull()

    press({ key: 'Escape' }, input()!)
    await nextTick()
    expect(document.querySelector('[data-armed="true"]')).toBeNull()
    expect(input()!.value).toBe('del')
    expect(dialog()).not.toBeNull()
  })

  it('leaves the argument step and stays open', async () => {
    render({ commands: [action('rename', 'Alter name', { argument: {} }), action('b', 'Beta')] })
    press({ key: 'k', ...mod() })
    await flush()
    press({ key: 'Enter' }, input()!)
    await nextTick()
    expect(document.querySelectorAll('[data-cmdk-item]')).toHaveLength(1)

    press({ key: 'Escape' }, input()!)
    await nextTick()
    expect(dialog()).not.toBeNull()
    expect(document.querySelectorAll('[data-cmdk-item]').length).toBe(2)
    expect(document.querySelector('[data-cmdk-breadcrumb]')).toBeNull()
  })
})

describe('focus and scroll', () => {
  it('focuses the field on open and restores focus on close', async () => {
    render()
    const trigger = document.body.appendChild(document.createElement('button'))
    trigger.focus()
    press({ key: 'k', ...mod() }, trigger)
    await flush()
    expect(document.activeElement).toBe(input())
    press({ key: 'Escape' }, input()!)
    await flush()
    expect(document.activeElement).toBe(trigger)
  })

  it('locks body scrolling while open and restores the original value', async () => {
    document.body.style.overflow = 'scroll'
    render()
    press({ key: 'k', ...mod() })
    await nextTick()
    expect(document.body.style.overflow).toBe('hidden')
    press({ key: 'k', ...mod() })
    await nextTick()
    expect(document.body.style.overflow).toBe('scroll')
  })

  it('marks the panel as a labelled modal dialog', async () => {
    render({ open: true, labels: { dialog: 'Befehle' } })
    await nextTick()
    expect(dialog()?.getAttribute('aria-modal')).toBe('true')
    expect(dialog()?.getAttribute('aria-label')).toBe('Befehle')
  })

  it('cycles scopes with Tab instead of moving focus when scopes exist', async () => {
    const wrapper = render({ open: true, scopes: [{ id: 'x', label: 'X' }] })
    await flush()
    const event = press({ key: 'Tab' }, input()!)
    await nextTick()
    expect(event.defaultPrevented).toBe(true)
    expect(document.activeElement).toBe(input())
    expect(document.querySelector('[data-cmdk-chip][data-active="true"]')?.textContent).toContain('X')
    wrapper.unmount()
  })
})

describe('no-results event', () => {
  it('types the handler arguments', () => {
    expectTypeOf<CommandPaletteEmits['no-results']>().toEqualTypeOf<[query: string, scope: string | null]>()
  })

  it('forwards a settled query that matched nothing, and one pending when closed by the chord', async () => {
    vi.useFakeTimers()
    try {
      const wrapper = render({ open: true })
      await nextTick()
      await wrapper.findComponent({ name: 'CommandPalette' }).find('input').setValue('zebra')
      vi.advanceTimersByTime(500)
      expect(wrapper.emitted('no-results')).toEqual([['zebra', null]])

      await wrapper.findComponent({ name: 'CommandPalette' }).find('input').setValue('quokka')
      press({ key: 'k', ...mod() })
      await nextTick()
      expect(dialog()).toBeNull()
      expect(wrapper.emitted('no-results')?.at(-1)).toEqual(['quokka', null])
    } finally {
      vi.useRealTimers()
    }
  })
})

describe('recents methods', () => {
  interface Exposed {
    forgetRecent: (id: string) => void
    clearRecents: () => void
  }
  const memory = (initial: RecentEntry[]) => {
    let stored = initial
    const saves: RecentEntry[][] = []
    const storage: RecentsAdapter = {
      load: () => stored,
      save: (entries) => {
        stored = [...entries]
        saves.push(stored)
      },
    }
    return { saves, storage }
  }
  const entries = (): RecentEntry[] => [
    { id: 'a', lastUsedAt: Date.now(), hitCount: 2 },
    { id: 'b', lastUsedAt: Date.now(), hitCount: 1 },
  ]
  const recentLabels = () =>
    [...document.querySelectorAll('[data-cmdk-group]')]
      .filter((group) => group.textContent.startsWith('Recent'))
      .flatMap((group) => [...group.querySelectorAll('[data-cmdk-item]')]).length

  it('edits storage while closed, keeping picks saved since mount', () => {
    const { saves, storage } = memory(entries())
    const wrapper = render({ recents: { storage } })
    const exposed = wrapper.vm as unknown as Exposed
    // A pick saved after mount, as an open palette would have done.
    void storage.save([...entries(), { id: 'c', lastUsedAt: Date.now(), hitCount: 1 }])
    exposed.forgetRecent('a')
    expect(saves.at(-1)?.map((e) => e.id)).toEqual(['b', 'c'])
    exposed.forgetRecent('missing')
    expect(saves).toHaveLength(2)
    exposed.clearRecents()
    expect(saves.at(-1)).toEqual([])
  })

  it('delegates to the open palette, which updates the Recent group', async () => {
    const { saves, storage } = memory(entries())
    const wrapper = render({ open: true, recents: { storage } })
    await nextTick()
    expect(recentLabels()).toBe(2)
    const exposed = wrapper.vm as unknown as Exposed
    exposed.forgetRecent('a')
    await nextTick()
    expect(recentLabels()).toBe(1)
    exposed.clearRecents()
    await nextTick()
    expect(recentLabels()).toBe(0)
    expect(saves.at(-1)).toEqual([])
  })

  it('does nothing when recents are disabled', () => {
    const exposed = render().vm as unknown as Exposed
    expect(() => {
      exposed.forgetRecent('a')
      exposed.clearRecents()
    }).not.toThrow()
  })
})

describe('imperative methods', () => {
  interface Exposed {
    show: () => void
    hide: () => void
    toggle: () => void
    focus: () => void
    pin: (id: string) => void
    unpin: (id: string) => void
    togglePin: (id: string) => void
  }
  const pinStore = (initial: string[] = []) => {
    const saves: string[][] = []
    let stored = initial
    const storage = {
      load: () => stored,
      save: (ids: readonly string[]) => {
        stored = [...ids]
        saves.push(stored)
      },
    }
    return { saves, storage }
  }

  it('opens, closes and toggles from the outside and emits update:open', async () => {
    const wrapper = render()
    const exposed = wrapper.vm as unknown as Exposed
    exposed.show()
    await nextTick()
    expect(dialog()).not.toBeNull()
    exposed.hide()
    await nextTick()
    expect(dialog()).toBeNull()
    exposed.toggle()
    await nextTick()
    expect(dialog()).not.toBeNull()
    exposed.toggle()
    await nextTick()
    expect(dialog()).toBeNull()
  })

  it('focuses the field of the open palette', async () => {
    const wrapper = render({ open: true })
    await flush()
    const outside = document.body.appendChild(document.createElement('button'))
    outside.focus()
    ;(wrapper.vm as unknown as Exposed).focus()
    expect(document.activeElement).toBe(input())
  })

  it('does nothing when focusing a closed palette', () => {
    const exposed = render().vm as unknown as Exposed
    expect(() => exposed.focus()).not.toThrow()
  })

  it('edits stored pins while closed', () => {
    const { saves, storage } = pinStore(['a'])
    const exposed = render({ pins: { storage } }).vm as unknown as Exposed
    exposed.pin('b')
    expect(saves.at(-1)).toEqual(['a', 'b'])
    exposed.unpin('a')
    expect(saves.at(-1)).toEqual(['b'])
    exposed.togglePin('b')
    expect(saves.at(-1)).toEqual([])
    exposed.togglePin('c')
    expect(saves.at(-1)).toEqual(['c'])
  })

  it('delegates pin changes to the open palette, which reorders the list', async () => {
    const { saves, storage } = pinStore()
    const exposed = render({ open: true, pins: { storage } }).vm as unknown as Exposed
    await flush()
    exposed.pin('b')
    await nextTick()
    expect(saves.at(-1)).toEqual(['b'])
    expect(document.querySelector('[data-pinned="true"]')?.textContent).toContain('Beta')
    exposed.togglePin('a')
    await nextTick()
    expect(saves.at(-1)).toEqual(['b', 'a'])
    exposed.unpin('b')
    await nextTick()
    expect(saves.at(-1)).toEqual(['a'])
    exposed.togglePin('a')
    await nextTick()
    expect(saves.at(-1)).toEqual([])
  })
})

describe('events and options', () => {
  it('forwards an action error from the open palette', async () => {
    const failure = new Error('boom')
    const broken = action('broken', 'Broken', {
      perform: () => {
        throw failure
      },
    })
    const wrapper = render({ open: true, commands: [broken] })
    await flush()
    press({ key: 'Enter' }, input()!)
    await flush()
    expect(wrapper.emitted('error')?.[0]).toEqual([failure, broken])
  })

  it('traps Tab at the last tabbable element by default', async () => {
    const lastTabbable = () => [...dialog()!.querySelectorAll<HTMLElement>('input, button')].at(-1)!
    render({ open: true })
    await flush()
    lastTabbable().focus()
    expect(press({ key: 'Tab' }, lastTabbable()).defaultPrevented).toBe(true)
  })

  it('does not trap Tab when trapFocus is off', async () => {
    render({ open: true, trapFocus: false })
    await flush()
    const last = [...dialog()!.querySelectorAll<HTMLElement>('input, button')].at(-1)!
    last.focus()
    expect(press({ key: 'Tab' }, last).defaultPrevented).toBe(false)
  })
})

describe('useHotkey', () => {
  it('removes its listener on unmount', () => {
    const handler = vi.fn()
    const Host = defineComponent({
      setup() {
        useHotkey(handler)
        return () => h('div')
      },
    })
    const wrapper = mount(Host, { attachTo: document.body })
    press({ key: 'x' })
    expect(handler).toHaveBeenCalledTimes(1)
    wrapper.unmount()
    press({ key: 'x' })
    expect(handler).toHaveBeenCalledTimes(1)
  })
})

describe('useFocusTrap', () => {
  const Host = defineComponent({
    props: { active: Boolean },
    setup(props) {
      const root = useTemplateRef<HTMLElement>('root')
      const trap = useFocusTrap(root, () => props.active)
      return () =>
        props.active
          ? h('div', { ref: 'root', onKeydown: trap.onKeydown }, [
              h('button', { id: 'first' }, 'first'),
              h('button', { id: 'last' }, 'last'),
            ])
          : h('span')
    },
  })

  it('wraps Tab and Shift+Tab inside the container and restores focus', async () => {
    const outside = document.body.appendChild(document.createElement('button'))
    outside.focus()
    const wrapper = mount(Host, { props: { active: false }, attachTo: document.body })
    await wrapper.setProps({ active: true })
    const first = document.getElementById('first')!
    const last = document.getElementById('last')!

    last.focus()
    expect(press({ key: 'Tab' }, last).defaultPrevented).toBe(true)
    expect(document.activeElement).toBe(first)
    expect(press({ key: 'Tab', shiftKey: true }, first).defaultPrevented).toBe(true)
    expect(document.activeElement).toBe(last)

    await wrapper.setProps({ active: false })
    await flush()
    expect(document.activeElement).toBe(outside)
    wrapper.unmount()
  })

  it('swallows Tab when the container has nothing focusable', () => {
    const Empty = defineComponent({
      setup() {
        const root = useTemplateRef<HTMLElement>('root')
        const trap = useFocusTrap(root, () => true)
        return () => h('div', { ref: 'root', onKeydown: trap.onKeydown }, [h('span', 'nothing to focus')])
      },
    })
    const wrapper = mount(Empty, { attachTo: document.body })
    const event = press({ key: 'Tab' }, wrapper.find('span').element)
    expect(event.defaultPrevented).toBe(true)
    wrapper.unmount()
  })
})

describe('useScrollLock', () => {
  it('restores overflow when unmounted while locked', () => {
    document.body.style.overflow = 'auto'
    const locked = ref(true)
    const Host = defineComponent({
      setup() {
        useScrollLock(() => locked.value)
        return () => h('div')
      },
    })
    const wrapper = mount(Host)
    expect(document.body.style.overflow).toBe('hidden')
    wrapper.unmount()
    expect(document.body.style.overflow).toBe('auto')
  })
})

describe('bound shortcuts', () => {
  const chord = (extra: KeyboardEventInit = {}): KeyboardEventInit => ({ key: 'C', shiftKey: true, ...mod(), ...extra })

  it('does nothing while bindShortcuts is off', async () => {
    const perform = vi.fn()
    render({ commands: [action('copy', 'Copy link', { shortcut: 'mod+shift+c', perform })] })
    const event = press(chord())
    await flush()
    expect(perform).not.toHaveBeenCalled()
    expect(event.defaultPrevented).toBe(false)
  })

  it('runs an action by its shortcut, emits select and stays closed', async () => {
    const perform = vi.fn()
    const copy = action('copy', 'Copy link', { shortcut: 'mod+shift+c', perform })
    const wrapper = render({ commands: [copy], bindShortcuts: true })
    const event = press(chord())
    await flush()
    expect(event.defaultPrevented).toBe(true)
    expect(perform).toHaveBeenCalledWith(expect.objectContaining({ command: copy, mode: 'primary' }))
    expect(wrapper.emitted('select')?.[0]).toEqual([copy, 'primary'])
    expect(dialog()).toBeNull()
  })

  it('does not bind an array shortcut', async () => {
    const perform = vi.fn()
    render({ commands: [action('w', 'Close tab', { shortcut: ['⌥', 'W'], perform })], bindShortcuts: true })
    press({ key: 'w', altKey: true })
    await flush()
    expect(perform).not.toHaveBeenCalled()
  })

  it('follows a link through navigate', async () => {
    const navigate = vi.fn()
    render({
      commands: [{ kind: 'link', id: 'docs', label: 'Docs', href: '/docs', shortcut: 'mod+shift+d' }],
      bindShortcuts: true,
      navigate,
    })
    press({ key: 'D', shiftKey: true, ...mod() })
    await flush()
    expect(navigate).toHaveBeenCalledWith('/docs')
  })

  it('opens the dialog on the page of a page command', async () => {
    const wrapper = render({
      commands: [page('lang', 'Switch language', [action('en', 'English')], { shortcut: 'mod+shift+l' })],
      bindShortcuts: true,
    })
    press({ key: 'L', shiftKey: true, ...mod() })
    await flush()
    expect(wrapper.emitted('update:open')?.at(-1)).toEqual([true])
    expect(dialog()?.textContent).toContain('English')
    expect(dialog()?.textContent).not.toContain('Switch language…')
  })

  it('opens a confirm command armed without running it', async () => {
    const perform = vi.fn()
    const wrapper = render({
      commands: [
        action('a', 'Alpha'),
        action('del', 'Delete project', { confirm: 'Press Enter again to delete', shortcut: 'mod+shift+x', perform }),
      ],
      bindShortcuts: true,
    })
    press({ key: 'X', shiftKey: true, ...mod() })
    await flush()
    expect(wrapper.emitted('update:open')?.at(-1)).toEqual([true])
    expect(perform).not.toHaveBeenCalled()
    expect(wrapper.emitted('select')).toBeUndefined()
    const armed = document.querySelector('[data-cmdk-item][data-armed="true"]')
    expect(armed?.textContent).toContain('Delete project')
    expect(armed?.textContent).toContain('Press Enter again to delete')
    expect(document.querySelector('[data-selected="true"]')).toBe(armed)

    press({ key: 'Enter' }, input()!)
    await flush()
    expect(perform).toHaveBeenCalledTimes(1)
  })

  it('opens an argument command in its argument step', async () => {
    const perform = vi.fn()
    const wrapper = render({
      commands: [
        action('line', 'Go to line', { argument: { placeholder: 'Line number' }, shortcut: 'ctrl+g', perform }),
        action('a', 'Alpha'),
      ],
      bindShortcuts: true,
    })
    press({ key: 'g', ctrlKey: true })
    await flush()
    expect(wrapper.emitted('update:open')?.at(-1)).toEqual([true])
    expect(perform).not.toHaveBeenCalled()
    expect(input()?.getAttribute('placeholder')).toBe('Line number')
    expect(document.querySelectorAll('[data-cmdk-item]')).toHaveLength(1)
    expect(document.querySelector('[data-cmdk-breadcrumb-row]')?.textContent).toContain('Go to line')
  })

  it('emits error when the handler throws', async () => {
    const boom = new Error('boom')
    const failing = action('f', 'Fail', {
      shortcut: 'mod+shift+f',
      perform: () => {
        throw boom
      },
    })
    const wrapper = render({ commands: [failing], bindShortcuts: true })
    press({ key: 'F', shiftKey: true, ...mod() })
    await flush()
    expect(wrapper.emitted('error')?.[0]).toEqual([boom, failing])
  })

  it('does not record the run in recents', async () => {
    localStorage.clear()
    render({ commands: [action('copy', 'Copy link', { shortcut: 'mod+shift+c' })], bindShortcuts: true, recents: true })
    press(chord())
    await flush()
    expect(localStorage.length).toBe(0)
  })

  it('stays quiet while the dialog is open', async () => {
    const perform = vi.fn()
    render({
      commands: [action('copy', 'Copy link', { shortcut: 'mod+shift+c', perform })],
      bindShortcuts: true,
      open: true,
    })
    await nextTick()
    press(chord())
    await flush()
    expect(perform).not.toHaveBeenCalled()
  })

  it('skips a plain chord in a text field and a disabled command', async () => {
    const plain = vi.fn()
    const off = vi.fn()
    render({
      commands: [
        action('n', 'New', { shortcut: 'shift+n', perform: plain }),
        action('d', 'Disabled', { shortcut: 'mod+shift+d', disabled: true, perform: off }),
      ],
      bindShortcuts: true,
    })
    const field = document.createElement('input')
    document.body.append(field)
    press({ key: 'N', shiftKey: true }, field)
    const blocked = press({ key: 'D', shiftKey: true, ...mod() })
    await flush()
    expect(plain).not.toHaveBeenCalled()
    expect(off).not.toHaveBeenCalled()
    expect(blocked.defaultPrevented).toBe(false)
  })

  it('binds commands from the registry', async () => {
    const perform = vi.fn()
    const registry = createCommandRegistry()
    registry.register([action('save', 'Save draft', { shortcut: 'mod+s', perform })])
    const wrapper = mount(CommandPaletteDialog, {
      props: { recents: false, bindShortcuts: true },
      global: { plugins: [registry] },
      attachTo: document.body,
    })
    wrappers.push(wrapper)
    press({ key: 's', ...mod() })
    await flush()
    expect(perform).toHaveBeenCalledTimes(1)
  })

  it('lets the hotkey win over a command chord and warns about the clash', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    const perform = vi.fn()
    const wrapper = render({
      commands: [action('clash', 'Clash', { shortcut: 'mod+k', perform })],
      bindShortcuts: true,
    })
    expect(warn.mock.calls.some(([message]) => String(message).includes('hotkey'))).toBe(true)
    press({ key: 'k', ...mod() })
    await flush()
    expect(perform).not.toHaveBeenCalled()
    expect(wrapper.emitted('update:open')?.[0]).toEqual([true])
    press({ key: 'k', ...mod() })
    await flush()
    expect(perform).not.toHaveBeenCalled()
  })
})

describe('pins on the dialog', () => {
  const memory = (initial: string[] = []) => {
    let ids = initial
    return { load: () => ids, save: (next: readonly string[]) => void (ids = [...next]), get: () => ids }
  }

  it('shows the Pinned group and toggles with Mod+D inside the open dialog', async () => {
    const storage = memory(['b'])
    render({ pins: { storage } })
    press({ key: 'k', ...mod() })
    await flush()
    expect(document.querySelector('[data-cmdk-group-heading]')?.textContent).toContain('Pinned')
    expect(document.querySelector('[data-cmdk-item][data-pinned="true"]')?.textContent).toContain('Beta')
    const event = press({ code: 'KeyD', key: 'd', ...mod() }, input()!)
    await nextTick()
    // The first row is pinned Beta, so the chord unpins it; a second press pins the row now first.
    expect(event.defaultPrevented).toBe(true)
    expect(storage.get()).toEqual([])
    expect(document.querySelector('[data-cmdk-item][data-pinned="true"]')).toBeNull()
    press({ code: 'KeyD', key: 'd', ...mod() }, input()!)
    await nextTick()
    expect(storage.get()).toHaveLength(1)
  })

  it('leaves Mod+D alone when pins are off', async () => {
    render()
    press({ key: 'k', ...mod() })
    await flush()
    expect(press({ code: 'KeyD', key: 'd', ...mod() }, input()!).defaultPrevented).toBe(false)
  })

  it('exposes pin, unpin and togglePin, editing storage directly while closed', () => {
    const storage = memory(['a'])
    const wrapper = render({ pins: { storage } })
    const exposed = wrapper.vm as unknown as {
      pin: (id: string) => void
      unpin: (id: string) => void
      togglePin: (id: string) => void
    }
    exposed.pin('b')
    expect(storage.get()).toEqual(['a', 'b'])
    exposed.unpin('a')
    expect(storage.get()).toEqual(['b'])
    exposed.togglePin('b')
    expect(storage.get()).toEqual([])
    exposed.togglePin('a')
    expect(storage.get()).toEqual(['a'])
  })

  it('edits the live list while open', async () => {
    const storage = memory()
    const wrapper = render({ pins: { storage } })
    press({ key: 'k', ...mod() })
    await flush()
    ;(wrapper.vm as unknown as { pin: (id: string) => void }).pin('b')
    await nextTick()
    expect(document.querySelector('[data-cmdk-item][data-pinned="true"]')?.textContent).toContain('Beta')
    expect(storage.get()).toEqual(['b'])
  })
})
