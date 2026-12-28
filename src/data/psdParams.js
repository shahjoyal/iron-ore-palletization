// Particle size distribution (PSD). Depends on grinding and ore chemistry.
// UI only for now: these are not sent to the models.
export const PSD_FIELDS = [
  { key: 'm45', id: 'psd-45', label: '-45 µm', min: 50, max: 100, step: 0.1, unit: '%' },
  { key: 'm10', id: 'psd-10', label: '-10 µm', min: 0, max: 80, step: 0.1, unit: '%' },
  { key: 'm5', id: 'psd-5', label: '-5 µm', min: 0, max: 60, step: 0.1, unit: '%' },
]
export const initialPsdParams = () => ({ m45: '', m10: '', m5: '' })
