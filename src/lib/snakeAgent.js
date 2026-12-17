// JavaScript port of snake-game-AI's src/env.py and DuelingQNetwork, so the
// trained agent can play live in the browser. Logic mirrors the Python code
// line for line; it was checked against recorded Python games.

// Clockwise directions, same order as Direction in env.py: RIGHT, DOWN, LEFT, UP
export const CLOCKWISE = [
  [1, 0],
  [0, 1],
  [-1, 0],
  [0, -1],
]
const DIR = { RIGHT: 0, DOWN: 1, LEFT: 2, UP: 3 }

export class SnakeEnv {
  constructor(w = 20, h = 20, random = Math.random) {
    this.w = w
    this.h = h
    this.random = random
    this.reset()
  }

  reset() {
    this.direction = DIR.RIGHT
    const head = [Math.floor(this.w / 2), Math.floor(this.h / 2)]
    this.snake = [head, [head[0] - 1, head[1]], [head[0] - 2, head[1]]]
    this.score = 0
    this.frame = 0
    this.spawnFood()
    return this.obs()
  }

  spawnFood() {
    for (;;) {
      const x = Math.floor(this.random() * this.w)
      const y = Math.floor(this.random() * this.h)
      if (!this.snake.some(([sx, sy]) => sx === x && sy === y)) {
        this.food = [x, y]
        return
      }
    }
  }

  isCollision([x, y]) {
    if (x < 0 || x >= this.w || y < 0 || y >= this.h) return true
    for (let i = 1; i < this.snake.length; i++) {
      if (this.snake[i][0] === x && this.snake[i][1] === y) return true
    }
    return false
  }

  // action: 0 straight, 1 turn right, 2 turn left
  step(action) {
    this.frame += 1
    if (action === 1) this.direction = (this.direction + 1) % 4
    else if (action === 2) this.direction = (this.direction + 3) % 4

    const [dx, dy] = CLOCKWISE[this.direction]
    const [hx, hy] = this.snake[0]
    const head = [hx + dx, hy + dy]

    if (this.isCollision(head) || this.frame > 100 * this.snake.length) {
      return { obs: this.obs(), reward: -10, done: true }
    }

    this.snake.unshift(head)
    let reward
    if (head[0] === this.food[0] && head[1] === this.food[1]) {
      this.score += 1
      reward = 10
      this.spawnFood()
    } else {
      this.snake.pop()
      const oldDist = Math.abs(hx - this.food[0]) + Math.abs(hy - this.food[1])
      const newDist = Math.abs(head[0] - this.food[0]) + Math.abs(head[1] - this.food[1])
      reward = newDist < oldDist ? 1 : -1
    }
    return { obs: this.obs(), reward, done: false }
  }

  // The 16 inputs the agent sees, in the same order as env.py's get_obs()
  obs() {
    const [hx, hy] = this.snake[0]
    const d = this.direction
    const s = CLOCKWISE[d]
    const r = CLOCKWISE[(d + 1) % 4]
    const l = CLOCKWISE[(d + 3) % 4]
    const at = (v, k) => [hx + k * v[0], hy + k * v[1]]
    const b = (x) => (x ? 1 : 0)
    const [fx, fy] = this.food
    return [
      b(this.isCollision(at(s, 1))),
      b(this.isCollision(at(r, 1))),
      b(this.isCollision(at(l, 1))),
      b(this.isCollision(at(s, 2))),
      b(this.isCollision(at(r, 2))),
      b(this.isCollision(at(l, 2))),
      b(d === DIR.LEFT),
      b(d === DIR.RIGHT),
      b(d === DIR.UP),
      b(d === DIR.DOWN),
      b(fx < hx),
      b(fx > hx),
      b(fy < hy),
      b(fy > hy),
      (fx - hx) / this.w,
      (fy - hy) / this.h,
    ]
  }
}

// ---- The network ---------------------------------------------------------

// Weights are stored as float16 (half the size; picks the same move as the
// original float32 weights 99.998% of the time).
function halfToFloat(h) {
  const s = (h & 0x8000) >> 15
  const e = (h & 0x7c00) >> 10
  const f = h & 0x03ff
  if (e === 0) return (s ? -1 : 1) * 2 ** -14 * (f / 1024)
  if (e === 0x1f) return f ? NaN : (s ? -1 : 1) * Infinity
  return (s ? -1 : 1) * 2 ** (e - 15) * (1 + f / 1024)
}

const H = 256 // hidden size
const LAYERS = [
  ['fW', H * 16], ['fb', H],
  ['vW1', H * H], ['vb1', H], ['vW2', H], ['vb2', 1],
  ['aW1', H * H], ['ab1', H], ['aW2', 3 * H], ['ab2', 3],
]

export function parseWeights(buffer) {
  const raw = new Uint16Array(buffer)
  const all = new Float32Array(raw.length)
  for (let i = 0; i < raw.length; i++) all[i] = halfToFloat(raw[i])
  const W = {}
  let o = 0
  for (const [name, n] of LAYERS) {
    W[name] = all.subarray(o, o + n)
    o += n
  }
  return W
}

// y = relu(W·x + b) for a row-major W of shape [out, in]
function dense(W, b, x, out, inn, relu) {
  const y = new Float32Array(out)
  for (let i = 0; i < out; i++) {
    let sum = b[i]
    const row = i * inn
    for (let j = 0; j < inn; j++) sum += W[row + j] * x[j]
    y[i] = relu && sum < 0 ? 0 : sum
  }
  return y
}

// Q-values for [straight, right, left]: Q = V + (A − mean(A))
export function qValues(W, obs) {
  const f = dense(W.fW, W.fb, obs, H, 16, true)
  const v = dense(W.vW2, W.vb2, dense(W.vW1, W.vb1, f, H, H, true), 1, H, false)[0]
  const a = dense(W.aW2, W.ab2, dense(W.aW1, W.ab1, f, H, H, true), 3, H, false)
  const mean = (a[0] + a[1] + a[2]) / 3
  return [v + a[0] - mean, v + a[1] - mean, v + a[2] - mean]
}

export const argmax = (q) => q.indexOf(Math.max(...q))
