const {User,UserProfiles,Company,Factory,Files} = require("../../../database/models");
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
// update factory||company profile
const update_based_on_role_data=catchError(async(req,res,next)=>{
    const user_id=req.user.id;
    const user=await User.findByPk(user_id);
    
    const common_fields = {
        user_id,
        web_url: req.body.web_url,
        contact_email: req.body.contact_email,
        contact_phone: req.body.contact_phone,
        address: req.body.address,
        coordinates: req.body.coordinates,
        industry_id: req.body.industry_id,
        logo: req.files?.logo ? await uploadToS3(req.files.logo[0], "logos") : undefined
    };
    if(!user){
        return next(new AppError(req.t("USER.NOT_FOUND"),404));
    }
    if(req.files?.logo){
        const key=await uploadToS3(req.files.logo[0],"company/logos");
        const logo_file_id=await Files.create({
            key,
            name: req.files.logo[0].originalname,
            type: req.files.logo[0].mimetype});
        common_fields.logo_file_id=logo_file_id.id;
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
        if(req.files?.gallery){
            const gallery_files=req.files.gallery;
            const gallery_file_ids=[];
            for(const file of gallery_files){
                const key=await uploadToS3(file,"factory/gallery");
                const fileRecord=await Files.create({
                    key,
                    name:file.originalname,
                    type:file.mimetype
                });
                gallery_file_ids.push(fileRecord.id);
            }
            common_fields.gallery = gallery_file_ids;
        }
        if(req.files?.banner){
            const banner_file=req.files.banner[0];
            const key=await uploadToS3(banner_file,"factory/banners");
            const banner_file_id=await Files.create({
                key,
                name: banner_file.originalname,
                type: banner_file.mimetype
            });
            common_fields.banner_file_id = banner_file_id.id;
        }
        await factory.update(common_fields);
    } else {
        return next(new AppError(req.t("INVALID_ROLE"),400));
    }
    res.status(200).json({message:req.t("PROFILE_UPDATED_SUCCESSFULLY")});
});