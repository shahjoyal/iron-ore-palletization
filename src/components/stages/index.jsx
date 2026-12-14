import { GenericForm } from './GenericForm'
import { FeedForm } from './FeedForm'
import { MixForm } from './MixForm'
import { InduForm } from './InduForm'
import { CoolForm } from './CoolForm'
import { GreenBallForm } from './GreenBallForm'

const CUSTOM = { feed: FeedForm, mix: MixForm, indu: InduForm, cool: CoolForm, greenball: GreenBallForm }

export function StageForm({ stage }) {
  const Custom = CUSTOM[stage.form]
  return Custom ? <Custom /> : <GenericForm stage={stage} />
}
