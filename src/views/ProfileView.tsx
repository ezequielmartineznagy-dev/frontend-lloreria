import React, { useMemo, useRef, useState } from 'react'
import * as Switch from '@radix-ui/react-switch'
import { CalendarPlus, Download, FileText, Lock, Pencil, Upload, Volume2 } from 'lucide-react'
import { EditProfileModal } from '../components/EditProfileModal'
import { Gotita } from '../components/Gotita'
import { PinLockScreen } from '../components/PinLockScreen'
import { WeeklyReportModal } from '../components/WeeklyReportModal'
import { SESSIONS_STORAGE_KEY, type ChatSession } from '../hooks/useChatSessions'
import { useTheme, type Theme } from '../hooks/useTheme'
import type { AcidityLevel } from '../hooks/useUserProfile'
import { generateWeeklyReport, type WeeklyReport } from '../services/ai'
import { exportBackup, importBackup } from '../utils/backup'
import { downloadDailyReminderIcs } from '../utils/calendar'
import { clearPinHash, hasPinConfigured } from '../utils/pin'
import { isSoundEnabled, setSoundEnabled } from '../utils/sound'

const WEEKLY_REPORT_STORAGE_KEY = 'lloreria_weekly_report'
const SEVEN_DAYS_MS = 7 * 86_400_000

function getTodayKey(): string {
  const now = new Date()
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`
}

function getCachedWeeklyReport(): WeeklyReport | null {
  if (typeof window === 'undefined') return null
  try {
    const raw = localStorage.getItem(WEEKLY_REPORT_STORAGE_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw) as { dateKey?: string; report?: WeeklyReport }
    if (parsed.dateKey === getTodayKey() && parsed.report) {
      return parsed.report
    }
  } catch {
    // Ignorar errores de almacenamiento
  }
  return null
}

function saveCachedWeeklyReport(report: WeeklyReport): void {
  if (typeof window === 'undefined') return
  try {
    localStorage.setItem(
      WEEKLY_REPORT_STORAGE_KEY,
      JSON.stringify({ dateKey: getTodayKey(), report }),
    )
  } catch {
    // Ignorar errores de almacenamiento
  }
}

function getLast7DaysMessagesFromStorage(): string[] {
  if (typeof window === 'undefined') return []
  try {
    const raw = localStorage.getItem(SESSIONS_STORAGE_KEY)
    if (!raw) return []
    const sessions = JSON.parse(raw) as ChatSession[]
    if (!Array.isArray(sessions)) return []
    const cutoff = Date.now() - SEVEN_DAYS_MS
    return sessions
      .flatMap((s) => s.messages ?? [])
      .filter((m) => m.role === 'user' && m.timestamp >= cutoff)
      .map((m) => m.text)
  } catch {
    return []
  }
}

export type ThemeProp = Theme | 'claro' | 'oscuro' | 'automatico'

interface ProfileStats {
  volumen: string // ej. "3.8 L"
  dramaPromedio: string // ej. "7.2"
  rachaActiva: string // ej. "14 días"
}

interface ProfileViewProps {
  username: string
  bio?: string
  acidityLevel?: AcidityLevel
  stats: ProfileStats
  weeklyMessages?: string[]
  onSaveUsername: (newName: string) => void
  onSaveProfile?: (newName: string, newBio: string) => void
  onAcidityChange?: (level: AcidityLevel) => void
  onThemeChange?: (theme: Theme) => void
  currentTheme?: ThemeProp
  alarmTime: string // ej. "20:00" o "20:00 hs"
  onAlarmTimeChange?: (newTime: string) => void
  isAlarmEnabled: boolean
  onToggleAlarm: (enabled: boolean) => void
  onClearHistory: () => void
}

const THEMES: { value: Theme; label: string }[] = [
  { value: 'light', label: 'Claro' },
  { value: 'dark', label: 'Oscuro' },
  { value: 'system', label: 'Automático' },
]

const ACIDITY_OPTIONS: { value: AcidityLevel; label: string }[] = [
  { value: 'suave', label: 'Suave' },
  { value: 'acida', label: 'Ácida' },
  { value: 'sin_filtro', label: 'Sin filtro' },
]

export const ProfileView: React.FC<ProfileViewProps> = ({
  username,
  bio = '',
  acidityLevel = 'acida',
  stats,
  weeklyMessages,
  onSaveUsername,
  onSaveProfile,
  onAcidityChange,
  onThemeChange,
  currentTheme: propTheme,
  alarmTime,
  onAlarmTimeChange,
  isAlarmEnabled,
  onToggleAlarm,
  onClearHistory,
}) => {
  const [isEditProfileOpen, setIsEditProfileOpen] = useState(false)
  const [isReportOpen, setIsReportOpen] = useState(false)
  const [isLoadingReport, setIsLoadingReport] = useState(false)
  const [weeklyReport, setWeeklyReport] = useState<WeeklyReport | null>(getCachedWeeklyReport)
  const [isPinEnabled, setIsPinEnabled] = useState<boolean>(hasPinConfigured)
  const [isSoundOn, setIsSoundOn] = useState<boolean>(isSoundEnabled)
  const [isSettingUpPin, setIsSettingUpPin] = useState(false)
  const [backupFeedback, setBackupFeedback] = useState<string | null>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const { theme, setTheme } = useTheme()

  const last7DaysMessages = useMemo(
    () => weeklyMessages ?? getLast7DaysMessagesFromStorage(),
    [weeklyMessages],
  )
  const canGenerateReport = last7DaysMessages.length >= 3
  const missingForReport = Math.max(0, 3 - last7DaysMessages.length)

  const fetchReport = async (force = false) => {
    if (!canGenerateReport) return
    if (!force) {
      const cached = getCachedWeeklyReport()
      if (cached) {
        setWeeklyReport(cached)
        return
      }
    }
    setIsLoadingReport(true)
    try {
      const generated = await generateWeeklyReport({
        messages: last7DaysMessages,
        volumen: stats.volumen,
        dramaPromedio: stats.dramaPromedio,
        userProfile: { name: username, bio, acidityLevel },
      })
      setWeeklyReport(generated)
      saveCachedWeeklyReport(generated)
    } finally {
      setIsLoadingReport(false)
    }
  }

  const handleOpenWeeklyReport = () => {
    setIsReportOpen(true)
    void fetchReport(false)
  }

  const normalizedProp = propTheme === 'oscuro'
    ? 'dark'
    : propTheme === 'claro'
      ? 'light'
      : propTheme === 'automatico'
        ? 'system'
        : propTheme

  const activeTheme = normalizedProp ?? theme

  const handleSelectTheme = (val: Theme) => {
    setTheme(val)
    onThemeChange?.(val)
  }

  const statCards = [
    { value: stats.volumen, label: 'Volumen' },
    { value: stats.dramaPromedio, label: 'Drama promedio' },
    { value: stats.rachaActiva, label: 'Racha activa' },
  ]

  return (
    <div
      role="main"
      className="no-scrollbar min-h-[100dvh] h-[100dvh] w-full overflow-y-auto bg-slate-50 dark:bg-[#0E131F] text-slate-900 dark:text-white select-none transition-colors duration-200"
    >
      <div className="w-full max-w-md mx-auto min-h-full px-6 py-6 pb-12 pb-[max(3rem,env(safe-area-inset-bottom))] pt-12 pt-[max(3rem,env(safe-area-inset-top))] flex flex-col">
        <header className="text-center mb-6 select-none">
          <h1 className="font-['Quicksand',sans-serif] font-bold text-2xl text-slate-900 dark:text-white">Perfil</h1>
        </header>

        <section aria-label="Identidad" className="flex flex-col items-center text-center mb-8 select-none">
          <div className="w-32 h-32 border-2 border-[#4EA8DE]/40 rounded-full bg-white dark:bg-[#161F33] shadow-sm dark:shadow-none flex items-center justify-center">
            <Gotita size={90} />
          </div>
          <h2 className="font-['Quicksand',sans-serif] font-bold text-xl text-slate-900 dark:text-white mt-4">
            {username}
          </h2>
          {bio && (
            <p className="mt-1 font-['Lato',sans-serif] text-xs text-slate-500 dark:text-[#8E9CAE] max-w-[260px] leading-relaxed">
              {bio}
            </p>
          )}
          <button
            type="button"
            onClick={() => setIsEditProfileOpen(true)}
            onPointerDownCapture={(e) => e.stopPropagation()}
            className="mt-3 inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-white dark:bg-[#161F33] border border-slate-200 dark:border-[#8E9CAE]/20 text-xs font-['Lato',sans-serif] text-slate-500 dark:text-[#8E9CAE] hover:text-slate-900 dark:hover:text-white shadow-sm dark:shadow-none transition-all duration-150 active:scale-[0.96] cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#4EA8DE]"
          >
            <Pencil size={11} aria-hidden="true" />
            Editar perfil
          </button>
        </section>

        <section aria-label="Estadísticas" className="grid grid-cols-3 gap-3 mb-5 select-none">
          {statCards.map((s) => (
            <div
              key={s.label}
              className="bg-white dark:bg-[#161F33] border border-slate-200 dark:border-white/5 rounded-2xl p-4 flex flex-col items-center text-center shadow-sm dark:shadow-none"
            >
              <p className="font-['Quicksand',sans-serif] font-bold text-lg md:text-xl text-[#4EA8DE] mb-1">
                {s.value}
              </p>
              <p className="font-['Lato',sans-serif] text-[11px] font-medium text-slate-500 dark:text-[#8E9CAE] leading-tight">
                {s.label}
              </p>
            </div>
          ))}
        </section>

        {/* Tarjeta Boletín de Penas (Reporte Semanal) */}
        <section
          aria-label="Reporte semanal"
          className="mb-8 bg-white dark:bg-[#161F33] border border-slate-200 dark:border-white/5 rounded-3xl p-5 shadow-sm dark:shadow-none select-none"
          onPointerDownCapture={(e) => e.stopPropagation()}
        >
          <div className="flex items-start justify-between gap-3 mb-3">
            <div>
              <h2 className="font-['Quicksand',sans-serif] font-bold text-base text-slate-900 dark:text-white flex items-center gap-2">
                <FileText size={16} className="text-[#4EA8DE]" aria-hidden="true" />
                Boletín de Penas
              </h2>
              <p className="font-['Lato',sans-serif] text-xs text-slate-500 dark:text-[#8E9CAE] mt-1">
                {canGenerateReport
                  ? 'La Gotita auditó tus últimos 7 días.'
                  : `Te ${missingForReport === 1 ? 'falta 1 desahogo' : `faltan ${missingForReport} desahogos`} en los últimos 7 días para desbloquearlo.`}
              </p>
            </div>
          </div>
          <button
            type="button"
            disabled={!canGenerateReport}
            onClick={handleOpenWeeklyReport}
            className="w-full py-2.5 px-4 rounded-full bg-[#4EA8DE] text-white font-['Quicksand',sans-serif] font-bold text-xs shadow-md shadow-[#4EA8DE]/15 hover:brightness-110 active:scale-[0.98] transition-all duration-150 cursor-pointer disabled:opacity-45 disabled:shadow-none disabled:cursor-default disabled:active:scale-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#4EA8DE]"
          >
            Ver mi reporte semanal
          </button>
        </section>

        <section
          aria-labelledby="ajustes-title"
          className="flex flex-col select-none"
          onPointerDownCapture={(e) => e.stopPropagation()}
        >
          <h2
            id="ajustes-title"
            className="font-['Quicksand',sans-serif] font-bold text-lg text-slate-900 dark:text-white mb-3 self-start"
          >
            Ajustes
          </h2>

          <div className="bg-white dark:bg-[#161F33] border border-slate-200 dark:border-white/5 rounded-3xl overflow-hidden flex flex-col divide-y divide-slate-200 dark:divide-white/5 shadow-sm dark:shadow-none">
            <div className="p-5 flex flex-col gap-3">
              <p id="tema-label" className="font-['Lato',sans-serif] text-[15px] font-medium text-slate-900 dark:text-white">
                Tema visual
              </p>
              <div
                role="radiogroup"
                aria-labelledby="tema-label"
                className="grid grid-cols-3 bg-slate-100 dark:bg-[#0E131F] p-1 rounded-full border border-slate-200 dark:border-white/5"
              >
                {THEMES.map((t) => {
                  const selected = t.value === activeTheme
                  return (
                    <button
                      key={t.value}
                      type="button"
                      role="radio"
                      aria-checked={selected}
                      onClick={() => handleSelectTheme(t.value)}
                      className={`py-2 rounded-full font-['Quicksand',sans-serif] text-xs text-center transition-all duration-150 active:scale-[0.96] cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#4EA8DE] ${selected
                        ? 'font-bold bg-[#4EA8DE] text-white shadow-md shadow-[#4EA8DE]/15'
                        : 'font-medium bg-transparent text-slate-500 dark:text-[#8E9CAE] hover:text-slate-900 dark:hover:text-white'
                        }`}
                    >
                      {t.label}
                    </button>
                  )
                })}
              </div>
            </div>

            <div className="p-5 flex flex-col gap-3">
              <p id="acidez-label" className="font-['Lato',sans-serif] text-[15px] font-medium text-slate-900 dark:text-white">
                Nivel de acidez
              </p>
              <div
                role="radiogroup"
                aria-labelledby="acidez-label"
                className="grid grid-cols-3 bg-slate-100 dark:bg-[#0E131F] p-1 rounded-full border border-slate-200 dark:border-white/5"
              >
                {ACIDITY_OPTIONS.map((opt) => {
                  const selected = opt.value === acidityLevel
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      role="radio"
                      aria-checked={selected}
                      onClick={() => onAcidityChange?.(opt.value)}
                      className={`py-2 rounded-full font-['Quicksand',sans-serif] text-xs text-center transition-all duration-150 active:scale-[0.96] cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#4EA8DE] ${selected
                        ? 'font-bold bg-[#4EA8DE] text-white shadow-md shadow-[#4EA8DE]/15'
                        : 'font-medium bg-transparent text-slate-500 dark:text-[#8E9CAE] hover:text-slate-900 dark:hover:text-white'
                        }`}
                    >
                      {opt.label}
                    </button>
                  )
                })}
              </div>
            </div>

            <div className="p-5 flex flex-col gap-2.5">
              <div className="flex items-center justify-between">
                <div>
                  <p
                    id="alarma-label"
                    className="font-['Lato',sans-serif] text-[15px] font-medium text-slate-900 dark:text-white"
                  >
                    Alarma de desahogo
                  </p>
                  <label className="mt-0.5 inline-flex items-center gap-1 font-['Lato',sans-serif] text-xs text-slate-500 dark:text-[#8E9CAE] cursor-pointer hover:text-[#4EA8DE] transition-colors">
                    <input
                      type="time"
                      aria-label="Hora de la alarma"
                      value={alarmTime.replace(/\s*hs$/i, '').trim()}
                      onChange={(e) => onAlarmTimeChange?.(e.target.value)}
                      className="bg-transparent font-['Lato',sans-serif] text-xs text-current focus:outline-none cursor-pointer"
                    />
                    <span>hs</span>
                  </label>
                </div>
                <Switch.Root
                  checked={isAlarmEnabled}
                  onCheckedChange={onToggleAlarm}
                  aria-labelledby="alarma-label"
                  className="relative inline-flex h-6 w-11 flex-shrink-0 items-center rounded-full transition-colors duration-150 active:scale-[0.96] cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#4EA8DE]/60 data-[state=checked]:bg-[#4EA8DE] data-[state=unchecked]:bg-slate-200 dark:data-[state=unchecked]:bg-[#0E131F] data-[state=unchecked]:border data-[state=unchecked]:border-slate-300 dark:data-[state=unchecked]:border-white/10"
                >
                  <Switch.Thumb className="block h-5 w-5 translate-x-0.5 rounded-full bg-white shadow transition-transform data-[state=checked]:translate-x-[22px]" />
                </Switch.Root>
              </div>
              <button
                type="button"
                onClick={() =>
                  downloadDailyReminderIcs(alarmTime.replace(/\s*hs$/i, '').trim() || '20:00')
                }
                className="self-start inline-flex items-center gap-1.5 font-['Lato',sans-serif] text-[11px] font-medium text-[#4EA8DE] hover:underline cursor-pointer"
              >
                <CalendarPlus size={13} aria-hidden="true" />
                Agregar recordatorio diario al calendario
              </button>
            </div>

            <div className="p-5 flex items-center justify-between">
              <div>
                <p
                  id="sound-label"
                  className="font-['Lato',sans-serif] text-[15px] font-medium text-slate-900 dark:text-white flex items-center gap-1.5"
                >
                  <Volume2 size={14} className="text-[#4EA8DE]" aria-hidden="true" />
                  Sonidos y vibración
                </p>
                <p className="font-['Lato',sans-serif] text-xs text-slate-500 dark:text-[#8E9CAE] mt-0.5">
                  Micro-sonidos de agua y feedback táctil
                </p>
              </div>
              <Switch.Root
                checked={isSoundOn}
                onCheckedChange={(checked) => {
                  setSoundEnabled(checked)
                  setIsSoundOn(checked)
                }}
                aria-labelledby="sound-label"
                className="relative inline-flex h-6 w-11 flex-shrink-0 items-center rounded-full transition-colors duration-150 active:scale-[0.96] cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#4EA8DE]/60 data-[state=checked]:bg-[#4EA8DE] data-[state=unchecked]:bg-slate-200 dark:data-[state=unchecked]:bg-[#0E131F] data-[state=unchecked]:border data-[state=unchecked]:border-slate-300 dark:data-[state=unchecked]:border-white/10"
              >
                <Switch.Thumb className="block h-5 w-5 translate-x-0.5 rounded-full bg-white shadow transition-transform data-[state=checked]:translate-x-[22px]" />
              </Switch.Root>
            </div>

            <div className="p-5 flex items-center justify-between">
              <div>
                <p
                  id="pin-label"
                  className="font-['Lato',sans-serif] text-[15px] font-medium text-slate-900 dark:text-white flex items-center gap-1.5"
                >
                  <Lock size={14} className="text-[#4EA8DE]" aria-hidden="true" />
                  Bloqueo con PIN
                </p>
                <p className="font-['Lato',sans-serif] text-xs text-slate-500 dark:text-[#8E9CAE] mt-0.5">
                  Protegé tus dramas con 4 dígitos
                </p>
              </div>
              <Switch.Root
                checked={isPinEnabled}
                onCheckedChange={(checked) => {
                  if (checked) {
                    setIsSettingUpPin(true)
                  } else {
                    clearPinHash()
                    setIsPinEnabled(false)
                  }
                }}
                aria-labelledby="pin-label"
                className="relative inline-flex h-6 w-11 flex-shrink-0 items-center rounded-full transition-colors duration-150 active:scale-[0.96] cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#4EA8DE]/60 data-[state=checked]:bg-[#4EA8DE] data-[state=unchecked]:bg-slate-200 dark:data-[state=unchecked]:bg-[#0E131F] data-[state=unchecked]:border data-[state=unchecked]:border-slate-300 dark:data-[state=unchecked]:border-white/10"
              >
                <Switch.Thumb className="block h-5 w-5 translate-x-0.5 rounded-full bg-white shadow transition-transform data-[state=checked]:translate-x-[22px]" />
              </Switch.Root>
            </div>

            <div className="p-5 flex flex-col gap-3">
              <p className="font-['Lato',sans-serif] text-[15px] font-medium text-slate-900 dark:text-white">
                Copia de seguridad
              </p>
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    exportBackup()
                    setBackupFeedback('Copia de seguridad descargada.')
                  }}
                  className="inline-flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-2xl bg-slate-100 dark:bg-[#0E131F] border border-slate-200 dark:border-white/10 font-['Quicksand',sans-serif] font-bold text-xs text-slate-800 dark:text-white hover:border-[#4EA8DE]/50 active:scale-[0.97] transition-all cursor-pointer"
                >
                  <Download size={14} aria-hidden="true" />
                  Exportar copia de seguridad
                </button>
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-2xl bg-slate-100 dark:bg-[#0E131F] border border-slate-200 dark:border-white/10 font-['Quicksand',sans-serif] font-bold text-xs text-slate-800 dark:text-white hover:border-[#4EA8DE]/50 active:scale-[0.97] transition-all cursor-pointer"
                >
                  <Upload size={14} aria-hidden="true" />
                  Importar datos
                </button>
              </div>
              <input
                ref={fileInputRef}
                type="file"
                accept="application/json,.json"
                aria-label="Seleccionar archivo de copia de seguridad"
                className="hidden"
                onChange={async (e) => {
                  const file = e.target.files?.[0]
                  e.target.value = ''
                  if (!file) return
                  try {
                    const restored = await importBackup(file)
                    if (restored) {
                      setBackupFeedback('Datos restaurados correctamente.')
                    }
                  } catch (err) {
                    setBackupFeedback((err as Error).message)
                  }
                }}
              />
              {backupFeedback && (
                <p role="status" className="font-['Lato',sans-serif] text-xs text-[#4EA8DE]">
                  {backupFeedback}
                </p>
              )}
            </div>
          </div>
        </section>

        <footer className="mt-auto pt-6 text-center select-none">
          <button
            type="button"
            onClick={() => {
              try {
                localStorage.removeItem(WEEKLY_REPORT_STORAGE_KEY)
              } catch {
                // Ignorar
              }
              setWeeklyReport(null)
              onClearHistory()
            }}
            onPointerDownCapture={(e) => e.stopPropagation()}
            className="font-['Lato',sans-serif] text-xs text-red-500/90 dark:text-red-400/80 hover:text-red-600 dark:hover:text-red-400 transition-all duration-150 active:scale-[0.96] cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-red-400/60 rounded"
          >
            Borrar todo mi historial de penas
          </button>
        </footer>
      </div>

      <WeeklyReportModal
        isOpen={isReportOpen}
        onClose={() => setIsReportOpen(false)}
        report={weeklyReport}
        isLoading={isLoadingReport}
        onRegenerate={() => {
          void fetchReport(true)
        }}
      />

      <EditProfileModal
        isOpen={isEditProfileOpen}
        onClose={() => setIsEditProfileOpen(false)}
        currentUsername={username}
        currentBio={bio}
        onSave={(newName, newBio = '') => {
          if (onSaveProfile) {
            onSaveProfile(newName, newBio)
          } else {
            onSaveUsername(newName)
          }
          setIsEditProfileOpen(false)
        }}
      />

      {isSettingUpPin && (
        <PinLockScreen
          mode="setup"
          onSetupComplete={() => {
            setIsPinEnabled(true)
            setIsSettingUpPin(false)
          }}
          onCancel={() => {
            setIsSettingUpPin(false)
          }}
        />
      )}
    </div>
  )
}

export default ProfileView
