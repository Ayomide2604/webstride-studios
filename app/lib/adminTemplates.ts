export interface TemplateVars {
  name?: string;
  business?: string;
  plan?: string;
  estimate?: string;
  trade?: string;
  city?: string;
  mockup_link?: string;
}

// CASL footer for cold/outbound email: sender identification + a working
// unsubscribe mechanism (reply-based) + mailing-address line.
// TODO: replace "Edmonton, Alberta, Canada" with a full mailing address
// (street/PO box + postal code) before sending at any volume — CASL
// requires a valid postal address in commercial electronic messages.
const caslFooter =
  "—\nWebstride Studios · Edmonton, Alberta, Canada\n" +
  "Not interested? Reply \"unsubscribe\" and I won't email you again.";

export const adminTemplates = [
  { id: "custom", label: "Write your own", icon: "✏️",
    subject: "",
    body: "" },
  { id: "follow-up", label: "Follow-up", icon: "👋",
    subject: "Following up — website for {{business}}",
    body: "Hi {{name}},\n\nJust following up on your enquiry about a website for {{business}}. Happy to answer questions or walk you through what the {{plan}} plan would look like for you — no pressure at all.\n\nWould a quick 10-minute call this week work?\n\n— Michael, Webstride Studios" },
  { id: "quote", label: "Quote / proposal", icon: "📋",
    subject: "Your Webstride quote — {{business}}",
    body: "Hi {{name}},\n\nThanks for your patience. Based on what you shared, here's my recommendation for {{business}}:\n\nPlan: {{plan}}\nEstimate: {{estimate}}\n\nThat includes design, build, hosting setup, and getting you found on Google. Reply to this email to approve, ask questions, or tweak anything — happy to adjust.\n\n— Michael, Webstride Studios" },
  { id: "welcome", label: "Welcome", icon: "🎉",
    subject: "Welcome to Webstride Studios, {{name}}!",
    body: "Hi {{name}},\n\nWelcome aboard — excited to build the new website for {{business}}.\n\nNext step: I'll send a short list of what I need from you (logo, photos, services). Most sites launch within 1–2 weeks of getting those.\n\nAnything you need, just reply here.\n\n— Michael, Webstride Studios" },
  { id: "payment-reminder", label: "Payment reminder", icon: "💳",
    subject: "Friendly reminder — Webstride Studios",
    body: "Hi {{name}},\n\nA friendly reminder about your Webstride Studios payment for {{business}} ({{plan}}, {{estimate}}).\n\nIf you've already paid, please ignore this. Otherwise, reply and I'll resend the payment link.\n\nThanks!\n— Michael, Webstride Studios" },
  { id: "outbound_prospect", label: "Outbound prospect (local business)", icon: "📣",
    subject: "Free homepage mockup for {{business}}",
    body:
      "Hi {{name}},\n\n" +
      "I'm Michael with Webstride Studios here in Edmonton. I came across {{business}} and noticed you don't have a website yet — which can make you hard to find when people in {{city}} search Google for a {{trade}}.\n\n" +
      "I'd be happy to put together a free homepage mockup for {{business}}, no obligation. If you like it, plans start at $49/month including hosting, and I handle the whole setup. If not, no worries at all.\n\n" +
      "I actually drafted a quick mockup so you can see what I mean: {{mockup_link}}\n\n" +
      "Want me to send it over? Just reply to this email — or take a look at https://www.webstridestudios.ca first.\n\n" +
      "— Michael\nWebstride Studios\n\n" +
      caslFooter },
  { id: "outbound_followup", label: "Outbound follow-up (bump)", icon: "🔁",
    subject: "Quick bump — free mockup for {{business}}",
    body:
      "Hi {{name}},\n\n" +
      "Just floating this back up — happy to send over a free homepage mockup for {{business}} so you can see what a website could look like, no obligation. Plans start at $49/month including hosting if you ever want to go ahead.\n\n" +
      "Here's the mockup I drafted: {{mockup_link}}\n\n" +
      "Worth a look? Reply here, or see https://www.webstridestudios.ca\n\n" +
      "— Michael\nWebstride Studios\n\n" +
      caslFooter },
];

export const outboundTemplateIds = ["outbound_prospect", "outbound_followup"];

export function fillTemplate(text: string, vars: TemplateVars): string {
  const mockup = vars.mockup_link?.trim();
  // The mockup sentence is optional: drop any paragraph containing
  // {{mockup_link}} entirely when no link was provided, so the email
  // never goes out with a dangling placeholder.
  const cleaned = mockup
    ? text
    : text
        .split(/\n{2,}/)
        .filter((p) => !p.includes("{{mockup_link}}"))
        .join("\n\n");
  return cleaned
    .replaceAll("{{name}}", vars.name?.trim().split(" ")[0] || "there")
    .replaceAll("{{business}}", vars.business?.trim() || "your business")
    .replaceAll("{{plan}}", vars.plan || "Starter — $49/month")
    .replaceAll("{{estimate}}", vars.estimate || "to be confirmed")
    .replaceAll("{{trade}}", vars.trade?.trim() || "local business")
    .replaceAll("{{city}}", vars.city?.trim() || "Edmonton")
    .replaceAll("{{mockup_link}}", mockup || "");
}
export const leadStatuses = ["new", "contacted", "quote_sent", "won", "lost"] as const;
