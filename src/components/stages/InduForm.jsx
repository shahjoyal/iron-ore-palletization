import { AnimatePresence, motion } from 'framer-motion'
import { useSimStore } from '../../store/useSimStore'
import { Section } from '../fields/Section'
import { Field, NumberField } from '../fields/Field'
import { Segmented } from '../fields/Segmented'

const n = (key, id, label, min, max, step, unit, hint) => ({ type: 'number', group: 'indu', key, id, label, min, max, step, unit, hint })

export function InduForm() {
  const mode = useSimStore((s) => s.params.indu.mode)
  const patchGroup = useSimStore((s) => s.patchGroup)
  return (
    <>
      <Section>
        <Field label="Machine type">
          <Segmented value={mode} onChange={(m) => patchGroup('indu', { mode: m })}
            options={[{ value: 'furnace', label: 'Induration furnace' }, { value: 'grate', label: 'Grate kiln' }]} />
        </Field>
      </Section>
      <AnimatePresence mode="wait" initial={false}>
        <motion.div key={mode} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.22 }}>
          {mode === 'grate' ? (
            <Section title="Travelling grate">
              <NumberField field={n('tgCcs', 'm-tgccs', 'TG CCS', 0, 80, 1, 'Kg/P')} />
              <NumberField field={n('bedLevel', 'm-bed', 'Bed level', 100, 600, 1, '')} />
              <NumberField field={n('mcTemp', 'm-mctemp', 'Multi cyclone temp', 200, 450, 1, '°C')} />
              <NumberField field={n('coolerTemp', 'm-cooler', 'Cooler temp', 50, 900, 1, '°C')} />
              <NumberField field={n('hoodPressure', 'm-hood', 'Exhaust hood pressure', -10, 35, 0.1, '')} />
            </Section>
          ) : (
            <Section title="Straight grate">
              <NumberField field={n('bedLevel', 'm-bed', 'Bed level', 100, 600, 1, '')} />
              <NumberField field={n('drmTemp', 'm-drm', 'DRM temp', 500, 1050, 1, '°C')} />
              <NumberField field={n('bttTemp', 'm-btt', 'Brought through temp', 200, 450, 1, '°C')} />
              <NumberField field={n('fluePressure', 'm-flue', 'Exhaust flue pressure', -600, 0, 1, '')} />
            </Section>
          )}
        </motion.div>
      </AnimatePresence>
    </>
  )
}
