import { v2 as cloudinary } from 'cloudinary'
import dotenv from 'dotenv'
dotenv.config({quiet:true})


cloudinary.config({ 
  cloud_name: process.env.cloud_name, 
  api_key: process.env.api_key, 
  api_secret: process.env.api_secret
});

export const UploadImage = async (path) =>{
    try{
        const result = await cloudinary.uploader.upload(path);
        return result.url

    }catch(err){
        console.log(err.message)

    }
}