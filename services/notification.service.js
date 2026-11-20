const nodemailer = require('nodemailer');
const prisma = require('../config/database');
const { runWithTenant } = require('../utils/tenantContext');

class NotificationService {
  /**
   * Normalize phone numbers for SMS gateways (defaults local 0xxxxxxxxx to Ghana 233xxxxxxxxx)
   */
  formatPhoneNumber(phone) {
    if (!phone) return null;
    let digits = String(phone).replace(/[^\d+]/g, '');
    if (digits.startsWith('+')) {
      digits = digits.slice(1);
    }
    if (digits.startsWith('0') && digits.length === 10) {
      digits = '233' + digits.slice(1);
    }
    return digits.length >= 10 ? digits : null;
  }

  /**
   * Format currency amount safely
   */
  formatMoney(amount, currency = 'GHS') {
    const num = Number(amount || 0).toFixed(2);
    return `${currency} ${num}`;
  }

  /**
   * Report active SMS/Email configuration status (never exposes secrets)
   */
  getProviderStatus() {
    let smsProvider = null;
    if (process.env.ARKESEL_API_KEY) smsProvider = 'Arkesel';
    else if (process.env.MNOTIFY_API_KEY) smsProvider = 'mNotify';
    else if (process.env.HUBTEL_CLIENT_ID && process.env.HUBTEL_CLIENT_SECRET) smsProvider = 'Hubtel';
    else if (process.env.TWILIO_ACCOUNT_SID && process.env.TWILIO_AUTH_TOKEN && process.env.TWILIO_FROM) smsProvider = 'Twilio';

    let emailProvider = null;
    if (process.env.RESEND_API_KEY) emailProvider = 'Resend';
    else if (process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS) emailProvider = 'SMTP';

    return {
      smsConfigured: Boolean(smsProvider),
      smsProvider: smsProvider || 'Not configured (set ARKESEL_API_KEY, MNOTIFY_API_KEY, HUBTEL_*, or TWILIO_*)',
      emailConfigured: Boolean(emailProvider),
      emailProvider: emailProvider || 'Not configured (set SMTP_HOST/USER/PASS or RESEND_API_KEY)',
    };
  }

  /**
   * Send an SMS using the configured gateway (Arkesel, mNotify, Hubtel, or Twilio)
   */
  async sendSms(to, message) {
    const recipient = this.formatPhoneNumber(to);
    if (!recipient || !message) {
      return { sent: false, skipped: true, reason: 'Invalid phone number or empty message' };
    }

    const senderId = (process.env.SMS_SENDER_ID || process.env.ARKESEL_SENDER_ID || 'TallyCloud').slice(0, 11);

    try {
      // 1. Arkesel (Ghana)
      if (process.env.ARKESEL_API_KEY) {
        const res = await fetch('https://sms.arkesel.com/api/v2/sms/send', {
          method: 'POST',
          headers: {
            'api-key': process.env.ARKESEL_API_KEY,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            sender: senderId,
            message,
            recipients: [recipient],
          }),
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
          throw new Error(data.message || `Arkesel HTTP ${res.status}`);
        }
        return { sent: true, provider: 'Arkesel', to: recipient, data };
      }

      // 2. mNotify (Ghana)
      if (process.env.MNOTIFY_API_KEY) {
        const res = await fetch(
          `https://api.mnotify.com/api/sms/quick?key=${encodeURIComponent(process.env.MNOTIFY_API_KEY)}`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              recipient: [recipient],
              sender: senderId,
              message,
              is_schedule: false,
            }),
          }
        );
        const data = await res.json().catch(() => ({}));
        if (!res.ok || data.status === 'error') {
          throw new Error(data.message || `mNotify HTTP ${res.status}`);
        }
        return { sent: true, provider: 'mNotify', to: recipient, data };
      }

      // 3. Hubtel (Ghana)
      if (process.env.HUBTEL_CLIENT_ID && process.env.HUBTEL_CLIENT_SECRET) {
        const url = new URL('https://smsc.hubtel.com/v1/messages/send');
        url.searchParams.set('clientsecret', process.env.HUBTEL_CLIENT_SECRET);
        url.searchParams.set('clientid', process.env.HUBTEL_CLIENT_ID);
        url.searchParams.set('from', senderId);
        url.searchParams.set('to', recipient);
        url.searchParams.set('content', message);

        const res = await fetch(url.toString());
        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
          throw new Error(data.message || `Hubtel HTTP ${res.status}`);
        }
        return { sent: true, provider: 'Hubtel', to: recipient, data };
      }

      // 4. Twilio (Global)
      if (process.env.TWILIO_ACCOUNT_SID && process.env.TWILIO_AUTH_TOKEN && process.env.TWILIO_FROM) {
        const sid = process.env.TWILIO_ACCOUNT_SID;
        const auth = Buffer.from(`${sid}:${process.env.TWILIO_AUTH_TOKEN}`).toString('base64');
        const body = new URLSearchParams({
          To: `+${recipient}`,
          From: process.env.TWILIO_FROM,
          Body: message,
        });
        const res = await fetch(`https://api.twilio.com/2010-04-01/Accounts/${sid}/Messages.json`, {
          method: 'POST',
          headers: {
            Authorization: `Basic ${auth}`,
            'Content-Type': 'application/x-www-form-urlencoded',
          },
          body: body.toString(),
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
          throw new Error(data.message || `Twilio HTTP ${res.status}`);
        }
        return { sent: true, provider: 'Twilio', to: recipient, data };
      }

      // No SMS provider key configured yet
      console.log(`[SMS PREVIEW - no provider key] To: +${recipient} | Message: ${message}`);
      return { sent: false, skipped: true, provider: 'none', to: recipient };
    } catch (error) {
      console.error(`SMS send error to ${recipient}:`, error.message);
      return { sent: false, error: error.message, to: recipient };
    }
  }

  /**
   * Send an Email via Resend or SMTP (Nodemailer)
   */
  async sendEmail({ to, subject, html, text }) {
    if (!to || !subject) {
      return { sent: false, skipped: true, reason: 'Missing recipient or subject' };
    }

    const from = process.env.EMAIL_FROM || process.env.SMTP_FROM || process.env.SMTP_USER || 'TallyCloud <no-reply@tallycloud.com>';

    try {
      // 1. Resend API
      if (process.env.RESEND_API_KEY) {
        const res = await fetch('https://api.resend.com/emails', {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            from,
            to: Array.isArray(to) ? to : [to],
            subject,
            html,
            text,
          }),
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
          throw new Error(data.message || `Resend HTTP ${res.status}`);
        }
        return { sent: true, provider: 'Resend', to, data };
      }

      // 2. Nodemailer SMTP
      if (process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS) {
        const port = parseInt(process.env.SMTP_PORT || '587', 10);
        const transporter = nodemailer.createTransport({
          host: process.env.SMTP_HOST,
          port,
          secure: port === 465,
          auth: {
            user: process.env.SMTP_USER,
            pass: process.env.SMTP_PASS,
          },
        });

        const info = await transporter.sendMail({
          from,
          to: Array.isArray(to) ? to.join(', ') : to,
          subject,
          text,
          html,
        });
        return { sent: true, provider: 'SMTP', to, messageId: info.messageId };
      }

      console.log(`[EMAIL PREVIEW - no provider key] To: ${to} | Subject: ${subject}`);
      return { sent: false, skipped: true, provider: 'none', to };
    } catch (error) {
      console.error(`Email send error to ${to}:`, error.message);
      return { sent: false, error: error.message, to };
    }
  }

  /**
   * Build clean branded HTML email wrapper
   */
  wrapHtmlEmail(title, bodyHtml) {
    return `
      <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; background:#f4f9f7; padding:32px 16px; color:#111f16;">
        <div style="max-width:560px; margin:0 auto; background:#ffffff; border-radius:20px; border:1px solid #d6e5e0; overflow:hidden;">
          <div style="background:#132619; padding:24px 28px; color:#ffffff;">
            <p style="margin:0; font-size:12px; letter-spacing:1.5px; text-transform:uppercase; color:#89b894; font-weight:700;">TallyCloud</p>
            <h1 style="margin:6px 0 0; font-size:22px; font-weight:700; color:#ffffff;">${title}</h1>
          </div>
          <div style="padding:28px;">
            ${bodyHtml}
          </div>
          <div style="padding:18px 28px; background:#f8fbfa; border-top:1px solid #e2ece6; font-size:12px; color:#5a6e63; text-align:center;">
            Sent automatically by TallyCloud Cloud POS &amp; Inventory
          </div>
        </div>
      </div>
    `;
  }

  /**
   * Notify new company owner (Welcome SMS & Email) + notify Platform Super Admins
   */
  async notifyCompanyRegistered({ business, owner, slug }) {
    const appBaseUrl = (process.env.FRONTEND_URL || 'https://tallycloud.com').replace(/\/$/, '');
    const loginUrl = `${appBaseUrl}/${slug}/login`;
    const ownerName = `${owner.firstName || ''} ${owner.lastName || ''}`.trim() || 'Owner';
    const ownerPhone = owner.phone || business.phone;
    const ownerEmail = owner.email || business.email;

    // 1. Welcome SMS to the new company owner
    if (ownerPhone) {
      const welcomeSms = `Welcome to TallyCloud, ${ownerName}! Your workspace "${business.businessName}" is ready. Staff login: ${loginUrl} (Username: ${owner.username}).`;
      await this.sendSms(ownerPhone, welcomeSms);
    }

    // 2. Welcome Email to the new company owner
    if (ownerEmail) {
      const html = this.wrapHtmlEmail(
        `Welcome to TallyCloud, ${business.businessName}!`,
        `
          <p style="margin-top:0;">Hi <strong>${ownerName}</strong>,</p>
          <p>Your TallyCloud POS workspace is live and ready for business.</p>
          <div style="background:#f4f9f7; border:1px solid #d6e5e0; border-radius:14px; padding:16px; margin:20px 0;">
            <p style="margin:0 0 8px;"><strong>Company:</strong> ${business.businessName}</p>
            <p style="margin:0 0 8px;"><strong>Plan:</strong> ${business.planTier || 'FREE'}</p>
            <p style="margin:0 0 8px;"><strong>Username:</strong> ${owner.username}</p>
            <p style="margin:0;"><strong>Staff Login URL:</strong> <a href="${loginUrl}" style="color:#223d26; font-weight:700;">${loginUrl}</a></p>
          </div>
          <p style="margin-bottom:0;">You can now add products, invite cashiers, and start selling immediately.</p>
        `
      );
      await this.sendEmail({
        to: ownerEmail,
        subject: `Your TallyCloud workspace "${business.businessName}" is ready`,
        text: `Welcome to TallyCloud, ${ownerName}! Your workspace "${business.businessName}" is live. Login at ${loginUrl} with username ${owner.username}.`,
        html,
      });
    }

    // 3. Notify Platform Super Admins
    await runWithTenant({ bypassTenant: true }, async () => {
      const superAdmins = await prisma.user.findMany({
        where: { isActive: true, role: { name: 'SUPER_ADMIN' } },
        select: { phone: true, email: true },
      });

      const phones = new Set(superAdmins.map((u) => u.phone).filter(Boolean));
      if (process.env.PLATFORM_ADMIN_PHONE) phones.add(process.env.PLATFORM_ADMIN_PHONE);

      const emails = new Set(superAdmins.map((u) => u.email).filter(Boolean));
      if (process.env.PLATFORM_ADMIN_EMAIL) emails.add(process.env.PLATFORM_ADMIN_EMAIL);

      const adminSms = `New TallyCloud Company: "${business.businessName}" (${business.businessType}) created by ${ownerName}${ownerPhone ? ` (${ownerPhone})` : ''}.`;
      for (const phone of phones) {
        await this.sendSms(phone, adminSms);
      }

      if (emails.size > 0) {
        const html = this.wrapHtmlEmail(
          'New Company Registered',
          `
            <p style="margin-top:0;">A new business just created a TallyCloud workspace:</p>
            <ul style="padding-left:18px; line-height:1.7;">
              <li><strong>Company:</strong> ${business.businessName}</li>
              <li><strong>Type:</strong> ${business.businessType}</li>
              <li><strong>Owner:</strong> ${ownerName} (${ownerEmail || 'N/A'})</li>
              <li><strong>Phone:</strong> ${ownerPhone || 'N/A'}</li>
              <li><strong>Workspace URL:</strong> ${loginUrl}</li>
            </ul>
          `
        );
        await this.sendEmail({
          to: Array.from(emails),
          subject: `New TallyCloud Company: ${business.businessName}`,
          text: adminSms,
          html,
        });
      }
    });
  }

  /**
   * Notify customer (SMS/Email receipt) and company admins (SMS/Email alert) after a POS purchase
   */
  async notifySaleCompleted({ sale, businessId }) {
    if (!sale || !businessId) return;

    await runWithTenant({ bypassTenant: true }, async () => {
      const [business, admins] = await Promise.all([
        prisma.businessConfig.findUnique({ where: { id: businessId } }),
        prisma.user.findMany({
          where: {
            businessId,
            isActive: true,
            role: { name: 'ADMIN' },
          },
          select: { phone: true, email: true, firstName: true },
        }),
      ]);

      if (!business) return;

      const currency = business.currency || 'GHS';
      const storeName = business.businessName || 'TallyCloud Store';
      const totalFormatted = this.formatMoney(sale.totalAmount, currency);
      const paidFormatted = this.formatMoney(sale.paidAmount || sale.totalAmount, currency);
      const balanceDue = Math.max(0, Number(sale.totalAmount) - Number(sale.paidAmount || 0));
      const cashierName = `${sale.cashier?.firstName || ''} ${sale.cashier?.lastName || ''}`.trim() || sale.cashier?.username || 'Cashier';

      // 1. Customer SMS Receipt
      if (business.enableCustomerSmsReceipt !== false && sale.customerPhone) {
        const creditNote =
          balanceDue > 0
            ? ` Balance due: ${this.formatMoney(balanceDue, currency)}.`
            : '';
        const customerSms = `Thank you for shopping at ${storeName}! Receipt #${sale.receiptNumber}: Total ${totalFormatted}, Paid ${paidFormatted}.${creditNote}`;
        await this.sendSms(sale.customerPhone, customerSms);
      }

      // 2. Customer Email Receipt
      if (business.enableCustomerEmailReceipt !== false && sale.customerEmail) {
        const itemsRows = (sale.saleItems || [])
          .map(
            (item) => `
              <tr>
                <td style="padding:8px 0; border-bottom:1px solid #edf3ef;">${item.productName}</td>
                <td style="padding:8px 0; border-bottom:1px solid #edf3ef; text-align:center;">${item.quantity}</td>
                <td style="padding:8px 0; border-bottom:1px solid #edf3ef; text-align:right;">${this.formatMoney(item.totalPrice, currency)}</td>
              </tr>`
          )
          .join('');

        const html = this.wrapHtmlEmail(
          `Receipt #${sale.receiptNumber}`,
          `
            <p style="margin-top:0;">Hi <strong>${sale.customerName || 'Valued Customer'}</strong>,</p>
            <p>Thank you for your purchase at <strong>${storeName}</strong>.</p>
            <table style="width:100%; border-collapse:collapse; margin:16px 0; font-size:14px;">
              <thead>
                <tr style="border-bottom:2px solid #223d26; text-align:left;">
                  <th style="padding:8px 0;">Item</th>
                  <th style="padding:8px 0; text-align:center;">Qty</th>
                  <th style="padding:8px 0; text-align:right;">Total</th>
                </tr>
              </thead>
              <tbody>${itemsRows}</tbody>
            </table>
            <div style="background:#f4f9f7; border-radius:12px; padding:14px; font-size:14px;">
              <p style="margin:0 0 6px;"><strong>Total:</strong> ${totalFormatted}</p>
              <p style="margin:0 0 6px;"><strong>Paid:</strong> ${paidFormatted}</p>
              ${balanceDue > 0 ? `<p style="margin:0; color:#b45309;"><strong>Balance Due:</strong> ${this.formatMoney(balanceDue, currency)}</p>` : ''}
            </div>
          `
        );

        await this.sendEmail({
          to: sale.customerEmail,
          subject: `Your receipt #${sale.receiptNumber} from ${storeName}`,
          text: `Thank you for shopping at ${storeName}. Receipt #${sale.receiptNumber}. Total: ${totalFormatted}. Paid: ${paidFormatted}.`,
          html,
        });
      }

      // 3. Company Admins SMS Alert
      if (business.enableAdminSaleSms !== false) {
        const adminPhones = new Set(admins.map((a) => a.phone).filter(Boolean));
        if (business.adminAlertPhone) adminPhones.add(business.adminAlertPhone);
        if (business.phone && adminPhones.size === 0) adminPhones.add(business.phone);

        const adminSms = `${storeName} Sale: ${totalFormatted} (#${sale.receiptNumber}, ${sale.paymentStatus}) by ${cashierName}${sale.customerName ? ` for ${sale.customerName}` : ''}.`;
        for (const phone of adminPhones) {
          await this.sendSms(phone, adminSms);
        }
      }

      // 4. Company Admins Email Alert
      if (business.enableAdminSaleEmail !== false) {
        const adminEmails = new Set(admins.map((a) => a.email).filter(Boolean));
        if (business.adminAlertEmail) adminEmails.add(business.adminAlertEmail);

        if (adminEmails.size > 0) {
          const itemCount = (sale.saleItems || []).reduce((s, i) => s + (i.quantity || 0), 0);
          const html = this.wrapHtmlEmail(
            `New Sale Alert: ${totalFormatted}`,
            `
              <p style="margin-top:0;">A new purchase was completed at <strong>${storeName}</strong>:</p>
              <div style="background:#f4f9f7; border:1px solid #d6e5e0; border-radius:14px; padding:16px;">
                <p style="margin:0 0 6px;"><strong>Receipt:</strong> #${sale.receiptNumber}</p>
                <p style="margin:0 0 6px;"><strong>Total:</strong> ${totalFormatted} (${itemCount} items)</p>
                <p style="margin:0 0 6px;"><strong>Paid:</strong> ${paidFormatted} · <strong>Status:</strong> ${sale.paymentStatus}</p>
                <p style="margin:0 0 6px;"><strong>Cashier:</strong> ${cashierName}</p>
                ${sale.customerName ? `<p style="margin:0;"><strong>Customer:</strong> ${sale.customerName} ${sale.customerPhone || ''}</p>` : ''}
              </div>
            `
          );
          await this.sendEmail({
            to: Array.from(adminEmails),
            subject: `[${storeName}] Sale #${sale.receiptNumber} — ${totalFormatted}`,
            text: `New sale at ${storeName}: Receipt #${sale.receiptNumber}, Total ${totalFormatted}, Cashier ${cashierName}.`,
            html,
          });
        }
      }
    });
  }

  /**
   * Notify business admins & platform Super Admins when a subscription plan is upgraded via Paystack
   */
  async notifySubscriptionUpgraded({ business, planTier, amountPaid, currency = 'GHS', reference }) {
    if (!business) return;

    const money = this.formatMoney(amountPaid, currency);

    await runWithTenant({ bypassTenant: true }, async () => {
      const [companyAdmins, superAdmins] = await Promise.all([
        prisma.user.findMany({
          where: { businessId: business.id, isActive: true, role: { name: 'ADMIN' } },
          select: { phone: true, email: true },
        }),
        prisma.user.findMany({
          where: { isActive: true, role: { name: 'SUPER_ADMIN' } },
          select: { phone: true, email: true },
        }),
      ]);

      // Notify company admins/owner
      const companyPhones = new Set(companyAdmins.map((a) => a.phone).filter(Boolean));
      if (business.phone) companyPhones.add(business.phone);
      const companySms = `TallyCloud Plan Upgraded! "${business.businessName}" is now on ${planTier} (${money} paid, Ref: ${reference}).`;
      for (const phone of companyPhones) {
        await this.sendSms(phone, companySms);
      }

      const companyEmails = new Set(companyAdmins.map((a) => a.email).filter(Boolean));
      if (business.email) companyEmails.add(business.email);
      if (companyEmails.size > 0) {
        await this.sendEmail({
          to: Array.from(companyEmails),
          subject: `TallyCloud Plan Upgraded to ${planTier}`,
          text: companySms,
          html: this.wrapHtmlEmail(
            `Plan Upgraded to ${planTier}`,
            `<p><strong>${business.businessName}</strong> has been upgraded to the <strong>${planTier}</strong> plan.</p><p>Amount Paid: <strong>${money}</strong><br/>Reference: <code>${reference}</code></p>`
          ),
        });
      }

      // Notify platform Super Admins
      const superPhones = new Set(superAdmins.map((a) => a.phone).filter(Boolean));
      if (process.env.PLATFORM_ADMIN_PHONE) superPhones.add(process.env.PLATFORM_ADMIN_PHONE);
      const superSms = `TallyCloud Upgrade Payment: "${business.businessName}" upgraded to ${planTier} (${money}, Ref: ${reference}).`;
      for (const phone of superPhones) {
        await this.sendSms(phone, superSms);
      }

      const superEmails = new Set(superAdmins.map((a) => a.email).filter(Boolean));
      if (process.env.PLATFORM_ADMIN_EMAIL) superEmails.add(process.env.PLATFORM_ADMIN_EMAIL);
      if (superEmails.size > 0) {
        await this.sendEmail({
          to: Array.from(superEmails),
          subject: `Subscription Payment: ${business.businessName} -> ${planTier} (${money})`,
          text: superSms,
          html: this.wrapHtmlEmail(
            'New Subscription Upgrade Payment',
            `<p><strong>${business.businessName}</strong> upgraded to <strong>${planTier}</strong>.</p><p>Amount: <strong>${money}</strong><br/>Reference: <code>${reference}</code></p>`
          ),
        });
      }
    });
  }
}

module.exports = new NotificationService();
