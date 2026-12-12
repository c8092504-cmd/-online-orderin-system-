import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import multer from 'multer';
import path from 'path';
import crypto from 'crypto';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { Category, Product, Offer, Order, Settings, Admin } from '../models/index.js';
import { requireAdmin } from '../middleware/auth.js';
import { deleteImageAsset, getManagedImageAsset, isImageKitConfigured, uploadImageAsset } from '../services/imageKitStorage.js';
const router=Router();
const roundMoney=(value)=>Math.round((Number(value)+Number.EPSILON)*100)/100;
const uploadDir=path.resolve(process.env.UPLOAD_DIR || path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../../uploads'));
fs.mkdirSync(uploadDir,{recursive:true});
const upload=multer({storage:multer.memoryStorage(),limits:{fileSize:5*1024*1024},fileFilter:(req,file,cb)=>cb(null,['image/jpeg','image/png','image/webp'].includes(file.mimetype))});
let io; export const attachIO=value=>{io=value}; const emit=(event,data)=>io?.(event,data);
const safeAdmin=a=>({id:a._id,name:a.name,username:a.username,email:a.email,avatar:a.avatar,avatarFileId:a.avatarFileId});
const escapeRegExp=value=>String(value).replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
const asyncHandler=handler=>(req,res,next)=>Promise.resolve(handler(req,res,next)).catch(next);
for(const method of ['get','post','patch','delete']){
 const register=router[method].bind(router);
 router[method]=(route,...handlers)=>register(route,...handlers.map(handler=>Array.isArray(handler)?handler.map(item=>item.constructor?.name==='AsyncFunction'?asyncHandler(item):item):handler?.constructor?.name==='AsyncFunction'?asyncHandler(handler):handler));
}
const loginLimiter=rateLimit({windowMs:15*60*1000,limit:10,standardHeaders:true,legacyHeaders:false,message:{message:'Too many sign-in attempts. Wait a little and try again.'}});
const imageTypes={jpeg:{extension:'.jpg',matches:buffer=>buffer.length>=3&&buffer[0]===0xff&&buffer[1]===0xd8&&buffer[2]===0xff},png:{extension:'.png',matches:buffer=>buffer.length>=8&&buffer.subarray(0,8).equals(Buffer.from([0x89,0x50,0x4e,0x47,0x0d,0x0a,0x1a,0x0a]))},webp:{extension:'.webp',matches:buffer=>buffer.length>=12&&buffer.toString('ascii',0,4)==='RIFF'&&buffer.toString('ascii',8,12)==='WEBP'}};
const editableFields={products:['name','description','category','image','imageFileId','prices','available','active','stockQuantity','sweetness','ice','addons','featured'],categories:['name','slug','description','image','imageFileId','visible','sortOrder'],offers:['name','description','image','imageFileId','type','value','startsAt','endsAt','products','categories','active']};
const settingsFields=['businessName','tagline','phonePrimary','phoneSecondary','whatsappNumber','address','openingHours','logo','logoFileId','heroImage','heroImageFileId','storefrontImage','storefrontImageFileId','deliveryEnabled','pickupEnabled','deliveryFee','motoEnabled','dhaweeyeEnabled','pickupInstructions','adminLogo','adminLogoFileId','favicon','faviconFileId'];
const pickFields=(resource,body={})=>Object.fromEntries(editableFields[resource].filter(key=>Object.hasOwn(body,key)).map(key=>[key,body[key]]));
const validateResource=(resource,payload,existing={})=>{
 const merged={...existing.toObject?.(),...payload};
 if(resource==='products'){
  if(!String(merged.name||'').trim())return 'Product name is required.';
  if(!mongoose.isValidObjectId(merged.category))return 'Choose a valid product category.';
  if(merged.stockQuantity!==null&&merged.stockQuantity!==undefined&&(!Number.isInteger(Number(merged.stockQuantity))||Number(merged.stockQuantity)<0))return 'Stock quantity must be a whole number of zero or more.';
  if(merged.prices&&Object.values(merged.prices).some(v=>v!==undefined&&(!Number.isFinite(Number(v))||Number(v)<0)))return 'Prices must be zero or greater.';
  if(merged.available&&!Object.values(merged.prices||{}).some(v=>Number(v)>0))return 'Set at least one positive price before making a product available.';
 }
 if(resource==='categories'&&!String(merged.name||'').trim())return 'Category name is required.';
 if(resource==='offers'){
  if(!String(merged.name||'').trim()||!Number.isFinite(Number(merged.value))||Number(merged.value)<=0)return 'Offer name and a discount greater than zero are required.';
  if(!['percentage','fixed'].includes(merged.type))return 'Choose a valid offer type.';
  if(merged.type==='percentage'&&Number(merged.value)>100)return 'Percentage discount cannot exceed 100%.';
  for(const date of [merged.startsAt,merged.endsAt])if(date&&Number.isNaN(new Date(date).getTime()))return 'Enter a valid offer date.';
  if(merged.startsAt&&merged.endsAt&&new Date(merged.endsAt)<new Date(merged.startsAt))return 'Offer end date must be after its start date.';
 }
 return null;
};
router.get('/health',(req,res)=>{const database=mongoose.connection.readyState===1?'connected':mongoose.connection.readyState===2?'connecting':'disconnected';const seeded=!!global.mongoSeeded;const ready=database==='connected'&&seeded;res.status(ready?200:503).json({ok:ready,service:'SIP TEA API',database,seeded});});
router.post('/auth/login',loginLimiter,async(req,res)=>{const username=String(req.body?.username||'').trim(),password=String(req.body?.password||'');if(!username||!password)return res.status(400).json({message:'Enter your admin username and password.'});const admin=await Admin.findOne({username});if(!admin||!await bcrypt.compare(password,admin.passwordHash))return res.status(401).json({message:'Invalid username or password.'});const token=jwt.sign({id:admin._id,username:admin.username},process.env.JWT_SECRET,{expiresIn:process.env.JWT_EXPIRES_IN||'7d'});res.json({token,admin:safeAdmin(admin)});});
router.get('/auth/me',requireAdmin,async(req,res)=>{const a=await Admin.findById(req.admin.id);if(!a)return res.status(401).json({message:'Admin not found'});res.json({admin:safeAdmin(a)});});
router.patch('/auth/profile',requireAdmin,async(req,res)=>{const body=req.body||{},allowed={};if(body.name!==undefined)allowed.name=String(body.name).trim().slice(0,100);if(body.email!==undefined)allowed.email=String(body.email).trim().slice(0,200);if(body.avatar!==undefined)allowed.avatar=String(body.avatar).slice(0,1000);if(body.avatarFileId!==undefined)allowed.avatarFileId=String(body.avatarFileId).slice(0,200);const a=await Admin.findByIdAndUpdate(req.admin.id,{$set:allowed},{returnDocument:'after',runValidators:true});if(!a)return res.status(404).json({message:'Admin not found.'});emit('admin:updated',safeAdmin(a));res.json({admin:safeAdmin(a)});});
router.patch('/auth/password',requireAdmin,async(req,res)=>{const {currentPassword,newPassword}=req.body||{},a=await Admin.findById(req.admin.id);if(!a)return res.status(404).json({message:'Admin not found.'});if(!await bcrypt.compare(currentPassword||'',a.passwordHash))return res.status(400).json({message:'Current password is incorrect.'});if(!newPassword||newPassword.length<12)return res.status(400).json({message:'New password must contain at least 12 characters.'});a.passwordHash=await bcrypt.hash(newPassword,12);await a.save();res.json({message:'Password updated successfully.'});});
router.get('/public/settings',async(req,res)=>{let s=await Settings.findOne({key:'main'});if(!s)s=await Settings.create({key:'main',whatsappNumber:process.env.WHATSAPP_NUMBER});res.json(s);});
router.get('/public/categories',async(req,res)=>res.json(await Category.find({visible:true}).sort({sortOrder:1,name:1})));
// Keep active products visible even when sold out so customers can see
// availability accurately. Checkout still rejects unavailable/zero-stock items.
router.get('/public/products',async(req,res)=>{const filter={active:true};if(req.query.category)filter.category=req.query.category;const rows=await Product.find(filter).populate('category','name slug');res.json(rows);});
router.get('/public/offers',async(req,res)=>{const now=new Date();res.json(await Offer.find({active:true,$and:[{$or:[{startsAt:null},{startsAt:{$lte:now}}]},{$or:[{endsAt:null},{endsAt:{$gte:now}}]}]}).populate({path:'products',select:'name description image prices available active stockQuantity category',populate:{path:'category',select:'name slug'}}).populate('categories','name slug'));});
router.post('/orders',async(req,res)=>{
 const {customer,type,deliveryMethod,deliveryAddress,instructions,items}=req.body||{};
 const idempotencyKey=String(req.get('Idempotency-Key')||'').trim();
 if(idempotencyKey&&!/^[a-zA-Z0-9_-]{16,120}$/.test(idempotencyKey))return res.status(400).json({message:'This order request is invalid. Please refresh checkout and try again.'});
 if(idempotencyKey){const existing=await Order.findOne({idempotencyKey});if(existing){const savedSettings=await Settings.findOne({key:'main'});return res.status(200).json({order:existing,replayed:true,whatsappNumber:savedSettings?.whatsappNumber||process.env.WHATSAPP_NUMBER||'',businessName:savedSettings?.businessName||'SIP TEA'});}}
 const customerName=String(customer?.name||'').trim(),customerPhone=String(customer?.phone||'').trim();
 if(!customerName||customerName.length>120||!customerPhone||customerPhone.length>40||!['delivery','pickup'].includes(type)||!Array.isArray(items)||!items.length||items.length>30)
  return res.status(400).json({message:'Please complete your contact details and order.'});
 const settings=await Settings.findOne({key:'main'});
 if(type==='delivery'&&(!['Moto','Dhaweeye'].includes(deliveryMethod)||settings?.deliveryEnabled===false||!String(deliveryAddress||'').trim()))
  return res.status(400).json({message:'Choose an available delivery service and enter your delivery address.'});
 if(type==='delivery'&&deliveryMethod==='Moto'&&settings?.motoEnabled===false)return res.status(400).json({message:'Moto delivery is currently unavailable.'});
 if(type==='delivery'&&deliveryMethod==='Dhaweeye'&&settings?.dhaweeyeEnabled===false)return res.status(400).json({message:'Dhaweeye delivery is currently unavailable.'});
 if(type==='pickup'&&settings?.pickupEnabled===false)return res.status(400).json({message:'Pickup is currently unavailable.'});
 let subtotal=0;const snapshots=[];const stockNeeds=new Map();
 for(const line of items){
  if(!line||!mongoose.isObjectIdOrHexString(String(line.product||''))||!Array.isArray(line.addons||[])||(line.addons||[]).length>10)return res.status(400).json({message:'One of the selected items is invalid. Please refresh your cart.'});
  const p=await Product.findOne({_id:line.product,active:true,available:true});
  if(!p)return res.status(400).json({message:'A selected drink is no longer available. Please refresh your menu.'});
  const size=String(line.size||'medium').toLowerCase();if(!['small','medium','large'].includes(size))return res.status(400).json({message:'Choose a valid drink size.'});const base=p.prices[size];
  if(typeof base!=='number'||!Number.isFinite(base)||base<=0)return res.status(400).json({message:`${p.name} has no approved price for ${size}.`});
  const quantity=Number(line.quantity);
  if(!Number.isInteger(quantity)||quantity<1||quantity>20)return res.status(400).json({message:'Each drink quantity must be between 1 and 20.'});
  if(p.stockQuantity!==null&&p.stockQuantity!==undefined){stockNeeds.set(String(p._id),(stockNeeds.get(String(p._id))||0)+quantity);}
  const sweetness=String(line.sweetness||'50%'),ice=String(line.ice||'50%');
  if(p.sweetness?.length&&!p.sweetness.includes(sweetness))return res.status(400).json({message:`${p.name} does not offer ${sweetness} sweetness.`});
  if(p.ice?.length&&!p.ice.includes(ice))return res.status(400).json({message:`${p.name} does not offer ${ice} ice.`});
  const addOns=[];let extras=0;const selectedAddons=new Set();
  for(const selected of (line.addons||[])){
   if(selectedAddons.has(String(selected)))return res.status(400).json({message:`An add-on for ${p.name} was selected more than once.`});selectedAddons.add(String(selected));
   const found=p.addons.find(a=>a._id.toString()===String(selected));
   if(!found)return res.status(400).json({message:`An add-on for ${p.name} is no longer available. Please refresh your cart.`});
   addOns.push({name:found.name,price:found.price});extras+=found.price;
  }
  const unitPrice=roundMoney(base+extras),lineTotal=roundMoney(unitPrice*quantity);subtotal+=lineTotal;
  snapshots.push({product:p._id,category:p.category,name:p.name,image:p.image,imageFileId:p.imageFileId,size,sweetness,ice,addons:addOns,quantity,unitPrice,lineTotal});
 }
 subtotal=roundMoney(subtotal);
 const now=new Date();const eligible=await Offer.find({active:true,$and:[{$or:[{startsAt:null},{startsAt:{$lte:now}}]},{$or:[{endsAt:null},{endsAt:{$gte:now}}]}]});
 let discount=0,appliedOffer=null;
 for(const offer of eligible){const eligibleItems=snapshots.filter(x=>(!offer.products.length||offer.products.some(id=>String(id)===String(x.product)))&&(!offer.categories.length||offer.categories.some(id=>String(id)===String(x.category))));const basis=roundMoney(eligibleItems.reduce((n,x)=>n+x.lineTotal,0));if(!basis)continue;const value=roundMoney(offer.type==='percentage'?basis*Number(offer.value)/100:Number(offer.value));if(value>discount){discount=Math.min(basis,value);appliedOffer=offer._id;}}
 const reserved=[];
 try{
  for(const [productId,quantity] of stockNeeds){const p=await Product.findOneAndUpdate({_id:productId,active:true,available:true,stockQuantity:{$gte:quantity}},{$inc:{stockQuantity:-quantity}},{returnDocument:'after'});if(!p)throw new Error('A drink does not have enough stock for this order. Please update your cart.');reserved.push({productId,quantity});}
  const deliveryFee=type==='delivery'?roundMoney(Math.max(0,Number(settings?.deliveryFee)||0)):0;
  const order=await Order.create({orderNumber:`SIP-${Date.now().toString().slice(-8)}-${crypto.randomBytes(2).toString('hex').toUpperCase()}`,idempotencyKey:idempotencyKey||undefined,customer:{name:customerName,phone:customerPhone},type,deliveryMethod:type==='delivery'?deliveryMethod:undefined,deliveryAddress:type==='delivery'?String(deliveryAddress).trim().slice(0,500):undefined,instructions:String(instructions||'').slice(0,500),items:snapshots,subtotal,discount,deliveryFee,offer:appliedOffer,total:roundMoney(Math.max(0,subtotal-discount+deliveryFee))});
  emit('order:created',order);emit('product:changed',{orderStockUpdate:true});res.status(201).json({order,whatsappNumber:settings?.whatsappNumber||process.env.WHATSAPP_NUMBER||'',businessName:settings?.businessName||'SIP TEA'});
 }catch(error){for(const item of reserved)await Product.updateOne({_id:item.productId},{$inc:{stockQuantity:item.quantity}});if(error?.code===11000&&idempotencyKey){const existing=await Order.findOne({idempotencyKey});if(existing)return res.status(200).json({order:existing,replayed:true,whatsappNumber:settings?.whatsappNumber||process.env.WHATSAPP_NUMBER||'',businessName:settings?.businessName||'SIP TEA'});}return res.status(400).json({message:error.message||'Could not save your order.'});}
});
router.get('/admin/overview',requireAdmin,async(req,res)=>{const start=new Date();start.setHours(0,0,0,0);const [todayOrders,totalProducts,totalCustomers,offers,recent]=await Promise.all([Order.countDocuments({createdAt:{$gte:start}}),Product.countDocuments({active:true}),Order.distinct('customer.phone').then(x=>x.length),Offer.countDocuments({active:true}),Order.find({createdAt:{$gte:start}}).populate('items.product','name image').sort({createdAt:-1}).limit(8)]);const [todayRevenue,totalRevenue]=await Promise.all([Order.aggregate([{$match:{createdAt:{$gte:start}}},{$group:{_id:null,total:{$sum:'$total'}}}]),Order.aggregate([{$group:{_id:null,total:{$sum:'$total'}}}])]);res.json({todayOrders,totalProducts,totalCustomers,activeOffers:offers,todayRevenue:todayRevenue[0]?.total||0,totalRevenue:totalRevenue[0]?.total||0,recent});});
router.get('/admin/orders',requireAdmin,async(req,res)=>{const filter={};if(req.query.q){const query=escapeRegExp(String(req.query.q).slice(0,100));filter.$or=[{orderNumber:new RegExp(query,'i')},{'customer.name':new RegExp(query,'i')},{'customer.phone':new RegExp(query,'i')}]};res.json(await Order.find(filter).populate('items.product','name image').sort({createdAt:-1}).limit(250));});
const crud=(Model,resource,event)=>{
 router.get(`/admin/${resource}`,requireAdmin,async(req,res)=>res.json(await Model.find().sort({createdAt:-1})));
 router.post(`/admin/${resource}`,requireAdmin,async(req,res)=>{
  const payload=pickFields(resource,req.body||{});
  if(resource==='offers'){payload.startsAt=payload.startsAt||null;payload.endsAt=payload.endsAt||null;}
  const error=validateResource(resource,payload);
  if(error)return res.status(400).json({message:error});
  const doc=await Model.create(payload);emit(`${event}:changed`,doc);res.status(201).json(doc);
 });
 router.patch(`/admin/${resource}/:id`,requireAdmin,async(req,res)=>{
  const existing=await Model.findById(req.params.id);
  if(!existing)return res.status(404).json({message:'Record not found.'});
  const payload=pickFields(resource,req.body||{});
  if(resource==='offers'){if(payload.startsAt==='')payload.startsAt=null;if(payload.endsAt==='')payload.endsAt=null;}
  const error=validateResource(resource,payload,existing);
  if(error)return res.status(400).json({message:error});
  if(resource==='categories'&&payload.name)payload.slug=String(payload.name).trim().toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
  const doc=await Model.findByIdAndUpdate(req.params.id,{$set:payload},{returnDocument:'after',runValidators:true});
  emit(`${event}:changed`,doc);res.json(doc);
 });
 router.delete(`/admin/${resource}/:id`,requireAdmin,async(req,res)=>{
  if(resource==='categories'&&await Product.exists({category:req.params.id}))return res.status(409).json({message:'This category still contains products. Move or delete those products first.'});
  const doc=await Model.findByIdAndDelete(req.params.id);if(!doc)return res.status(404).json({message:'Record not found.'});
  emit(`${event}:changed`,{id:req.params.id,deleted:true});res.json({message:'Deleted.'});
 });
};
crud(Product,'products','product');crud(Category,'categories','category');crud(Offer,'offers','offer');
router.patch('/admin/settings',requireAdmin,async(req,res)=>{const body=req.body||{},payload=Object.fromEntries(settingsFields.filter(key=>Object.hasOwn(body,key)).map(key=>[key,body[key]]));if(payload.deliveryFee!==undefined){const fee=Number(payload.deliveryFee);if(!Number.isFinite(fee)||fee<0)return res.status(400).json({message:'Delivery fee must be zero or greater.'});payload.deliveryFee=fee;}for(const key of ['businessName','tagline','phonePrimary','phoneSecondary','whatsappNumber','address','openingHours','pickupInstructions'])if(payload[key]!==undefined)payload[key]=String(payload[key]).trim().slice(0,500);const s=await Settings.findOneAndUpdate({key:'main'},{$set:payload},{returnDocument:'after',upsert:true,runValidators:true});emit('settings:changed',s);res.json(s);});
router.post('/admin/upload',requireAdmin,upload.single('image'),async(req,res)=>{if(!req.file)return res.status(400).json({message:'Choose a valid image (JPG, PNG or WEBP), max 5MB.'});const type=Object.values(imageTypes).find(candidate=>candidate.matches(req.file.buffer));if(!type)return res.status(400).json({message:'The uploaded file contents are not a supported JPG, PNG or WEBP image.'});const filename=Date.now()+'-'+crypto.randomBytes(8).toString('hex')+type.extension;if(isImageKitConfigured()){const uploaded=await uploadImageAsset({buffer:req.file.buffer,fileName:filename});return res.status(201).json(uploaded);}if(process.env.NODE_ENV==='production')return res.status(503).json({message:'Image uploads are not configured. Add IMAGEKIT_PUBLIC_KEY, IMAGEKIT_PRIVATE_KEY and IMAGEKIT_URL_ENDPOINT to the backend environment.'});await fs.promises.writeFile(path.join(uploadDir,filename),req.file.buffer,{flag:'wx'});res.status(201).json({url:`/uploads/${filename}`});});
router.delete('/admin/upload',requireAdmin,async(req,res)=>{if(!isImageKitConfigured())return res.status(503).json({message:'ImageKit storage is not configured.'});const fileId=String(req.body?.fileId||'').trim();const {file}=await getManagedImageAsset(fileId);const url=String(file.url||'');const [product,category,offer,admin,settings,order]=await Promise.all([Product.exists({$or:[{imageFileId:fileId},{image:url}]}),Category.exists({$or:[{imageFileId:fileId},{image:url}]}),Offer.exists({$or:[{imageFileId:fileId},{image:url}]}),Admin.exists({$or:[{avatarFileId:fileId},{avatar:url}]}),Settings.exists({$or:[{logoFileId:fileId},{logo:url},{heroImageFileId:fileId},{heroImage:url},{storefrontImageFileId:fileId},{storefrontImage:url},{adminLogoFileId:fileId},{adminLogo:url},{faviconFileId:fileId},{favicon:url}]}),Order.exists({items:{$elemMatch:{$or:[{imageFileId:fileId},{image:url}]}}})]);if(product||category||offer||admin||settings||order)return res.status(409).json({message:'This image is still referenced by SIP TEA data or order history. Remove its references before deleting it.'});await deleteImageAsset(fileId);res.json({message:'Image deleted from ImageKit.'});});
export default router;

