/* Firebase settings for the shop and the admin page.
   Paste the values from Firebase console > Project settings > General > Your apps > SDK setup and configuration.
   These values are not secrets: they identify the project, and the security rules in firestore.rules
   and storage.rules decide who can change anything.
   While projectId is empty the site shows the products bundled in data.js and the admin page explains the setup. */
window.SS_FIREBASE = {
  apiKey: '',
  authDomain: '',
  projectId: '',
  storageBucket: '',
  appId: '',
  /* Local testing only: { host: '127.0.0.1', firestore: 8085, auth: 9099, storage: 9199 } with `firebase emulators:start`. */
  emulators: null
};
