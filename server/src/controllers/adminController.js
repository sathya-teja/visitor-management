import bcrypt from 'bcryptjs'; import { supabase,env } from '../config/supabase.js'; import { adminSchema, parse } from '../validators/schemas.js'; import { asyncHandler,AppError } from '../utils/errors.js'; import { audit } from '../services/auditService.js';
import { applyVisitFilters } from '../services/visitFilters.js';
import { expireStaleVisits, isExpiredPending, normalizeVisitStatus, pendingCutoffIso } from '../services/visitExpiry.js';
const VISIT_PAGE_SIZE = 20;

export const listVisits = asyncHandler(async (req, res) => {
  await expireStaleVisits();
  const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1);
  const from = (page - 1) * VISIT_PAGE_SIZE;
  const to = from + VISIT_PAGE_SIZE - 1;

  let q = supabase
    .from('visits')
    .select(
      'id,full_name,mobile_number,organization,purpose,host_name,status,created_at,decision_at,checkout_at,decided_by',
      { count: 'exact' }
    )
    .order('created_at', { ascending: false })
    .order('id', { ascending: false });

  q = applyVisitFilters(q, req.query);
  const { data, count, error } = await q.range(from, to);
  if (error) throw error;

  const total = count || 0;
  const totalPages = Math.max(1, Math.ceil(total / VISIT_PAGE_SIZE));

  res.json({
    visits: (data || []).map(normalizeVisitStatus),
    pagination: {
      page,
      pageSize: VISIT_PAGE_SIZE,
      total,
      totalPages
    }
  });
});

export const visitPhoto = asyncHandler(async (req, res) => {
  const { data, error } = await supabase
    .from('visits')
    .select('id, photo_path')
    .eq('id', req.params.id)
    .maybeSingle();

  if (error) throw error;
  if (!data) throw new AppError('Visit not found', 404);
  if (!data.photo_path) return res.json({ photoUrl: null });

  const { data: signed, error: signError } = await supabase.storage
    .from(env.bucket)
    .createSignedUrl(data.photo_path, 300);

  if (signError) throw new AppError('Unable to load visitor photograph', 500);
  res.json({ photoUrl: signed?.signedUrl || null });
});
export const decideVisit = asyncHandler(async (req, res) => {
  // Convert frontend action into database status
  const decisionMap = {
    approve: 'APPROVED',
    reject: 'REJECTED'
  };

  const decision = decisionMap[req.params.decision?.toLowerCase()];

  if (!decision) {
    throw new AppError('Invalid decision', 400);
  }

  const { data: existing, error: lookupError } = await supabase
    .from('visits')
    .select('id, status, created_at')
    .eq('id', req.params.id)
    .maybeSingle();

  if (lookupError) {
    throw new AppError('Unable to process this request', 500);
  }

  if (existing && (existing.status === 'EXPIRED' || isExpiredPending(existing))) {
    await expireStaleVisits({ force: true });
    throw new AppError('This visitor request has expired after 30 minutes', 409);
  }

  // Execute atomic database approval/rejection
  const { data, error } = await supabase.rpc('decide_visit', {
    p_visit_id: req.params.id,
    p_admin_id: req.user.id,
    p_decision: decision
  });

  if (error) {
    const msg = error.message.toLowerCase();
    if (msg.includes('expired')) {
      throw new AppError(
        'This visitor request has expired after 30 minutes',
        409
      );
    }

    if (msg.includes('not pending')) {
      throw new AppError(
        'This visitor request has already been processed',
        409
      );
    }

    throw new AppError('Unable to process this request', 500);
  }

  if (data?.status === 'EXPIRED') {
    throw new AppError(
      'This visitor request has expired after 30 minutes',
      409
    );
  }

  // Record administrative action
  await audit({
    actorId: req.user.id,
    visitId: req.params.id,
    action: `VISIT_${decision}`
  });

  res.json({
    message: `Visitor request ${decision.toLowerCase()} successfully`,
    visit: data
  });
});
export const stats=asyncHandler(async(_req,res)=>{ await expireStaleVisits(); const today=new Date(); today.setHours(0,0,0,0); const cutoff=pendingCutoffIso(); const [todayQ,pendingQ,approvedQ,rejectedQ]=await Promise.all([supabase.from('visits').select('id',{count:'exact',head:true}).gte('created_at',today.toISOString()),supabase.from('visits').select('id',{count:'exact',head:true}).eq('status','PENDING').gt('created_at',cutoff),supabase.from('visits').select('id',{count:'exact',head:true}).eq('status','APPROVED'),supabase.from('visits').select('id',{count:'exact',head:true}).eq('status','REJECTED')]); for(const q of [todayQ,pendingQ,approvedQ,rejectedQ]) if(q.error) throw q.error; res.json({totalToday:todayQ.count||0,pending:pendingQ.count||0,approved:approvedQ.count||0,rejected:rejectedQ.count||0}); });
export const admins=asyncHandler(async(_req,res)=>{const {data,error}=await supabase.from('admin_users').select('id,name,email,role,is_active,created_at').order('created_at',{ascending:false});if(error)throw error;res.json({admins:data});});
// export const createAdmin=asyncHandler(async(req,res)=>{const p=adminSchema.safeParse(req.body);if(!p.success)throw new AppError(p.error.issues[0].message);const {name,email,password}=p.data;const {data,error}=await supabase.from('admin_users').insert({name,email:email.toLowerCase(),password_hash:await bcrypt.hash(password,12),role:'ADMIN',is_active:true}).select('id,name,email,role,is_active').single();if(error)throw new AppError(error.code==='23505'?'An account with this email already exists':'Unable to create admin');await audit({actorId:req.user.id,action:'ADMIN_CREATED',metadata:{adminId:data.id}});res.status(201).json({admin:data});});
// export const toggleAdmin=asyncHandler(async(req,res)=>{if(req.params.id===req.user.id)throw new AppError('You cannot change your own account status');const {data,error}=await supabase.from('admin_users').update({is_active:req.body.isActive===true}).eq('id',req.params.id).eq('role','ADMIN').select('id,name,email,role,is_active').single();if(error||!data)throw new AppError('Admin account not found',404);await audit({actorId:req.user.id,action:data.is_active?'ADMIN_ACTIVATED':'ADMIN_DEACTIVATED',metadata:{adminId:data.id}});res.json({admin:data});});
export const createAdmin = asyncHandler(async (req, res) => {
  const { name, email, password } = parse(adminSchema, req.body);
  if (email === process.env.SUPER_ADMIN_EMAIL.toLowerCase()) {
    throw new AppError('This email is reserved for the Super Admin', 409, { email: 'This email is reserved for the Super Admin.' });
  }
  const { data, error } = await supabase.from('admin_users')
    .insert({ name, email, password_hash: await bcrypt.hash(password, 12), role: 'ADMIN', is_active: true })
    .select('id,name,email,role,is_active').single();
  if (error) {
    if (error.code === '23505') throw new AppError('An account with this email already exists', 409, { email: 'An account with this email already exists.' });
    throw new AppError('Unable to create admin', 500);
  }
  await audit({ actorId: req.user.id, action: 'ADMIN_CREATED', metadata: { adminId: data.id } });
  res.status(201).json({ admin: data });
});

export const toggleAdmin = asyncHandler(async (req, res) => {
  if (typeof req.body?.isActive !== 'boolean') throw new AppError('isActive must be true or false', 400);
  if (req.params.id === req.user.id) throw new AppError('You cannot change your own account status');
  const { data, error } = await supabase.from('admin_users')
    .update({ is_active: req.body.isActive }).eq('id', req.params.id).eq('role', 'ADMIN')
    .select('id,name,email,role,is_active').single();
  if (error || !data) throw new AppError('Admin account not found', 404);
  await audit({ actorId: req.user.id, action: data.is_active ? 'ADMIN_ACTIVATED' : 'ADMIN_DEACTIVATED', metadata: { adminId: data.id } });
  res.json({ admin: data });
});
export const logs=asyncHandler(async(_req,res)=>{const {data,error}=await supabase.from('audit_logs').select('id,actor_id,visit_id,action,metadata,created_at,admin_users(name,email),visits(full_name)').order('created_at',{ascending:false}).limit(300);if(error)throw error;res.json({logs:data});});

export const notifications=asyncHandler(async(_req,res)=>{
  await expireStaleVisits();
  const cutoff=pendingCutoffIso();
  const [list,count]=await Promise.all([
    supabase.from('visits').select('id,full_name,organization,host_name,created_at').eq('status','PENDING').gt('created_at',cutoff).order('created_at',{ascending:false}).limit(20),
    supabase.from('visits').select('id',{count:'exact',head:true}).eq('status','PENDING').gt('created_at',cutoff)
  ]);
  if(list.error)throw list.error; if(count.error)throw count.error;
  res.json({items:list.data,pendingCount:count.count||0});
});

