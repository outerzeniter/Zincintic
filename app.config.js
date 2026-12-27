// The normal settings are in app.json, with the version. Raise it by 0.1 for every build that is handed out.
// With EXPO_PUBLIC_DEV_MODE set, this builds "Zincintic Dev"
// instead: a second app with its own save and the menu from src/dev. To remove Dev Mode, see README.md.
module.exports = ({ config: base }) => {
  // Android only updates an app to a higher number, such as 101 for version 1.1.
  const [major, minor] = base.version.split('.').map(Number);
  const config = { ...base, android: { ...base.android, versionCode: major * 100 + minor } };
  if (!process.env.EXPO_PUBLIC_DEV_MODE) return config;
  return {
    ...config,
    name: 'Zincintic Dev',
    scheme: 'zincintic-dev',
    android: { ...config.android, package: `${config.android.package}.dev` },
  };
};
