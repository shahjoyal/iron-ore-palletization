
const DOWN = 'Cannot reach the model server. Start it with "python backend/app.py" and try again.'

async function parse(res) {
  const data = await res.json().catch(() => ({}))
  if (!res.ok) throw new Error(data.error || `Request failed (${res.status})`)
  return data
}

async function request(url, options) {
  let res
  try { res = await fetch(url, options) } catch (e) { if (e.name === 'AbortError') throw e; throw new Error(DOWN) }
  return parse(res)
}

const post = (url, body, signal) => request(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body), signal })

const infoCache = new Map()

export const api = {
  modelInfo(tech) {
    if (!infoCache.has(tech)) {
      const p = request(`/api/models/${tech}`).catch((e) => { infoCache.delete(tech); throw e })
      infoCache.set(tech, p)
    }
    return infoCache.get(tech)
  },
  predictMids: (tech, inputs, signal) => post('/api/predict/intermediate', { tech, inputs }, signal),
  predict: (tech, inputs, mids, signal) => post('/api/predict', { tech, inputs, mids }, signal),
  retrain(tech, mode, file) {
    const f = new FormData()
    f.append('tech', tech)
    f.append('mode', mode)
    if (file) f.append('file', file)
    infoCache.delete(tech)
    return request('/api/retrain', { method: 'POST', body: f })
  },
  test(tech, file) {
    const f = new FormData()
    f.append('tech', tech)
    f.append('file', file)
    return request('/api/test', { method: 'POST', body: f })
  },
}
