const {User,UserProfiles,Company,Factory} = require("../../../database/models");
const AppError = require("../../../utils/errors/AppError");
const { catchError } = require("../../../utils/errors/catchError.js");
const { uploadToS3 } = require("../../services/multer/s3Uploader.js");
const updateProfile=catchError(async(req,res,next)=>{
    const user_id=req.user.id;
    const {f_name,l_name,country}=req.body;
    const user=await User.findByPk(user_id);
    if(!user){
        return next(new AppError("User not found",404));
    }
    const profile=await UserProfiles.findOne({where:{user_id}});
    if(!profile){
        return next(new AppError(req.t("PROFILE.NOT_FOUND"),404));
    }
    if(req.files){
        const profile_pic=req.files.image[0];
        const key=await uploadToS3(profile_pic,"users/profile_pics");
        const fileRecord=await File.create({
            key,
            name:profile_pic.originalname,
            path:profile_pic.path
        });
    }
})
    