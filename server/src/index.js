import express from 'express'; import cors from 'cors'; import helmet from 'helmet'; import morgan from 'morgan'; import rateLimit from 'express-rate-limit';
import { env } from './config/env.js'; import routes from './routes/index.js'; import {notFound,errorHandler} from './middleware/error.js';
import { expireStaleVisits } from './services/visitExpiry.js';
const app=express(); app.use(helmet()); 
const allowedOrigins = [
  env.clientOrigin,
  'http://localhost:4173',
  'http://192.168.1.17:5173'
];

app.use(cors({
  origin: allowedOrigins,
  credentials: true
}));
 app.use(express.json({limit:'1mb'})); app.use(morgan('dev'));
app.use('/api',rateLimit({windowMs:15*60*1000,limit:300,standardHeaders:true,legacyHeaders:false})); app.use('/api/public',rateLimit({windowMs:15*60*1000,limit:30,standardHeaders:true,legacyHeaders:false}));
app.get('/api/health',(_req,res)=>res.json({status:'ok'})); app.use('/api',routes); app.use(notFound); app.use(errorHandler);
app.use('/api',rateLimit({windowMs:15*60*1000,limit:300,standardHeaders:true,legacyHeaders:false,skip:req=>req.path==='/admin/notifications'}));
app.listen(env.port,()=>{
  console.log(`Visitor API running on http://localhost:${env.port}`);
  expireStaleVisits({ force: true });
  setInterval(() => expireStaleVisits({ force: true }), 60 * 1000).unref?.();
});
