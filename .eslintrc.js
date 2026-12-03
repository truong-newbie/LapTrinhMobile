module.exports = {
  root: true,
  extends: '@react-native',
  env: {
    jest: true,
  },
  rules: {
    'react-native/no-inline-styles': 'warn',
    'react/react-in-jsx-scope': 'off',
  },
};
