import { useCallback, useEffect, useRef, useState } from "react"

/** Plays an article's recorded answer: one audio at a time, `playingId` is the article being heard. */
export function useAudioPlayer() {
  const audio = useRef<HTMLAudioElement | null>(null)
  const [playingId, setPlayingId] = useState<number | null>(null)

  const stop = useCallback(() => {
    const a = audio.current
    if (a) { a.pause(); a.currentTime = 0 }
    setPlayingId(null)
  }, [])

  const play = useCallback((id: number, url: string) => {
    audio.current?.pause()
    const a = new Audio(url)
    audio.current = a
    const done = () => setPlayingId((cur) => (cur === id ? null : cur))
    a.onended = done
    a.onerror = done
    setPlayingId(id)
    a.play().catch(done)
  }, [])

  useEffect(() => () => { audio.current?.pause() }, [])

  return { playingId, play, stop }
}

export type AudioPlayer = ReturnType<typeof useAudioPlayer>
