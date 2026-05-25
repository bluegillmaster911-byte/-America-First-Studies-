import { useState, useRef, useEffect, useCallback } from 'react';

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL as string;
const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY as string;

const API = `${SUPABASE_URL}/functions/v1/legal-ai`;

// ─── Types ────────────────────────────────────────────────────────────────────

interface TemplateField {
  key: string;
  label: string;
  placeholder: string;
  required: boolean;
}

interface Template {
  id: string;
  name: string;
  category: string;
  description: string;
  fields: TemplateField[];
}

interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
}

type View = 'home' | 'chat' | 'docs' | 'doc-form' | 'doc-result';

// ─── Categories ───────────────────────────────────────────────────────────────

const CATEGORY_META: Record<string, { icon: string; color: string }> = {
  'Consumer & Contract':    { icon: '📋', color: 'bg-green-50 border-green-200 text-green-800' },
  'Court Filings':          { icon: '⚖️', color: 'bg-slate-50 border-slate-200 text-slate-800' },
  'Landlord & Tenant':      { icon: '🏠', color: 'bg-amber-50 border-amber-200 text-amber-800' },
  'Business & Contracts':   { icon: '🤝', color: 'bg-teal-50 border-teal-200 text-teal-800' },
  'Government Accountability': { icon: '🏛️', color: 'bg-slate-50 border-slate-200 text-slate-700' },
  'Employment':             { icon: '💼', color: 'bg-green-50 border-green-200 text-green-800' },
  'Litigation':             { icon: '⚡', color: 'bg-red-50 border-red-200 text-red-800' },
  'Personal Legal':         { icon: '👤', color: 'bg-teal-50 border-teal-200 text-teal-800' },
};

// ─── API helpers ──────────────────────────────────────────────────────────────

async function callAI(body: object) {
  const res = await fetch(API, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
    },
    body: JSON.stringify(body),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: 'Network error' }));
    throw new Error(err.error ?? `HTTP ${res.status}`);
  }
  return res.json();
}

// ─── PDF download (plain text rendered as PDF via browser print) ──────────────

function downloadAsPdf(text: string, filename: string) {
  const win = window.open('', '_blank');
  if (!win) return;
  const escaped = text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .split('\n')
    .map((line) => `<p style="margin:0 0 6px 0;white-space:pre-wrap">${line || '&nbsp;'}</p>`)
    .join('');
  win.document.write(`
    <!DOCTYPE html><html><head>
    <title>${filename}</title>
    <style>
      body { font-family: 'Times New Roman', serif; font-size: 12pt; margin: 1in; color: #111; }
      @media print { body { margin: 0.75in; } }
    </style>
    </head><body>${escaped}
    <script>window.onload=()=>{window.print();}<\/script>
    </body></html>`);
  win.document.close();
}

// ─── Chat view ────────────────────────────────────────────────────────────────

function ChatView({ onBack }: { onBack: () => void }) {
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      role: 'assistant',
      content:
        'Hello! I\'m your U.S. legal information assistant. I can help you understand your rights, explain laws and court decisions, and guide you through legal processes.\n\nWhat legal question can I help you with today?\n\n*Note: I provide legal information, not legal advice. For your specific situation, consult a licensed attorney.*',
    },
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const bottomRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const send = useCallback(async () => {
    const text = input.trim();
    if (!text || loading) return;
    setInput('');
    setError(null);
    const userMsg: ChatMessage = { role: 'user', content: text };
    const newMessages = [...messages, userMsg];
    setMessages(newMessages);
    setLoading(true);
    try {
      const data = await callAI({
        action: 'chat',
        messages: newMessages.map((m) => ({ role: m.role, content: m.content })),
      });
      setMessages((prev) => [...prev, { role: 'assistant', content: data.reply }]);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  }, [input, loading, messages]);

  const handleKey = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      send();
    }
  };

  const SUGGESTIONS = [
    'What are my rights as a tenant if my landlord won\'t make repairs?',
    'How do I file a small claims case?',
    'What does the First Amendment actually protect?',
    'Can my employer fire me without cause?',
    'How does FOIA work and what can I request?',
    'What is qualified immunity?',
  ];

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="flex items-center gap-3 px-4 py-4 border-b border-slate-200 bg-white flex-shrink-0">
        <button onClick={onBack} className="text-slate-400 hover:text-slate-700 transition-colors">
          <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
          </svg>
        </button>
        <div className="w-8 h-8 rounded-xl bg-green-900 text-white flex items-center justify-center text-sm flex-shrink-0">⚖</div>
        <div>
          <div className="font-semibold text-slate-900 text-sm">Legal Assistant</div>
          <div className="text-xs text-slate-400">Powered by Claude AI</div>
        </div>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto px-4 py-4 space-y-4">
        {messages.map((msg, i) => (
          <div key={i} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
            <div
              className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap ${
                msg.role === 'user'
                  ? 'bg-green-900 text-white rounded-tr-sm'
                  : 'bg-white border border-slate-200 text-slate-800 rounded-tl-sm shadow-sm'
              }`}
            >
              {msg.content}
            </div>
          </div>
        ))}
        {loading && (
          <div className="flex justify-start">
            <div className="bg-white border border-slate-200 rounded-2xl rounded-tl-sm px-4 py-3 shadow-sm">
              <div className="flex gap-1 items-center h-4">
                <span className="w-2 h-2 rounded-full bg-slate-300 animate-bounce" style={{ animationDelay: '0ms' }} />
                <span className="w-2 h-2 rounded-full bg-slate-300 animate-bounce" style={{ animationDelay: '150ms' }} />
                <span className="w-2 h-2 rounded-full bg-slate-300 animate-bounce" style={{ animationDelay: '300ms' }} />
              </div>
            </div>
          </div>
        )}
        {error && (
          <div className="text-center text-xs text-red-600 bg-red-50 border border-red-200 rounded-xl px-4 py-2">
            {error.includes('ANTHROPIC_API_KEY') ? (
              <>API key not configured. Add your Anthropic API key in Supabase Edge Function secrets.</>
            ) : error}
          </div>
        )}
        {/* Suggestions (only on first message) */}
        {messages.length === 1 && !loading && (
          <div className="space-y-2">
            <p className="text-xs text-slate-400 text-center">Try asking:</p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {SUGGESTIONS.map((s) => (
                <button
                  key={s}
                  onClick={() => { setInput(s); textareaRef.current?.focus(); }}
                  className="text-left text-xs text-slate-600 bg-slate-50 hover:bg-green-50 hover:text-green-800 border border-slate-200 hover:border-green-300 rounded-xl px-3 py-2.5 transition-all"
                >
                  {s}
                </button>
              ))}
            </div>
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      {/* Input */}
      <div className="px-4 pb-4 pt-2 border-t border-slate-100 bg-white flex-shrink-0">
        <div className="flex gap-2 items-end bg-slate-50 border border-slate-200 rounded-2xl px-4 py-2 focus-within:border-green-400 focus-within:ring-1 focus-within:ring-green-400 transition-all">
          <textarea
            ref={textareaRef}
            rows={1}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKey}
            placeholder="Ask a legal question… (Enter to send)"
            className="flex-1 bg-transparent text-sm text-slate-800 placeholder-slate-400 resize-none outline-none max-h-32 py-1"
            style={{ fieldSizing: 'content' } as React.CSSProperties}
          />
          <button
            onClick={send}
            disabled={!input.trim() || loading}
            className="flex-shrink-0 w-8 h-8 rounded-xl bg-green-900 text-white flex items-center justify-center hover:bg-green-800 transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
          >
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 12L3.269 3.126A59.768 59.768 0 0121.485 12 59.77 59.77 0 013.27 20.876L5.999 12zm0 0h7.5" />
            </svg>
          </button>
        </div>
        <p className="text-xs text-slate-400 text-center mt-2">Legal information only — not legal advice.</p>
      </div>
    </div>
  );
}

// ─── Document form view ───────────────────────────────────────────────────────

function DocFormView({
  template,
  onBack,
  onResult,
}: {
  template: Template;
  onBack: () => void;
  onResult: (text: string, name: string) => void;
}) {
  const [values, setValues] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const allRequired = template.fields
    .filter((f) => f.required)
    .every((f) => (values[f.key] ?? '').trim().length > 0);

  const generate = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await callAI({ action: 'generate_document', templateId: template.id, fieldValues: values });
      onResult(data.document, template.name);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex flex-col h-full overflow-y-auto">
      {/* Header */}
      <div className="flex items-center gap-3 px-4 py-4 border-b border-slate-200 bg-white flex-shrink-0 sticky top-0 z-10">
        <button onClick={onBack} className="text-slate-400 hover:text-slate-700 transition-colors">
          <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
          </svg>
        </button>
        <div>
          <div className="font-semibold text-slate-900 text-sm">{template.name}</div>
          <div className="text-xs text-slate-400">{template.category}</div>
        </div>
      </div>

      <div className="px-4 py-6 space-y-4 max-w-2xl mx-auto w-full">
        <p className="text-sm text-slate-500">{template.description}</p>
        <p className="text-xs text-slate-400">Fields marked <span className="text-red-500">*</span> are required.</p>

        {template.fields.map((field) => (
          <div key={field.key}>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              {field.label}
              {field.required && <span className="text-red-500 ml-0.5">*</span>}
            </label>
            {field.placeholder.length > 60 || field.key === 'facts' || field.key === 'repairs_needed' || field.key === 'records_sought' ? (
              <textarea
                rows={3}
                value={values[field.key] ?? ''}
                onChange={(e) => setValues((p) => ({ ...p, [field.key]: e.target.value }))}
                placeholder={field.placeholder}
                className="w-full px-3 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-green-400 text-sm text-slate-800 placeholder-slate-400 resize-y"
              />
            ) : (
              <input
                type="text"
                value={values[field.key] ?? ''}
                onChange={(e) => setValues((p) => ({ ...p, [field.key]: e.target.value }))}
                placeholder={field.placeholder}
                className="w-full px-3 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-green-400 text-sm text-slate-800 placeholder-slate-400"
              />
            )}
          </div>
        ))}

        {error && (
          <div className="text-sm text-red-700 bg-red-50 border border-red-200 rounded-xl px-4 py-3">
            {error.includes('ANTHROPIC_API_KEY')
              ? 'API key not configured. Add your Anthropic API key in Supabase Edge Function secrets.'
              : error}
          </div>
        )}

        <button
          onClick={generate}
          disabled={!allRequired || loading}
          className="w-full py-3 bg-green-900 text-white rounded-xl font-semibold text-sm hover:bg-green-800 transition-colors disabled:opacity-40 disabled:cursor-not-allowed shadow-sm flex items-center justify-center gap-2"
        >
          {loading ? (
            <>
              <svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z" />
              </svg>
              Generating Document…
            </>
          ) : (
            <>Generate Document →</>
          )}
        </button>

        <p className="text-xs text-slate-400 text-center pb-6">
          Documents are generated for informational purposes. Review carefully and consult a licensed attorney before use.
        </p>
      </div>
    </div>
  );
}

// ─── Document result view ─────────────────────────────────────────────────────

function DocResultView({
  text,
  name,
  onBack,
  onNew,
}: {
  text: string;
  name: string;
  onBack: () => void;
  onNew: () => void;
}) {
  const [copied, setCopied] = useState(false);

  const copy = () => {
    navigator.clipboard.writeText(text).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  };

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="flex items-center justify-between gap-3 px-4 py-4 border-b border-slate-200 bg-white flex-shrink-0">
        <div className="flex items-center gap-3">
          <button onClick={onBack} className="text-slate-400 hover:text-slate-700 transition-colors">
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
            </svg>
          </button>
          <div>
            <div className="font-semibold text-slate-900 text-sm">{name}</div>
            <div className="text-xs text-green-700 font-medium">Document generated</div>
          </div>
        </div>
        <div className="flex gap-2">
          <button
            onClick={copy}
            className="px-3 py-1.5 text-xs font-semibold border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors text-slate-600"
          >
            {copied ? 'Copied!' : 'Copy'}
          </button>
          <button
            onClick={() => downloadAsPdf(text, name)}
            className="px-3 py-1.5 text-xs font-semibold bg-green-900 text-white rounded-lg hover:bg-green-800 transition-colors flex items-center gap-1"
          >
            <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 10v6m0 0l-3-3m3 3l3-3M3 17v3a1 1 0 001 1h16a1 1 0 001-1v-3" />
            </svg>
            Download PDF
          </button>
        </div>
      </div>

      {/* Document */}
      <div className="flex-1 overflow-y-auto px-4 py-6">
        <div className="max-w-2xl mx-auto">
          <div className="bg-white border border-slate-200 rounded-2xl shadow-sm p-6 md:p-8 font-serif text-sm text-slate-800 leading-relaxed whitespace-pre-wrap">
            {text}
          </div>
          <div className="mt-4 bg-amber-50 border border-amber-200 rounded-xl px-4 py-3 text-xs text-amber-800">
            <strong>Important:</strong> This document is for informational purposes only. Review it carefully, fill in any remaining details, and consult a licensed attorney before use. Requirements vary by state.
          </div>
          <div className="mt-4 flex gap-3">
            <button
              onClick={onBack}
              className="flex-1 py-2.5 border border-slate-200 text-slate-700 rounded-xl text-sm font-medium hover:bg-slate-50 transition-colors"
            >
              Edit Fields
            </button>
            <button
              onClick={onNew}
              className="flex-1 py-2.5 bg-green-900 text-white rounded-xl text-sm font-semibold hover:bg-green-800 transition-colors"
            >
              New Document
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── Document picker view ─────────────────────────────────────────────────────

function DocsView({
  templates,
  onSelect,
  onBack,
}: {
  templates: Template[];
  onSelect: (t: Template) => void;
  onBack: () => void;
}) {
  const [search, setSearch] = useState('');
  const [activeCategory, setActiveCategory] = useState('All');

  const categories = ['All', ...Array.from(new Set(templates.map((t) => t.category)))];

  const filtered = templates.filter((t) => {
    const matchesCategory = activeCategory === 'All' || t.category === activeCategory;
    const matchesSearch =
      !search.trim() ||
      t.name.toLowerCase().includes(search.toLowerCase()) ||
      t.description.toLowerCase().includes(search.toLowerCase()) ||
      t.category.toLowerCase().includes(search.toLowerCase());
    return matchesCategory && matchesSearch;
  });

  return (
    <div className="flex flex-col h-full overflow-y-auto">
      {/* Header */}
      <div className="flex items-center gap-3 px-4 py-4 border-b border-slate-200 bg-white flex-shrink-0 sticky top-0 z-10">
        <button onClick={onBack} className="text-slate-400 hover:text-slate-700 transition-colors">
          <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
          </svg>
        </button>
        <div>
          <div className="font-semibold text-slate-900 text-sm">Legal Document Generator</div>
          <div className="text-xs text-slate-400">{templates.length} DIY templates</div>
        </div>
      </div>

      <div className="px-4 py-4 space-y-4 max-w-3xl mx-auto w-full">
        {/* Search */}
        <div className="relative">
          <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none text-sm">🔍</span>
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search templates…"
            className="w-full pl-9 pr-4 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-green-400 text-sm bg-white"
          />
        </div>

        {/* Category filter */}
        <div className="flex gap-2 flex-wrap">
          {categories.map((cat) => (
            <button
              key={cat}
              onClick={() => setActiveCategory(cat)}
              className={`px-3 py-1 rounded-full text-xs font-medium border transition-all ${
                activeCategory === cat
                  ? 'bg-slate-900 text-white border-slate-900'
                  : 'bg-white text-slate-600 border-slate-200 hover:border-slate-400'
              }`}
            >
              {cat === 'All' ? 'All' : `${CATEGORY_META[cat]?.icon ?? ''} ${cat}`}
            </button>
          ))}
        </div>

        {/* Templates grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pb-8">
          {filtered.map((t) => {
            const meta = CATEGORY_META[t.category];
            return (
              <button
                key={t.id}
                onClick={() => onSelect(t)}
                className="flex items-start gap-3 p-4 bg-white rounded-2xl border border-slate-200 hover:border-green-400 hover:shadow-md transition-all group text-left"
              >
                <div className="w-10 h-10 rounded-xl bg-slate-100 flex items-center justify-center text-lg flex-shrink-0">
                  {meta?.icon ?? '📄'}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="font-semibold text-sm text-slate-900 group-hover:text-green-800 transition-colors leading-snug">
                    {t.name}
                  </div>
                  <div className={`inline-block text-xs font-medium px-2 py-0.5 rounded-full border mt-1 ${meta?.color ?? 'bg-slate-50 border-slate-200 text-slate-600'}`}>
                    {t.category}
                  </div>
                  <div className="text-xs text-slate-500 mt-1 leading-snug">{t.description}</div>
                </div>
                <span className="text-slate-300 group-hover:text-green-500 font-semibold flex-shrink-0 mt-1">→</span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}

// ─── Home view ────────────────────────────────────────────────────────────────

function HomeView({ onChat, onDocs, templates }: { onChat: () => void; onDocs: () => void; templates: Template[] }) {
  const categories = Array.from(new Set(templates.map((t) => t.category)));

  return (
    <div className="max-w-3xl mx-auto px-4 py-10">
      {/* Hero */}
      <div className="bg-slate-900 text-white rounded-3xl p-8 mb-8 relative overflow-hidden">
        <div className="absolute inset-0 opacity-5 pointer-events-none"
          style={{ backgroundImage: 'radial-gradient(circle at 70% 50%, white 1px, transparent 1px)', backgroundSize: '32px 32px' }} />
        <div className="relative">
          <div className="flex items-center gap-2 mb-4">
            <span className="text-3xl">⚖️</span>
            <span className="text-xs font-semibold uppercase tracking-widest text-slate-400">AI Legal Assistant</span>
          </div>
          <h1 className="text-3xl font-bold mb-2">Know Your Rights.<br />Handle It Yourself.</h1>
          <p className="text-slate-400 text-sm max-w-lg mb-6">
            Ask legal questions in plain English, generate professional documents instantly, and download ready-to-use PDFs — no lawyer required for common legal tasks.
          </p>
          <div className="flex flex-wrap gap-3">
            <button
              onClick={onChat}
              className="px-5 py-2.5 bg-white text-slate-900 rounded-xl font-bold text-sm hover:bg-slate-100 transition-colors shadow-sm"
            >
              Ask a Legal Question →
            </button>
            <button
              onClick={onDocs}
              className="px-5 py-2.5 bg-slate-800 text-white border border-slate-700 rounded-xl font-bold text-sm hover:bg-slate-700 transition-colors"
            >
              Generate a Document →
            </button>
          </div>
        </div>
      </div>

      {/* Two feature cards */}
      <div className="grid sm:grid-cols-2 gap-4 mb-8">
        <button
          onClick={onChat}
          className="flex flex-col items-start p-6 bg-white rounded-2xl border border-slate-200 hover:border-green-400 hover:shadow-md transition-all group text-left"
        >
          <div className="w-12 h-12 rounded-2xl bg-green-900 text-white flex items-center justify-center text-xl mb-4">💬</div>
          <div className="font-bold text-slate-900 mb-1 group-hover:text-green-800 transition-colors">Legal Q&A Chat</div>
          <div className="text-sm text-slate-500 leading-relaxed">
            Ask about your rights, court procedures, landmark cases, or any U.S. legal topic. Powered by Claude AI.
          </div>
        </button>
        <button
          onClick={onDocs}
          className="flex flex-col items-start p-6 bg-white rounded-2xl border border-slate-200 hover:border-green-400 hover:shadow-md transition-all group text-left"
        >
          <div className="w-12 h-12 rounded-2xl bg-slate-900 text-white flex items-center justify-center text-xl mb-4">📄</div>
          <div className="font-bold text-slate-900 mb-1 group-hover:text-green-800 transition-colors">DIY Document Generator</div>
          <div className="text-sm text-slate-500 leading-relaxed">
            Generate {templates.length}+ professional legal documents. Fill in your details, download as PDF.
          </div>
        </button>
      </div>

      {/* Document categories */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6">
        <h2 className="text-sm font-bold text-slate-700 uppercase tracking-wide mb-4">Document Categories</h2>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {categories.map((cat) => {
            const meta = CATEGORY_META[cat];
            const count = templates.filter((t) => t.category === cat).length;
            return (
              <button
                key={cat}
                onClick={onDocs}
                className="flex flex-col items-center p-3 rounded-xl border border-slate-100 hover:border-green-300 hover:bg-green-50 transition-all group text-center"
              >
                <span className="text-2xl mb-1">{meta?.icon ?? '📄'}</span>
                <span className="text-xs font-semibold text-slate-700 group-hover:text-green-800 leading-tight">{cat}</span>
                <span className="text-xs text-slate-400 mt-0.5">{count} {count === 1 ? 'template' : 'templates'}</span>
              </button>
            );
          })}
        </div>
        <p className="text-xs text-slate-400 mt-4 text-center">
          All documents are for informational purposes. Consult a licensed attorney for advice specific to your situation.
        </p>
      </div>
    </div>
  );
}

// ─── Root LegalAI Tab ─────────────────────────────────────────────────────────

export default function LegalAITab() {
  const [view, setView] = useState<View>('home');
  const [templates, setTemplates] = useState<Template[]>([]);
  const [selectedTemplate, setSelectedTemplate] = useState<Template | null>(null);
  const [generatedDoc, setGeneratedDoc] = useState<{ text: string; name: string } | null>(null);
  const [loadingTemplates, setLoadingTemplates] = useState(true);

  useEffect(() => {
    callAI({ action: 'list_templates' })
      .then((data) => setTemplates(data.templates ?? []))
      .catch(() => setTemplates([]))
      .finally(() => setLoadingTemplates(false));
  }, []);

  const goHome = () => { setView('home'); setSelectedTemplate(null); setGeneratedDoc(null); };

  if (loadingTemplates) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="text-slate-400 text-sm">Loading…</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      {view === 'home' && (
        <HomeView
          onChat={() => setView('chat')}
          onDocs={() => setView('docs')}
          templates={templates}
        />
      )}
      {view === 'chat' && <ChatView onBack={goHome} />}
      {view === 'docs' && (
        <DocsView
          templates={templates}
          onSelect={(t) => { setSelectedTemplate(t); setView('doc-form'); }}
          onBack={goHome}
        />
      )}
      {view === 'doc-form' && selectedTemplate && (
        <DocFormView
          template={selectedTemplate}
          onBack={() => setView('docs')}
          onResult={(text, name) => { setGeneratedDoc({ text, name }); setView('doc-result'); }}
        />
      )}
      {view === 'doc-result' && generatedDoc && (
        <DocResultView
          text={generatedDoc.text}
          name={generatedDoc.name}
          onBack={() => setView('doc-form')}
          onNew={() => { setGeneratedDoc(null); setSelectedTemplate(null); setView('docs'); }}
        />
      )}
    </div>
  );
}
