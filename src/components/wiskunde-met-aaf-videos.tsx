import { ProbeerKnop } from '@/components/probeer-knop'
import { YoutubeInsluiting } from '@/components/youtube-insluiting'
import {
  getWiskundeMetAafVideos,
  oefenlinkMetYoutubeHerkomst,
  type VideoPagina,
} from '@/lib/wiskunde-met-aaf-videos'

/**
 * Video('s) van het YouTube-kanaal "Wiskunde met Aaf" die bij deze pagina
 * horen: titel, één zin uitleg, duur, eventuele examenbron en een knop naar
 * de bijbehorende oefenstof. Leeg (geen DOM) zolang er voor deze pagina nog
 * geen video klaarstaat.
 */
export function WiskundeMetAafVideos({
  pagina,
  className = 'mt-12',
}: {
  pagina: VideoPagina
  className?: string
}) {
  const videos = getWiskundeMetAafVideos(pagina)
  if (videos.length === 0) return null

  return (
    <section className={className}>
      <div className="space-y-10">
        {videos.map((video, index) => (
          <div key={video.id}>
            <YoutubeInsluiting
              videoId={video.youtubeId}
              titel={video.title}
              prioriteit={index === 0}
            />
            <h2 className="mt-3 font-serif text-xl text-text">{video.title}</h2>
            <p className="mt-1 text-text-muted">{video.description}</p>
            <p className="mt-1 text-sm text-text-muted">
              {video.duration}
              {video.bron ? ` · ${video.bron}` : ''}
            </p>
            <div className="mt-4">
              <ProbeerKnop
                oefenen={oefenlinkMetYoutubeHerkomst(video.oefenen)}
                dataMeet="video-wiskunde-met-aaf-oefenen"
                label="Oefen dit zelf"
                className="inline-flex min-h-11 items-center justify-center rounded-lg border border-border bg-surface px-5 py-3 text-sm font-medium text-text shadow-sm hover:bg-surface-2"
              />
            </div>
          </div>
        ))}
      </div>
    </section>
  )
}
