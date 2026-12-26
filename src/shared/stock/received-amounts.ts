import { filledPieces } from './typed-pieces'

export type SentPiece = { id: string; sent: number }

export const receivedGroup = 'items'

export function readReceived(content: string) {
  return new Map(filledPieces(content).map(({ size, quantity }) => [size, quantity]))
}

export function matchSent(pieces: SentPiece[]) {
  return JSON.stringify({
    [receivedGroup]: Object.fromEntries(pieces.map(({ id, sent }) => [id, String(sent)])),
  })
}

export function countDifferences(pieces: SentPiece[], content: string) {
  const received = readReceived(content)
  return pieces.filter(({ id, sent }) => received.get(id) !== sent).length
}
