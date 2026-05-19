import React, { useState, useEffect, useRef } from 'react';
import { SUBJECT_RUBRICS, pickDefaultTask, rubricToText } from './grading/rubrics.js';
import { extractFromFile, mergeExtractions } from './grading/extractText.js';
import { gradeSubmission } from './grading/gradeClient.js';

const SUBJECTS = [
  { id: 'gp', name: 'H1 General Paper' },
  { id: 'eng', name: 'O-Level English' },
  { id: 'h1econ', name: 'H1 Economics' },
  { id: 'h2econ', name: 'H2 Economics' },
  { id: 'general', name: 'Other' },
];

const TOPICS = {
  eng: ['Comprehension', 'Summary Writing', 'Narrative Writing', 'Argumentative Writing', 'Situational Writing'],
  gp: ['Paper 1 Essay', 'Paper 2 SAQ', 'Science & Technology', 'Environment', 'Arts & Culture', 'Politics & Governance', 'Media'],
  h1econ: ['Market Mechanism', 'Market Failure', 'Macroeconomic Aims', 'Fiscal & Monetary Policy', 'Case Study'],
  h2econ: ['Demand & Supply', 'Elasticity', 'Market Structures', 'International Trade', 'Balance of Payments', 'Economic Growth', 'Case Study'],
  general: [],
};

export default function App() {
  const [subject, setSubject] = useState('gp');
  const [topic, setTopic] = useState('');
  const [taskKey, setTaskKey] = useState(SUBJECT_RUBRICS.gp.defaultTaskKey);
  const [question, setQuestion] = useState('');
  const [rubric, setRubric] = useState(() => rubricToText('gp', SUBJECT_RUBRICS.gp.defaultTaskKey));
  const [rubricEdited, setRubricEdited] = useState(false);
  const [files, setFiles] = useState([]);
  const [pastedText, setPastedText] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const [result, setResult] = useState(null);
  const [warnings, setWarnings] = useState([]);
  const [dragOver, setDragOver] = useState(false);
  const fileRef = useRef(null);

  const subjMeta = SUBJECT_RUBRICS[subject] || SUBJECT_RUBRICS.general;
  const taskOptions = Object.entries(subjMeta.tasks);

  useEffect(() => {
    setTaskKey(pickDefaultTask(subject, topic));
  }, [subject, topic]);
  useEffect(() => {
    if (rubricEdited) return;
    setRubric(rubricToText(subject, taskKey));
  }, [subject, taskKey, rubricEdited]);

  function onFiles(list) {
    setFiles((prev) => [...prev, ...Array.from(list)]);
  }

  function onDrop(e) {
    e.preventDefault();
    setDragOver(false);
    if (e.dataTransfer?.files?.length) onFiles(e.dataTransfer.files);
  }

  async function mark() {
    setError(null); setResult(null); setWarnings([]); setBusy(true);
    try {
      const extractions = await Promise.all(
        files.map((f) => extractFromFile(f).catch((e) => ({ warnings: [`Couldn't read ${f.name}: ${e.message}`] })))
      );
      const merged = mergeExtractions(extractions);
      const combinedText = [merged.text, pastedText.trim()].filter(Boolean).join('\n\n');
      if (!combinedText && (!merged.images || merged.images.length === 0)) {
        throw new Error('Upload a file or paste some text first.');
      }
      const res = await gradeSubmission({ subject, topic, question, rubric, text: combinedText, images: merged.images });
      setResult(res);
      setWarnings(merged.warnings || []);
    } catch (e) {
      setError(e.message || String(e));
    } finally {
      setBusy(false);
    }
  }

  function reset() {
    setFiles([]); setPastedText(''); setQuestion(''); setResult(null); setError(null); setWarnings([]);
  }

  return (
    <div style={{ maxWidth: 1100, margin: '0 auto', padding: '32px 24px 80px' }}>
      <header style={{ marginBottom: 28 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <div style={{ fontSize: 32, lineHeight: 1 }}>✨</div>
          <div>
            <h1 style={{ margin: 0, fontFamily: "'Bricolage Grotesque', sans-serif", fontSize: 28, fontWeight: 800, background: 'linear-gradient(135deg, #7C3AED, #4338CA)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>AFK Mark</h1>
            <div style={{ fontSize: 13, color: '#6B6258', marginTop: 2 }}>Drop a .docx, .pdf, or photo — get a rubric-based grade in seconds.</div>
          </div>
        </div>
      </header>

      <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr) minmax(0, 1fr)', gap: 20 }}>
        {/* INPUT COLUMN */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <Card>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 10 }}>
              <Field label="Subject">
                <select value={subject} onChange={(e) => setSubject(e.target.value)} style={inputStyle}>
                  {SUBJECTS.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
                </select>
              </Field>
              <Field label="Topic">
                <select value={topic} onChange={(e) => setTopic(e.target.value)} style={inputStyle}>
                  <option value="">Any</option>
                  {(TOPICS[subject] || []).map((t) => <option key={t} value={t}>{t}</option>)}
                </select>
              </Field>
              <Field label="Task type">
                <select value={taskKey} onChange={(e) => { setTaskKey(e.target.value); setRubricEdited(false); }} style={inputStyle}>
                  {taskOptions.map(([k, t]) => <option key={k} value={k}>{t.label}</option>)}
                </select>
              </Field>
            </div>
          </Card>

          <Card>
            <Field label="Question / prompt (optional but helpful)">
              <input value={question} onChange={(e) => setQuestion(e.target.value)} placeholder="e.g. 'To what extent should governments fund the arts?'" style={inputStyle} />
            </Field>
          </Card>

          <Card>
            <Field label="Rubric (auto-filled — edit freely)">
              <textarea value={rubric} onChange={(e) => { setRubric(e.target.value); setRubricEdited(true); }} rows={10}
                style={{ ...inputStyle, fontFamily: "'JetBrains Mono', ui-monospace, monospace", fontSize: 12, lineHeight: 1.5, resize: 'vertical' }} />
              <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                <button onClick={() => { setRubric(rubricToText(subject, taskKey)); setRubricEdited(false); }} style={linkBtn}>Reset to default</button>
              </div>
            </Field>
          </Card>

          <Card>
            <Field label="Submission files">
              <input ref={fileRef} type="file" multiple
                accept=".docx,.pdf,.png,.jpg,.jpeg,.webp,.txt,.md"
                onChange={(e) => onFiles(e.target.files)}
                style={{ display: 'none' }} />
              <div
                onClick={() => fileRef.current?.click()}
                onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
                onDragLeave={() => setDragOver(false)}
                onDrop={onDrop}
                style={{
                  padding: '24px',
                  borderRadius: 12,
                  border: `2px dashed ${dragOver ? '#7C3AED' : '#D6D2CB'}`,
                  background: dragOver ? '#F3E8FF' : '#FAFAF7',
                  color: '#6B6258',
                  fontSize: 13,
                  textAlign: 'center',
                  cursor: 'pointer',
                  transition: 'all 0.15s',
                }}>
                <div style={{ fontSize: 24, marginBottom: 4 }}>📎</div>
                {dragOver ? 'Drop files here' : 'Click or drag .docx, .pdf, .png, .jpg files here'}
              </div>
              {files.length > 0 && (
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 8 }}>
                  {files.map((f, i) => (
                    <span key={i} style={{ display: 'inline-flex', alignItems: 'center', gap: 4, padding: '4px 10px', background: '#fff', border: '1px solid #EAE8E4', borderRadius: 6, fontSize: 12 }}>
                      {f.name}
                      <button onClick={(e) => { e.stopPropagation(); setFiles((p) => p.filter((_, idx) => idx !== i)); }}
                        style={{ background: 'none', border: 'none', color: '#9B9489', cursor: 'pointer', fontSize: 16, padding: 0, lineHeight: 1 }}>×</button>
                    </span>
                  ))}
                </div>
              )}
            </Field>
          </Card>

          <Card>
            <Field label="Or paste text directly">
              <textarea value={pastedText} onChange={(e) => setPastedText(e.target.value)} rows={6}
                placeholder="Paste the student's essay or answer here..."
                style={{ ...inputStyle, resize: 'vertical', lineHeight: 1.6 }} />
            </Field>
          </Card>

          <div style={{ display: 'flex', gap: 8 }}>
            <button onClick={mark} disabled={busy}
              style={{
                flex: 1, padding: '14px 20px', borderRadius: 12,
                background: busy ? '#E8E4DE' : 'linear-gradient(135deg, #7C3AED, #4338CA)',
                color: busy ? '#9B9489' : '#fff',
                border: 'none', fontWeight: 700, fontSize: 14,
                cursor: busy ? 'wait' : 'pointer',
                boxShadow: busy ? 'none' : '0 6px 20px rgba(124,58,237,0.3)',
                transition: 'transform 0.1s',
              }}
              onMouseDown={(e) => !busy && (e.currentTarget.style.transform = 'translateY(1px)')}
              onMouseUp={(e) => (e.currentTarget.style.transform = 'translateY(0)')}>
              {busy ? 'Marking…' : '✨ Mark Submission'}
            </button>
            <button onClick={reset} disabled={busy}
              style={{ padding: '14px 20px', borderRadius: 12, background: '#fff', color: '#4A4640', border: '1px solid #EAE8E4', fontWeight: 600, fontSize: 13, cursor: busy ? 'not-allowed' : 'pointer' }}>
              Reset
            </button>
          </div>
          {error && (
            <div style={{ padding: '12px 16px', borderRadius: 8, background: '#FEE2E2', color: '#991B1B', fontSize: 13 }}>{error}</div>
          )}
        </div>

        {/* RESULT COLUMN */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {!result && !busy && (
            <div style={{ padding: '60px 24px', borderRadius: 12, border: '2px dashed #D6D2CB', background: '#FAFAF7', textAlign: 'center', color: '#9B9489', fontSize: 14 }}>
              Marked feedback will appear here
            </div>
          )}
          {busy && (
            <div style={{ padding: '40px 24px', borderRadius: 12, background: '#fff', border: '1px solid #EAE8E4', textAlign: 'center' }}>
              <div style={{ fontSize: 13, fontWeight: 600, color: '#4A4640', marginBottom: 12 }}>Reading and marking…</div>
              <div style={{ height: 3, background: '#F2EFEB', borderRadius: 3, overflow: 'hidden' }}>
                <div style={{ height: '100%', width: '40%', background: 'linear-gradient(90deg, #7C3AED, #4338CA)', animation: 'indeterminate 1.4s ease-in-out infinite' }} />
              </div>
            </div>
          )}
          {warnings.length > 0 && (
            <div style={{ padding: '10px 14px', borderRadius: 8, background: '#FFF7E6', color: '#92400E', fontSize: 12 }}>
              {warnings.map((w, i) => <div key={i}>⚠ {w}</div>)}
            </div>
          )}
          {result && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12, animation: 'fadeUp 0.3s ease' }}>
              <div style={{ padding: '20px 24px', borderRadius: 14, background: 'linear-gradient(135deg, #7C3AED, #4338CA)', color: '#fff' }}>
                <div style={{ fontSize: 10, fontWeight: 700, letterSpacing: '0.1em', textTransform: 'uppercase', opacity: 0.8 }}>Grade</div>
                <div style={{ fontSize: 40, fontWeight: 800, fontFamily: "'Bricolage Grotesque', sans-serif", marginTop: 4 }}>
                  {result.grade}
                  {typeof result.overallPercent === 'number' && (
                    <span style={{ fontSize: 18, fontWeight: 500, marginLeft: 12, opacity: 0.85 }}>{result.overallPercent}%</span>
                  )}
                </div>
                {result.summary && <div style={{ fontSize: 13, marginTop: 10, lineHeight: 1.5, opacity: 0.95 }}>{result.summary}</div>}
              </div>

              {result.criteria?.length > 0 && (
                <Card>
                  <SectionLabel>Criteria breakdown</SectionLabel>
                  {result.criteria.map((c, i) => {
                    const pct = c.max ? Math.round((c.score / c.max) * 100) : 0;
                    const color = pct >= 70 ? '#15803D' : pct >= 50 ? '#B45309' : '#B91C1C';
                    return (
                      <div key={i} style={{ marginBottom: 10 }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, fontWeight: 700, color: '#1C1B19', marginBottom: 4 }}>
                          <span>{c.label}</span>
                          <span style={{ color }}>{c.score}/{c.max}</span>
                        </div>
                        <div style={{ height: 4, background: '#F2EFEB', borderRadius: 4, marginBottom: 4 }}>
                          <div style={{ height: '100%', width: `${pct}%`, background: color, borderRadius: 4, transition: 'width 0.4s' }} />
                        </div>
                        {c.comment && <div style={{ fontSize: 11, color: '#6B6258', lineHeight: 1.5 }}>{c.comment}</div>}
                      </div>
                    );
                  })}
                </Card>
              )}

              {(result.strengths?.length > 0 || result.improvements?.length > 0) && (
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                  {result.strengths?.length > 0 && (
                    <Card style={{ borderTop: '3px solid #15803D' }}>
                      <SectionLabel style={{ color: '#15803D' }}>Strengths</SectionLabel>
                      <ul style={{ margin: 0, padding: '0 0 0 16px', fontSize: 12, color: '#1C1B19', lineHeight: 1.5 }}>
                        {result.strengths.map((s, i) => <li key={i} style={{ marginBottom: 3 }}>{s}</li>)}
                      </ul>
                    </Card>
                  )}
                  {result.improvements?.length > 0 && (
                    <Card style={{ borderTop: '3px solid #B45309' }}>
                      <SectionLabel style={{ color: '#B45309' }}>To improve</SectionLabel>
                      <ul style={{ margin: 0, padding: '0 0 0 16px', fontSize: 12, color: '#1C1B19', lineHeight: 1.5 }}>
                        {result.improvements.map((s, i) => <li key={i} style={{ marginBottom: 3 }}>{s}</li>)}
                      </ul>
                    </Card>
                  )}
                </div>
              )}

              {result.report && (
                <Card>
                  <SectionLabel>Full report</SectionLabel>
                  <div style={{ fontSize: 12, color: '#1C1B19', lineHeight: 1.6, whiteSpace: 'pre-wrap' }}>{result.report}</div>
                </Card>
              )}

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 11, color: '#9B9489', padding: '0 4px' }}>
                <span>Draft — always review before sharing.</span>
                <span>{result.model || 'claude'}</span>
              </div>
            </div>
          )}
        </div>
      </div>

      <footer style={{ marginTop: 40, fontSize: 11, color: '#9B9489', textAlign: 'center' }}>
        AFK Mark · Same engine as A Worthy LMS · Set <code style={{ background: '#fff', padding: '1px 6px', borderRadius: 4 }}>ANTHROPIC_API_KEY</code> in Vercel env to deploy.
      </footer>
    </div>
  );
}

function Card({ children, style }) {
  return (
    <div style={{ background: '#fff', borderRadius: 12, padding: '14px 16px', border: '1px solid #EAE8E4', boxShadow: '0 1px 2px rgba(0,0,0,0.02)', ...style }}>
      {children}
    </div>
  );
}
function Field({ label, children }) {
  return (
    <div>
      <label style={{ fontSize: 11, fontWeight: 700, color: '#1C1B19', display: 'block', marginBottom: 4 }}>{label}</label>
      {children}
    </div>
  );
}
function SectionLabel({ children, style }) {
  return (
    <div style={{ fontSize: 11, fontWeight: 800, color: '#6B6258', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 8, ...style }}>
      {children}
    </div>
  );
}

const inputStyle = {
  width: '100%',
  padding: '8px 12px',
  borderRadius: 8,
  border: '1px solid #EAE8E4',
  fontSize: 13,
  boxSizing: 'border-box',
  background: '#fff',
  outline: 'none',
};
const linkBtn = {
  background: 'none', border: 'none', color: '#7C3AED', fontSize: 11, fontWeight: 600, cursor: 'pointer', padding: '4px 0',
};
