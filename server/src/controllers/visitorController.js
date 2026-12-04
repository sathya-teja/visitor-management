import { supabase, env } from '../config/supabase.js';
import { visitorSchema, parse } from '../validators/schemas.js';
import { detectImageType } from '../utils/image.js';
import { asyncHandler, AppError } from '../utils/errors.js';
import { newToken, hashToken } from '../utils/tokens.js';
import { audit } from '../services/auditService.js';
import { notifyAdminsOfNewVisit } from '../services/visitNotifier.js';
import { expireStaleVisits, isExpiredPending, normalizeVisitStatus } from '../services/visitExpiry.js';

// Allowed photograph formats
const ALLOWED_IMAGE_TYPES = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp'
};

const MAX_PHOTO_SIZE = 5 * 1024 * 1024; // 5 MB


// --------------------------------------------------
// 1. Register Visitor
// --------------------------------------------------

export const register = asyncHandler(async (req, res) => {

  // Validate visitor details
  // const parsed = visitorSchema.safeParse(req.body);

  // if (!parsed.success) {
  //   throw new AppError(parsed.error.issues[0].message);
  // }

  // // Validate photograph
  // if (!req.file) {
  //   throw new AppError('A live camera photograph is required');
  // }

  // const extension = ALLOWED_IMAGE_TYPES[req.file.mimetype];

  // if (!extension) {
  //   throw new AppError('Only JPEG, PNG and WebP photographs are allowed');
  // }

  // if (req.file.size > MAX_PHOTO_SIZE) {
  //   throw new AppError('Photograph must be 5 MB or smaller');
  // }

  // // Generate secure visitor tracking token
  // const token = newToken();

    const input = parse(visitorSchema, req.body);

  if (!req.file) {
    throw new AppError('A live camera photograph is required', 400, { photo: 'Please capture a live photograph.' });
  }

  // Trust the file's actual bytes, not the client-supplied Content-Type.
  const type = detectImageType(req.file.buffer);
  if (!type) {
    throw new AppError('The photograph is not a valid JPEG, PNG or WebP image', 400, { photo: 'The photograph is not a valid JPEG, PNG or WebP image.' });
  }

  const token = newToken();
  const photoPath = `visitors/${Date.now()}-${newToken()}.${type.ext}`;


  // Upload photograph to private Supabase Storage
  const { error: uploadError } = await supabase.storage
    .from(env.bucket)
    .upload(photoPath, req.file.buffer, {
      contentType: req.file.mimetype,
      upsert: false
    });

  if (uploadError) {
    throw uploadError;
  }

  // Insert visitor details into PostgreSQL
  const { data, error } = await supabase
    .from('visits')
    .insert({
      full_name: input.fullName,
mobile_number: input.mobileNumber,
organization: input.organization,
purpose: input.purpose,
host_name: input.hostName,
      photo_path: photoPath,
      status: 'PENDING',
      tracking_token_hash: hashToken(token)
    })
    .select('id, created_at, status, full_name, organization, host_name, purpose')
    .single();

  // Remove uploaded photograph if database insertion fails
  if (error) {
    const { error: cleanupError } = await supabase.storage
      .from(env.bucket)
      .remove([photoPath]);

    if (cleanupError) {
      console.error('Failed to clean up visitor photograph:', cleanupError);
    }

    throw error;
  }

  // Record registration in audit logs
  await audit({
    visitId: data.id,
    action: 'VISITOR_REGISTERED'
  });

  // Return visitor tracking information
  res.status(201).json({
    visitId: data.id,
    trackingToken: token,
    status: data.status,
    registeredAt: data.created_at
  });

  // Email active admins after responding so the visitor never waits on it.
  // Fire-and-forget: notifyAdminsOfNewVisit never throws.
  notifyAdminsOfNewVisit(data);

});


// --------------------------------------------------
// 2. Check Visitor Status
// --------------------------------------------------

export const status = asyncHandler(async (req, res) => {

  const tokenHash = hashToken(req.params.token);

  const { data, error } = await supabase
    .from('visits')
    .select(`
      id,
      full_name,
      organization,
      host_name,
      purpose,
      status,
      created_at,
      decision_at,
      checkout_at,
      rejection_reason
    `)
    .eq('tracking_token_hash', tokenHash)
    .maybeSingle();

  if (error) {
    throw error;
  }

  if (!data) {
    throw new AppError('Visit not found', 404);
  }

  if (isExpiredPending(data)) {
    await expireStaleVisits({ force: true });
  }

  res.json({
    visit: normalizeVisitStatus(data)
  });

});


// --------------------------------------------------
// 3. Optional Visitor Checkout
// --------------------------------------------------

export const checkout = asyncHandler(async (req, res) => {

  const tokenHash = hashToken(req.params.token);

  // Atomic database checkout operation
  const { data, error } = await supabase.rpc(
    'checkout_visit',
    {
      p_token_hash: tokenHash
    }
  );

  if (error) {

    const message = error.message.toLowerCase();

    if (message.includes('already')) {
      throw new AppError(
        'This visit has already been checked out',
        409
      );
    }

    if (
      message.includes('not found') ||
      message.includes('invalid token')
    ) {
      throw new AppError('Visit not found', 404);
    }

    if (
      message.includes('approved') ||
      message.includes('checkout')
    ) {
      throw new AppError(
        'Checkout is only available for an approved visit',
        409
      );
    }

    throw error;
  }

  // Record checkout in audit logs
  await audit({
    visitId: data,
    action: 'VISITOR_CHECKED_OUT'
  });

  res.json({
    message: 'Checkout recorded successfully',
    checkoutAt: new Date().toISOString()
  });

});