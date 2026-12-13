import { Link, useParams } from 'react-router-dom'
import { fetchSeries, fetchWork } from '../lib/api'
import { useAsync } from '../lib/useAsync'
import { Loading, ErrorMsg, ColorDots } from '../components/ui'
import ShareButtons from '../components/ShareButtons'
import Magnifier from '../components/Magnifier'

function Row({ label, children }) {
  if (!children) return null
  return (
    <div className="grid grid-cols-3 gap-4 border-b border-line py-4 text-sm">
      <dt className="label self-center">{label}</dt>
      <dd className="col-span-2">{children}</dd>
    </div>
  )
}

export default function WorkDetail() {
  const { id } = useParams()
  const { data: work, loading, error } = useAsync(() => fetchWork(id), [id])
  const { data: series } = useAsync(fetchSeries)

  if (loading) return <Loading />
  if (error) return <ErrorMsg error={error} />
  if (!work)
    return (
      <div className="py-40 text-center">
        <p className="label">Obra no encontrada</p>
        <Link to="/catalogo" className="link-line mt-6 inline-block">Volver al catálogo</Link>
      </div>
    )

  const serie = series?.find((s) => s.id === work.series_id)

  return (
    <article className="fade-in mx-auto max-w-5xl px-6 pt-16 text-center md:pt-24">
      {serie && (
        <Link to={`/colecciones/${serie.slug}`} className="label hover:text-terracota">
          Colección: {serie.title}
        </Link>
      )}
      <h1 className="title-display mx-auto mt-6 max-w-2xl text-3xl leading-snug md:text-5xl">{work.title}</h1>

      <Magnifier src={work.image_url} alt={work.title} />

      {work.description && (
        <blockquote className="mx-auto mt-16 max-w-md whitespace-pre-line font-display text-lg italic leading-relaxed">
          {work.description}
        </blockquote>
      )}

      <div className="mt-14">
        <ColorDots colors={work.colors} />
      </div>

      <dl className="mx-auto mt-16 max-w-md text-left">
        <Row label="Año">{work.year}</Row>
        <Row label="Técnica">{work.technique}</Row>
        <Row label="Dimensiones">{work.dimensions}</Row>
        <Row label="Serie">{serie?.title}</Row>
      </dl>

      <div className="mt-14 flex flex-wrap justify-center gap-6">
        <Link to={`/contacto?obra=${encodeURIComponent(work.title)}`} className="btn-primary">
          Consultar disponibilidad
        </Link>
        <Link to="/catalogo" className="link-line self-center">← Volver al catálogo</Link>
      </div>

      <ShareButtons
        title={work.title}
        image={work.image_url}
        story={{
          src: work.image_url,
          title: work.title,
          year: work.year,
          technique: work.technique,
          dimensions: work.dimensions,
        }}
        text={`${work.title}${work.year ? ` (${work.year})` : ''} — Karla Alvarez`}
      />

    </article>
  )
}
