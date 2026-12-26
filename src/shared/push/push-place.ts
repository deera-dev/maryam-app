export type PushPlace = 'iphone' | 'android' | 'mac' | 'windows' | 'other'

export function readPushPlace(): PushPlace {
  const { platform, userAgent, maxTouchPoints } = navigator
  if ('standalone' in navigator && maxTouchPoints > 1) return 'iphone'
  if (platform.startsWith('Mac')) return 'mac'
  if (platform.startsWith('Win')) return 'windows'
  return userAgent.includes('Android') ? 'android' : 'other'
}
