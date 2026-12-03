
import { env } from '../config/env.js';

const ENDPOINT = 'https://api.emailjs.com/api/v1.0/email/send';
const GAP_MS = 1100;
const MAX_RECIPIENTS = 25;
let warned = false;

const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));

const { serviceId, templateId, publicKey, privateKey } = env.emailjs ?? {};

export const emailEnabled = () =>
  Boolean(serviceId && templateId && publicKey && privateKey);

// Basic email syntax validation.
// This cannot guarantee that the mailbox actually exists.
function isValidEmailSyntax(value) {
  if (typeof value !== 'string') return false;

  const email = value.trim();

  if (!email || email.length > 254 || /\s/.test(email)) {
    return false;
  }

  const parts = email.split('@');

  if (parts.length !== 2) return false;

  const [local, domain] = parts;

  if (!local || local.length > 64 || !domain || domain.length > 253) {
    return false;
  }

  if (
    local.startsWith('.') ||
    local.endsWith('.') ||
    local.includes('..')
  ) {
    return false;
  }

  if (!/^[A-Za-z0-9.!#$%&'*+/=?^_`{|}~-]+$/.test(local)) {
    return false;
  }

  const labels = domain.split('.');

  if (labels.length < 2) return false;

  return labels.every(label =>
    label.length > 0 &&
    label.length <= 63 &&
    /^[A-Za-z0-9](?:[A-Za-z0-9-]*[A-Za-z0-9])?$/.test(label)
  );
}

// Skip reserved placeholder domains.
function isPlaceholderEmail(email) {
  const domain = email.trim().toLowerCase().split('@').pop();

  return (
    domain === 'example.com' ||
    domain.endsWith('.example.com')
  );
}

async function sendOne(to, params) {
  const res = await fetch(ENDPOINT, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      service_id: serviceId,
      template_id: templateId,
      user_id: publicKey,
      accessToken: privateKey,
      template_params: {
        ...params,
        to_email: to
      }
    }),
    signal: AbortSignal.timeout(10000)
  });

  const responseBody = await res.text();

  if (!res.ok) {
    throw new Error(
      `${res.status} ${responseBody.slice(0, 300) || res.statusText}`
    );
  }
}

// Sends an independent email to each eligible recipient.
// One recipient's failure never stops the remaining requests.
export async function sendEmails(messages = []) {
  if (!emailEnabled()) {
    if (!warned) {
      console.warn(
        'Email notifications are off: EmailJS environment variables are not set.'
      );
      warned = true;
    }

    return {
      accepted: 0,
      sent: 0,
      failed: 0,
      skipped: 0,
      disabled: true
    };
  }

  let accepted = 0;
  let failed = 0;
  let skipped = 0;

  const seen = new Set();
  const eligible = [];

  // Validate recipients and remove duplicates.
  for (const message of messages) {
    const recipient =
      typeof message?.to === 'string'
        ? message.to.trim()
        : '';

    if (!isValidEmailSyntax(recipient)) {
      skipped++;
      console.warn(
        'Skipping admin notification: invalid email syntax.'
      );
      continue;
    }

    if (isPlaceholderEmail(recipient)) {
      skipped++;
      console.warn(
        `Skipping placeholder admin email: ${recipient}`
      );
      continue;
    }

    const normalized = recipient.toLowerCase();

    if (seen.has(normalized)) {
      skipped++;
      console.warn(
        `Skipping duplicate admin email: ${recipient}`
      );
      continue;
    }

    seen.add(normalized);

    eligible.push({
      ...message,
      to: recipient
    });
  }

  // Protect the EmailJS monthly quota.
  const batch = eligible.slice(0, MAX_RECIPIENTS);

  const overLimit = eligible.length - batch.length;

  if (overLimit > 0) {
    skipped += overLimit;

    console.warn(
      `Skipped ${overLimit} recipients: maximum ${MAX_RECIPIENTS} per registration.`
    );
  }

  // Send independently and sequentially.
  for (const [index, message] of batch.entries()) {
    if (index > 0) {
      await sleep(GAP_MS);
    }

    try {
      await sendOne(message.to, message.params ?? {});

      accepted++;

      console.info(
        `EmailJS accepted notification for ${message.to}.`
      );
    } catch (error) {
      failed++;

      console.error(
        `Email notification failed for ${message.to}:`,
        error.message
      );
    }
  }

  console.info(
    `VisitorDesk email summary: recipients=${messages.length}, accepted=${accepted}, failed=${failed}, skipped=${skipped}.`
  );

  return {
    accepted,
    sent: accepted,
    failed,
    skipped
  };
}
