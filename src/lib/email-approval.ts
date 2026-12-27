import { createHmac } from 'node:crypto';

export function approvalToken(id: string, expires: number) {
  const secret = import.meta.env.CRON_SECRET || process.env.CRON_SECRET;
  if (!secret) return '';
  return createHmac('sha256', secret).update('draft-only:' + id + ':' + expires).digest('hex');
}

export function approvalLink(id?: string) {
  if (!id) return '';
  const expires = Date.now() + 48 * 3600000;
  const token = approvalToken(id, expires);
  return token ? '\n📝 **Email:** [Create Resend draft](https://texascheapflights.com/api/admin/email-draft?id=' +
    encodeURIComponent(id) + '&expires=' + expires + '&token=' + token + ')' : '';
}

export function weeklyApprovalUrl(asOf: number) {
  const expires = Date.now() + 48 * 3600000;
  return 'https://texascheapflights.com/api/admin/weekly-email?asOf=' + asOf + '&expires=' + expires +
    '&token=' + approvalToken('weekly:' + asOf, expires);
}
