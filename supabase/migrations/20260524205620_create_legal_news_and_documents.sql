/*
  # Legal News & AI Documents Schema

  1. New Tables
    - `legal_news`
      - `id` (uuid, primary key)
      - `external_id` (text, unique) — dedup key from source
      - `headline` (text)
      - `subheadline` (text)
      - `summary` (text)
      - `source` (text) — e.g. "SCOTUSblog", "Reuters"
      - `source_url` (text)
      - `published_at` (timestamptz)
      - `tag` (text)
      - `tag_color` (text)
      - `intensity` (text) — 'landmark' | 'major' | 'notable'
      - `why_notable` (text)
      - `impact` (text)
      - `justices` (text)
      - `related_cases` (text[])
      - `citation` (text)
      - `fetched_at` (timestamptz)
      - `is_static` (boolean) — true = seeded from static JSON, false = live-fetched
      - `created_at` (timestamptz)

    - `legal_documents_usage`
      - `id` (uuid, primary key)
      - `template_id` (text)
      - `template_name` (text)
      - `generated_at` (timestamptz)
      - `created_at` (timestamptz)

  2. Security
    - Enable RLS on both tables
    - `legal_news`: public read (news is public), service role write
    - `legal_documents_usage`: authenticated insert only (anonymous usage tracking)
*/

-- ─── legal_news ───────────────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS legal_news (
  id             uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  external_id    text UNIQUE NOT NULL,
  headline       text NOT NULL DEFAULT '',
  subheadline    text NOT NULL DEFAULT '',
  summary        text NOT NULL DEFAULT '',
  source         text NOT NULL DEFAULT '',
  source_url     text NOT NULL DEFAULT '',
  published_at   timestamptz NOT NULL DEFAULT now(),
  tag            text NOT NULL DEFAULT '',
  tag_color      text NOT NULL DEFAULT 'slate',
  intensity      text NOT NULL DEFAULT 'notable',
  why_notable    text NOT NULL DEFAULT '',
  impact         text NOT NULL DEFAULT '',
  justices       text NOT NULL DEFAULT '',
  related_cases  text[] NOT NULL DEFAULT '{}',
  citation       text NOT NULL DEFAULT '',
  fetched_at     timestamptz NOT NULL DEFAULT now(),
  is_static      boolean NOT NULL DEFAULT false,
  created_at     timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE legal_news ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can read legal news"
  ON legal_news FOR SELECT
  TO anon, authenticated
  USING (true);

CREATE POLICY "Service role can insert legal news"
  ON legal_news FOR INSERT
  TO service_role
  WITH CHECK (true);

CREATE POLICY "Service role can update legal news"
  ON legal_news FOR UPDATE
  TO service_role
  USING (true)
  WITH CHECK (true);

CREATE INDEX IF NOT EXISTS legal_news_published_at_idx ON legal_news (published_at DESC);
CREATE INDEX IF NOT EXISTS legal_news_intensity_idx ON legal_news (intensity);

-- ─── legal_documents_usage ────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS legal_documents_usage (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  template_id   text NOT NULL DEFAULT '',
  template_name text NOT NULL DEFAULT '',
  generated_at  timestamptz NOT NULL DEFAULT now(),
  created_at    timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE legal_documents_usage ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can log document generation"
  ON legal_documents_usage FOR INSERT
  TO anon, authenticated
  WITH CHECK (true);
