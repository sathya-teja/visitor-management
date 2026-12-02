import { Router } from 'express'; import multer from 'multer';
import { signIn,me } from '../controllers/authController.js'; import { register,status,checkout } from '../controllers/visitorController.js'; import { listVisits,decideVisit,stats,admins,createAdmin,toggleAdmin,logs,notifications } from '../controllers/adminController.js'; import { authenticate,allowRoles } from '../middleware/auth.js';
const router=Router(); const upload=multer({storage:multer.memoryStorage(),limits:{fileSize:5*1024*1024},fileFilter:(_req,file,cb)=>cb(null,['image/jpeg','image/png','image/webp'].includes(file.mimetype))});
router.post('/auth/login',signIn); router.get('/auth/me',authenticate,me);
router.post('/public/visits',upload.single('photo'),register); router.get('/public/visits/status/:token',status); router.post('/public/visits/checkout/:token',checkout);
router.use('/admin',authenticate); router.get('/admin/stats',stats); router.get('/admin/visits',listVisits); router.post('/admin/visits/:id/:decision',allowRoles('ADMIN','SUPER_ADMIN'),decideVisit); router.get('/admin/logs',logs);
router.get('/admin/notifications',notifications);
router.get('/admin/accounts',allowRoles('SUPER_ADMIN'),admins); router.post('/admin/accounts',allowRoles('SUPER_ADMIN'),createAdmin); router.patch('/admin/accounts/:id/status',allowRoles('SUPER_ADMIN'),toggleAdmin);
export default router;
