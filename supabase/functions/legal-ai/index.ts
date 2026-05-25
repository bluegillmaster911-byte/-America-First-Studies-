import "jsr:@supabase/functions-js/edge-runtime.d.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey",
};

// ─── Document templates catalog ───────────────────────────────────────────────
const TEMPLATES: Record<string, {
  name: string;
  category: string;
  description: string;
  fields: Array<{ key: string; label: string; placeholder: string; required: boolean }>;
  systemPrompt: string;
}> = {
  "demand-letter-general": {
    name: "Demand Letter (General)",
    category: "Consumer & Contract",
    description: "A formal demand for payment, action, or remedy.",
    fields: [
      { key: "sender_name", label: "Your Full Name", placeholder: "Jane Smith", required: true },
      { key: "sender_address", label: "Your Address", placeholder: "123 Main St, City, State ZIP", required: true },
      { key: "recipient_name", label: "Recipient Name", placeholder: "John Doe / ABC Corp", required: true },
      { key: "recipient_address", label: "Recipient Address", placeholder: "456 Oak Ave, City, State ZIP", required: true },
      { key: "demand_amount", label: "Amount Demanded ($)", placeholder: "1500.00", required: false },
      { key: "incident_date", label: "Date of Incident / Breach", placeholder: "January 15, 2025", required: true },
      { key: "facts", label: "Facts / What Happened", placeholder: "Describe the situation clearly...", required: true },
      { key: "deadline_days", label: "Response Deadline (days)", placeholder: "14", required: true },
    ],
    systemPrompt: `You are a legal document drafting assistant. Draft a professional demand letter based on the provided facts.
The letter should: (1) state the facts clearly and neutrally, (2) identify the specific legal basis for the demand,
(3) state the exact remedy or payment demanded, (4) set a clear deadline, (5) warn of legal action if not resolved.
Use formal legal letter format with proper date, addresses, subject line, and signature block.
IMPORTANT: Include a disclaimer at the bottom: "This document was generated for informational purposes. Consult a licensed attorney for legal advice."`,
  },
  "cease-desist": {
    name: "Cease & Desist Notice",
    category: "Consumer & Contract",
    description: "Order someone to stop an activity immediately or face legal action.",
    fields: [
      { key: "sender_name", label: "Your Full Name / Organization", placeholder: "Jane Smith", required: true },
      { key: "sender_address", label: "Your Address", placeholder: "123 Main St, City, State ZIP", required: true },
      { key: "recipient_name", label: "Recipient Name", placeholder: "John Doe", required: true },
      { key: "recipient_address", label: "Recipient Address", placeholder: "456 Oak Ave, City, State ZIP", required: true },
      { key: "activity", label: "Activity to Cease", placeholder: "Publishing false statements about my business", required: true },
      { key: "legal_basis", label: "Legal Basis (optional)", placeholder: "Defamation, copyright infringement, harassment", required: false },
      { key: "deadline_days", label: "Compliance Deadline (days)", placeholder: "10", required: true },
      { key: "consequences", label: "Consequences if Ignored", placeholder: "Civil lawsuit, injunctive relief, damages", required: false },
    ],
    systemPrompt: `Draft a formal cease and desist letter. It should: (1) clearly identify the offending conduct,
(2) cite applicable legal theories (e.g., defamation, trademark infringement, harassment), (3) demand immediate cessation,
(4) state consequences of non-compliance including potential legal action, (5) set a firm deadline.
Use authoritative but professional tone. Include standard legal letter format.
IMPORTANT: Include a disclaimer: "This document was generated for informational purposes. Consult a licensed attorney for legal advice."`,
  },
  "small-claims-affidavit": {
    name: "Small Claims Court Affidavit",
    category: "Court Filings",
    description: "A sworn statement of facts for small claims court proceedings.",
    fields: [
      { key: "plaintiff_name", label: "Plaintiff (Your) Full Name", placeholder: "Jane Smith", required: true },
      { key: "plaintiff_address", label: "Plaintiff Address", placeholder: "123 Main St, City, State ZIP", required: true },
      { key: "defendant_name", label: "Defendant Full Name", placeholder: "John Doe", required: true },
      { key: "defendant_address", label: "Defendant Address", placeholder: "456 Oak Ave, City, State ZIP", required: true },
      { key: "claim_amount", label: "Claim Amount ($)", placeholder: "2500.00", required: true },
      { key: "state", label: "State", placeholder: "California", required: true },
      { key: "county", label: "County", placeholder: "Los Angeles", required: true },
      { key: "facts", label: "Facts Supporting Your Claim", placeholder: "Describe the dispute, dates, amounts, and any prior attempts to resolve...", required: true },
      { key: "evidence", label: "Evidence You Have", placeholder: "Receipts, contracts, photos, text messages...", required: false },
    ],
    systemPrompt: `Draft a small claims court affidavit/declaration. It should: (1) begin with proper caption (Court, parties),
(2) include a sworn statement opening ("I, [name], declare under penalty of perjury..."),
(3) present numbered factual paragraphs clearly establishing the claim, (4) identify the amount sought and basis for calculation,
(5) list evidence to be presented, (6) end with proper signature/verification block.
Keep language factual, numbered, and concise — courts prefer brevity.
IMPORTANT: Include a disclaimer: "This is a template document. Verify your state's specific small claims forms and limits. Consult a licensed attorney for legal advice."`,
  },
  "eviction-notice": {
    name: "Eviction / Pay-or-Quit Notice",
    category: "Landlord & Tenant",
    description: "Formal notice to a tenant to pay overdue rent or vacate the premises.",
    fields: [
      { key: "landlord_name", label: "Landlord Full Name", placeholder: "Jane Smith", required: true },
      { key: "landlord_address", label: "Landlord Address", placeholder: "123 Main St, City, State ZIP", required: true },
      { key: "tenant_name", label: "Tenant Full Name(s)", placeholder: "John Doe and All Occupants", required: true },
      { key: "property_address", label: "Rental Property Address", placeholder: "789 Elm St, Apt 2B, City, State ZIP", required: true },
      { key: "amount_owed", label: "Amount of Rent Owed ($)", placeholder: "1200.00", required: true },
      { key: "rent_due_date", label: "Rent Due Date", placeholder: "1st of each month", required: true },
      { key: "notice_days", label: "Notice Period (days)", placeholder: "3", required: true },
      { key: "state", label: "State", placeholder: "California", required: true },
    ],
    systemPrompt: `Draft a pay-or-quit eviction notice compliant with general U.S. landlord-tenant law principles.
It should: (1) identify the parties and property, (2) state the exact amount owed and the period it covers,
(3) demand payment or vacating within the specified days, (4) state that failure to comply may result in eviction proceedings,
(5) include proper service instructions. Note any state-specific considerations where relevant.
IMPORTANT: Include a disclaimer: "Eviction laws vary significantly by state and locality. Verify your jurisdiction's specific requirements. Consult a licensed attorney before serving this notice."`,
  },
  "repair-request": {
    name: "Repair Request / Habitability Notice",
    category: "Landlord & Tenant",
    description: "Tenant notice demanding landlord repairs to maintain habitable conditions.",
    fields: [
      { key: "tenant_name", label: "Your (Tenant) Full Name", placeholder: "Jane Smith", required: true },
      { key: "tenant_address", label: "Rental Property Address", placeholder: "789 Elm St, Apt 2B, City, State ZIP", required: true },
      { key: "landlord_name", label: "Landlord / Property Manager Name", placeholder: "John Doe / ABC Property Mgmt", required: true },
      { key: "landlord_address", label: "Landlord Address", placeholder: "123 Main St, City, State ZIP", required: true },
      { key: "repairs_needed", label: "Repairs / Conditions Needed", placeholder: "Broken heater, water leak in bathroom, mold in kitchen...", required: true },
      { key: "first_reported_date", label: "Date First Reported to Landlord", placeholder: "March 1, 2025", required: true },
      { key: "deadline_days", label: "Repair Deadline (days)", placeholder: "14", required: true },
      { key: "state", label: "State", placeholder: "California", required: true },
    ],
    systemPrompt: `Draft a formal repair request / habitability demand letter from tenant to landlord.
It should: (1) identify the uninhabitable conditions with specificity, (2) cite the implied warranty of habitability,
(3) reference prior verbal/written reports, (4) set a clear repair deadline, (5) warn of tenant remedies
(rent withholding, repair-and-deduct, constructive eviction claims) if repairs are not made.
Professional but firm tone.
IMPORTANT: Include a disclaimer: "Tenant rights vary by state. Consult a tenant rights organization or licensed attorney for advice specific to your jurisdiction."`,
  },
  "nda": {
    name: "Non-Disclosure Agreement (NDA)",
    category: "Business & Contracts",
    description: "Mutual or one-way confidentiality agreement for business discussions.",
    fields: [
      { key: "party_a_name", label: "Disclosing Party Name", placeholder: "ABC Corp / Jane Smith", required: true },
      { key: "party_a_address", label: "Disclosing Party Address", placeholder: "123 Main St, City, State ZIP", required: true },
      { key: "party_b_name", label: "Receiving Party Name", placeholder: "XYZ Inc / John Doe", required: true },
      { key: "party_b_address", label: "Receiving Party Address", placeholder: "456 Oak Ave, City, State ZIP", required: true },
      { key: "purpose", label: "Purpose of Disclosure", placeholder: "Evaluating a potential business partnership", required: true },
      { key: "duration_years", label: "Confidentiality Duration (years)", placeholder: "3", required: true },
      { key: "governing_state", label: "Governing Law (State)", placeholder: "Delaware", required: true },
      { key: "mutual", label: "Mutual (both parties) or One-Way?", placeholder: "Mutual", required: true },
    ],
    systemPrompt: `Draft a professional Non-Disclosure Agreement (NDA). Include: (1) definition of Confidential Information,
(2) obligations of receiving party, (3) permitted disclosures / exclusions, (4) term and termination,
(5) return or destruction of information, (6) remedies clause (injunctive relief), (7) governing law and jurisdiction,
(8) signature blocks for both parties. Use standard contract formatting with numbered sections.
IMPORTANT: Include a disclaimer: "This is a template NDA. Review with a licensed attorney before execution, particularly for high-value transactions."`,
  },
  "foia-request": {
    name: "FOIA / Public Records Request",
    category: "Government Accountability",
    description: "Federal FOIA or state public records request letter.",
    fields: [
      { key: "requester_name", label: "Your Full Name", placeholder: "Jane Smith", required: true },
      { key: "requester_address", label: "Your Address / Email", placeholder: "123 Main St, City, State ZIP / jane@email.com", required: true },
      { key: "agency_name", label: "Agency / Department Name", placeholder: "U.S. Department of Justice", required: true },
      { key: "agency_address", label: "Agency Address or FOIA Office", placeholder: "950 Pennsylvania Ave NW, Washington, DC 20530", required: true },
      { key: "records_sought", label: "Description of Records Sought", placeholder: "All emails and communications between [official] and [entity] from Jan 1 - Dec 31, 2024", required: true },
      { key: "fee_waiver", label: "Basis for Fee Waiver (if any)", placeholder: "News media, educational institution, public interest", required: false },
      { key: "expedited", label: "Reason for Expedited Processing (if any)", placeholder: "Urgency to inform public about government activity", required: false },
      { key: "law_type", label: "Federal FOIA or State Records Law?", placeholder: "Federal FOIA / California Public Records Act", required: true },
    ],
    systemPrompt: `Draft a formal FOIA or public records request letter. It should: (1) cite the applicable law
(5 U.S.C. § 552 for federal, or applicable state statute), (2) describe the records sought with precision,
(3) request records in electronic format where possible, (4) request a fee waiver with justification if applicable,
(5) request expedited processing if applicable, (6) set a reasonable response timeline,
(7) request a determination on both the fee waiver and expedited processing within required timeframes.
Professional, formal tone.
IMPORTANT: Include a disclaimer: "FOIA processing times and exemptions vary. Consider consulting a media lawyer or government accountability organization for complex requests."`,
  },
  "debt-validation": {
    name: "Debt Validation Letter (FDCPA)",
    category: "Consumer & Contract",
    description: "Demand a debt collector validate the debt under the Fair Debt Collection Practices Act.",
    fields: [
      { key: "sender_name", label: "Your Full Name", placeholder: "Jane Smith", required: true },
      { key: "sender_address", label: "Your Address", placeholder: "123 Main St, City, State ZIP", required: true },
      { key: "collector_name", label: "Debt Collector / Collection Agency Name", placeholder: "XYZ Collections LLC", required: true },
      { key: "collector_address", label: "Collector Address", placeholder: "456 Oak Ave, City, State ZIP", required: true },
      { key: "account_number", label: "Account / Reference Number (if known)", placeholder: "Acct #12345678", required: false },
      { key: "claimed_amount", label: "Amount They Claim You Owe ($)", placeholder: "850.00", required: true },
      { key: "original_creditor", label: "Original Creditor (if known)", placeholder: "ABC Bank", required: false },
    ],
    systemPrompt: `Draft a debt validation letter pursuant to the Fair Debt Collection Practices Act (FDCPA), 15 U.S.C. § 1692g.
It should: (1) identify the account and claimed amount, (2) formally dispute the debt and request validation,
(3) cite § 1692g and demand: original creditor name, amount breakdown, copies of any signed agreements,
proof collector is licensed to collect in the state, (4) demand all collection activity cease until validation provided,
(5) warn of FDCPA violations if collection continues without validation.
Send via certified mail. Professional but assertive tone.
IMPORTANT: Include a disclaimer: "Send this letter via certified mail, return receipt requested, within 30 days of first contact. Consult a consumer rights attorney regarding FDCPA violations."`,
  },
  "workplace-accommodation": {
    name: "ADA Accommodation Request",
    category: "Employment",
    description: "Formal request for a reasonable workplace accommodation under the ADA.",
    fields: [
      { key: "employee_name", label: "Your Full Name", placeholder: "Jane Smith", required: true },
      { key: "employee_title", label: "Your Job Title", placeholder: "Software Engineer", required: true },
      { key: "employer_name", label: "Employer / Company Name", placeholder: "ABC Corp", required: true },
      { key: "hr_contact", label: "HR Contact / Manager Name", placeholder: "HR Director John Doe", required: true },
      { key: "disability_general", label: "General Description of Disability / Condition", placeholder: "Chronic back condition limiting prolonged sitting", required: true },
      { key: "accommodation_requested", label: "Specific Accommodation Requested", placeholder: "Standing desk, modified schedule, remote work options", required: true },
      { key: "how_it_helps", label: "How the Accommodation Addresses the Limitation", placeholder: "A standing desk reduces pain and allows sustained productivity", required: true },
    ],
    systemPrompt: `Draft a formal ADA reasonable accommodation request letter under the Americans with Disabilities Act (42 U.S.C. § 12101 et seq.).
It should: (1) identify the employee and position, (2) disclose the disability in general terms sufficient to trigger the interactive process,
(3) specify the accommodation requested, (4) explain the nexus between the disability and the accommodation,
(5) offer to provide medical documentation, (6) request the employer engage in the interactive process per EEOC guidance,
(7) cite relevant ADA provisions. Professional, non-confrontational tone.
IMPORTANT: Include a disclaimer: "Keep a copy of this letter and document all communications. Consult an employment attorney if your request is denied or ignored."`,
  },
  "wrongful-termination": {
    name: "Wrongful Termination Demand Letter",
    category: "Employment",
    description: "Demand letter challenging an unlawful termination.",
    fields: [
      { key: "employee_name", label: "Your Full Name", placeholder: "Jane Smith", required: true },
      { key: "employee_address", label: "Your Address", placeholder: "123 Main St, City, State ZIP", required: true },
      { key: "employer_name", label: "Employer / Company Name", placeholder: "ABC Corp", required: true },
      { key: "employer_address", label: "Employer Address", placeholder: "456 Oak Ave, City, State ZIP", required: true },
      { key: "termination_date", label: "Date of Termination", placeholder: "April 15, 2025", required: true },
      { key: "basis_of_claim", label: "Basis of Wrongful Termination Claim", placeholder: "Retaliation for whistleblowing / discrimination based on race / FMLA retaliation", required: true },
      { key: "facts", label: "Supporting Facts", placeholder: "Timeline of events, prior performance reviews, discriminatory comments made...", required: true },
      { key: "damages", label: "Damages Sought", placeholder: "Lost wages, reinstatement, emotional distress damages", required: true },
    ],
    systemPrompt: `Draft a wrongful termination demand letter. It should: (1) state the employment history and termination date,
(2) identify the specific legal theory (e.g., Title VII discrimination, FMLA retaliation, whistleblower protection,
at-will exception), (3) present the supporting facts chronologically, (4) identify damages sought,
(5) demand reinstatement and/or compensation within a set deadline, (6) warn of EEOC charge and civil litigation if unresolved.
Firm, professional tone.
IMPORTANT: Include a disclaimer: "EEOC charges must be filed within 180-300 days of the discriminatory act. Consult an employment attorney immediately to preserve your rights."`,
  },
  "intent-to-sue": {
    name: "Intent to Sue Letter",
    category: "Litigation",
    description: "Formal notice of intent to file a civil lawsuit.",
    fields: [
      { key: "sender_name", label: "Your Full Name", placeholder: "Jane Smith", required: true },
      { key: "sender_address", label: "Your Address", placeholder: "123 Main St, City, State ZIP", required: true },
      { key: "recipient_name", label: "Potential Defendant Name", placeholder: "John Doe / ABC Corp", required: true },
      { key: "recipient_address", label: "Defendant Address", placeholder: "456 Oak Ave, City, State ZIP", required: true },
      { key: "claims", label: "Legal Claims / Causes of Action", placeholder: "Breach of contract, negligence, fraud", required: true },
      { key: "facts", label: "Key Facts", placeholder: "Brief summary of what happened and when", required: true },
      { key: "amount_sought", label: "Amount / Relief Sought", placeholder: "$10,000 in compensatory damages", required: true },
      { key: "settlement_deadline_days", label: "Settlement Response Deadline (days)", placeholder: "21", required: true },
    ],
    systemPrompt: `Draft a formal pre-litigation notice of intent to sue. It should: (1) clearly identify parties,
(2) state the factual background concisely, (3) identify the causes of action, (4) state the damages and relief sought,
(5) offer a settlement opportunity within a stated deadline, (6) warn that failure to respond will result in filing suit
without further notice, (7) reference applicable statutes of limitation where relevant.
Firm, unambiguous tone.
IMPORTANT: Include a disclaimer: "This letter does not constitute the filing of a lawsuit. Consult a licensed attorney to evaluate your claims and statutes of limitation before proceeding."`,
  },
  "power-of-attorney": {
    name: "Limited Power of Attorney",
    category: "Personal Legal",
    description: "Authorize someone to act on your behalf for a specific purpose.",
    fields: [
      { key: "principal_name", label: "Your (Principal) Full Name", placeholder: "Jane Smith", required: true },
      { key: "principal_address", label: "Your Address", placeholder: "123 Main St, City, State ZIP", required: true },
      { key: "agent_name", label: "Agent (Attorney-in-Fact) Full Name", placeholder: "John Smith", required: true },
      { key: "agent_address", label: "Agent Address", placeholder: "456 Oak Ave, City, State ZIP", required: true },
      { key: "powers_granted", label: "Specific Powers Granted", placeholder: "Manage bank account #1234, sign real estate documents for sale of [address]", required: true },
      { key: "effective_date", label: "Effective Date", placeholder: "June 1, 2025", required: true },
      { key: "expiration_date", label: "Expiration Date (or 'Until Revoked')", placeholder: "December 31, 2025", required: true },
      { key: "state", label: "State", placeholder: "California", required: true },
    ],
    systemPrompt: `Draft a limited power of attorney document. It should: (1) identify the principal and agent,
(2) specify the exact and limited powers granted (avoid broad language), (3) state the effective and expiration dates,
(4) include a revocation clause, (5) include notarization block with state-appropriate language,
(6) include witness signature lines. Use standard legal document formatting with numbered paragraphs.
IMPORTANT: Include a disclaimer: "POA requirements (notarization, witnesses) vary by state and purpose. Have this document reviewed and properly notarized by a licensed attorney or notary in your state."`,
  },
};

// ─── Main handler ─────────────────────────────────────────────────────────────
Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { status: 200, headers: corsHeaders });
  }

  try {
    const { action, ...body } = await req.json();

    // ── List available templates ──────────────────────────────────────────────
    if (action === "list_templates") {
      const list = Object.entries(TEMPLATES).map(([id, t]) => ({
        id,
        name: t.name,
        category: t.category,
        description: t.description,
        fields: t.fields,
      }));
      return new Response(JSON.stringify({ templates: list }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const apiKey = Deno.env.get("OPENROUTER_API_KEY");
    if (!apiKey) {
      const envKeys = Object.keys(Deno.env.toObject()).join(", ");
      return new Response(
        JSON.stringify({ error: "OPENROUTER_API_KEY not configured.", available_env_keys: envKeys }),
        { status: 503, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const OPENROUTER_URL = "https://openrouter.ai/api/v1/chat/completions";
    const MODEL = "anthropic/claude-sonnet-4-5";

    async function callOpenRouter(systemPrompt: string, userContent: string, maxTokens: number) {
      const res = await fetch(OPENROUTER_URL, {
        method: "POST",
        headers: {
          "Authorization": `Bearer ${apiKey}`,
          "Content-Type": "application/json",
          "HTTP-Referer": "https://lawstudy.app",
          "X-Title": "Legal Study App",
        },
        body: JSON.stringify({
          model: MODEL,
          max_tokens: maxTokens,
          messages: [
            { role: "system", content: systemPrompt },
            { role: "user", content: userContent },
          ],
        }),
      });
      if (!res.ok) {
        const err = await res.text();
        throw new Error(`OpenRouter API error: ${err}`);
      }
      const data = await res.json();
      return data.choices?.[0]?.message?.content ?? "";
    }

    async function callOpenRouterChat(systemPrompt: string, messages: Array<{ role: string; content: string }>, maxTokens: number) {
      const res = await fetch(OPENROUTER_URL, {
        method: "POST",
        headers: {
          "Authorization": `Bearer ${apiKey}`,
          "Content-Type": "application/json",
          "HTTP-Referer": "https://lawstudy.app",
          "X-Title": "Legal Study App",
        },
        body: JSON.stringify({
          model: MODEL,
          max_tokens: maxTokens,
          messages: [
            { role: "system", content: systemPrompt },
            ...messages,
          ],
        }),
      });
      if (!res.ok) {
        const err = await res.text();
        throw new Error(`OpenRouter API error: ${err}`);
      }
      const data = await res.json();
      return data.choices?.[0]?.message?.content ?? "";
    }

    // ── Generate a legal document ─────────────────────────────────────────────
    if (action === "generate_document") {
      const { templateId, fieldValues } = body as { templateId: string; fieldValues: Record<string, string> };
      const template = TEMPLATES[templateId];
      if (!template) {
        return new Response(JSON.stringify({ error: "Unknown template" }), {
          status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      const fieldsSummary = template.fields
        .map((f) => `${f.label}: ${fieldValues[f.key] || "(not provided)"}`)
        .join("\n");

      const userMessage = `Please generate the "${template.name}" document using the following information:\n\n${fieldsSummary}\n\nGenerate the complete, ready-to-use document now.`;

      const documentText = await callOpenRouter(template.systemPrompt, userMessage, 2000);

      return new Response(JSON.stringify({ document: documentText }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // ── Legal Q&A chat ────────────────────────────────────────────────────────
    if (action === "chat") {
      const { messages } = body as { messages: Array<{ role: string; content: string }> };

      const systemPrompt = `You are a knowledgeable U.S. legal information assistant embedded in a law study application.
Your role is to provide clear, accurate, educational information about U.S. law — including constitutional law,
civil procedure, criminal law, administrative law, landlord-tenant law, employment law, consumer rights, and more.

Guidelines:
- Provide factual, educational legal information and explain the law clearly
- Reference relevant statutes, case law, and constitutional provisions when applicable
- Explain legal procedures and rights in plain language
- Suggest practical next steps (e.g., "You may want to file in small claims court", "Send a certified letter")
- ALWAYS include a reminder that you provide information, not legal advice, and recommend consulting a licensed attorney for specific situations
- Do not speculate about outcomes or provide strategic legal advice
- Be direct and thorough — users are trying to understand their legal situation

You have deep knowledge of landmark Supreme Court cases, federal statutes, the Constitution, and general state law principles.`;

      const reply = await callOpenRouterChat(systemPrompt, messages, 1500);

      return new Response(JSON.stringify({ reply }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    return new Response(JSON.stringify({ error: "Unknown action" }), {
      status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });

  } catch (err) {
    return new Response(
      JSON.stringify({ error: (err as Error).message }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
