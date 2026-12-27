module.exports = {
  root: true,
  env: { browser: true, es2022: true },
  parserOptions: { ecmaVersion: 'latest', sourceType: 'module', ecmaFeatures: { jsx: true } },
  settings: { react: { version: 'detect' } },
  extends: ['eslint:recommended', 'plugin:react/recommended', 'plugin:react/jsx-runtime', 'plugin:react-hooks/recommended'],
  // Los efectos de carga dependen a propósito solo de los filtros, no de la función `load`
  rules: { 'react/prop-types': 'off', 'react-hooks/exhaustive-deps': 'off' },
};
