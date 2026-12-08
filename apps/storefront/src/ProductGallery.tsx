import { useId, useState } from 'react'
import { storefrontAsset } from './lib/storefront-assets'

const originalDisaarPhoto = 'https://d39ru7awumhhs2.cloudfront.net/ecuador/products/40580/1726789944459444371_834369995550466_475166238683352967_n.jpg'

function DisaarCutout({ name }: { name: string }) {
  const maskId = useId()

  return <figure className="store-gallery store-gallery-cutout">
    <div className="store-gallery-frame">
      <svg viewBox="215 125 675 870" role="img" aria-label={`${name}, envase y caja`}>
        <defs>
          <clipPath id={maskId}>
            <path d="M243 182 308 156 539 168 543 962 298 969 243 952Z" />
            <path d="M607 194 858 191 858 222 850 250Q839 348 832 473L820 667Q817 747 816 809L815 943Q814 962 796 967L675 969Q657 967 657 948L656 812Q652 786 649 731L634 514Q627 401 617 282L607 225Z" />
          </clipPath>
        </defs>
        <image href={storefrontAsset('/products/disaar-fps-50.jpg')} width="1080" height="1056" clipPath={`url(#${maskId})`} />
      </svg>
    </div>
  </figure>
}

export function ProductGallery({ name, urls, cutout = false }: { name: string; urls: string[]; cutout?: boolean }) {
  const [selectedIndex, setSelectedIndex] = useState(0)
  const [failedUrl, setFailedUrl] = useState<string>()
  const position = urls[selectedIndex] ? selectedIndex : 0
  const url = urls[position]
  if (urls.includes(originalDisaarPhoto) || urls.includes('/products/disaar-fps-50.jpg')) return <DisaarCutout name={name} />
  if (!url) return <div className="store-gallery store-gallery-placeholder"><p>Foto todavía no disponible</p></div>

  return <figure className={cutout ? 'store-gallery store-gallery-cutout' : 'store-gallery'}>
    <div className={cutout ? 'store-gallery-frame' : 'store-gallery-frame is-original'}>
      {failedUrl === url ? <span>Foto temporalmente no disponible</span> : <img
        key={url}
        src={storefrontAsset(url)}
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
