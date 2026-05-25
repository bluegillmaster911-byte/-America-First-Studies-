import { useState, useEffect } from 'react';
import { supabase } from './supabaseClient';
import breakingCasesRaw from './data/breakingCases.json';

interface BreakingCase {
  id: string;
  headline: string;
  subheadline: string;
  date: string;
  citation: string;
  tag: string;
  tagColor: string;
  intensity: 'landmark' | 'major' | 'notable' | 'notorious';
  summary: string;
  why_notable: string;
  justices: string;
  impact: string;
  relatedCases: string[];
  source?: string;
  source_url?: string;
  is_live?: boolean;
}

const TAG_COLORS: Record<string, string> = {
  red:   'bg-red-100 text-red-800 border-red-200',
  amber: 'bg-amber-100 text-amber-800 border-amber-200',
  green: 'bg-green-100 text-green-800 border-green-200',
  blue:  'bg-green-100 text-green-800 border-green-200',
  teal:  'bg-teal-100 text-teal-800 border-teal-200',
  slate: 'bg-slate-100 text-slate-700 border-slate-200',
};

const INTENSITY_CONFIG: Record<string, { label: string; dot: string; bar: string }> = {
  landmark:  { label: 'Landmark',     dot: 'bg-red-500',    bar: 'border-l-red-500' },
  major:     { label: 'Major Ruling', dot: 'bg-amber-500',  bar: 'border-l-amber-500' },
  notable:   { label: 'Notable',      dot: 'bg-green-500',  bar: 'border-l-green-500' },
  notorious: { label: 'Notorious',    dot: 'bg-slate-500',  bar: 'border-l-slate-400' },
};

const FILTERS = [
  { id: 'all',       label: 'All' },
  { id: 'landmark',  label: 'Landmark' },
  { id: 'major',     label: 'Major Ruling' },
  { id: 'notorious', label: 'Notorious' },
  { id: 'notable',   label: 'Notable' },
];

function dbRowToCase(row: Record<string, unknown>): BreakingCase {
  return {
    id:          String(row.external_id ?? row.id ?? ''),
    headline:    String(row.headline ?? ''),
    subheadline: String(row.subheadline ?? row.source ?? ''),
    date:        row.published_at
      ? new Date(String(row.published_at)).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })
      : '',
    citation:    String(row.citation ?? ''),
    tag:         String(row.tag ?? 'Legal News'),
    tagColor:    String(row.tag_color ?? 'slate'),
    intensity:   (row.intensity as BreakingCase['intensity']) ?? 'notable',
    summary:     String(row.summary ?? ''),
    why_notable: String(row.why_notable ?? ''),
    justices:    String(row.justices ?? ''),
    impact:      String(row.impact ?? ''),
    relatedCases: Array.isArray(row.related_cases) ? row.related_cases.map(String) : [],
    source:      String(row.source ?? ''),
    source_url:  String(row.source_url ?? ''),
    is_live:     true,
  };
}

export default function BreakingTab() {
  const [activeFilter, setActiveFilter] = useState('all');
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [liveNews, setLiveNews] = useState<BreakingCase[]>([]);
  const [liveLoading, setLiveLoading] = useState(true);
  const [lastFetched, setLastFetched] = useState<string | null>(null);
  const [activeSource, setActiveSource] = useState<'all' | 'live' | 'curated'>('all');

  useEffect(() => {
    (async () => {
      try {
        const { data } = await supabase
          .from('legal_news')
          .select('*')
          .order('published_at', { ascending: false })
          .limit(50);
        if (data && data.length > 0) {
          setLiveNews(data.map((r) => dbRowToCase(r as Record<string, unknown>)));
          const fetchedAt = (data[0] as Record<string, unknown>).fetched_at ?? (data[0] as Record<string, unknown>).created_at;
          setLastFetched(new Date(String(fetchedAt)).toLocaleString());
        }
      } catch {
        // silently fall back to static data
      } finally {
        setLiveLoading(false);
      }
    })();
  }, []);

  const staticCases = breakingCasesRaw as BreakingCase[];

  const allCases: BreakingCase[] =
    activeSource === 'live'    ? liveNews :
    activeSource === 'curated' ? staticCases :
    [...liveNews, ...staticCases];

  const filtered = activeFilter === 'all'
    ? allCases
    : allCases.filter((c) => c.intensity === activeFilter);

  const toggle = (id: string) => setExpandedId((prev) => (prev === id ? null : id));

  const intensityCounts = FILTERS.slice(1).reduce<Record<string, number>>((acc, f) => {
    acc[f.id] = allCases.filter((c) => c.intensity === f.id).length;
    return acc;
  }, {});

  return (
    <div className="max-w-4xl mx-auto px-4 py-10">
      {/* Header */}
      <div className="mb-8">
        <div className="flex items-center gap-2 mb-3">
          <span className="inline-block w-2.5 h-2.5 rounded-full bg-red-500 animate-pulse" />
          <span className="text-xs font-semibold uppercase tracking-widest text-red-600">
            Legal Breaking
          </span>
          {!liveLoading && liveNews.length > 0 && (
            <span className="text-xs bg-green-100 text-green-800 border border-green-200 px-2 py-0.5 rounded-full font-medium">
              {liveNews.length} live stories
            </span>
          )}
        </div>
        <h1 className="text-3xl font-bold text-slate-900 mb-2">
          Famous &amp; Noteworthy Cases
        </h1>
        <p className="text-slate-500 text-base max-w-2xl">
          Landmark rulings, notorious trials, and decisions that changed the law — updated 3× daily from SCOTUSblog, Reuters, and Justia.
        </p>
        {lastFetched && (
          <p className="text-xs text-slate-400 mt-1">Last updated: {lastFetched}</p>
        )}
      </div>

      {/* Source toggle */}
      <div className="flex gap-2 mb-4 flex-wrap">
        {([
          { id: 'all',      label: 'All Sources' },
          { id: 'live',     label: `Live News${liveNews.length > 0 ? ` (${liveNews.length})` : ''}` },
          { id: 'curated',  label: `Curated (${staticCases.length})` },
        ] as const).map((s) => (
          <button
            key={s.id}
            onClick={() => setActiveSource(s.id)}
            className={`px-3 py-1 rounded-full text-xs font-medium border transition-all ${
              activeSource === s.id
                ? 'bg-slate-900 text-white border-slate-900'
                : 'bg-white text-slate-600 border-slate-200 hover:border-slate-400'
            }`}
          >
            {s.label}
          </button>
        ))}
      </div>

      {/* Intensity filter bar */}
      <div className="flex gap-2 mb-7 flex-wrap">
        {FILTERS.map((f) => (
          <button
            key={f.id}
            onClick={() => setActiveFilter(f.id)}
            className={`px-3.5 py-1.5 rounded-full text-sm font-medium transition-all duration-150 border ${
              activeFilter === f.id
                ? 'bg-slate-900 text-white border-slate-900 shadow-sm'
                : 'bg-white text-slate-600 border-slate-200 hover:border-slate-400 hover:text-slate-900'
            }`}
          >
            {f.label}
            {f.id !== 'all' && (intensityCounts[f.id] ?? 0) > 0 && (
              <span className={`ml-1.5 text-xs ${activeFilter === f.id ? 'text-slate-300' : 'text-slate-400'}`}>
                {intensityCounts[f.id]}
              </span>
            )}
          </button>
        ))}
      </div>

      {liveLoading && (
        <div className="text-center py-6 text-sm text-slate-400">Loading live news…</div>
      )}

      {/* Case feed */}
      <div className="flex flex-col gap-3">
        {filtered.map((c) => {
          const cfg = INTENSITY_CONFIG[c.intensity] ?? INTENSITY_CONFIG.notable;
          const isOpen = expandedId === c.id;
          return (
            <article
              key={c.id}
              className={`bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden transition-all duration-200 border-l-4 ${cfg.bar}`}
            >
              <button
                className="w-full text-left px-6 py-5 hover:bg-slate-50 transition-colors"
                onClick={() => toggle(c.id)}
              >
                <div className="flex items-start justify-between gap-4">
                  <div className="flex-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2 mb-2">
                      <span className={`inline-flex items-center gap-1 text-xs font-semibold px-2 py-0.5 rounded-full border ${TAG_COLORS[c.tagColor] ?? TAG_COLORS.slate}`}>
                        {c.tag}
                      </span>
                      <span className="flex items-center gap-1 text-xs text-slate-400">
                        <span className={`w-1.5 h-1.5 rounded-full inline-block ${cfg.dot}`} />
                        {cfg.label}
                      </span>
                      <span className="text-xs text-slate-400">{c.date}</span>
                      {c.is_live && (
                        <span className="text-xs bg-green-50 text-green-700 border border-green-200 px-1.5 py-0.5 rounded font-medium">
                          Live
                        </span>
                      )}
                    </div>
                    <h2 className="text-base font-bold text-slate-900 leading-snug mb-0.5">
                      {c.headline}
                    </h2>
                    <p className="text-sm text-slate-500 italic">{c.subheadline}</p>
                  </div>
                  <span
                    className={`flex-shrink-0 mt-1 text-slate-400 transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`}
                    aria-hidden
                  >
                    <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                      <path d="M4 6l4 4 4-4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  </span>
                </div>
                <p className={`mt-3 text-sm text-slate-600 leading-relaxed ${isOpen ? '' : 'line-clamp-2'}`}>
                  {c.summary}
                </p>
              </button>

              {isOpen && (
                <div className="px-6 pb-6 border-t border-slate-100">
                  <div className="grid sm:grid-cols-2 gap-5 pt-5">
                    {c.why_notable && (
                      <div>
                        <h3 className="text-xs font-semibold uppercase tracking-widest text-slate-400 mb-2">Why It Matters</h3>
                        <p className="text-sm text-slate-700 leading-relaxed">{c.why_notable}</p>
                      </div>
                    )}
                    {c.impact && (
                      <div>
                        <h3 className="text-xs font-semibold uppercase tracking-widest text-slate-400 mb-2">Lasting Impact</h3>
                        <p className="text-sm text-slate-700 leading-relaxed">{c.impact}</p>
                      </div>
                    )}
                  </div>
                  {c.justices && (
                    <div className="mt-5">
                      <h3 className="text-xs font-semibold uppercase tracking-widest text-slate-400 mb-2">Key Figures</h3>
                      <p className="text-sm text-slate-600 leading-relaxed">{c.justices}</p>
                    </div>
                  )}
                  <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
                    <div className="flex flex-wrap gap-2">
                      {c.relatedCases.map((rc) => (
                        <span key={rc} className="text-xs bg-slate-100 text-slate-600 px-2.5 py-1 rounded-full border border-slate-200">
                          {rc}
                        </span>
                      ))}
                    </div>
                    <div className="flex items-center gap-3">
                      {c.source_url && c.source_url !== 'undefined' && (
                        <a
                          href={c.source_url}
                          target="_blank"
                          rel="noreferrer"
                          className="text-xs text-green-700 hover:text-green-900 font-medium transition-colors"
                          onClick={(e) => e.stopPropagation()}
                        >
                          {c.source ?? 'Source'} →
                        </a>
                      )}
                      {c.citation && (
                        <span className="text-xs text-slate-400 font-mono">{c.citation}</span>
                      )}
                    </div>
                  </div>
                </div>
              )}
            </article>
          );
        })}
      </div>

      {filtered.length === 0 && !liveLoading && (
        <div className="text-center py-16 text-slate-400 text-sm">
          No cases match this filter.
        </div>
      )}
    </div>
  );
}
