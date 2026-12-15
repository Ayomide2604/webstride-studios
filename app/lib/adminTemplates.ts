export interface TemplateVars { name?: string; business?: string; plan?: string; estimate?: string; }
export const adminTemplates = [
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
];
export function fillTemplate(text: string, vars: TemplateVars): string {
  return text
    .replaceAll("{{name}}", vars.name?.split(" ")[0] || "there")
    .replaceAll("{{business}}", vars.business || "your business")
    .replaceAll("{{plan}}", vars.plan || "Starter — $49/month")
    .replaceAll("{{estimate}}", vars.estimate || "to be confirmed");
}
export const leadStatuses = ["new", "contacted", "quote_sent", "won", "lost"] as const;
