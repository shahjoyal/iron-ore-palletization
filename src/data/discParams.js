// Balling disc parameters. UI only for now: these are not sent to the models.
export const DISC_FIELDS = [
  { key: 'angle', id: 'dp-angle', label: 'Disc inclination angle', min: 30, max: 60, step: 1, unit: '°' },
  { key: 'speed', id: 'dp-speed', label: 'Disc speed', min: 0, max: 20, step: 0.1, unit: 'rpm' },
]
export const initialDiscParams = () => ({ angle: '45', speed: '' })
