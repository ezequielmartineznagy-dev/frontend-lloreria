/**
 * Divide una respuesta de 2 o más oraciones en un máximo de 2 burbujas consecutivas
 * para dar cadencia humana estilo WhatsApp.
 */
export function splitReplyIntoBubbles(reply: string): string[] {
  const trimmed = reply.trim()
  if (!trimmed) return []

  const sentences = trimmed
    .split(/(?<=[.?!])\s+/)
    .map((s) => s.trim())
    .filter(Boolean)

  if (sentences.length < 2) {
    return [trimmed]
  }

  const firstBubble = sentences[0]
  const secondBubble = sentences.slice(1).join(' ')
  return secondBubble ? [firstBubble, secondBubble] : [firstBubble]
}
