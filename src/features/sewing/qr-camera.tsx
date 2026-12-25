import { messages } from '@/shared/messages'
import { useQrCamera } from './use-qr-camera'

const texts = messages.scan
const captions = { starting: texts.starting, running: texts.aim }

type QrCameraProps = { isPaused: boolean; onRead: (text: string) => void }

export function QrCamera({ isPaused, onRead }: QrCameraProps) {
  const { videoRef, state } = useQrCamera(onRead, isPaused)

  if (state === 'denied' || state === 'unavailable') {
    return (
      <p role="status" hidden={isPaused} className="panel p-5">
        {texts[state]}
      </p>
    )
  }
  return (
    <div hidden={isPaused} className="flex flex-col gap-2">
      <video
        ref={videoRef}
        muted
        playsInline
        aria-label={texts.camera}
        className="aspect-square w-full rounded-card bg-shade object-cover shadow-card"
      />
      <p role="status" className="text-center text-muted-foreground">
        {captions[state]}
      </p>
    </div>
  )
}
