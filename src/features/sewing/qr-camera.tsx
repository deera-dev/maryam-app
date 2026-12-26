import { messages } from '@/shared/messages'
import { useQrCamera } from './use-qr-camera'

const texts = messages.scan
const captions = { starting: texts.starting, running: texts.aim }

type QrCameraProps = { onRead: (text: string) => void }

export function QrCamera({ onRead }: QrCameraProps) {
  const { videoRef, state } = useQrCamera(onRead)

  if (state === 'denied' || state === 'unavailable') {
    return (
      <p role="status" className="panel p-5">
        {texts[state]}
      </p>
    )
  }
  return (
    <div className="flex flex-col gap-2">
      <video
        ref={videoRef}
        muted
        playsInline
        aria-label={texts.camera}
        className="aspect-4/3 w-full lg:aspect-video rounded-card bg-shade object-cover shadow-card"
      />
      <p role="status" className="text-center text-muted-foreground">
        {captions[state]}
      </p>
    </div>
  )
}
