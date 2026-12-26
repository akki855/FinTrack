const router = require('express').Router();
const bcrypt = require('bcryptjs');
const User = require('../models/User');
const { protect } = require('../middleware/authMiddleware');

router.use(protect, (req,res,next)=>{
  res.set('Cache-Control','no-store');
  next();
});

const photo=require('../photo');
router.patch('/',async(req,res)=>{
  const {fullName,profileImageUrl} = req.body || {};
  if(typeof fullName !== 'string'|| !fullName.trim() || fullName.trim().length>100)
    return res.status(400).json({message:'Enter a name between 1 and 100 characters.'});
  const fields={fullName:fullName.trim()};
  if(profileImageUrl!==undefined){
    const checked=photo(profileImageUrl);
    if(checked===false)return res.status(400).json({message:'Choose a valid profile photo.'});
    fields.profileImageUrl=checked;
  }
  try{
    const user=await User.findOneAndUpdate({_id:req.user._id},{$set:fields},{new:true,runValidators:true})
      .select('_id fullName email profileImageUrl createdAt updatedAt');
    if(!user)return res.status(404).json({message:'Account unavailable.'});
    res.json({user});
  }catch{res.status(500).json({message:'Could not save profile.'});}
});

const attempts=new Map();
setInterval(()=>attempts.clear(),600000).unref();
router.post('/password',async(req,res)=>{
  const id=String(req.user._id);
  const {currentPassword,newPassword}=req.body||{};
  const fail=message=>res.status(400).json({message});
  if(typeof currentPassword!=='string'||!currentPassword)return fail('Enter the current password.');
  if(typeof newPassword!=='string'||newPassword.length<8||Buffer.byteLength(newPassword)>72)
    return fail('Use at least 8 characters and at most 72 UTF-8 bytes.');
  const count=attempts.get(id)||0;
  if(count>=5)return res.status(429).json({message:'Too many attempts. Try again in 10 minutes.'});
  attempts.set(id,count+1);
  try{
    const user=await User.findById(id);
    if(!user || !(await user.comparePassword(currentPassword)))return fail('Current password is incorrect.');
    if(await user.comparePassword(newPassword))return fail('Choose a different password.');
    const password=await bcrypt.hash(newPassword,10);
    const result=await User.updateOne({_id:user._id,password:user.password},{
      $set:{password},$inc:{sessionVersion:1},$unset:{recoveryHash:1}
    });
    if(!result.modifiedCount)return res.status(409).json({message:'Account changed. Sign in again.'});
    attempts.delete(id);
    res.json({ok:true});
  }catch{res.status(500).json({message:'Could not confirm password change. Try signing in again.'});}
});
module.exports=router;
