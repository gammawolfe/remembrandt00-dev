module.exports = function (api) {
  api.cache(true);

  // Use standard React JSX runtime for tests
  const isTest = process.env.NODE_ENV === 'test';

  return {
    presets: isTest
      ? [['babel-preset-expo', { jsxRuntime: 'automatic' }]]
      : [
          ['babel-preset-expo', { jsxImportSource: 'nativewind' }],
          'nativewind/babel',
        ],
  };
};
