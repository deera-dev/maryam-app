const algorithm = { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-512' }

function readKey(pem: string) {
  const content = pem.replace(/-----(BEGIN|END) PRIVATE KEY-----|\s/g, '')
  const bytes = Uint8Array.from(atob(content), (letter) => letter.charCodeAt(0))
  return crypto.subtle.importKey('pkcs8', bytes, algorithm, false, ['sign'])
}

export async function signText(pem: string, text: string) {
  const key = await readKey(pem)
  const signature = await crypto.subtle.sign(
    algorithm,
    key,
    new TextEncoder().encode(text),
  )
  return btoa(String.fromCharCode(...new Uint8Array(signature)))
}
