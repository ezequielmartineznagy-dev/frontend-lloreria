import React from 'react'

export type WeatherState = 'calm' | 'drizzle' | 'storm'

interface AmbientWeatherProps {
  dramaScore?: number
}

function getWeatherState(dramaScore: number): WeatherState {
  if (dramaScore <= 4) return 'calm'
  if (dramaScore <= 7.5) return 'drizzle'
  return 'storm'
}

// 22 gotas deterministas (15 usadas en llovizna, 22 en tormenta)
const RAIN_DROPS = Array.from({ length: 22 }, (_, i) => {
  const seed = ((i * 73 + 19) % 100) / 100
  const seed2 = ((i * 37 + 41) % 100) / 100
  return {
    left: `${4 + seed * 92}%`,
    height: 16 + seed2 * 26,
    durationDrizzle: 2.2 + seed * 1.4,
    durationStorm: 1.1 + seed * 0.8,
    delay: -(seed2 * 3),
    opacity: 0.14 + seed2 * 0.22,
  }
})

export const AmbientWeather: React.FC<AmbientWeatherProps> = ({ dramaScore = 0 }) => {
  const weather = getWeatherState(dramaScore)
  const drops = weather === 'drizzle' ? RAIN_DROPS.slice(0, 15) : weather === 'storm' ? RAIN_DROPS : []

  const auraGradient =
    weather === 'storm'
      ? 'bg-[radial-gradient(circle_at_50%_20%,rgba(99,102,241,0.55),rgba(139,92,246,0.28)_45%,transparent_72%)] dark:bg-[radial-gradient(circle_at_50%_20%,rgba(99,102,241,0.7),rgba(139,92,246,0.35)_45%,transparent_72%)]'
      : weather === 'drizzle'
        ? 'bg-[radial-gradient(circle_at_50%_30%,rgba(43,123,185,0.45),rgba(78,168,222,0.2)_50%,transparent_75%)]'
        : 'bg-[radial-gradient(circle_at_50%_40%,rgba(78,168,222,0.55),transparent_70%)]'

  return (
    <div
      aria-hidden="true"
      data-weather={weather}
      className="pointer-events-none fixed inset-0 overflow-hidden z-0 transition-opacity duration-700"
    >
      {/* Aura radial sutil */}
      <div
        className={`ambient-weather-anim absolute inset-0 transition-all duration-700 ${auraGradient}`}
        style={{
          animation:
            weather === 'calm'
              ? 'ambient-aura-pulse 6s ease-in-out infinite'
              : 'ambient-aura-pulse 4.5s ease-in-out infinite',
        }}
      />

      {/* Lluvia diagonal CSS pura a 60fps */}
      {drops.length > 0 && (
        <div className="ambient-weather-anim absolute inset-0">
          {drops.map((d, idx) => (
            <span
              key={idx}
              className={`absolute top-0 w-px rounded-full ${
                weather === 'storm'
                  ? 'bg-gradient-to-b from-transparent via-indigo-400/60 dark:via-indigo-300/60 to-transparent'
                  : 'bg-gradient-to-b from-transparent via-[#4EA8DE]/55 to-transparent'
              }`}
              style={
                {
                  left: d.left,
                  height: d.height,
                  opacity: d.opacity,
                  '--rain-angle': weather === 'storm' ? '16deg' : '10deg',
                  '--rain-dx': weather === 'storm' ? '-85px' : '-42px',
                  animation: `ambient-rain-fall ${
                    weather === 'storm' ? d.durationStorm : d.durationDrizzle
                  }s linear ${d.delay}s infinite`,
                } as React.CSSProperties
              }
            />
          ))}
        </div>
      )}

      {/* Destello suave de relámpago en Tormenta de Drama */}
      {weather === 'storm' && (
        <div
          className="ambient-weather-anim absolute inset-0 bg-indigo-200 dark:bg-indigo-300"
          style={{ animation: 'ambient-lightning 10s ease-in-out infinite' }}
        />
      )}
    </div>
  )
}

export default AmbientWeather
