module.exports = {
  preset: 'react-native',
  // The device checks get a longer time limit than the unit tests.
  setupFilesAfterEnv: ['<rootDir>/test-support/deviceChecksTimeout.ts'],
  // tools/ holds the project-os template's own scripts and tests, not app code.
  testPathIgnorePatterns: ['/node_modules/', '/tools/', '<rootDir>/.claude/'],
  // .claude/worktrees holds copies of the repo on other branches; <rootDir> keeps tests running inside such a copy.
  modulePathIgnorePatterns: ['<rootDir>/.claude/'],
};
