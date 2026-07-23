'use strict';
const {Role}=require('../../database/models');
const { v4: uuidv4 } = require('uuid');
const bcrypt=require('bcrypt');
/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up (queryInterface, Sequelize) {
    const adminRole=await Role.findOne({where:{name_en:"admin"}});
    const adminId = uuidv4();
    await queryInterface.bulkInsert('Users',[{
      id: adminId,
      f_name: 'Admin',
      l_name: 'User',
      phone: '01096466813',
      email: 'admin@gmail.com',
      password: bcrypt.hashSync('Qw123456789@#$',10),
      role_id: adminRole.id,
      email_verified_at: new Date(),
      phone_verified_at: new Date(),
      createdAt: new Date(),
      updatedAt: new Date()
    }]);
    // local sign-in requires a provider row
    await queryInterface.bulkInsert('UserAuthProviders',[{
      id: uuidv4(),
      user_id: adminId,
      provider: 'local',
      provider_uid: adminId,
      email_verified: true,
      phone_verified: true,
      createdAt: new Date(),
      updatedAt: new Date()
    }]);
  },

  async down (queryInterface, Sequelize) {
    // Remove the user
    await queryInterface.bulkDelete('Users', { email: 'admin@gmail.com' });
  }
};