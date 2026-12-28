/**
 * Runs before every test file (`jest.config.js`). The device checks mount the whole screen and draw, some twice, so on a
 * busy computer one can pass Jest's 5 s limit without anything being wrong (TASK-0157: the Mac's load was 45). They get
 * 30 s; the unit tests keep the default. A limit given to a test itself still counts.
 */
if (/[\\/]__tests__[\\/]device-checks[\\/]/.test(expect.getState().testPath ?? '')) {
  jest.setTimeout(30000);
}
