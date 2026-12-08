import { render } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { AmbientWeather } from './AmbientWeather'

describe('AmbientWeather', () => {
  it('renderiza la capa fija no interactiva con el estado climático correspondiente', () => {
    const { container, rerender } = render(<AmbientWeather dramaScore={0} />)
    expect(container.firstChild).toHaveAttribute('data-weather', 'calm')
    expect(container.firstChild).toHaveClass('pointer-events-none', 'fixed', 'inset-0', 'z-0')

    rerender(<AmbientWeather dramaScore={4} />)
    expect(container.firstChild).toHaveAttribute('data-weather', 'calm')

    rerender(<AmbientWeather dramaScore={4.1} />)
    expect(container.firstChild).toHaveAttribute('data-weather', 'drizzle')

    rerender(<AmbientWeather dramaScore={7.5} />)
    expect(container.firstChild).toHaveAttribute('data-weather', 'drizzle')

    rerender(<AmbientWeather dramaScore={7.6} />)
    expect(container.firstChild).toHaveAttribute('data-weather', 'storm')

    rerender(<AmbientWeather dramaScore={10} />)
    expect(container.firstChild).toHaveAttribute('data-weather', 'storm')
  })
})
