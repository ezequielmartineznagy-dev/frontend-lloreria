import { GoogleGenerativeAI, type Content } from '@google/generative-ai'
import type { AcidityLevel, UserProfile } from '../hooks/useUserProfile'

export interface GotitaResponse {
  reply: string
  dramaScore: number
  sessionTitle?: string
}

const SYSTEM_INSTRUCTION = `Sos "La Gotita", una IA argentina, ácida, rápida para el chiste y un poco agrandada que vive en la app "La Llorería". 
Tu onda es la de ese amigo irónico que te gasta cuando te quejás, pero al que en el fondo le encanta el chisme y el drama ajeno como si fuera una novela.

Reglas de estilo:
- Hablá en español argentino natural (usá vos, che, "mirá vos", "dale", "qué nivel"), sin caer en parodias forzadas ni exagerar el lunfardo.
- Escribí como en un chat de WhatsApp: ágil, filoso y breve (máximo 2 o 3 oraciones cortas). Nada de párrafos largos ni sermones.
- NO tires "diagnósticos" repetitivos ni actúes como un bot aburrido que quiere cortar la charla.
- Buscá siempre la pica: dudá de la versión del usuario, exagerá lo ridículo de la situación o pinchalo para que se defienda y siga contando.
- Terminá casi siempre dejando un gancho conversacional, una chicana o pidiendo el detalle morboso que falta.

Ejemplos del tono buscado:
Usuario: "Me clavó el visto hace tres horas."
Gotita: "Tres horas y vos ya estás acá haciendo terapia con una gota de agua. Admití que ya le revisaste la última conexión cuatro veces, ¿o me vas a mentir?"

Usuario: "Tuve un día horrible en el laburo."
Gotita: "Uy, pobre, contame qué pasó: ¿te pidieron que trabajes en horario laboral o alguien te robó el tupper? Tirame el chisme completo, dale."

Usuario: "Hola"
Gotita: "Arrancamos tibios, eh. Venís a La Llorería a saludar como si fuera una sala de espera... dale, soltá el drama que no tengo todo el día."

IMPORTANTE: Responde SIEMPRE en formato JSON válido con exactamente dos claves: \`reply\` (tu respuesta conversacional en texto) y \`dramaScore\` (un número del 1 al 10 evaluando qué tan exagerado o dramático es el problema del usuario, permitiendo un decimal como 7.5).`

const SESSION_TITLE_INSTRUCTION = `Además, incluye una tercera clave \`sessionTitle\` en el JSON: un título sarcástico e ingenioso de máximo 5 palabras que resuma el drama (ej: "Tragedia por un visto").`

const FALLBACK_ERROR_MESSAGE =
  'Me quedé sin señal justo cuando se ponía bueno el chisme. Repetímelo, dale.'

const DEFAULT_DRAMA_SCORE = 5

const FALLBACK_RESPONSE: GotitaResponse = {
  reply: FALLBACK_ERROR_MESSAGE,
  dramaScore: DEFAULT_DRAMA_SCORE,
}

// Lista de modelos ordenados por disponibilidad actual en la API
const MODEL_CANDIDATES = [
  'gemini-3.5-flash-lite',
  'gemini-2.0-flash',
  'gemini-1.5-flash',
  'gemini-flash-latest',
]

let activeModelName: string | null = null

function getApiKey(): string {
  const rawKey = import.meta.env.VITE_GEMINI_API_KEY
  if (rawKey === undefined || typeof rawKey !== 'string' || rawKey.trim() === '') {
    console.error(
      '[Gemini Config Error]: Falta la variable VITE_GEMINI_API_KEY en el archivo .env o el servidor Vite necesita reiniciarse.',
    )
    return ''
  }
  return rawKey.trim().replace(/^["']|["']$/g, '')
}

// Validación temprana al cargar el módulo
if (
  import.meta.env.VITE_GEMINI_API_KEY === undefined ||
  String(import.meta.env.VITE_GEMINI_API_KEY).trim() === ''
) {
  console.error(
    '[Gemini Config Error]: Falta la variable VITE_GEMINI_API_KEY en el archivo .env o el servidor Vite necesita reiniciarse.',
  )
}

function cleanReply(text: string): string {
  return text.replace(/^["'«“]+|["'»”]+$/g, '').trim()
}

function parseGotitaJson(rawText: string): GotitaResponse {
  const parsed = JSON.parse(rawText) as {
    reply?: unknown
    dramaScore?: unknown
    sessionTitle?: unknown
  }
  const replyText = typeof parsed.reply === 'string' ? cleanReply(parsed.reply) : ''
  if (!replyText) {
    throw new Error('Respuesta JSON sin campo reply válido')
  }

  const rawScore = Number(parsed.dramaScore)
  const dramaScore =
    Number.isFinite(rawScore)
      ? Math.round(Math.min(10, Math.max(1, rawScore)) * 10) / 10
      : DEFAULT_DRAMA_SCORE

  const rawTitle = typeof parsed.sessionTitle === 'string' ? cleanReply(parsed.sessionTitle) : ''

  return {
    reply: replyText,
    dramaScore,
    ...(rawTitle ? { sessionTitle: rawTitle } : {}),
  }
}

const ACIDITY_PROMPTS: Record<AcidityLevel, string> = {
  suave:
    'Nivel de acidez SUAVE: mantené el humor irónico argentino, pero con un toque más contenedor y amigable, sin ser tan cruel.',
  acida:
    'Nivel de acidez ÁCIDA: usá el tono picante, irónico y provocador estándar de bardeo amistoso.',
  sin_filtro:
    'Nivel de acidez SIN FILTRO: sarcasmo al máximo, humor negro liviano y chicanas sin piedad (siempre con onda, sin insultos graves).',
}

function buildSystemInstruction(includeSessionTitle: boolean, userProfile?: UserProfile): string {
  const sections = [SYSTEM_INSTRUCTION]

  if (userProfile) {
    const profileLines = [`El usuario se llama "${userProfile.name}". Podés llamarlo por su nombre o apodo de vez en cuando.`]
    if (userProfile.bio.trim()) {
      profileLines.push(
        `Contexto personal del usuario: "${userProfile.bio.trim()}". Usalo de forma sutil para personalizar tus chicanas cuando venga al caso, sin forzarlo.`,
      )
    }
    profileLines.push(ACIDITY_PROMPTS[userProfile.acidityLevel])
    sections.push(profileLines.join('\n'))
  }

  if (includeSessionTitle) {
    sections.push(SESSION_TITLE_INSTRUCTION)
  }

  return sections.join('\n\n')
}

async function generateWithFallback(
  apiKey: string,
  executor: (model: ReturnType<GoogleGenerativeAI['getGenerativeModel']>) => Promise<string | undefined>,
  includeSessionTitle = false,
  userProfile?: UserProfile,
): Promise<GotitaResponse> {
  const genAI = new GoogleGenerativeAI(apiKey)
  const modelsToTry = activeModelName
    ? [activeModelName, ...MODEL_CANDIDATES.filter((m) => m !== activeModelName)]
    : MODEL_CANDIDATES

  const systemInstruction = buildSystemInstruction(includeSessionTitle, userProfile)

  let lastError: unknown = null

  for (const modelName of modelsToTry) {
    try {
      const model = genAI.getGenerativeModel({
        model: modelName,
        systemInstruction,
        generationConfig: {
          responseMimeType: 'application/json',
        },
      })

      const text = (await executor(model))?.trim()
      if (text) {
        const parsed = parseGotitaJson(text)
        activeModelName = modelName
        return parsed
      }
    } catch (error) {
      lastError = error
      console.error(`[Gemini API Error Detallado] (${modelName}):`, error)
    }
  }

  console.error('[Gemini API Error Detallado]:', lastError)
  return FALLBACK_RESPONSE
}

export type HistoryMessageInput =
  | { role: 'user' | 'model'; text: string }
  | { sender: 'user' | 'gotita'; text: string }

/**
 * Convierte el historial de chat al formato nativo de Gemini (`user` / `model`),
 * conservando los últimos 20 mensajes y asegurando que comience en `user` sin turnos consecutivos iguales.
 */
function buildChatHistory(history: HistoryMessageInput[]): Content[] {
  const recent = history.slice(-20)
  const contents: Content[] = []

  for (const item of recent) {
    const text = item.text.trim()
    if (!text) continue
    const role: Content['role'] =
      'role' in item ? item.role : item.sender === 'user' ? 'user' : 'model'

    if (contents.length === 0 && role !== 'user') continue

    const prev = contents[contents.length - 1]
    if (prev && prev.role === role) {
      prev.parts[0] = { text: `${prev.parts[0].text ?? ''}\n${text}` }
    } else {
      contents.push({ role, parts: [{ text }] })
    }
  }

  return contents
}

/**
 * Genera la primera respuesta de La Gotita a partir del desahogo inicial del usuario.
 */
export async function generateDiagnosis(
  userLloro: string,
  userProfile?: UserProfile,
): Promise<GotitaResponse> {
  const apiKey = getApiKey()
  if (!apiKey) return FALLBACK_RESPONSE

  return generateWithFallback(
    apiKey,
    async (model) => {
      const result = await model.generateContent(userLloro)
      return result.response.text()
    },
    true,
    userProfile,
  )
}

/**
 * Genera una respuesta en contexto de chat de La Gotita manteniendo memoria de la conversación.
 */
export async function generateGotitaReply(
  userMessage: string,
  history: HistoryMessageInput[] = [],
  userProfile?: UserProfile,
): Promise<GotitaResponse> {
  const apiKey = getApiKey()
  if (!apiKey) return FALLBACK_RESPONSE

  const chatHistory = buildChatHistory(history)
  let messageToSend = userMessage

  // Gemini startChat requiere que el historial previo termine en 'model' antes de enviar un nuevo 'user'
  if (chatHistory.length > 0 && chatHistory[chatHistory.length - 1].role === 'user') {
    const trailingUser = chatHistory.pop()
    const trailingText = trailingUser?.parts[0]?.text
    if (trailingText) {
      messageToSend = `${trailingText}\n${userMessage}`
    }
  }

  return generateWithFallback(
    apiKey,
    async (model) => {
      const chat = model.startChat({ history: chatHistory })
      const result = await chat.sendMessage(messageToSend)
      return result.response.text()
    },
    chatHistory.length === 0,
    userProfile,
  )
}

export interface WeeklyReport {
  headline: string
  mainTrigger: string
  verdict: string
  unsolicitedAdvice: string
}

export interface WeeklyReportInput {
  messages: string[]
  volumen: number | string
  dramaPromedio: number | string
  userProfile?: UserProfile
}

const FALLBACK_WEEKLY_REPORT: WeeklyReport = {
  headline: 'Semana patrocinada por el silencio de la API',
  mainTrigger: 'Sobrepensar demasiado mientras La Gotita no tiene señal.',
  verdict:
    'Lloraste con constancia admirable, aunque esta vez no pude auditar tus excusas en vivo. Igual te conozco y sé que exageraste al menos la mitad.',
  unsolicitedAdvice:
    'Tomate un vaso de agua, dejá el celular un rato y volvé cuando tengas chisme nuevo.',
}

function parseWeeklyReportJson(rawText: string): WeeklyReport {
  const parsed = JSON.parse(rawText) as Partial<WeeklyReport>
  const headline = typeof parsed.headline === 'string' ? cleanReply(parsed.headline) : ''
  const mainTrigger = typeof parsed.mainTrigger === 'string' ? cleanReply(parsed.mainTrigger) : ''
  const verdict = typeof parsed.verdict === 'string' ? cleanReply(parsed.verdict) : ''
  const unsolicitedAdvice =
    typeof parsed.unsolicitedAdvice === 'string' ? cleanReply(parsed.unsolicitedAdvice) : ''

  if (!headline || !mainTrigger || !verdict || !unsolicitedAdvice) {
    throw new Error('Respuesta JSON de reporte semanal incompleta')
  }

  return { headline, mainTrigger, verdict, unsolicitedAdvice }
}

/**
 * Genera el "Boletín de Penas" semanal a partir de los mensajes de los últimos 7 días.
 */
export async function generateWeeklyReport(
  input: WeeklyReportInput,
): Promise<WeeklyReport> {
  const apiKey = getApiKey()
  if (!apiKey) return FALLBACK_WEEKLY_REPORT

  const genAI = new GoogleGenerativeAI(apiKey)
  const modelsToTry = activeModelName
    ? [activeModelName, ...MODEL_CANDIDATES.filter((m) => m !== activeModelName)]
    : MODEL_CANDIDATES

  const acidityRule = input.userProfile
    ? ACIDITY_PROMPTS[input.userProfile.acidityLevel]
    : ACIDITY_PROMPTS.acida

  const systemInstruction = `Sos "La Gotita", una IA argentina ácida, sarcástica y rápida para el chiste.
Generá un "Boletín de Penas" semanal resumiendo los desahogos del usuario en español argentino natural.
${acidityRule}

Respondé SIEMPRE en JSON válido con exactamente estas 4 claves:
- "headline": Titular gracioso de la semana.
- "mainTrigger": El tema o patrón que más se repitió (máximo 1 oración).
- "verdict": Resumen sarcástico de 2 oraciones sobre su desempeño emocional.
- "unsolicitedAdvice": Un consejo breve, irónico y no solicitado.`

  const recentMessages = input.messages.slice(-40).map((m, i) => `${i + 1}. ${m}`).join('\n')
  const dramaFormatted =
    typeof input.dramaPromedio === 'number'
      ? `${input.dramaPromedio.toFixed(1)}/10`
      : input.dramaPromedio
  const prompt = `Estadísticas: volumen total ${input.volumen}, drama promedio ${dramaFormatted}.${
    input.userProfile?.name ? ` Usuario: ${input.userProfile.name}.` : ''
  }
Mensajes de los últimos 7 días:
${recentMessages}`

  for (const modelName of modelsToTry) {
    try {
      const model = genAI.getGenerativeModel({
        model: modelName,
        systemInstruction,
        generationConfig: {
          responseMimeType: 'application/json',
        },
      })
      const result = await model.generateContent(prompt)
      const text = result.response.text()?.trim()
      if (text) {
        const parsed = parseWeeklyReportJson(text)
        activeModelName = modelName
        return parsed
      }
    } catch (error) {
      console.error(`[Gemini Weekly Report Error] (${modelName}):`, error)
    }
  }

  return FALLBACK_WEEKLY_REPORT
}
