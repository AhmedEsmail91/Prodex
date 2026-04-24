const { catchError } = require("../../utils/errors/catchError.js");

exports.verifyUser=catchError(async(req,res,next)=>{
    const token=req.header('Authorization') || req.header('authorization');
    if(!token){
        return res.status(401).json({message:req.t('AUTH.UNAUTHORIZED')})
    }
    const data=jwt.verify(token,Buffer.from(process.env.JWT_SECRET_KEY, 'base64'))
    
    if(!data) return res.status(401).json({message:req.t('AUTH.UNAUTHORIZED')})

    if (data.phone_verified===false || data.email_verified===false) return res.status(403).json({message:req.t('AUTH.ACCESS_DENIED')})
    next()
})