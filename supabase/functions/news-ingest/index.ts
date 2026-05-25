import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey",
};

// ─── RSS / Feed sources ───────────────────────────────────────────────────────
// All publicly accessible RSS feeds from reputable legal outlets.
const FEEDS = [
  {
    url: "https://www.scotusblog.com/feed/",
    source: "SCOTUSblog",
    defaultTag: "Supreme Court",
    defaultTagColor: "amber",
  },
  {
    url: "https://feeds.reuters.com/reuters/legalNews",
    source: "Reuters Legal",
    defaultTag: "Legal News",
    defaultTagColor: "blue",
  },
  {
    url: "https://www.law.com/rss/",
    source: "Law.com",
    defaultTag: "Legal",
    defaultTagColor: "slate",
  },
  {
    url: "https://justia.com/feed/",
    source: "Justia",
    defaultTag: "Court Opinion",
    defaultTagColor: "teal",
  },
];

// ─── Intensity classification by keyword ─────────────────────────────────────
function classifyIntensity(text: string): "landmark" | "major" | "notable" {
  const lower = text.toLowerCase();
  const landmarkKw = [
    "supreme court", "scotus", "overturns", "unconstitutional", "landmark",
    "historic", "struck down", "reverses", "overrules", "first time",
  ];
  const majorKw = [
    "appeals court", "circuit", "federal court", "ruled", "injunction",
    "indicted", "convicted", "sentenced", "acquitted", "class action",
  ];
  if (landmarkKw.some((k) => lower.includes(k))) return "landmark";
  if (majorKw.some((k) => lower.includes(k))) return "major";
  return "notable";
}

// ─── Tag detection ────────────────────────────────────────────────────────────
function detectTag(text: string): { tag: string; tagColor: string } {
  const lower = text.toLowerCase();
  if (lower.includes("first amendment") || lower.includes("free speech")) return { tag: "First Amendment", tagColor: "blue" };
  if (lower.includes("second amendment") || lower.includes("gun")) return { tag: "Second Amendment", tagColor: "slate" };
  if (lower.includes("abortion") || lower.includes("reproductive")) return { tag: "Reproductive Rights", tagColor: "red" };
  if (lower.includes("immigration") || lower.includes("citizenship") || lower.includes("border")) return { tag: "Immigration", tagColor: "amber" };
  if (lower.includes("antitrust") || lower.includes("monopoly")) return { tag: "Antitrust", tagColor: "teal" };
  if (lower.includes("criminal") || lower.includes("murder") || lower.includes("fraud")) return { tag: "Criminal Law", tagColor: "red" };
  if (lower.includes("election") || lower.includes("voting") || lower.includes("ballot")) return { tag: "Election Law", tagColor: "amber" };
  if (lower.includes("civil rights") || lower.includes("equal protection") || lower.includes("discrimination")) return { tag: "Civil Rights", tagColor: "teal" };
  if (lower.includes("administrative") || lower.includes("agency") || lower.includes("regulation")) return { tag: "Administrative Law", tagColor: "amber" };
  if (lower.includes("fourth amendment") || lower.includes("search") || lower.includes("seizure")) return { tag: "Fourth Amendment", tagColor: "slate" };
  if (lower.includes("president") || lower.includes("executive") || lower.includes("white house")) return { tag: "Executive Power", tagColor: "amber" };
  if (lower.includes("transgender") || lower.includes("lgbtq") || lower.includes("gender")) return { tag: "Civil Rights", tagColor: "teal" };
  if (lower.includes("tariff") || lower.includes("trade") || lower.includes("ieepa")) return { tag: "Trade Law", tagColor: "amber" };
  if (lower.includes("foia") || lower.includes("public records") || lower.includes("transparency")) return { tag: "Government Accountability", tagColor: "slate" };
  return { tag: "Legal News", tagColor: "slate" };
}

// ─── Parse RSS XML ────────────────────────────────────────────────────────────
function parseRss(xml: string, source: string, defaultTag: string, defaultTagColor: string) {
  const items: Array<{
    external_id: string;
    headline: string;
    subheadline: string;
    summary: string;
    source: string;
    source_url: string;
    published_at: string;
    tag: string;
    tag_color: string;
    intensity: string;
    why_notable: string;
    impact: string;
    justices: string;
    related_cases: string[];
    citation: string;
    is_static: boolean;
  }> = [];

  // Extract <item> blocks
  const itemRegex = /<item>([\s\S]*?)<\/item>/gi;
  let match;
  while ((match = itemRegex.exec(xml)) !== null) {
    const block = match[1];
    const get = (tag: string) => {
      const m = block.match(new RegExp(`<${tag}[^>]*>(?:<!\\[CDATA\\[)?([\\s\\S]*?)(?:\\]\\]>)?<\\/${tag}>`, "i"));
      return m ? m[1].trim() : "";
    };
    const headline = get("title").replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&#\d+;/g, "");
    const link = get("link") || get("guid");
    const pubDate = get("pubDate") || get("dc:date") || new Date().toISOString();
    const description = get("description").replace(/<[^>]+>/g, "").replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").trim();

    if (!headline || !link) continue;

    const combined = headline + " " + description;
    const { tag, tagColor } = detectTag(combined) ?? { tag: defaultTag, tagColor: defaultTagColor };
    const intensity = classifyIntensity(combined);

    items.push({
      external_id: link,
      headline: headline.slice(0, 300),
      subheadline: source,
      summary: description.slice(0, 800) || headline,
      source,
      source_url: link,
      published_at: new Date(pubDate).toISOString(),
      tag,
      tag_color: tagColor,
      intensity,
      why_notable: "",
      impact: "",
      justices: "",
      related_cases: [],
      citation: "",
      is_static: false,
    });
  }

  return items;
}

// ─── Main handler ─────────────────────────────────────────────────────────────
Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { status: 200, headers: corsHeaders });
  }

  try {
    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
    );

    let inserted = 0;
    let errors: string[] = [];

    for (const feed of FEEDS) {
      try {
        const res = await fetch(feed.url, {
          headers: { "User-Agent": "LawStudyApp/1.0 (+https://lawstudy.app; legal education)" },
          signal: AbortSignal.timeout(8000),
        });

        if (!res.ok) {
          errors.push(`${feed.source}: HTTP ${res.status}`);
          continue;
        }

        const xml = await res.text();
        const items = parseRss(xml, feed.source, feed.defaultTag, feed.defaultTagColor);

        if (items.length === 0) continue;

        // Upsert — skip duplicates by external_id
        const { error, count } = await supabase
          .from("legal_news")
          .upsert(items, { onConflict: "external_id", ignoreDuplicates: true })
          .select("id");

        if (error) {
          errors.push(`${feed.source}: ${error.message}`);
        } else {
          inserted += (count ?? 0);
        }
      } catch (e) {
        errors.push(`${feed.source}: ${(e as Error).message}`);
      }
    }

    // Prune news older than 90 days to keep the table lean
    await supabase
      .from("legal_news")
      .delete()
      .lt("published_at", new Date(Date.now() - 90 * 24 * 60 * 60 * 1000).toISOString())
      .eq("is_static", false);

    return new Response(
      JSON.stringify({ ok: true, inserted, errors, timestamp: new Date().toISOString() }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (err) {
    return new Response(
      JSON.stringify({ ok: false, error: (err as Error).message }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
