import { afterEach, describe, expect, it, vi } from 'vitest'

import { followLink } from '../../src/core/activate'

const realLocation = window.location

afterEach(() => {
  Object.defineProperty(window, 'location', { value: realLocation, configurable: true, writable: true })
  vi.restoreAllMocks()
})

describe('followLink', () => {
  it('opens alternate links in a new tab without a referrer or opener', () => {
    const open = vi.spyOn(window, 'open').mockImplementation(() => null)
    const navigate = vi.fn()
    followLink('/docs', 'alternate', navigate)
    expect(open).toHaveBeenCalledWith('/docs', '_blank', 'noopener,noreferrer')
    expect(navigate).not.toHaveBeenCalled()
  })

  it('hands primary links to the router hook when one is given', () => {
    const navigate = vi.fn()
    followLink('/docs', 'primary', navigate)
    expect(navigate).toHaveBeenCalledWith('/docs')
  })

  it('falls back to a full page load for primary links without a router hook', () => {
    const fake = { href: '' } as Location
    Object.defineProperty(window, 'location', { value: fake, configurable: true, writable: true })
    followLink('/docs', 'primary')
    expect(fake.href).toBe('/docs')
  })
})
