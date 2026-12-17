import { render } from '@react-email/render';
import nodemailer from 'nodemailer';

import type { EmailMessage, EmailProvider, EmailSendResult } from './index';

export class SpacemailProvider implements EmailProvider {
  readonly name = 'spacemail';

  constructor(readonly configs: { address: string; password: string }) {}

  async sendEmail(email: EmailMessage): Promise<EmailSendResult> {
    const { address, password } = this.configs;
    const transport = nodemailer.createTransport({
      host: 'mail.spacemail.com',
      port: 465,
      secure: true,
      auth: { user: address, pass: password },
      connectionTimeout: 8000,
      greetingTimeout: 8000,
      socketTimeout: 12000,
    });

    try {
      const result = await transport.sendMail({
        from: address,
        to: email.to,
        subject: email.subject,
        text: email.text,
        html: email.react ? await render(email.react) : email.html,
        replyTo: email.replyTo,
        attachments: email.attachments,
        cc: email.cc,
        bcc: email.bcc,
        headers: email.headers,
        priority: email.priority,
      });
      return {
        success: true,
        provider: this.name,
        messageId: result.messageId,
      };
    } catch {
      return {
        success: false,
        provider: this.name,
        error: 'Spacemail delivery failed',
      };
    } finally {
      transport.close();
    }
  }
}
