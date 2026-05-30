const {catchError} = require('../../../utils/errors/catchError');
const {Permission,Role,RolePermission,User:userModel}= require('./../../../database/models/index.js');
const ApiFeatures= require('../../../utils/QueryBuilders/Sequelize_API_Fetchers.js');
const { Op } = require('sequelize');
const AppError = require('../../../utils/errors/AppError.js');
const dataQuery = require('../../../utils/QueryBuilders/dataQuery.js');
const getAllPermissions=catchError(async(req,res,next)=>{
    const dQuery=new dataQuery()
    dQuery.attributes=['name','id' ];
    const apiFeatures = new ApiFeatures(Permission, req.query,dQuery)
        .pagination()
        .sort()
        .fields()
        .search(['name']);
    const permissions = await apiFeatures.execute();
    res.status(200).json({ success: true,message: req.t('http-messages:PERMISSION_FETCHED'), data: permissions.data, meta: permissions.meta });
})
const getPermissionsByRole = catchError(async (req, res, next) => {
    const { roleId } = req.params;
    const role = await Role.findByPk(roleId, {
        include: [{ model: Permission, as: 'permissions' ,through:{ attributes: [] }}]
    });
    if (!role) {
        return next({ status: 404, message: req.t('ROLE.NOT_FOUND') });
    }
    res.status(200).json({ success: true,message: req.t('ROLE.FETCHED_SUCCESSFULLY'), data: role });
});
// roles:
const getAllRoles = catchError(async (req, res, next) => {
    const apiFeatures = new ApiFeatures(Role, req.query)
        .pagination()
        .sort()
        .fields()
        .search(['name_en','name_ar']);
    const roles = await apiFeatures.execute();
    res.status(200).json({ success: true,message: req.t('http-messages:ROLE_FETCHED'), data: roles.data, meta: roles.meta });
});
const createRole = catchError(async (req, res, next) => {
    const { name_en, name_ar, guard_name, permissions } = req.body;

    // Check if role with the same name already exists
    const existingRole = await Role.findOne({
        where: {
            [Op.or]: [{ name_en }, { name_ar }]
        }
    });

    if (existingRole) {
        return next(new AppError(400, req.t('ROLE.ALREADY_EXISTS')));
    }

    // Create the role
    const role = await Role.create({ 
        name_en, 
        name_ar, 
        guard_name: guard_name || null 
    });

    // Assign permissions if provided
    if (permissions && Array.isArray(permissions)) {
        const permissionRecords = await Permission.findAll({
            where: { id: permissions }
        });

        if (permissionRecords.length !== permissions.length) {
            return next(new AppError(400, req.t('PERMISSION.SOME_NOT_FOUND')));
        }

        await role.setPermissions(permissionRecords);
    }

    res.status(201).json({ success: true, data: role });
});
const updateRole = catchError(async (req, res, next) => {
    const { id } = req.params;
    const { name_en, name_ar, guard_name, permissions } = req.body;
    const role = await Role.findByPk(id, {
        include: [{ model: Permission, as: 'permissions' }]
    });
    if (!role) {
        return res.status(404).json({ success: false, message: req.t('ROLE.NOT_FOUND') });
    }

    
    role.name_en = name_en || role.name_en;
    role.name_ar = name_ar || role.name_ar;
    role.guard_name = guard_name || role.guard_name;
    await role.save();

    // Update permissions if provided
    if (permissions && Array.isArray(permissions)) {
        const permissionRecords = await Permission.findAll({
            where: { id: permissions }
        });

        if (permissionRecords.length !== permissions.length) {
            return next(new AppError(400, req.t('PERMISSION.SOME_NOT_FOUND')));
        }

        await role.setPermissions(permissionRecords);
    }

    res.status(200).json({ success: true, data: role });
});
const deleteRole = catchError(async (req, res, next) => {
    const { id } = req.params;
    const role = await Role.findByPk(id);
    if (!role) {
        return next({ status: 404, message: req.t('ROLE.NOT_FOUND') });
    }
    if (role.name_en.toLowerCase() === 'admin'|| role.name_en === 'company'|| role.name_en === 'factory') {
        return next(new AppError(req.t('ROLE.CANNOT_DELETE_SPECIAL'),400));
    }
    // Check if role has associated users
    const associatedUsers = await userModel.findAll({ where: { role_id: id } });
    console.log("Associated users with role:", associatedUsers.length);
    if (associatedUsers.length > 0) {
        return next(new AppError(req.t('ROLE.HAS_ASSOCIATED_USERS'),400));
    }
    await role.destroy();
    res.status(200).json({ success: true, message: req.t('http-messages:ROLE.DELETED_SUCCESSFULLY') });
});
const forcedDeleteRole = catchError(async (req, res, next) => {
    const { id } = req.params;
    const role = await Role.findByPk(id);
    if (!role) {
        return next({ status: 404, message: req.t('ROLE.NOT_FOUND') });
    }
    if (role.name_en.toLowerCase() === 'admin'|| role.name_en === 'company'|| role.name_en === 'factory') {
        return next(new AppError(req.t('ROLE.CANNOT_DELETE_SPECIAL'),400));
    }
    // Check if role has associated users
    const associatedUsers = await userModel.findAll({ where: { role_id: id } });
    if (associatedUsers.length > 0) {
        for (const user of associatedUsers) {
            await user.update({ role_id: null, status: "inactive" });
        }
    }
    await role.destroy();
    res.status(200).json({ success: true, message: 'Role deleted successfully & users updated to be inactive.' });
});
const getRoleById = catchError(async (req, res, next) => {
    const { id } = req.params;
    const role = await Role.findByPk(id);
    if (!role) {
        return next({ status: 404, message: 'Role not found' });
    }
    res.status(200).json({ success: true, data: role });
});
const getRoleByName = catchError(async (req, res, next) => {
    const { name } = req.query;
    const roles = await Role.findAll({
        where: {
            name: {
                [Op.like]: `%${name}%`
            }
        }
    });
    res.status(200).json({ success: true, data: roles });
});
module.exports={
    getAllPermissions,
    getPermissionsByRole,
    getAllRoles,
    createRole,
    updateRole,
    deleteRole,
    getRoleById,
    getRoleByName,
    forcedDeleteRole
}