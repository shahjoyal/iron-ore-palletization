
const META = {
  ccs: { label: 'Cold crushing strength', unit: 'Kg/Pellet', decimals: 0 },
  tumbler: { label: 'Tumbler index', unit: '%', decimals: 2 },
  feOut: { label: 'Fe content', unit: '%', decimals: 2 },
  abrasion: { label: 'Abrasion index', unit: '%', decimals: 2 },
  cracked: { label: 'Cracked pellets', unit: '%', decimals: 2 },
  porosity: { label: 'Porosity', unit: '%', decimals: 2 },
  fines: { label: 'Fines (<5 mm)', unit: '%', decimals: 2 },
  recycle: { label: 'Recycle material', unit: '', decimals: 1 },
  greenBallMoisture: { label: 'Green ball moisture', unit: '%', decimals: 2 },
  gcs: { label: 'GCS', unit: 'Kg/Pellet', decimals: 2 },
  dropNumber: { label: 'Drop number', unit: 'drops', decimals: 1 },
}

const fmt = (v, d) => Number(v).toFixed(d)

function item(key, value, res, extra = {}) {
  const m = META[key]
  const st = res.stats[key]
  const q = res.metrics[key]
  return {
    key, label: m.label, unit: m.unit, decimals: m.decimals, value,
    typical: st ? [st.p10, st.p90] : null,
    range: st ? [st.min, st.max] : null,
    rmse: q?.rmse, r2: q?.r2, confidence: q?.confidence,
    ...extra,
  }
}

export function buildResults(res, tech) {
  const o = res.outputs
  const kpis = ['ccs', 'tumbler', 'feOut'].map((k) => {
    const it = item(k, o[k], res)
    return { ...it, target: it.typical ? `Typical ${fmt(it.typical[0], it.decimals)} – ${fmt(it.typical[1], it.decimals)}` : '' }
  })
  const gaugeKeys = ['abrasion', 'cracked', 'porosity', 'fines', 'recycle'].filter((k) => o[k] !== undefined && o[k] !== null)
  const gauges = gaugeKeys.map((k) => {
    const it = item(k, o[k], res)
    const [lo, hi] = it.range || [0, 1]
    const pad = (hi - lo) * 0.15 || 1
    return { ...it, min: Math.max(0, Math.floor((Math.min(lo, it.value) - pad) * 10) / 10), max: Math.ceil((Math.max(hi, it.value) + pad) * 10) / 10,
      from: it.typical ? it.typical[0] : lo, to: it.typical ? it.typical[1] : hi }
  })
  const mids = ['greenBallMoisture', 'gcs', 'dropNumber'].map((k) => item(k, res.mids[k].value, res, { source: res.mids[k].source }))
  return {
    tech, kpis, gauges, mids,
    warnings: res.warnings || [],
    lowConfidence: [...kpis, ...gauges].filter((x) => x.confidence === 'low').map((x) => x.label),
    drivers: res.drivers || {},
  }
}
