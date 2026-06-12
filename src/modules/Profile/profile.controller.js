const {User,UserProfiles,Company,Factory,Files} = require("../../../database/models");
const AppError = require("../../../utils/errors/AppError");
const { catchError } = require("../../../utils/errors/catchError.js");

const updateProfile=catchError(async(req,res,next)=>{
    const user_id=req.user.id;
    const {f_name,l_name,country,picture_image_id}=req.body;
    const user=await User.findByPk(user_id);
    if(!user){
        return next(new AppError("User not found",404));
    }
    const profile=await UserProfiles.findOne({where:{user_id}});
    if(!profile){
        return next(new AppError(req.t("PROFILE.NOT_FOUND"),404));
    }
    if(picture_image_id){
        profile.picture_image_id = picture_image_id;
    }
    await profile.save();
})
// update factory||company profile
const update_based_on_role_data=catchError(async(req,res,next)=>{
    const user_id=req.user.id;
    const user=await User.findByPk(user_id);
    const { l_name, f_name, country, logo_file_id } = req.body;
    const common_fields = {
        user_id,
        web_url: req.body.web_url,
        contact_email: req.body.contact_email,
        contact_phone: req.body.contact_phone,
        address: req.body.address,
        coordinates: req.body.coordinates,
        industry_id: req.body.industry_id,
        logo: logo_file_id||null
    };
    if(!user){
        return next(new AppError(req.t("USER.NOT_FOUND"),404));
    }
    const role_name=await user.getRole().then(role=>role.name_en);
    if(role_name==="company"){ // company
        const company=await Company.findOne({where:{user_id}});
        if(!company){
            return next(new AppError(req.t("COMPANY.NOT_FOUND"),404));
        }
        await company.update(common_fields);
    } else if(role_name==="factory"){ // factory
        const factory=await Factory.findOne({where:{user_id}});
        if(!factory){
            return next(new AppError(req.t("FACTORY.NOT_FOUND"),404));
        }
        common_fields.name_en=req.body.name_en;
        common_fields.name_ar=req.body.name_ar;
        common_fields.info_en=req.body.info_en;
        common_fields.info_ar=req.body.info_ar;
        common_fields.logo_file_id=req.body.logo_file_id;
        common_fields.gallery_file_ids=req.body.gallery_file_ids;
        common_fields.banner_file_id=req.body.banner_file_id;
        await factory.update(common_fields);
    } else {
        return next(new AppError(req.t("INVALID_ROLE"),400));
    }
    res.status(200).json({message:req.t("PROFILE_UPDATED_SUCCESSFULLY")});
});