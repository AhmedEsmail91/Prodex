const authRoutes=require('./Auth/auth.routes');
const rolePermissionRoute=require('./RolePermission/role_permissions.routes');
const industryRoutes=require('./Industry/industry.routes');
const companyRoutes=require('./Company/company.routes');
const {Auth} = require("../middlewares/auth");
module.exports=(app,prefix)=>{
    app.use(`/${prefix}/auth`, authRoutes);
    app.use(`/${prefix}/role-permissions`, rolePermissionRoute);
    app.use(`/${prefix}/industry`, industryRoutes);
    app.use(`/${prefix}/company`, companyRoutes);
}