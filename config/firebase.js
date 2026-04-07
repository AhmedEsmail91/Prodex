const admin = require("firebase-admin");

const serviceAccount = require("./FB_config.json"); 
// download this from Firebase Console

admin.initializeApp({
  credential: admin.credential.cert(serviceAccount),
});

module.exports = admin; 