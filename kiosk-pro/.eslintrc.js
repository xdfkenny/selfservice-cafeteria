module.exports = {
  root: true,
  extends: ['./packages/config/eslint/index.js'],
  overrides: [
    {
      files: ['**/*.tsx'],
      extends: ['./packages/config/eslint/react.js'],
      env: {
        browser: true,
        node: true,
      },
    },
  ],
  ignorePatterns: ['dist/', '.next/', 'node_modules/', 'coverage/', 'build/'],
};
