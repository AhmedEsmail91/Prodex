const express = require('express')
require('dotenv').config({ debug: false,quiet:true });
const chalk=require('chalk');
const app = express()
const {initializeSocketServer}=require('./socket-server.js');
const port = process.env.NODE_ENV === "development" 
	? (process.env.DEV_PORT || 3000) 
	: (process.env.PORT || 3000);
const {io, server} = initializeSocketServer(app);
require("./src/modules/index.js")(app);
// require('./src/socket/index.routes.js')(io);
server.listen(port, () => console.log(chalk.magentaBright(`App listening on port ${port} for now !`)))