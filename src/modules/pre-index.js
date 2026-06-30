const authRoutes=require('./Auth/auth.routes');
const notificationRoutes=require('./Notification/notification.routes');
const rolePermissionRoute=require('./RolePermission/role_permissions.routes');
const industryRoutes=require('./Industry/industry.routes');
const categoriesRoutes=require('./Category/category.routes');
const companyRoutes=require('./Company/company.routes');
const factoryRoutes=require('./Factory/factory.routes');
const tenderRoutes=require('./Tender/tender.routes');
const tenderOffersRoutes=require('./TenderOffers/tenderoffers.routes');
const productRoutes=require('./Products/products.routes');
const fileRouter = require('./File/file.routes.js');
const { get_device_info } = require('../../utils/commons.js');
module.exports=(app,prefix)=>{
    app.use(get_device_info);
    app.use(`/${prefix}/auth`, authRoutes);
    app.use(`/${prefix}/notifications`, notificationRoutes);
    app.use(`/${prefix}/role-permissions`, rolePermissionRoute);
    app.use(`/${prefix}/industry`, industryRoutes);
    app.use(`/${prefix}/categories`, categoriesRoutes);
    // add an middleware for file protection for only the frontend which has a special api_token, later.
    app.use(`/${prefix}/files`, fileRouter);
    app.use(`/${prefix}/company`, companyRoutes);
    app.use(`/${prefix}/factory`, factoryRoutes);
    app.use(`/${prefix}/products`, productRoutes);
    app.use(`/${prefix}/tender`, tenderRoutes); 
    app.use(`/${prefix}/tender-offers`, tenderOffersRoutes); 
}