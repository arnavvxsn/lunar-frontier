import StoryEva from './StoryEva'
import { expeditions } from './ExpeditionCatalog'
import type { ExpeditionNumber } from './ExpeditionCatalog'
import type { EvaQuality, Landing } from './evaSite'

export default function ExpeditionEva({ mission, landing, quality, checkpoint, onCheckpoint, onReboarded, onBack }: {
  mission: ExpeditionNumber
  landing: Landing
  quality: EvaQuality
  checkpoint: number
  onCheckpoint: (checkpoint: number) => void
  onReboarded: () => void
  onBack: () => void
}) {
  return <StoryEva landing={landing} quality={quality} expedition={expeditions[mission]} expeditionCheckpoint={checkpoint}
    resumeSurface={checkpoint > 0} onExpeditionCheckpoint={onCheckpoint} onReboarded={onReboarded} onBack={onBack}/>
}
