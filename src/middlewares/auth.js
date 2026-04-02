const jwt = require("jsonwebtoken");
const {
  User,
  Role,
  Permission
} = require("./../../database/models");
const {catchError} = require("./../../utils/errors/catchError");
const AppError = require("./../../utils/errors/AppError");
const redisClient = require("../../config/redis.js");

exports.getFullUserData = async (user_id) => {
  const user = await User.findByPk(user_id, {
    include: [{
      model: Role,
      as: 'role',
      attributes: ['id', 'name_en', 'name_ar'],
      include: [{
        model: Permission,
        as: 'permissions',
        attributes: ['name'],
        through: {
          attributes: []
        } 
      }]
    }]
  });
  const permissions =user.role.permissions.map(p => p.name)
  redisClient.set(`user:${user.id}`, JSON.stringify(permissions))
  return user;
};

exports.Auth = class Auth {
  // Only verify token and attach decoded data to req.auth
  static Authenticate = catchError(async (req, res, next) => {
    const authHeader = req.headers['authorization'];
    let token = null;

    if (authHeader?.startsWith("Bearer ")) {
      token = authHeader.split(" ")[1] || req.headers?.token;
    }

    if (token && typeof token === "string" && token.trim() && token !== "null" && token !== "undefined") {
      const env_secret = process.env.JWT_SECRET_KEY;
      const secret = Buffer.from(env_secret, 'base64');
      const decoded = jwt.verify(token, secret);
      req.auth = decoded; // attach decoded token data
      return next();
    }

    return next(new AppError("Unauthorized", 401));
  });
  static allowedToAnd = (...permissions) => {
    return catchError(async (req, res, next) => {
      
      const currentUserPermissions = await redisClient.get(`user:${req.auth.user_id}`) || 
        await getFullUserData(req.auth.user_id)
          .then(user => user.role.permissions.map(p => p.name)); // get the permissions from the user object from redis or DB
      
      if (!permissions.every(permission => currentUserPermissions?.includes(permission))) {
        return next(new AppError("You are not allowed to access this route", 403));
      }

      return next();
    });
  };
  // Restrict route access by roles
  static allowedTo = (...permissions) => {
    return catchError(async (req, res, next) => {
      
      const currentUserPermissions = await redisClient.get(`user:${req.auth.user_id}`) || 
        await getFullUserData(req.auth.user_id)
          .then(user => user.role.permissions.map(p => p.name)); // get the permissions from the user object from redis or DB
      
      if (!permissions.some(permission => currentUserPermissions?.includes(permission))) {
        return next(new AppError("You are not allowed to access this route", 403));
      }

      return next();
    });
  };
  // Fetch user from DB based on req.auth.userId
  static authUser = catchError(async (req, res, next) => {
    const {
      userId
    } = req.auth || {};

    if (!userId) {
      return next(new AppError("Unauthorized", 401));
    }

    const user = await getFullUserData(userId);

    if (!user) {
      return next(new AppError("User not found or inactive", 401));
    }
    if (user.status !== 'active') {
      return next(new AppError("User is not active please contact support", 403));
    }

    req.user = user;
    return next();
  });
};