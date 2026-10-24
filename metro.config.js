const { getDefaultConfig } = require("expo/metro-config");

/** @type {import('expo/metro-config').MetroConfig} */
const config = getDefaultConfig(__dirname);

// Las migraciones de Drizzle son archivos .sql que van dentro de la app.
config.resolver.sourceExts.push("sql");

module.exports = config;
