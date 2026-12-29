const commonWords = [
  'katasandi password passwort passcode sandi secret security rahasia letmein welcome',
  'selamat masuk login admin administrator owner master manager staff staf karyawan',
  'developer gudang kasir finance keuangan testing tester test pengguna guest tamu',
  'maryampremium maryam premium doubleco gamis fashion busana muslimah hijab jahit',
  'indonesia merdeka garuda jakarta bandung surabaya tangerang bekasi bogor depok',
  'bismillah alhamdulillah allahuakbar assalamualaikum insyaallah subhanallah',
  'iloveyou akucinta cintaku cinta sayangku sayang kamu anakku keluarga bahagia',
  'persib persija arsenal liverpool chelsea barcelona manchester juventus football',
  'baseball softball sunshine princess superman batman spiderman pokemon monkey dragon',
  'shadow michael jordan computer internet samsung google facebook instagram whatsapp',
  'android iphone trustno charlie jennifer jessica michelle samantha whatever starwars',
  'minecraft nintendo corvette mercedes mustang midnight mountain paradise einstein',
  'elephant creative darkness platinum explorer champion infinity passport hello',
]
  .join(' ')
  .split(' ')
  .sort((one, other) => other.length - one.length)

const keyRows = [
  'abcdefghijklmnopqrstuvwxyz',
  '01234567890',
  'qwertyuiop',
  'asdfghjkl',
  'zxcvbnm',
  '1qaz2wsx3edc4rfv5tgb6yhn7ujm',
  'q1w2e3r4t5y6u7i8o9p0',
  '1q2w3e4r5t6y7u8i9o0p',
  'qazwsxedcrfvtgbyhnujm',
  '147258369',
  '789456123',
  'qweasdzxc',
  'a1b2c3d4e5f6',
]
const keyRuns = keyRows.flatMap((row) => [row, [...row].reverse().join('')])

const lookalikes = new Map(
  Object.entries({ 0: 'o', 1: 'i', 3: 'e', 4: 'a', 5: 's', 7: 't', '@': 'a', $: 's' }),
)

const fewestDifferent = 5
const fewestOwn = 4
const manyWords = 3
const years = /(19|20)\d\d/g
const dates =
  /^(0?[1-9]|[12]\d|3[01])(0?[1-9]|1[0-2])((19|20)\d\d|\d\d)$|^(19|20)\d\d(0[1-9]|1[0-2])([0-2]\d|3[01])$/

function runAt(text: string, start: number) {
  const shortest = /^\d{3}/.test(text.slice(start)) ? 3 : 4
  let end = start + shortest
  while (
    end <= text.length &&
    keyRuns.some((keys) => keys.includes(text.slice(start, end)))
  ) {
    end += 1
  }
  return end > start + shortest ? end - 1 - start : 0
}

function withoutKeyRuns(text: string) {
  let kept = ''
  let index = 0
  while (index < text.length) {
    const run = runAt(text, index)
    kept += run ? ' ' : text[index]
    index += run || 1
  }
  return kept
}

function ownShare(text: string) {
  const letters = text.match(/\p{L}/gu)?.length ?? 0
  const digits = text.match(/\p{N}/gu)?.length ?? 0
  return letters + digits / 2
}

function nameParts(username: string) {
  const name = username.toLowerCase()
  return [name.replace(/[._]/g, ''), ...name.split(/[._]/)].filter(
    (part) => part.length >= 3,
  )
}

function hasTooLittleOfItsOwn(text: string) {
  let left = text
  let found = 0
  for (const word of commonWords) {
    if (!left.includes(word)) continue
    left = left.replaceAll(word, ' ')
    found += 1
  }
  return found < manyWords && ownShare(left) < fewestOwn
}

export function isEasyPassword(password: string, username = '') {
  const typed = password.toLowerCase()
  const plain = typed.replace(/[^\p{L}\p{N}@$]/gu, '')
  if (new Set(plain).size < fewestDifferent) return true
  if (/^(.+)\1+$/u.test(plain) || dates.test(plain)) return true

  const names = nameParts(username)
  const withoutName = names.reduce((text, name) => text.replaceAll(name, ' '), plain)
  const left = withoutKeyRuns(withoutName)
    .replace(/(.)\1{2,}/gu, '$1')
    .replace(years, ' ')
  const spelled = [...left].map((letter) => lookalikes.get(letter) ?? letter).join('')
  return hasTooLittleOfItsOwn(left) || hasTooLittleOfItsOwn(spelled)
}
