module.exports = {
  root: true,
  env: { browser: true, es2022: true },
  extends: ["eslint:recommended", "plugin:react/recommended", "plugin:react/jsx-runtime", "plugin:react-hooks/recommended"],
  parserOptions: { ecmaVersion: "latest", sourceType: "module", ecmaFeatures: { jsx: true } },
  settings: { react: { version: "18.3" } },
  plugins: ["react-refresh"],
  rules: { "react/prop-types": "off", "react-refresh/only-export-components": ["warn", { allowConstantExport: true }] },
  overrides: [{ files: ["src/scene/**/*.jsx"], rules: { "react/no-unknown-property": "off" } }],
  ignorePatterns: ["dist", "node_modules", ".eslintrc.cjs"],
};
