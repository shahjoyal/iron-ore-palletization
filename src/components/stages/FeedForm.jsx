import { useSimStore } from '../../store/useSimStore'
import { Section } from '../fields/Section'
import { NumberField, SelectControl } from '../fields/Field'

const ORE_TYPES = ['Hematite', 'Magnetite']
const num = (key, id, label, min, max, step, unit) => ({ type: 'number', group: 'feed', key, id, label, min, max, step, unit })

export function FeedForm() {
  const oreType = useSimStore((s) => s.params.feed.oreType)
  const setParam = useSimStore((s) => s.setParam)
  return (
    <>
      <Section title="Ore">
        <div className="field field-pellet ore-type">
          <div className="pellet-head"><label className="field-label" htmlFor="m-ore-type">Ore type</label></div>
          <SelectControl id="m-ore-type" value={oreType} options={ORE_TYPES} placeholder={null} onChange={(v) => setParam('feed', 'oreType', v)} />
        </div>
        <NumberField field={num('chemFe', 'm-chem-fe', 'Fe', 55, 66, 0.1, '%')} />
        <NumberField field={num('chemSio2', 'm-chem-sio2', 'SiO₂', 2, 9, 0.1, '%')} />
        <NumberField field={num('chemAl2o3', 'm-chem-al2o3', 'Al₂O₃', 1, 5, 0.1, '%')} />
      </Section>

      <Section title="Mix materials">
        <NumberField field={num('coalPct', 'm-coal-pct', 'Mix material carbon', 0, 60, 0.1, 'Kg/T')} />
        <NumberField field={num('caco3', 'm-caco3', 'CaCO₃', 0, 50, 0.1, 'Kg/T')} />
        <NumberField field={num('ldSlag', 'm-ld-slag', 'LD slag', 0, 50, 0.1, 'Kg/T')} />
        <NumberField field={num('millScale', 'm-mill-scale', 'Mill scale', 0, 50, 0.1, 'Kg/T')} />
      </Section>
    </>
  )
}
