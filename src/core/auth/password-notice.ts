import { getEmailService } from '@/shared/services/email';

export async function notifyPasswordChange(email: string) {
  console.info('[auth-security] password changed');
  try {
    const service = await getEmailService();
    const result = await service.sendEmail({
      to: email,
      subject: '账户密码已修改 / Account password changed',
      text: '你的雅思口语AI陪练账户密码已修改。如果这不是你操作的，请立即通过网站找回密码。\nYour IELTS StoryLab password was changed. If you did not make this change, reset it from the website.',
    });
    if (!result.success)
      console.warn('[auth-security] password notification delivery failed');
  } catch {
    console.warn('[auth-security] password notification delivery failed');
  }
}
