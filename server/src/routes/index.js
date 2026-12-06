import { Router } from 'express'; import multer from 'multer';
import { exportVisits } from '../controllers/exportController.js';
import { signIn,me } from '../controllers/authController.js'; import { register,status,checkout } from '../controllers/visitorController.js'; import { listVisits,visitPhoto,decideVisit,stats,admins,createAdmin,toggleAdmin,logs,notifications } from '../controllers/adminController.js'; import { authenticate,allowRoles } from '../middleware/auth.js';
import { AppError } from '../utils/errors.js';

const router=Router();
const upload=multer({
  storage:multer.memoryStorage(),
  limits:{fileSize:5*1024*1024,files:1,fields:10,fieldSize:4*1024},
  fileFilter:(_req,file,cb)=>['image/jpeg','image/png','image/webp'].includes(file.mimetype)
    ? cb(null,true)
    : cb(new AppError('Only JPEG, PNG and WebP photographs are allowed',400,{photo:'Only JPEG, PNG and WebP photographs are allowed.'}))
});

// Reject malformed ids/tokens before they reach the database. Ids may be UUIDs or integers.
const ID=/^(?:[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}|\d{1,18})$/i;
const TOKEN=/^[A-Za-z0-9_-]{43}$/; // 32 random bytes, base64url
router.param('id',(_req,_res,next,v)=>ID.test(v)?next():next(new AppError('Invalid id',400)));
router.param('token',(_req,_res,next,v)=>TOKEN.test(v)?next():next(new AppError('Visit not found',404)));

router.post('/auth/login',signIn); router.get('/auth/me',authenticate,me);
router.post('/public/visits',upload.single('photo'),register); router.get('/public/visits/status/:token',status); router.post('/public/visits/checkout/:token',checkout);
router.use('/admin',authenticate); router.get('/admin/stats',stats); router.get('/admin/visits',listVisits); router.get('/admin/visits/:id/photo',allowRoles('ADMIN','SUPER_ADMIN'),visitPhoto); router.post('/admin/visits/:id/:decision',allowRoles('ADMIN','SUPER_ADMIN'),decideVisit); router.get('/admin/logs',logs);
router.get('/admin/notifications',notifications);
router.get('/admin/visits/export',allowRoles('ADMIN','SUPER_ADMIN'),exportVisits);
router.get('/admin/accounts',allowRoles('SUPER_ADMIN'),admins); router.post('/admin/accounts',allowRoles('SUPER_ADMIN'),createAdmin); router.patch('/admin/accounts/:id/status',allowRoles('SUPER_ADMIN'),toggleAdmin);
export default router;