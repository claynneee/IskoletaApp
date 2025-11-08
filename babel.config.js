module.exports = function(api) {
  api.cache(true);
  return {
    presets: ['babel-preset-expo'],
    plugins: [
      [
        'module-resolver',
        {
          root: ['./'],
          extensions: ['.ts', '.tsx', '.js', '.jsx', '.json'],
          alias: {
            '@api': './src/api',
            '@health': './src/health',
            '@features': './src/features',
            '@components': './src/components',
            '@background': './src/background',
            '@services': './src/services',
            '@storage': './src/storage',
            '@config': './src/config',
            '@screens': './src/screens',
          },
        },
      ],
      [
        'module:react-native-dotenv',
        {
          moduleName: '@env',
          path: '.env',
          safe: false,
          allowUndefined: true,
        },
      ],
    ],
  };
};
