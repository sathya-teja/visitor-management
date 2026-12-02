import dotenv from 'dotenv';
dotenv.config();
const required = ['SUPABASE_URL','SUPABASE_SERVICE_ROLE_KEY','JWT_SECRET','SUPER_ADMIN_EMAIL','SUPER_ADMIN_PASSWORD'];
for (const key of required) if (!process.env[key]) throw new Error(`Missing environment variable: ${key}`);
if (process.env.JWT_SECRET.length < 32) throw new Error('JWT_SECRET must be at least 32 characters');
export const env = { port: Number(process.env.PORT || 5000), nodeEnv: process.env.NODE_ENV || 'development', clientOrigin: process.env.CLIENT_ORIGIN || 'http://localhost:5173', bucket: process.env.SUPABASE_BUCKET || 'visitor-photos', jwtExpiresIn: process.env.JWT_EXPIRES_IN || '8h' };
