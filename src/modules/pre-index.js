const authRoutes=require('./Auth/auth.routes');
const rolePermissionRoute=require('./RolePermission/role_permissions.routes');
const industryRoutes=require('./Industry/industry.routes');
const companyRoutes=require('./Company/company.routes');
const {Auth} = require("../middlewares/auth");
const fileRouter = require('./File/file.routes.js');
module.exports=(app,prefix)=>{
    app.use(`/${prefix}/auth`, authRoutes);
    app.use(`/${prefix}/role-permissions`, rolePermissionRoute);
    app.use(`/${prefix}/industry`, industryRoutes);
    // add an middleware for file protection for only the frontend which has a special api_token, later.
    app.use(`/${prefix}/files`, fileRouter); 
    app.use(`/${prefix}/company`, companyRoutes);
}