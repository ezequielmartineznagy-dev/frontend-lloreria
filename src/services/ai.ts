import { GoogleGenerativeAI, type Content } from '@google/generative-ai'

export interface GotitaResponse {
  reply: string
  dramaScore: number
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
  const parsed = JSON.parse(rawText) as { reply?: unknown; dramaScore?: unknown }
  const replyText = typeof parsed.reply === 'string' ? cleanReply(parsed.reply) : ''
  if (!replyText) {
    throw new Error('Respuesta JSON sin campo reply válido')
  }

  const rawScore = Number(parsed.dramaScore)
  const dramaScore =
    Number.isFinite(rawScore)
      ? Math.round(Math.min(10, Math.max(1, rawScore)) * 10) / 10
      : DEFAULT_DRAMA_SCORE

  return {
    reply: replyText,
    dramaScore,
  }
}

async function generateWithFallback(
  apiKey: string,
  executor: (model: ReturnType<GoogleGenerativeAI['getGenerativeModel']>) => Promise<string | undefined>,
): Promise<GotitaResponse> {
  const genAI = new GoogleGenerativeAI(apiKey)
  const modelsToTry = activeModelName
    ? [activeModelName, ...MODEL_CANDIDATES.filter((m) => m !== activeModelName)]
    : MODEL_CANDIDATES

  let lastError: unknown = null

  for (const modelName of modelsToTry) {
    try {
      const model = genAI.getGenerativeModel({
        model: modelName,
        systemInstruction: SYSTEM_INSTRUCTION,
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

/**
 * Convierte el historial de chat al formato nativo de Gemini (`user` / `model`),
 * asegurando que comience en `user` y alterne roles sin turnos consecutivos iguales.
 */
function buildChatHistory(
  history: Array<{ sender: 'user' | 'gotita'; text: string }>,
): Content[] {
  const recent = history.slice(-12)
  const contents: Content[] = []

  for (const item of recent) {
    const text = item.text.trim()
    if (!text) continue
    const role: Content['role'] = item.sender === 'user' ? 'user' : 'model'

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
export async function generateDiagnosis(userLloro: string): Promise<GotitaResponse> {
  const apiKey = getApiKey()
  if (!apiKey) return FALLBACK_RESPONSE

  return generateWithFallback(apiKey, async (model) => {
    const result = await model.generateContent(userLloro)
    return result.response.text()
  })
}

/**
 * Genera una respuesta en contexto de chat de La Gotita manteniendo memoria de la conversación.
 */
export async function generateGotitaReply(
  userMessage: string,
  history: Array<{ sender: 'user' | 'gotita'; text: string }> = [],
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

  return generateWithFallback(apiKey, async (model) => {
    const chat = model.startChat({ history: chatHistory })
    const result = await chat.sendMessage(messageToSend)
    return result.response.text()
  })
}
