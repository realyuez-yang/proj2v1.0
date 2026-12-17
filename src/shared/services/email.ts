import { EmailManager, ResendProvider } from '@/extensions/email';
import { SpacemailProvider } from '@/extensions/email/spacemail';
import { Configs, getAllConfigs } from '@/shared/models/config';

export function isMailDeliveryConfigured(configs: Configs) {
  return Boolean(
    (process.env.SPACEMAIL_ADDRESS && process.env.SPACEMAIL_PASSWORD) ||
      (configs.resend_api_key && configs.resend_sender_email)
  );
}
export function getEmailServiceWithConfigs(configs: Configs) {
  const emailManager = new EmailManager();

  const address = process.env.SPACEMAIL_ADDRESS;
  const password = process.env.SPACEMAIL_PASSWORD;
  if (address && password) {
    emailManager.addProvider(
      new SpacemailProvider({ address, password }),
      true
    );
  }

  if (configs.resend_api_key) {
    emailManager.addProvider(
      new ResendProvider({
        apiKey: configs.resend_api_key,
        defaultFrom: configs.resend_sender_email,
      })
    );
  }

  return emailManager;
}

/**
 * global email service
 */
let emailService: EmailManager | null = null;

/**
 * get email service instance
 */
export async function getEmailService(
  configs?: Configs
): Promise<EmailManager> {
  if (!configs) {
    configs = await getAllConfigs();
  }
  emailService = getEmailServiceWithConfigs(configs);

  return emailService;
}
