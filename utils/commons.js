// utils/getDeviceIdentifier.js

const AppError = require("./errors/AppError.js");
const { catchError } = require("./errors/catchError.js");

function getDeviceIdentifier(req) {
  const userAgent = req.headers['user-agent'] || 'unknown';
  const platform = req.headers['x-platform'] || 'web'; // web, android, ios
  const ip_address = req.headers['x-forwarded-for'] || req.connection.remoteAddress || 'unknown';
  // From mobile apps: send deviceId in a custom header
  const deviceIdFromHeader = req.headers['x-device-id'];
  // formula for making device id: platform + user agent + ip address, then hash them to get a fixed length string to be stored in the database as device_id, but for simplicity we will just use the deviceIdFromHeader if it exists, otherwise we will use the formula.
  
  let deviceId = deviceIdFromHeader || null;

  if (!deviceId) {
    // Web fallback: use user-agent + IP hash (not reliable but better than nothing)
    const ip = req.headers['x-forwarded-for'] || req.connection.remoteAddress;
    deviceId = Buffer.from(userAgent + ip).toString('base64');
  }

  return {
    device_id: deviceId,
    platform,
    user_agent: userAgent,
    ip_address
  };
};
exports.get_device_info = catchError(async (req, res, next) => {
    const { device_id, platform,user_agent,ip_address }= getDeviceIdentifier(req);
    
    if (!device_id || !platform) {
      return next(new AppError("Device information is required for authentication", 400));
    }

    // Attach to request for further use
    req.device = { device_id, platform, user_agent,ip_address};

    next();
});
// const hash_token = (token) => {
//   const crypto = require('crypto');
//   // Use SHA-256 hash function to hash the token
//   // return crypto.createHash('sha256').update(token).digest('hex');
// // }
//     // Simple hash function for demonstration (use a proper hashing algorithm in production)
//     return Buffer.from(token).toString('base64');
// };