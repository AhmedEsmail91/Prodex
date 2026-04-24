const userRoute = require('./user/user.routes.js');
const authRouter = require('./Auth/auth.routes.js');


module.exports=(app,prefix)=>{
    app.use(`/${prefix}/auth`, authRouter);
    app.use(`/${prefix}/user`, userRoute);
    }