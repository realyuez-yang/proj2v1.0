import { getTranslations, setRequestLocale } from 'next-intl/server';

import { PERMISSIONS, requireAllPermissions } from '@/core/rbac';
import { Header, Main, MainHeader } from '@/shared/blocks/dashboard';
import { FormCard } from '@/shared/blocks/form';
import { getConfigs, saveConfigs } from '@/shared/models/config';
import {
  getSettingGroups,
  getSettings,
  getSettingTabs,
} from '@/shared/services/settings';
import { Crumb } from '@/shared/types/blocks/common';
import { FormSubmit, Form as FormType } from '@/shared/types/blocks/form';

const settingsPermissions = [
  PERMISSIONS.ADMIN_ACCESS,
  PERMISSIONS.SETTINGS_READ,
  PERMISSIONS.SETTINGS_WRITE,
];

export default async function SettingsPage({
  params,
}: {
  params: Promise<{ locale: string; tab: string }>;
}) {
  const { locale, tab } = await params;
  setRequestLocale(locale);

  await requireAllPermissions({
    codes: settingsPermissions,
    redirectUrl: '/admin/no-permission',
    locale,
  });

  const configs = await getConfigs();

  const settingGroups = await getSettingGroups();
  const settings = await getSettings();

  const t = await getTranslations('admin.settings');

  const crumbs: Crumb[] = [
    { title: t('edit.crumbs.admin'), url: '/admin' },
    { title: t('edit.crumbs.settings'), is_active: true },
  ];

  const tabs = await getSettingTabs(tab ?? 'auth');

  const forms: FormType[] = [];

  settingGroups.forEach((group) => {
    if (group.tab !== tab) {
      return;
    }

    const groupSettings = settings.filter(
      (setting) => setting.group === group.name && setting.tab === tab
    );
    const allowedNames = groupSettings.map((setting) => setting.name);

    const handleSubmit: NonNullable<FormSubmit['handler']> = async (data) => {
      'use server';

      await requireAllPermissions({ codes: settingsPermissions });

      const updates = new Map<string, string>();
      for (const [name, value] of data) {
        if (
          !allowedNames.includes(name) ||
          typeof value !== 'string' ||
          updates.has(name)
        ) {
          return {
            status: 'error',
            message:
              locale === 'zh'
                ? '提交包含无效设置。'
                : 'Invalid settings submitted.',
          };
        }
        updates.set(name, value);
      }

      if (updates.size > 0) {
        await saveConfigs(Object.fromEntries(updates));
      }

      return {
        status: 'success',
        message: locale === 'zh' ? '设置已更新。' : 'Settings updated.',
      };
    };

    forms.push({
      title: group.title,
      description: group.description,
      fields: groupSettings.map((setting) => ({
        name: setting.name,
        title: setting.title,
        type: setting.type as any,
        placeholder: setting.placeholder,
        group: setting.group,
        options: setting.options,
        tip: setting.tip,
        value: setting.value,
        attributes: setting.attributes,
      })),
      data: Object.fromEntries(
        allowedNames.map((name) => [name, configs[name]])
      ),
      submit: {
        button: {
          title: t('edit.buttons.submit'),
        },
        handler: handleSubmit,
      },
    });
  });

  return (
    <>
      <Header crumbs={crumbs} />
      <Main>
        <MainHeader title={t('edit.title')} tabs={tabs} />
        {forms.map((form) => (
          <FormCard
            key={form.title}
            title={form.title}
            description={form.description}
            form={form}
            className="mb-8 md:max-w-xl"
            defaultCollapsed={false}
            collapsible={true}
          />
        ))}
      </Main>
    </>
  );
}
