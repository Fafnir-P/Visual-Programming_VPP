// Graph fixtures for tests/flow.test.js, in the serializeGraph() shape. Read-only for other work packages.
//   chain, fork, join, unlinked5, order-line style graphs, and big(cards, links) for the speed cases.
const node = (id, title, role, inputs, outputs, settings) => ({
  id, title, role, settings: settings || {}, inputs: inputs || [], outputs: outputs || [],
});
const start = (id) => node(id, 'App Start', 'start', [], [{ id: 'event', class: 'control' }]);
const end = (id) => node(id, 'App End', 'end', [{ id: 'finish', class: 'control', optional: true }], []);
const num = (id, out) => node(id, 'Enter Number', 'view', [], [{ id: out || 'value', class: 'number' }]);
const calc = (id) => node(id, 'Multiply', 'data',
  [{ id: 'a', class: 'number' }, { id: 'b', class: 'number' }], [{ id: 'result', class: 'number' }]);
const link = (a, ap, b, bp) => ({ from: { node: a, port: ap }, to: { node: b, port: bp } });

// Start -> Enter Number -> Multiply(a=value, b=value) -> End
const chain = {
  nodes: [start('s'), num('n1'), calc('m1'), end('e')],
  edges: [link('s', 'event', 'n1', '_start'), link('n1', 'value', 'm1', 'a'), link('n1', 'value', 'm1', 'b'), link('m1', '_done', 'e', 'finish')],
  order: ['s', 'n1', 'm1', 'e'],
};

// One number feeds two calculators
const fork = {
  nodes: [start('s'), num('n1'), calc('m1'), calc('m2'), end('e')],
  edges: [link('s', 'event', 'n1', '_start'), link('n1', 'value', 'm1', 'a'), link('n1', 'value', 'm1', 'b'),
    link('n1', 'value', 'm2', 'a'), link('n1', 'value', 'm2', 'b'), link('m2', '_done', 'e', 'finish')],
  order: ['s', 'n1', 'm1', 'm2', 'e'],
};

// Two numbers feed one calculator
const join = {
  nodes: [start('s'), num('n1'), num('n2'), calc('m1'), end('e')],
  edges: [link('s', 'event', 'n1', '_start'), link('n1', 'value', 'm1', 'a'), link('n2', 'value', 'm1', 'b'), link('m1', '_done', 'e', 'finish')],
  order: ['s', 'n1', 'n2', 'm1', 'e'],
};

// Five cards, no links at all, plus App Start and App End
const unlinked5 = {
  nodes: [start('s'), num('n1'), num('n2'), num('n3'), num('n4'), num('n5'), end('e')],
  edges: [],
  order: ['s', 'n1', 'n2', 'n3', 'n4', 'n5', 'e'],
};

// The link runs against the run order: m1 is listed before n1 which feeds it
const against = {
  nodes: [start('s'), calc('m1'), num('n1'), end('e')],
  edges: [link('s', 'event', 'n1', '_start'), link('n1', 'value', 'm1', 'a'), link('m1', '_done', 'e', 'finish')],
  order: ['s', 'm1', 'n1', 'e'],
};

// `cards` boxes in all (Start and End included) and about `links` links.
function big(cards, links) {
  const nodes = [start('s')];
  const edges = [];
  const mid = cards - 2;
  for (let i = 1; i <= mid; i++) nodes.push(calc('c' + i));
  nodes.push(end('e'));
  edges.push(link('s', 'event', 'c1', '_start'));
  for (let i = 1; i < mid && edges.length < links - 1; i++) edges.push(link('c' + i, 'result', 'c' + (i + 1), 'a'));
  for (let i = 1; i + 2 <= mid && edges.length < links - 1; i++) edges.push(link('c' + i, 'result', 'c' + (i + 2), 'b'));
  edges.push(link('c' + mid, '_done', 'e', 'finish'));
  return { nodes, edges, order: nodes.map((n) => n.id) };
}

const texts = {
  'App Start': { easy: 'Start the app' },
  'Enter Number': { easy: 'Ask for a number' },
  Multiply: { easy: 'Multiply two numbers' },
  'App End': { easy: 'Finish the app' },
};

module.exports = { chain, fork, join, unlinked5, against, big, texts };
