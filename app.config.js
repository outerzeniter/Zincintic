// The normal settings are in app.json. With EXPO_PUBLIC_DEV_MODE set, this builds "Zincintic Dev"
// instead: a second app with its own save and the menu from src/dev. To remove Dev Mode, see README.md.
module.exports = ({ config }) => {
  if (!process.env.EXPO_PUBLIC_DEV_MODE) return config;
  return {
    ...config,
    name: 'Zincintic Dev',
    scheme: 'zincintic-dev',
    android: { ...config.android, package: `${config.android.package}.dev` },
  };
};
