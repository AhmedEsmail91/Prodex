const express = require('express')
require('dotenv').config({ debug: false,quiet:true });
const chalk=require('chalk');
const app = express()
const { middleware,i18next } = require("./src/middlewares/i18n");
app.use(middleware.handle(i18next));

const port = process.env.NODE_ENV === "development" 
	? (process.env.DEV_PORT || 3000) 
	: (process.env.PORT || 3000);

require("./src/modules/index.js")(app);
app.listen(port, () => console.log(chalk.magentaBright(`App listening on port ${port} for now !`)))