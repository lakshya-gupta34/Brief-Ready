import { describe, expect, it } from 'vitest';
import { renderToString } from 'react-dom/server';
import App, { Workspace } from '../src/App';
import ClientForm from '../src/views/ClientForm';
import { DEMO, DEMO_THREADS } from '../src/demo';
import { analyze, buildQuestions } from '../src/engine';
import { buildForm } from '../src/questionnaire/form';

describe('UI smoke tests', () => {
  it('renders the start screen with both modes', () => {
    const html = renderToString(<App />);
    expect(html).toContain('Single request');
    expect(html).toContain('Conversation');
    expect(html).toContain('One-liner');
  });
  for (const d of DEMO) {
    it(`renders the workspace for "${d.name}"`, () => {
      const html = renderToString(<Workspace text={d.text} />);
      expect(html).toContain('Brief readiness');
      expect(html).toContain('Original request');
      expect(html).toContain('<mark');
    });
  }
  for (const d of DEMO_THREADS) {
    it(`renders the conversation view for "${d.name}"`, () => {
      const html = renderToString(<Workspace text={d.text} mode="thread" />);
      expect(html).toContain('Brief readiness');
      expect(html).toContain('Changes');
      expect(html).toContain('Download PDF');
      expect(html).toContain('<mark');
    });
  }
  it('renders with a client reply', () => {
    const html = renderToString(<Workspace text="Build a modern website quickly." initialReply="By 20 January, 5 pages." />);
    expect(html).toContain('Client reply');
  });
  it('renders the client questionnaire page', () => {
    const form = buildForm(buildQuestions(analyze(DEMO[0].text)), { project: "website", from: "Lakshya", mode: "request", request: DEMO[0].text });
    const html = renderToString(<ClientForm form={form} />);
    expect(html).toContain('A few quick questions');
    expect(html).toContain('type="date"');
    expect(html).toContain('Review and send answers');
  });
});
