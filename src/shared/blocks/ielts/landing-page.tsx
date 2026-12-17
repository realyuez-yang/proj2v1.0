import { Fragment } from 'react';
import {
  BookOpenText,
  BrainCircuit,
  Check,
  CircleDot,
  Layers3,
  MessageSquareText,
  Mic2,
  RotateCcw,
  ScanText,
  Sparkles,
  Target,
} from 'lucide-react';

import { Link } from '@/core/i18n/navigation';

import { renderContent, type HomeContent } from './home-content';

import './landing.css';

type Action = {
  title: string;
  url: string;
};

type CopyItem = {
  title: string;
  description: string;
  tag?: string;
};

type ScoreItem = {
  title: string;
  short: string;
  score: string;
};

type HeroPreview = {
  window_label: string;
  story_label: string;
  story_title: string;
  story_meta: string;
  story_points: string[];
  mapping_label: string;
  mapping_count: string;
  mapped_questions: string[];
  report_label: string;
  report_score: string;
  report_caption: string;
};

type HeroSection = {
  eyebrow: string;
  title: string;
  highlight: string;
  description: string;
  primary_button: Action;
  secondary_button: Action;
  trust_points: string[];
  preview: HeroPreview;
};

type StandardSection = {
  label: string;
  title: string;
  description: string;
  items: CopyItem[];
};

type ReportSection = {
  label: string;
  title: string;
  description: string;
  sample_badge: string;
  score_label: string;
  score: string;
  score_note: string;
  dimensions: ScoreItem[];
  evidence_label: string;
  evidence_quote: string;
  issue_label: string;
  issue: string;
  suggestion_label: string;
  suggestion: string;
  disclaimer: string;
};

type FaqSection = {
  label: string;
  title: string;
  description: string;
  items: Array<{ question: string; answer: string }>;
};

type CtaSection = {
  eyebrow: string;
  title: string;
  description: string;
  primary_button: Action;
  secondary_button: Action;
};

type IeltsLandingCopy = {
  sections: {
    hero: HeroSection;
    pain: StandardSection;
    usage: StandardSection;
    benefits: StandardSection;
    report: ReportSection;
    faq: FaqSection;
    cta: CtaSection;
  };
};

const painIcons = [BookOpenText, BrainCircuit, MessageSquareText];
const stepIcons = [MessageSquareText, Layers3, Mic2];
const benefitIcons = [Layers3, Target, ScanText, RotateCcw];

function SectionHeading({
  id,
  label,
  title,
  description,
}: {
  id: string;
  label: string;
  title: string;
  description: string;
}) {
  return (
    <div className="ielts-home-section-heading">
      <span className="ielts-section-label">{label}</span>
      <h2 id={id}>{title}</h2>
      <p>{description}</p>
    </div>
  );
}

export function IeltsLandingPage({
  locale,
  content,
}: {
  locale: string;
  content: HomeContent;
}) {
  const page: IeltsLandingCopy = renderContent(locale, content);
  const { hero, pain, usage, benefits, report, faq, cta } = page.sections;
  const sections = {
    hero: (
      <section className="ielts-hero" aria-labelledby="ielts-hero-title">
        <div className="ielts-orb ielts-orb-one" aria-hidden="true" />
        <div className="ielts-orb ielts-orb-two" aria-hidden="true" />
        <div className="ielts-page-width ielts-hero-grid">
          <div className="ielts-hero-copy">
            <span className="ielts-home-eyebrow">
              <Sparkles aria-hidden="true" />
              {hero.eyebrow}
            </span>
            <h1 id="ielts-hero-title">
              {hero.title}
              <span>{hero.highlight}</span>
            </h1>
            <p className="ielts-hero-description">{hero.description}</p>

            <div className="ielts-actions">
              <Link
                className="ielts-home-button ielts-home-button-primary"
                href={hero.primary_button.url}
              >
                {hero.primary_button.title}
              </Link>
              <Link
                className="ielts-home-button ielts-home-button-secondary"
                href={hero.secondary_button.url}
              >
                {hero.secondary_button.title}
              </Link>
            </div>

            <ul className="ielts-trust-list" aria-label={hero.eyebrow}>
              {hero.trust_points.map((point) => (
                <li key={point}>
                  <Check aria-hidden="true" />
                  {point}
                </li>
              ))}
            </ul>
          </div>

          <div id="product-preview" className="ielts-product-preview">
            <div className="ielts-preview-window">
              <div className="ielts-window-bar">
                <div aria-hidden="true">
                  <span />
                  <span />
                  <span />
                </div>
                <p>{hero.preview.window_label}</p>
              </div>

              <div className="ielts-preview-body">
                <article className="ielts-story-card">
                  <div className="ielts-card-topline">
                    <span>{hero.preview.story_label}</span>
                    <span className="ielts-status-dot">
                      <CircleDot aria-hidden="true" />
                      {hero.preview.story_meta}
                    </span>
                  </div>
                  <h3>{hero.preview.story_title}</h3>
                  <ul>
                    {hero.preview.story_points.map((point) => (
                      <li key={point}>{point}</li>
                    ))}
                  </ul>
                </article>

                <div className="ielts-mapping-card">
                  <div className="ielts-card-topline">
                    <span>{hero.preview.mapping_label}</span>
                    <span className="ielts-mapping-count">
                      {hero.preview.mapping_count}
                    </span>
                  </div>
                  <div className="ielts-question-stack">
                    {hero.preview.mapped_questions.map((question, index) => (
                      <div key={question}>
                        <span>{String(index + 1).padStart(2, '0')}</span>
                        <p>{question}</p>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="ielts-mini-report">
                  <div>
                    <span>{hero.preview.report_label}</span>
                    <strong>{hero.preview.report_score}</strong>
                  </div>
                  <p>{hero.preview.report_caption}</p>
                  <div className="ielts-mini-bars" aria-hidden="true">
                    <span />
                    <span />
                    <span />
                    <span />
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
    ),

    pain: (
      <section
        className="ielts-section ielts-pain-section"
        aria-labelledby="pain-title"
      >
        <div className="ielts-page-width">
          <SectionHeading
            id="pain-title"
            label={pain.label}
            title={pain.title}
            description={pain.description}
          />
          <div className="ielts-card-grid ielts-card-grid-three">
            {pain.items.map((item, index) => {
              const Icon = painIcons[index % painIcons.length];
              return (
                <article className="ielts-pain-card" key={item.title}>
                  <span className="ielts-icon-tile">
                    <Icon aria-hidden="true" />
                  </span>
                  <h3>{item.title}</h3>
                  <p>{item.description}</p>
                </article>
              );
            })}
          </div>
        </div>
      </section>
    ),

    usage: (
      <section
        id="how-it-works"
        className="ielts-section ielts-steps-section"
        aria-labelledby="steps-title"
      >
        <div className="ielts-page-width">
          <SectionHeading
            id="steps-title"
            label={usage.label}
            title={usage.title}
            description={usage.description}
          />
          <div className="ielts-steps-grid">
            {usage.items.map((item, index) => {
              const Icon = stepIcons[index % stepIcons.length];
              return (
                <article className="ielts-step" key={item.title}>
                  <div className="ielts-step-number">0{index + 1}</div>
                  <span className="ielts-icon-tile">
                    <Icon aria-hidden="true" />
                  </span>
                  <h3>{item.title}</h3>
                  <p>{item.description}</p>
                  {item.tag ? (
                    <span className="ielts-step-tag">{item.tag}</span>
                  ) : null}
                </article>
              );
            })}
          </div>
        </div>
      </section>
    ),

    benefits: (
      <section
        id="features"
        className="ielts-section ielts-benefits-section"
        aria-labelledby="benefits-title"
      >
        <div className="ielts-page-width">
          <SectionHeading
            id="benefits-title"
            label={benefits.label}
            title={benefits.title}
            description={benefits.description}
          />
          <div className="ielts-benefits-grid">
            {benefits.items.map((item, index) => {
              const Icon = benefitIcons[index % benefitIcons.length];
              return (
                <article className="ielts-benefit-card" key={item.title}>
                  <div className="ielts-benefit-heading">
                    <span className="ielts-icon-tile">
                      <Icon aria-hidden="true" />
                    </span>
                    {item.tag ? (
                      <span className="ielts-benefit-tag">{item.tag}</span>
                    ) : null}
                  </div>
                  <h3>{item.title}</h3>
                  <p>{item.description}</p>
                </article>
              );
            })}
          </div>
        </div>
      </section>
    ),

    report: (
      <section
        id="report-preview"
        className="ielts-section ielts-report-section"
        aria-labelledby="report-title"
      >
        <div className="ielts-page-width ielts-report-layout">
          <div className="ielts-report-copy">
            <span className="ielts-section-label">{report.label}</span>
            <h2 id="report-title">{report.title}</h2>
            <p>{report.description}</p>
            <div className="ielts-report-promise">
              <Check aria-hidden="true" />
              <span>{report.disclaimer}</span>
            </div>
          </div>

          <article className="ielts-report-card">
            <div className="ielts-report-card-header">
              <span>{report.sample_badge}</span>
              <div>
                <p>{report.score_label}</p>
                <strong>{report.score}</strong>
                <small>{report.score_note}</small>
              </div>
            </div>

            <div className="ielts-score-grid">
              {report.dimensions.map((dimension) => (
                <div key={dimension.title}>
                  <span>{dimension.short}</span>
                  <p>{dimension.title}</p>
                  <strong>{dimension.score}</strong>
                </div>
              ))}
            </div>

            <div className="ielts-evidence-card">
              <div className="ielts-evidence-label">
                <ScanText aria-hidden="true" />
                {report.evidence_label}
              </div>
              <blockquote>{report.evidence_quote}</blockquote>
              <div className="ielts-evidence-grid">
                <div>
                  <span>{report.issue_label}</span>
                  <p>{report.issue}</p>
                </div>
                <div>
                  <span>{report.suggestion_label}</span>
                  <p>{report.suggestion}</p>
                </div>
              </div>
            </div>
          </article>
        </div>
      </section>
    ),

    faq: (
      <section
        id="faq"
        className="ielts-section ielts-faq-section"
        aria-labelledby="faq-title"
      >
        <div className="ielts-page-width ielts-faq-layout">
          <SectionHeading
            id="faq-title"
            label={faq.label}
            title={faq.title}
            description={faq.description}
          />
          <div className="ielts-faq-list">
            {faq.items.map((item, index) => (
              <details key={item.question} open={index === 0}>
                <summary>
                  {item.question}
                  <span aria-hidden="true"><svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2"><path d="M2 8h12M8 2v12"/></svg></span>
                </summary>
                <p>{item.answer}</p>
              </details>
            ))}
          </div>
        </div>
      </section>
    ),

    cta: (
      <section
        className="ielts-section ielts-final-cta"
        aria-labelledby="cta-title"
      >
        <div className="ielts-page-width">
          <div className="ielts-cta-card">
            <div className="ielts-cta-mark" aria-hidden="true">
              <Mic2 />
            </div>
            <span className="ielts-home-eyebrow">{cta.eyebrow}</span>
            <h2 id="cta-title">{cta.title}</h2>
            <p>{cta.description}</p>
            <div className="ielts-actions">
              <Link
                className="ielts-home-button ielts-home-button-primary"
                href={cta.primary_button.url}
              >
                {cta.primary_button.title}
              </Link>
              <Link
                className="ielts-home-button ielts-home-button-on-dark"
                href={cta.secondary_button.url}
              >
                {cta.secondary_button.title}
              </Link>
            </div>
          </div>
        </div>
      </section>
    ),
  };
  return (
    <div className="ielts-landing" lang={locale}>
      {content.order
        .filter((id) => !content.hidden.includes(id))
        .map((id) => (
          <Fragment key={id}>{sections[id]}</Fragment>
        ))}
    </div>
  );
}
