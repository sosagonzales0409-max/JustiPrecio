module.exports = function (api) {
  api.cache(true);
  return {
    presets: ['babel-preset-expo'],
    // Convierte cada `import x from './migracion.sql'` en un string.
    plugins: [['inline-import', { extensions: ['.sql'] }]],
  };
};
