import { useSimStore } from '../../store/useSimStore'
import { Section } from '../fields/Section'
import { NumberField } from '../fields/Field'

const num = (key, id, label, min, max, step, unit) => ({ type: 'number', group: 'feed', key, id, label, min, max, step, unit })

export function FeedForm() {
  return (
    <>
      <Section title="Ore chemistry">
        <NumberField field={num('chemFe', 'm-chem-fe', 'Fe', 55, 66, 0.1, '%')} />
        <NumberField field={num('chemSio2', 'm-chem-sio2', 'SiO₂', 2, 9, 0.1, '%')} />
        <NumberField field={num('chemAl2o3', 'm-chem-al2o3', 'Al₂O₃', 1, 5, 0.1, '%')} />
      </Section>

      <Section title="Mix material carbon">
        <NumberField field={num('coalPct', 'm-coal-pct', 'Mix material carbon', 0, 60, 0.1, 'Kg/T')} />
      </Section>
    </>
  )
}
