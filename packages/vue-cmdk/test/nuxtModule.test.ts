import { beforeEach, describe, expect, it, vi } from 'vitest'

const kit = vi.hoisted(() => ({
  addComponent: vi.fn(),
  addImports: vi.fn(),
  addPlugin: vi.fn(),
}))

vi.mock('@nuxt/kit', () => ({
  addComponent: kit.addComponent,
  addImports: kit.addImports,
  addPlugin: kit.addPlugin,
  createResolver: () => ({ resolve: (path: string) => `/resolved/${path}` }),
  // The real helper returns the definition with its types; the test only needs the setup.
  defineNuxtModule: <T>(definition: T) => definition,
}))

vi.mock('nuxt/app', () => ({
  defineNuxtPlugin: <T>(setup: T) => setup,
}))

import nuxtModule, { type ModuleOptions } from '../src/nuxt/module'
import registryPlugin from '../src/nuxt/runtime/plugin'

// The module's public surface as the test reads it, since defineNuxtModule returns an opaque type.
interface ModuleShape {
  meta: { name: string; configKey: string; compatibility: { nuxt: string } }
  defaults: ModuleOptions
  setup: (options: ModuleOptions, nuxt: { options: { css: string[] } }) => void | Promise<void>
}
const moduleDefinition = nuxtModule as unknown as ModuleShape

const setup = async (options: Partial<{ css: boolean; registry: boolean; prefix: string }> = {}) => {
  const nuxt = { options: { css: [] as string[] } }
  const resolved = { ...moduleDefinition.defaults, ...options }
  await moduleDefinition.setup(resolved, nuxt)
  return nuxt
}

beforeEach(() => {
  vi.clearAllMocks()
})

describe('Nuxt module', () => {
  it('declares the config key and the Nuxt range it supports', () => {
    expect(moduleDefinition.meta).toEqual({
      name: 'vue-cmdk-palette',
      configKey: 'cmdk',
      compatibility: { nuxt: '>=3.13.0' },
    })
  })

  it('registers the components globally, without a prefix by default', async () => {
    await setup()
    expect(kit.addComponent.mock.calls.map(([spec]) => spec)).toEqual([
      { name: 'CommandPalette', export: 'CommandPalette', filePath: 'vue-cmdk-palette', global: true },
      { name: 'CommandPaletteDialog', export: 'CommandPaletteDialog', filePath: 'vue-cmdk-palette', global: true },
      { name: 'CommandHighlight', export: 'CommandHighlight', filePath: 'vue-cmdk-palette', global: true },
    ])
  })

  it('applies the prefix to component names only', async () => {
    await setup({ prefix: 'Cmdk' })
    const names = kit.addComponent.mock.calls.map(([spec]) => spec.name)
    expect(names).toEqual(['CmdkCommandPalette', 'CmdkCommandPaletteDialog', 'CmdkCommandHighlight'])
    expect(kit.addComponent.mock.calls[0]![0].export).toBe('CommandPalette')
  })

  it('auto-imports the composables from the main entry and the sources entry', async () => {
    await setup()
    const [imports] = kit.addImports.mock.calls[0]!
    expect(imports).toContainEqual({ name: 'useCommandPalette', from: 'vue-cmdk-palette' })
    expect(imports).toContainEqual({ name: 'useRegisterCommands', from: 'vue-cmdk-palette' })
    expect(imports).toContainEqual({ name: 'useCommandSources', from: 'vue-cmdk-palette/sources' })
    expect(imports.every((entry: { from: string }) => entry.from.startsWith('vue-cmdk-palette'))).toBe(true)
  })

  it('adds the stylesheet unless css is off', async () => {
    expect((await setup()).options.css).toEqual(['vue-cmdk-palette/style.css'])
    expect((await setup({ css: false })).options.css).toEqual([])
  })

  it('installs the registry plugin unless registry is off', async () => {
    await setup()
    expect(kit.addPlugin).toHaveBeenCalledWith('/resolved/./runtime/plugin')
    vi.clearAllMocks()
    await setup({ registry: false })
    expect(kit.addPlugin).not.toHaveBeenCalled()
  })
})

describe('Nuxt runtime plugin', () => {
  it('installs one command registry on the app instance', async () => {
    const vueApp = { use: vi.fn() }
    await registryPlugin({ vueApp } as never)
    expect(vueApp.use).toHaveBeenCalledOnce()
    const installed = vueApp.use.mock.calls[0]![0]
    expect(typeof installed.install).toBe('function')
  })
})
