'use client';

import { useState } from 'react';

import { Link } from '@/core/i18n/navigation';
import {
  destinations,
  sectionNames,
  type SectionId,
} from '@/shared/blocks/ielts/home-content';
import { IeltsLandingPage } from '@/shared/blocks/ielts/landing-page';
import type { HomeVersion } from '@/shared/models/homepage';

import { editHome } from './actions';

import '@/shared/blocks/ielts/ielts.css';

const labels: Record<string, string> = {
  title: '标题',
  description: '说明',
  label: '栏目名称',
  eyebrow: '引题',
  highlight: '强调文字',
  primary_button: '主按钮',
  secondary_button: '次按钮',
  url: '跳转目标',
  items: '条目',
  question: '问题',
  answer: '回答',
  trust_points: '提示',
  preview: '示意图',
  seo: '搜索结果',
  score: '分数',
  tag: '标签',
};
function label(path: string) {
  return path
    .split('.')
    .map(
      (k) =>
        labels[k] ??
        (/^\d+$/.test(k) ? String(Number(k) + 1) : k.replaceAll('_', ' '))
    )
    .join(' · ');
}
const btn = 'rounded-lg border px-3 py-2 disabled:opacity-40';
export function HomeEditor({
  language,
  initial,
}: {
  language: string;
  initial: HomeVersion;
}) {
  const [version, setVersion] = useState(initial),
    [draft, setDraft] = useState(initial.draft);
  const [tab, setTab] = useState('内容'),
    [busy, setBusy] = useState(false),
    [notice, setNotice] = useState('');
  const dirty = JSON.stringify(draft) !== JSON.stringify(version.draft);
  async function submit(action: 'save' | 'publish' | 'restore') {
    if (
      action === 'restore' &&
      !window.confirm('将上一版恢复为公开首页，并替换当前草稿？')
    )
      return;
    if (
      action === 'publish' &&
      !window.confirm('将当前编辑内容发布到此语言的公开首页？')
    )
      return;
    setBusy(true);
    try {
      const updated = await editHome(language, version.revision, action, draft);
      if (!updated) {
        setNotice(
          '另一个窗口已经保存了修改。请先复制需要保留的文字，再刷新页面。'
        );
        return;
      }
      setVersion(updated);
      setDraft(updated.draft);
      setNotice(
        action === 'save'
          ? '草稿已保存'
          : action === 'restore'
            ? '已恢复上一版'
            : '首页已发布'
      );
    } catch {
      setNotice('操作失败，请检查文字是否为空、管理员权限和网络后重试。');
    } finally {
      setBusy(false);
    }
  }
  function move(id: SectionId, direction: number) {
    const order = [...draft.order],
      i = order.indexOf(id);
    [order[i], order[i + direction]] = [order[i + direction], order[i]];
    setDraft({ ...draft, order });
  }
  return (
    <div className="mx-auto w-full max-w-6xl space-y-5 p-5">
      <h1 className="text-2xl font-semibold">首页管理</h1>
      <div className="flex flex-wrap items-center gap-3">
        <span>正在编辑{language === 'zh' ? '中文' : '英文'}首页</span>
        <Link
          className="underline"
          href={'/admin/homepage?language=' + (language === 'zh' ? 'en' : 'zh')}
          onClick={(e) => {
            if (
              busy ||
              (dirty && !window.confirm('放弃未保存的修改并切换语言？'))
            )
              e.preventDefault();
          }}
        >
          切换到{language === 'zh' ? '英文' : '中文'}
        </Link>
      </div>
      <div className="flex flex-wrap gap-2">
        {['内容', '展示设置', '预览'].map((v) => (
          <button
            className={btn}
            aria-pressed={tab === v}
            onClick={() => setTab(v)}
            key={v}
          >
            {v}
          </button>
        ))}
      </div>
      <fieldset disabled={busy} className="space-y-3">
        {tab === '内容' &&
          [...draft.order, 'seo'].map((section, i) => {
            const prefix =
              section === 'seo' ? 'seo.' : 'sections.' + section + '.';
            return (
              <details
                key={section}
                open={i === 0}
                className="rounded-xl border p-4"
              >
                <summary className="cursor-pointer font-semibold">
                  {sectionNames[section as SectionId] ?? '搜索标题与描述'}
                </summary>
                {Object.entries(draft.fields)
                  .filter(([k]) => k.startsWith(prefix))
                  .map(([k, v]) => {
                    const change = (value: string) =>
                      setDraft({
                        ...draft,
                        fields: { ...draft.fields, [k]: value },
                      });
                    return (
                      <label key={k} className="mt-4 block text-sm">
                        {label(k.slice(prefix.length))}
                        {k.endsWith('.url') ? (
                          <select
                            className="mt-1 block rounded border p-2"
                            value={v}
                            onChange={(e) => change(e.target.value)}
                          >
                            {destinations.map((d, i) => (
                              <option key={d} value={d}>
                                {i ? '示例报告' : '开始练习'}
                              </option>
                            ))}
                          </select>
                        ) : (
                          <textarea
                            className="mt-1 block w-full rounded border p-2"
                            rows={v.length > 85 ? 3 : 2}
                            maxLength={3000}
                            value={v}
                            onChange={(e) => change(e.target.value)}
                          />
                        )}
                      </label>
                    );
                  })}
              </details>
            );
          })}
        {tab === '展示设置' &&
          draft.order.map((id, i) => (
            <div
              key={id}
              className="flex items-center gap-3 rounded-lg border p-3"
            >
              <label className="flex-1">
                <input
                  type="checkbox"
                  disabled={id === 'hero'}
                  checked={!draft.hidden.includes(id)}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      hidden: e.target.checked
                        ? draft.hidden.filter((v) => v !== id)
                        : [...draft.hidden, id],
                    })
                  }
                />{' '}
                {sectionNames[id]}
              </label>
              <button
                className={btn}
                disabled={!i}
                onClick={() => move(id, -1)}
              >
                上移
              </button>
              <button
                className={btn}
                disabled={i === draft.order.length - 1}
                onClick={() => move(id, 1)}
              >
                下移
              </button>
            </div>
          ))}
      </fieldset>
      {tab === '预览' && (
        <div className="ielts-site">
          <IeltsLandingPage locale={language} content={draft} />
        </div>
      )}
      <div className="bg-background sticky bottom-0 flex flex-wrap items-center gap-2 border-t p-3">
        <button className={btn} disabled={busy} onClick={() => submit('save')}>
          保存草稿
        </button>
        <button
          className="bg-primary text-primary-foreground rounded-lg px-4 py-2"
          disabled={busy}
          onClick={() => submit('publish')}
        >
          发布首页
        </button>
        <button
          className={btn}
          disabled={busy || !version.previous}
          onClick={() => submit('restore')}
        >
          恢复上一版
        </button>
        <span role="status">
          {busy ? '处理中…' : notice}
          {dirty ? ' · 有未保存修改' : ''}
        </span>
      </div>
    </div>
  );
}
