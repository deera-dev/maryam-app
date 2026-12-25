import { useEffect, useEffectEvent, useRef, useState } from 'react'
import { createQrReader } from './qr-reader'

export type CameraState = 'starting' | 'running' | 'denied' | 'unavailable'

const readEvery = 150
const camera = {
  video: { facingMode: 'environment', width: { ideal: 1280 }, height: { ideal: 720 } },
  audio: false,
}

export function useQrCamera(onRead: (text: string) => void, isPaused: boolean) {
  const videoRef = useRef<HTMLVideoElement>(null)
  const [state, setState] = useState<CameraState>('starting')
  const report = useEffectEvent(onRead)
  const isLooking = useEffectEvent(() => !isPaused)

  useEffect(() => {
    const video = videoRef.current
    if (!isPaused && video?.srcObject) video.play().catch(() => undefined)
  }, [isPaused])

  useEffect(() => {
    let stream: MediaStream | null = null
    let timer = 0
    let isStopped = false

    function release() {
      for (const track of stream?.getTracks() ?? []) track.stop()
    }

    async function start() {
      if (!navigator.mediaDevices?.getUserMedia) return setState('unavailable')
      try {
        stream = await navigator.mediaDevices.getUserMedia(camera)
      } catch (error) {
        const isDenied = error instanceof DOMException && error.name === 'NotAllowedError'
        return setState(isDenied ? 'denied' : 'unavailable')
      }
      const video = videoRef.current
      if (isStopped || !video) return release()
      video.srcObject = stream
      await video.play().catch(() => undefined)
      setState('running')
      const read = await createQrReader()

      async function look(shown: HTMLVideoElement) {
        if (isStopped) return
        if (isLooking() && shown.readyState >= shown.HAVE_CURRENT_DATA) {
          const text = await read(shown).catch(() => null)
          if (text && !isStopped && isLooking()) report(text)
        }
        timer = window.setTimeout(() => look(shown), readEvery)
      }
      await look(video)
    }

    start()
    return () => {
      isStopped = true
      window.clearTimeout(timer)
      release()
    }
  }, [])

  return { videoRef, state }
}
