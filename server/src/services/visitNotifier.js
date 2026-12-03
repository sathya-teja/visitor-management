import { supabase } from '../config/supabase.js';
import { env } from '../config/env.js';
import { sendEmails, emailEnabled } from './emailService.js';
import { newVisitParams } from './emailTemplate.js';

// Notify every active admin.
// Email failures must never affect visitor registration.
export async function notifyAdminsOfNewVisit(visit) {
  try {
    if (!emailEnabled()) {
      console.info(
        'VisitorDesk notification skipped: EmailJS is not configured.'
      );

      return {
        accepted: 0,
        failed: 0,
        skipped: 0,
        disabled: true
      };
    }

    const { data: admins, error } = await supabase
      .from('admin_users')
      .select('email')
      .eq('is_active', true);

    if (error) {
      console.error(
        'Could not load active admins:',
        error.message
      );

      return {
        accepted: 0,
        failed: 0,
        skipped: 0,
        lookupFailed: true
      };
    }

    if (!admins?.length) {
      console.info(
        'VisitorDesk notification skipped: no active admins found.'
      );

      return {
        accepted: 0,
        failed: 0,
        skipped: 0
      };
    }

    const params = newVisitParams(
      visit,
      `${env.appUrl}/admin/visits?open=${encodeURIComponent(visit.id)}`
    );

    console.info(
      `Starting visitor notification for visit ${visit.id}. Active admin records: ${admins.length}.`
    );

    const result = await sendEmails(
      admins.map(admin => ({
        to: admin.email,
        params
      }))
    );

    console.info(
      `Visitor notification completed for visit ${visit.id}: accepted=${result.accepted}, failed=${result.failed}, skipped=${result.skipped}.`
    );

    return result;

  } catch (error) {
    console.error(
      'Admin visitor notification failed:',
      error.message
    );

    return {
      accepted: 0,
      failed: 0,
      skipped: 0,
      error: true
    };
  }
}