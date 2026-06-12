const jwt = require("jsonwebtoken");
const {
  User,
  Role,
  Permission
} = require("./../../database/models");
const {catchError} = require("./../../utils/errors/catchError");
const AppError = require("./../../utils/errors/AppError");
const redisClient = require("../../config/redis.js");

const getFullUserData = async (user_id) => {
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
  redisClient.setEx(`user:${user.id}:permissions`, process.env.REDIS_EXPIRE_AFTER_HR*3600 || 3600*72, JSON.stringify(permissions))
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
      let decoded;
      try {
        decoded = jwt.verify(token, secret);
      } catch (err) {
        if (err && err.name === 'TokenExpiredError') {
          return res.status(401).json({
            message: req.t ? req.t("AUTH.TOKEN_EXPIRED") : 'Token expired'
          });
        }
        return res.status(401).json({
          message: req.t ? req.t("AUTH.UNAUTHORIZED") : 'Unauthorized'
        });
      }
      req.auth = decoded; // attach decoded token data
      return next();
    }

    return res.status(401).json({
      status: "error",
      message: req.t("AUTH.UNAUTHORIZED")
    });
  });
  static allowedToAnd = (...permissions) => {
    return catchError(async (req, res, next) => {
      
      const currentUserPermissions = await redisClient.get(`user:${req.auth.user_id}:permissions`) || 
        await getFullUserData(req.auth.user_id)
          .then(user => user.role.permissions.map(p => p.name)); // get the permissions from the user object from redis or DB
      
      if (!permissions.every(permission => currentUserPermissions?.includes(permission))) {
        return res.status(403).json({
          status: "error",
          message: req.t("AUTH.ACCESS_DENIED")
        });
      }

      return next();
    });
  };
  // Restrict route access by roles
  static allowedTo = (...permissions) => {
    return catchError(async (req, res, next) => {
      
      const currentUserPermissions = await redisClient.get(`user:${req.auth.user_id}:permissions`) || 
        await getFullUserData(req.auth.user_id)
          .then(user => user.role.permissions.map(p => p.name)); // get the permissions from the user object from redis or DB
      
      if (!permissions.some(permission => currentUserPermissions?.includes(permission))) {
        return res.status(403).json({
          status: "error",
          message: req.t("AUTH.ACCESS_DENIED")
        });
      }

      return next();
    });
  };
  static allowedToRole = (...roles) => {
    return catchError(async (req, res, next) => {
      const user = await getFullUserData(req.auth.user_id);
      if (!roles.includes(user.role.name_en)) {
        return res.status(403).json({
          status: "error",
          message: req.t("AUTH.ACCESS_DENIED")
        });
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
      return res.status(401).json({
        status: "error",
        message: req.t("AUTH.UNAUTHORIZED")
      });
    }

    const user = await getFullUserData(userId);

    if (!user) {
      return res.status(401).json({
        status: "error",
        message: req.t("AUTH.UNAUTHORIZED")
      });
    }
    if (user.status !== 'active') {
      return res.status(403).json({
        status: "error",
        message: req.t("AUTH.ACCOUNT_SUSPENDED")
      });
    }

    req.user = user;
    return next();
  });
};