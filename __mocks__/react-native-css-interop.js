/**
 * Mock for react-native-css-interop
 *
 * Story 1.10: Test Infrastructure Setup
 *
 * NativeWind v4 uses react-native-css-interop for styling.
 * This mock allows component tests to run without the actual CSS interop.
 * Provides jsx/jsxs functions that babel-preset-expo transforms to.
 */

const React = require('react');

// Get the actual React JSX runtime
const ReactJSX = require('react/jsx-runtime');

module.exports = {
  // Re-export React JSX functions for NativeWind's JSX import source
  jsx: ReactJSX.jsx,
  jsxs: ReactJSX.jsxs,
  Fragment: ReactJSX.Fragment,

  // CSS interop utilities
  cssInterop: (component) => component,
  remapProps: (component) => component,
  StyleSheet: {
    create: (styles) => styles,
  },
  useColorScheme: () => 'dark',
  vars: () => ({}),
  createInteropElement: (type, props, key) => ({ type, props, key }),
};
