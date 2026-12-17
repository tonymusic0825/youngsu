// JavaScript version of the ELGIS load-forecasting model (api/model.py and the
// /predict_all endpoint in api/app.py), so it can run in the browser.
// Checked against the original float32 model in Python.
//
// Inputs:  month (as sin/cos), population, EV charger count, PV kW, mean income
// Output:  24 values, the average load in MW for each hour of the day

const SIZES = [
  ['W1', 750 * 6], ['b1', 750],
  ['W2', 500 * 750], ['b2', 500],
  ['W3', 24 * 500], ['b3', 24],
]

function halfToFloat(h) {
  const s = h & 0x8000 ? -1 : 1
  const e = (h & 0x7c00) >> 10
  const f = h & 0x03ff
  if (e === 0) return s * 2 ** -14 * (f / 1024)
  if (e === 0x1f) return f ? NaN : s * Infinity
  return s * 2 ** (e - 15) * (1 + f / 1024)
}

export function parseModel(weightsBuffer, scalers) {
  const raw = new Uint16Array(weightsBuffer)
  const all = new Float32Array(raw.length)
  for (let i = 0; i < raw.length; i++) all[i] = halfToFloat(raw[i])
  const W = {}
  let o = 0
  for (const [name, n] of SIZES) {
    W[name] = all.subarray(o, o + n)
    o += n
  }
  return { W, ...scalers }
}

function dense(W, b, x, out, inn, relu) {
  const y = new Float32Array(out)
  for (let i = 0; i < out; i++) {
    let s = b[i]
    const row = i * inn
    for (let j = 0; j < inn; j++) s += W[row + j] * x[j]
    y[i] = relu && s < 0 ? 0 : s
  }
  return y
}

// Same feature order and scaling as app.py
export function forecast(model, { month, population, evChargers, solarKw, income }) {
  const raw = [
    Math.sin((2 * Math.PI * month) / 12),
    Math.cos((2 * Math.PI * month) / 12),
    population,
    evChargers,
    solarKw,
    income,
  ]
  const x = raw.map((v, i) => (v - model.xMean[i]) / model.xScale[i])
  const h1 = dense(model.W.W1, model.W.b1, x, 750, 6, true)
  const h2 = dense(model.W.W2, model.W.b2, h1, 500, 750, true)
  const y = dense(model.W.W3, model.W.b3, h2, 24, 500, false)
  return Array.from(y, (v, i) => v * model.yScale[i] + model.yMean[i])
}
