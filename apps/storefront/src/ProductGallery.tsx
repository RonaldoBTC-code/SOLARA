import { useState } from 'react'

export function ProductGallery({ name, urls }: { name: string; urls: string[] }) {
  const [selectedIndex, setSelectedIndex] = useState(0)
  const [failedUrl, setFailedUrl] = useState<string>()
  const position = urls[selectedIndex] ? selectedIndex : 0
  const url = urls[position]
  if (!url) return null

  return <figure className="store-gallery">
    <div className="store-gallery-frame">
      {failedUrl === url ? <span>Foto temporalmente no disponible</span> : <img
        key={url}
        src={url}
        alt={`${name}, foto ${position + 1} de ${urls.length}`}
        width={480}
        height={360}
        loading="lazy"
        decoding="async"
        referrerPolicy="no-referrer"
        onError={() => setFailedUrl(url)}
      />}
    </div>
    {urls.length > 1 && <figcaption>
      <div className="store-gallery-controls" role="group" aria-label={`Fotos de ${name}`}>
        {urls.map((imageUrl, index) => <button
          key={imageUrl}
          type="button"
          aria-label={`Ver foto ${index + 1} de ${name}`}
          aria-pressed={index === position}
          onClick={() => setSelectedIndex(index)}
        >{index + 1}</button>)}
      </div>
    </figcaption>}
  </figure>
}
