let mode=process.env.NODE_ENV
exports.globalError=(err,req, res,next) => {
    err.statusCode = err.statusCode || 500;
    if (mode==="production") {
        if(err.statusCode>=500){
            console.error("Server Error:", err);
            return res.status(500).json({ error: "An unexpected error occurred. Please try again later." });
        }
        res.status(err.statusCode).json({ message: err.message});
    }
    else {
        if (err.message.includes(",")) {
            const err_arr=[];
            err.message.split(',').forEach(error => {
                err_arr.push({error});
            });
            err.message=err_arr;
        }
        // console.error("Error:", err);
        res.status(err.statusCode).json({ error: err.message, stack: err.stack });
    }
  }; 
