'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up (queryInterface, Sequelize) {
    // // inserting role_based_users:
    // const roles=["company","factory"];
    // // get the ids of the roles ordered by name:
    // const roles_id=await queryInterface.sequelize.query(
    //   `SELECT id from roles where name in (:roles)`,
    //   {
    //     replacements: { roles },
    //     type: queryInterface.sequelize.QueryTypes.SELECT
    //   }
    // );
    // let index=0;
    // user_data=roles_id.map(async (role)=>{
    //   return {
    //     f_name: `${role.name}_user`,
    //     l_name: ``,
    //     email: `${role.name}_user@example.com`,
    //     password: "password",
    //     phone: `0100000000${index++}`,
    //     role_id: role.id,
    //     created_at: new Date(),
    //     updated_at: new Date()
    //   }
    // });
    // user_auth_provider=user_data.map(async (user)=>{
    //   return {
    //     user_id: user.id,
    //     provider: "local",
    //     provider_id: user.id,
    //     email_verified: true,
    //     phone_verified: true,
    //     created_at: new Date(),
    //     updated_at: new Date()
    //   }
    // });
    // user_profiles_data=user_data.map(async (user)=>{
    //   return {
    //     user_id: user.id,
    //     country:"egypt",
    //     created_at: new Date(),
    //     updated_at: new Date()
    //   }
    // });
    // await queryInterface.bulkInsert('Users', await Promise.all(user_data));
    // await queryInterface.bulkInsert('UserAuthProviders', await Promise.all(user_auth_provider));
    // await queryInterface.bulkInsert('UserProfiles', await Promise.all(user_profiles_data));
    // // create company and factory for the created users:
    // const users=await queryInterface.sequelize.query(
    //   `SELECT id, role_id from users where email in (:emails)`,
    //   {
    //     replacements: { emails: user_data.map(user=>user.email) },
    //     type: queryInterface.sequelize.QueryTypes.SELECT
    //   }
    // );
    // const company_role_id=roles_id.find(role=>role.name==="company").id;
    // const factory_role_id=roles_id.find(role=>role.name==="factory").id;
    // let industry_index=1;
    // const company_data=users.filter(user=>user.role_id===company_role_id).map(user=>{
    //   return {
    //     user_id: user.id,
    //     name_en: `Company ${user.id}`,
    //     industry_id:`c1000001-0000-0000-0000-00000000000${industry_index++}`,
    //     created_at: new Date(),
    //     updated_at: new Date()
    //   }
    // });
    // const factory_data=users.filter(user=>user.role_id===factory_role_id).map(user=>{
    //   return {
    //     user_id: user.id,
    //     name_en: `Factory ${user.f_name}`,
    //     industry_id:`c1000001-0000-0000-0000-00000000000${industry_index++}`,
    //     created_at: new Date(),
    //     updated_at: new Date()
    //   }
    // });
    // await queryInterface.bulkInsert('Companies', company_data);
    // await queryInterface.bulkInsert('Factories', factory_data);
  },

  async down (queryInterface, Sequelize) {
      await queryInterface.bulkDelete('UserAuthProviders', null, {});
      await queryInterface.bulkDelete('UserProfiles', null, {});
      await queryInterface.bulkDelete('Users', null, {});
      await queryInterface.bulkDelete('Companies', null, {});
      await queryInterface.bulkDelete('Factories', null, {});
  }
};
