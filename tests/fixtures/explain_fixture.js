// Fixture for WP3 tests: five ExplainView objects (shape of Visuallizer.md section 3.4a).
// Replace by the real getExplain() once WP1 texts land. Read-only for other work packages.
const EXPLAIN_FIXTURE = {
  'App Start': {
    title: 'App Start', easy: 'Start here', short: 'Begins the program when it is opened.',
    category: 'Application', group: 'Flow', purpose: 'Marks where the program starts and fires the start event.',
    phase: 'local runtime',
    inputs: [],
    outputs: [{ name: 'event', cls: 'event', label: 'Event', colour: 'orange', required: false, several: true }],
    settings: [], errors: [], effects: ['Nothing is saved or sent'], idempotent: true
  },
  'Enter Number': {
    title: 'Enter Number', easy: 'Ask for a number', short: 'Lets the user type a number.',
    category: 'Input', group: 'Numbers', purpose: 'Reads a numeric value from the command line or the card default.',
    phase: 'local runtime',
    inputs: [{ name: 'trigger', cls: 'event', label: 'Event', colour: 'orange', required: false, several: false }],
    outputs: [{ name: 'value', cls: 'number', label: 'Number', colour: 'blue', required: false, several: true }],
    settings: [{ name: 'name', default: 'qty', required: true }, { name: 'default', default: '1', required: false }],
    errors: ['value is not a number'], effects: ['Nothing is saved or sent'], idempotent: true
  },
  'Multiply': {
    title: 'Multiply', easy: 'Multiply two numbers', short: 'Gives the product of two numbers.',
    category: 'Math', group: 'Arithmetic', purpose: 'Returns a * b for two numeric inputs.',
    phase: 'local runtime',
    inputs: [
      { name: 'a', cls: 'number', label: 'Number', colour: 'blue', required: true, several: false },
      { name: 'b', cls: 'number', label: 'Number', colour: 'blue', required: true, several: false }
    ],
    outputs: [{ name: 'result', cls: 'number', label: 'Number', colour: 'blue', required: false, several: true }],
    settings: [], errors: ['a is not a number', 'b is not a number'], effects: ['Nothing is saved or sent'], idempotent: true
  },
  'Format Currency Value': {
    title: 'Format Currency Value', easy: 'Show as money', short: 'Turns a number into a price like $1,234.50.',
    category: 'Backend Processing', group: 'Formatting',
    purpose: 'Displays a number as currency with symbol, decimal places, and thousands separator.',
    phase: 'local runtime',
    inputs: [{ name: 'value', cls: 'number', label: 'Number', colour: 'blue', required: true, several: false }],
    outputs: [{ name: 'text', cls: 'text', label: 'Text', colour: 'green', required: false, several: true }],
    settings: [{ name: 'symbol', default: '$', required: false }],
    errors: ['value is not a number'], effects: ['Nothing is saved or sent'], idempotent: true
  },
  'App End': {
    title: 'App End', easy: 'Finish here', short: 'Ends the program.',
    category: 'Application', group: 'Flow', purpose: 'Marks where the program finishes.',
    phase: 'local runtime',
    inputs: [{ name: 'done', cls: 'event', label: 'Event', colour: 'orange', required: false, several: true }],
    outputs: [], settings: [], errors: [], effects: ['Writes saved records'], idempotent: false
  }
};
function getExplainFixture(title) { return EXPLAIN_FIXTURE[title] || null; }

if (typeof module !== 'undefined' && module.exports) module.exports = { EXPLAIN_FIXTURE, getExplainFixture };
