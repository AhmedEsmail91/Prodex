'use strict';
const { Role, Permission, Company, Factory } = require('../../../../database/models/index.js');
const redisClient = require('../../../../config/redis.js');

/**
 * Role registry: every business role the platform supports is declared here
 * with its DB eligibility check. Adding a future role (supplier, distributor,
 * ...) means adding one entry — nothing else in the auth stack changes.
 *
 * Eligibility ALWAYS reads current database state; JWT claims are never
 * trusted for a switch.
 */

const ROLE_REGISTRY = {
    company: {
        /** Company role: a company record must exist and not be suspended. */
        check: async (user) => {
            const company = user.company !== undefined
                ? user.company
                : await Company.findOne({ where: { user_id: user.id } });
            if (!company) return { ok: false, error: 'COMPANY_RECORD_NOT_FOUND', status: 404 };
            if (company.status === 'suspended') return { ok: false, error: 'COMPANY_BLOCKED', status: 403 };
            return { ok: true, context: { companyId: company.id } };
        },
        owned: (user) => !!user.company,
    },
    factory: {
        /**
         * Factory role requires the full approval workflow:
         * record exists -> legal documents submitted -> admin approved
         * ('verified') -> not suspended/rejected. Pending or rejected
         * factories never receive factory tokens or permissions.
         */
        check: async (user) => {
            const factory = user.factory !== undefined
                ? user.factory
                : await Factory.findOne({ where: { user_id: user.id } });
            if (!factory) return { ok: false, error: 'FACTORY_RECORD_NOT_FOUND', status: 404 };
            if (factory.status === 'suspended') return { ok: false, error: 'FACTORY_BLOCKED', status: 403 };
            if (!factory.documents_submitted_at) return { ok: false, error: 'FACTORY.DOCUMENTS_REQUIRED', status: 403 };
            if (factory.status !== 'verified') return { ok: false, error: 'FACTORY_NOT_APPROVED', status: 403 };
            return { ok: true, context: { factoryId: factory.id } };
        },
        owned: (user) => !!user.factory,
    },
    admin: {
        check: async (user) => {
            const roleName = user.role?.name_en
                || (user.role_id && (await Role.findByPk(user.role_id))?.name_en);
            if (roleName !== 'admin') return { ok: false, error: 'AUTH.ACCESS_DENIED', status: 403 };
            return { ok: true, context: {} };
        },
        owned: (user) => user.role?.name_en === 'admin',
    },
};

const isKnownRole = (role) => Object.prototype.hasOwnProperty.call(ROLE_REGISTRY, role);

/**
 * Roles the user owns (records exist / role assigned). Ownership is what goes
 * into the token's `roles` claim; eligibility is enforced on every activation.
 * Expects user loaded with company, factory and role associations.
 */
const ownedRoles = (user) =>
    Object.entries(ROLE_REGISTRY)
        .filter(([, def]) => def.owned(user))
        .map(([name]) => name);

/**
 * Validate that `user` may activate `role` right now, against the DB.
 * Returns { ok, context } or { ok: false, error, status }.
 */
const checkEligibility = async (user, role) => {
    if (!isKnownRole(role)) return { ok: false, error: 'ROLE.NOT_FOUND', status: 400 };
    return ROLE_REGISTRY[role].check(user);
};

/** Pick a default active role for users that didn't request one. */
const defaultRole = async (user) => {
    for (const name of Object.keys(ROLE_REGISTRY)) {
        const result = await ROLE_REGISTRY[name].check(user);
        if (result.ok) return { role: name, ...result };
    }
    return null;
};

/**
 * Permissions follow the ACTIVE role: they are read from the Role row whose
 * name matches the active role, cached per (user, role) and refreshed on
 * role switch — switching roles switches the permission set.
 */
const permissionsCacheKey = (userId, role) => `user:${userId}:role:${role}:permissions`;

const getPermissionsForRole = async (userId, activeRole) => {
    const cacheKey = permissionsCacheKey(userId, activeRole);
    try {
        const cached = await redisClient.get(cacheKey);
        if (cached) return JSON.parse(cached);
    } catch (err) {
        console.error('Redis unavailable, falling back to DB permissions:', err.message);
    }

    const role = await Role.findOne({
        where: { name_en: activeRole },
        include: [{ model: Permission, as: 'permissions', attributes: ['name'], through: { attributes: [] } }],
    });
    const permissions = role ? role.permissions.map((p) => p.name) : [];

    try {
        await redisClient.setEx(
            cacheKey,
            Number(process.env.PERMISSIONS_CACHE_TTL_SEC) || 3600,
            JSON.stringify(permissions)
        );
    } catch (err) { /* cache write failures are non-fatal */ }

    return permissions;
};

const invalidatePermissionsCache = async (userId) => {
    try {
        const keys = Object.keys(ROLE_REGISTRY).map((r) => permissionsCacheKey(userId, r));
        await redisClient.del(keys);
    } catch (err) { /* non-fatal */ }
};

module.exports = {
    ROLE_REGISTRY,
    isKnownRole,
    ownedRoles,
    checkEligibility,
    defaultRole,
    getPermissionsForRole,
    invalidatePermissionsCache,
};
