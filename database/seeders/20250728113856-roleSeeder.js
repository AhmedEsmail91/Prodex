'use strict';
const {Permission,Role}=require('../models/index.js');
const { v4: uuidv4 } = require('uuid');
/** @type {import('sequelize-cli').Migration} */
// factory role permissions.
// company role permissions.
module.exports = {
  async up (queryInterface, Sequelize) {
    const permissions=await Permission.findAll()
    const roleId = uuidv4();
    const companyId = uuidv4();
    const factoryId = uuidv4();

    // Insert the role
    // Check if the role already exists
    const existingRole=await Role.findOne({where:{name_en:"admin"}});

    if (!existingRole) {
      // Insert the role if it doesn't exist
      await queryInterface.bulkInsert('Roles', 
      [{
        id: roleId,
        name_en: 'admin',
        name_ar: 'المسؤول',
        createdAt: new Date(),
        updatedAt: new Date()
      },
      {
        id: companyId,
        name_en: 'company',
        name_ar: 'الشركة',
        createdAt: new Date(),
        updatedAt: new Date()
      },
      {
        id: factoryId,
        name_en: 'factory',
        name_ar: 'المصنع',
        createdAt: new Date(),
        updatedAt: new Date()
      },
    ]
      );

      // Assign all permissions to the role
      const adminRolePermissions = permissions.map(permission => ({
      id: uuidv4(),
      role_id: roleId,
      permission_id: permission.id,
      createdAt: new Date(),
      updatedAt: new Date()
      }));
      const companyRolePermissions = permissions.map(permission => ({
      id: uuidv4(),
      role_id: companyId,
      permission_id: permission.id,
      createdAt: new Date(),
      updatedAt: new Date()
      }));
      const factoryRolePermissions = permissions.map(permission => ({
      id: uuidv4(),
      role_id: factoryId,
      permission_id: permission.id,
      createdAt: new Date(),
      updatedAt: new Date()
      }));

      await queryInterface.bulkInsert('RolePermissions', [...adminRolePermissions,...companyRolePermissions,...factoryRolePermissions]);
    }
  },

  async down (queryInterface, Sequelize) {
    // Remove all role permissions
    await queryInterface.bulkDelete('RolePermissions', null, {});

    await queryInterface.bulkDelete('Roles', { name_en: 'admin' }, {});
    await queryInterface.bulkDelete('Roles', { name_en: 'company' }, {});
    await queryInterface.bulkDelete('Roles', { name_en: 'factory' }, {});
  }
};