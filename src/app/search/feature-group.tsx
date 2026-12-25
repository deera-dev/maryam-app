import { Link } from '@tanstack/react-router'
import { useState } from 'react'
import { DescribedText } from '@/shared/described-text'
import { formatNumber } from '@/shared/format'
import { messages } from '@/shared/messages'
import type { Feature } from './features'
import { ResultGroup, ResultIcon, resultRowClasses } from './result-group'

const texts = messages.search
const firstFeatures = 4

function FeatureLink({ feature }: { feature: Feature }) {
  const { to, params, overlay, icon, name, about } = feature
  return (
    <Link
      {...{ to, params }}
      {...(overlay ? { state: { overlay } } : {})}
      aria-description={about}
      className={resultRowClasses}
    >
      <ResultIcon name={icon} />
      <DescribedText name={name} about={about} />
    </Link>
  )
}

type FeatureGroupProps = { title: string; features: Feature[]; isShort?: boolean }

export function FeatureGroup({ title, features, isShort = false }: FeatureGroupProps) {
  const [isWhole, setIsWhole] = useState(false)
  const shown = isShort && !isWhole ? features.slice(0, firstFeatures) : features
  if (features.length === 0) return null

  return (
    <ResultGroup title={title}>
      {shown.map((feature) => (
        <li key={feature.id}>
          <FeatureLink feature={feature} />
        </li>
      ))}
      {isShort && features.length > firstFeatures ? (
        <li>
          <button
            type="button"
            aria-expanded={isWhole}
            onClick={() => setIsWhole(!isWhole)}
            className={`${resultRowClasses} w-full text-primary`}
          >
            {isWhole
              ? texts.fewer
              : texts.all.replace('{total}', formatNumber(features.length))}
          </button>
        </li>
      ) : null}
    </ResultGroup>
  )
}
