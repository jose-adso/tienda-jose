module.exports = {
  root: true,
  env: { node: true, es2022: true },
  parserOptions: { ecmaVersion: 'latest', sourceType: 'module' },
  extends: 'eslint:recommended',
  // Express reconoce el manejador de errores por sus 4 argumentos, aunque no se usen
  rules: { 'no-unused-vars': ['error', { args: 'none' }] },
};
