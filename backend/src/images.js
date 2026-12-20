import { v2 as cloudinary } from 'cloudinary';
import { mkdir, writeFile } from 'node:fs/promises';
import { randomUUID } from 'node:crypto';
import path from 'node:path';

export const uploadDir = path.resolve('uploads');
const extensions = { 'image/jpeg':'.jpg', 'image/png':'.png', 'image/webp':'.webp' };

export async function prepareImageStorage() {
  const mode = process.env.IMAGE_STORAGE || 'local';
  if (mode === 'local') {
    await mkdir(uploadDir,{recursive:true});
    return;
  }
  if (mode !== 'cloudinary') throw new Error('IMAGE_STORAGE must be local or cloudinary.');
  if (!process.env.CLOUDINARY_CLOUD_NAME || !process.env.CLOUDINARY_API_KEY || !process.env.CLOUDINARY_API_SECRET) {
    throw new Error('Cloudinary image storage is not configured.');
  }
}

function uploadToCloud(file) {
  cloudinary.config({
    cloud_name:process.env.CLOUDINARY_CLOUD_NAME,
    api_key:process.env.CLOUDINARY_API_KEY,
    api_secret:process.env.CLOUDINARY_API_SECRET
  });
  return new Promise((resolve,reject)=>{
    const stream=cloudinary.uploader.upload_stream({resource_type:'image',folder:'econexus'},(error,result)=>{
      if (error || !result?.secure_url) reject(Object.assign(new Error('Image storage is unavailable. Please try again.'),{status:502}));
      else resolve(result.secure_url);
    });
    stream.end(file.buffer);
  });
}

export async function storeImage(file, cloudUpload=uploadToCloud) {
  if (!file) return null;
  if (process.env.IMAGE_STORAGE === 'cloudinary') return cloudUpload(file);
  const extension=extensions[file.mimetype];
  if (!extension) throw Object.assign(new Error('Choose a JPEG, PNG or WebP image.'),{status:400});
  const name=randomUUID()+extension;
  await mkdir(uploadDir,{recursive:true});
  await writeFile(path.join(uploadDir,name),file.buffer);
  return '/uploads/'+name;
}

export async function storeImages(files=[]) {
  const paths=[];
  for (const file of files) paths.push(await storeImage(file));
  return paths;
}
