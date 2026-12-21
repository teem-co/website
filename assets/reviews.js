// Keep the same review order across responsive layouts during a visit.
const grids = [...document.querySelectorAll('[data-framer-name="Reviews"] section > div')].filter(grid => grid.querySelector(':scope > article'))
const order = Array.from(grids[0]?.children || [], (_, index) => index)
for (let i = order.length - 1; i > 0; i--) {
  const j = Math.floor(Math.random() * (i + 1))
  const item = order[i]
  order[i] = order[j]
  order[j] = item
}
for (const grid of grids) {
  const reviews = Array.from(grid.children)
  grid.append(...order.map(index => reviews[index]))
}
