/**
 * app.config.js: adds to app.json what depends on where the app is built.
 *
 * Why:     google-services.json (Firebase's app settings) is kept out of git, so the cloud build cannot see it. On EAS the
 *          file is provided as a file variable named GOOGLE_SERVICES_JSON, and its path is used here. On your PC that
 *          variable does not exist, so the local file ./google-services.json is used.
 */
module.exports = ({ config }) => ({
  ...config,
  android: {
    ...config.android,
    googleServicesFile: process.env.GOOGLE_SERVICES_JSON ?? config.android.googleServicesFile,
  },
});
