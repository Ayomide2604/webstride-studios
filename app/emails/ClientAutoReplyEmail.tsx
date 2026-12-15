import React from "react";
import {
  Body, Button, Container, Head, Html, Img, Link, Preview, Section, Text,
} from "@react-email/components";
import { brand, LeadData } from "./theme";

export default function ClientAutoReplyEmail({ lead }: { lead: LeadData }) {
  const { name, business, plan, extras = [], estimateLine } = lead;
  const firstName = name.split(" ")[0];
  return (
    <Html>
      <Head />
      <Preview>Thanks for reaching out to Webstride Studios — here's what happens next.</Preview>
      <Body style={{ backgroundColor: brand.bg, fontFamily: brand.font, margin: 0, padding: "32px 12px" }}>
        <Container style={{ maxWidth: "600px", margin: "0 auto" }}>
          {/* Gradient header */}
          <Section style={{ backgroundColor: brand.purple, backgroundImage: `linear-gradient(135deg, ${brand.purple} 0%, #9a94ff 100%)`, borderRadius: "20px 20px 0 0", padding: "28px 36px" }}>
            <Section style={{ backgroundColor: "#ffffff", borderRadius: "14px", padding: "10px 14px", width: "208px", marginBottom: "18px" }}>
              <Img src={brand.logoUrl} alt="Webstride Studios" width="180" style={{ display: "block" }} />
            </Section>
            <Text style={{ color: "#ffffff", fontSize: "26px", fontWeight: 800, lineHeight: "32px", margin: "0 0 6px" }}>
              Thanks, {firstName}! 👋
            </Text>
            <Text style={{ color: "#e9e7ff", fontSize: "15px", lineHeight: "22px", margin: 0 }}>
              Your details for {business} are in.
            </Text>
          </Section>

          {/* Card */}
          <Section style={{ backgroundColor: brand.white, borderRadius: "0 0 20px 20px", padding: "32px 36px", boxShadow: "0 8px 30px rgba(23,20,46,0.08)" }}>
            <Text style={{ color: brand.body, fontSize: "16px", lineHeight: "25px", margin: "0 0 24px" }}>
              I'm Michael, founder of Webstride Studios here in Edmonton. Thanks for
              reaching out — I've got everything you sent, and I'll personally take
              a look.
            </Text>

            {/* What happens next */}
            <Section style={{ backgroundColor: brand.lavenderSoft, borderRadius: "14px", padding: "20px 22px", marginBottom: "24px" }}>
              <Text style={{ color: brand.ink, fontSize: "15px", fontWeight: 800, margin: "0 0 14px" }}>What happens next</Text>
              {[
                ["1️⃣", "I review your business and what you need"],
                ["2️⃣", "You get a reply within 1 business day with next steps"],
                ["3️⃣", "A clear, free quote — no pressure, no obligation"],
              ].map(([icon, step]) => (
                <Text key={step} style={{ color: brand.body, fontSize: "15px", lineHeight: "22px", margin: "0 0 10px" }}>
                  {icon}&nbsp;&nbsp;{step}
                </Text>
              ))}
            </Section>

            {/* Plan recap pills */}
            {plan ? (
              <Section style={{ marginBottom: "24px" }}>
                <Text style={{ color: brand.muted, fontSize: "12px", fontWeight: 700, letterSpacing: "0.06em", textTransform: "uppercase", margin: "0 0 10px" }}>You picked</Text>
                <span style={{ display: "inline-block", backgroundColor: brand.lavender, color: brand.purpleDark, borderRadius: "999px", padding: "6px 14px", fontSize: "13px", fontWeight: 700, marginRight: "8px" }}>
                  {plan}
                </span>
                {estimateLine ? (
                  <span style={{ display: "inline-block", backgroundColor: brand.greenBg, color: brand.green, borderRadius: "999px", padding: "6px 14px", fontSize: "13px", fontWeight: 700 }}>
                    Est. {estimateLine}
                  </span>
                ) : null}
                {extras.length ? (
                  <Text style={{ color: brand.body, fontSize: "14px", lineHeight: "21px", margin: "12px 0 0" }}>
                    Extras: {extras.join(", ")}
                  </Text>
                ) : null}
              </Section>
            ) : null}

            <Text style={{ color: brand.body, fontSize: "15px", lineHeight: "23px", margin: "0 0 26px" }}>
              Need anything in the meantime? Just reply to this email, or reach me
              directly:
            </Text>

            <Section style={{ textAlign: "center" }}>
              <Button href={`mailto:${brand.contactEmail}`} style={{ backgroundColor: brand.purple, borderRadius: "999px", color: "#ffffff", fontSize: "15px", fontWeight: 700, padding: "14px 30px", textDecoration: "none", marginRight: "10px" }}>
                ✉️ {brand.contactEmail}
              </Button>
              <Button href={`tel:${brand.phone.replace(/-/g, "")}`} style={{ backgroundColor: brand.white, border: `2px solid ${brand.purple}`, borderRadius: "999px", color: brand.purpleDark, fontSize: "15px", fontWeight: 700, padding: "12px 28px", textDecoration: "none" }}>
                📞 {brand.phone}
              </Button>
            </Section>

            <Text style={{ color: brand.muted, fontSize: "14px", lineHeight: "21px", textAlign: "center", margin: "26px 0 0" }}>
              While you wait, take a look at{" "}
              <Link href={brand.blogUrl} style={{ color: brand.purpleDark, fontWeight: 700 }}>our blog</Link>{" "}
              for plain-English tips on getting customers online.
            </Text>
          </Section>

          {/* Dark footer */}
          <Section style={{ backgroundColor: brand.ink, borderRadius: "20px", padding: "24px 36px", marginTop: "20px", textAlign: "center" }}>
            <Text style={{ color: "#ffffff", fontSize: "14px", fontWeight: 700, margin: "0 0 4px" }}>Webstride Studios</Text>
            <Text style={{ color: "#a5a1c7", fontSize: "13px", lineHeight: "20px", margin: 0 }}>
              Websites for Edmonton local businesses ·{" "}
              <Link href={brand.siteUrl} style={{ color: "#c9c5ff" }}>webstridestudios.ca</Link>
            </Text>
          </Section>
        </Container>
      </Body>
    </Html>
  );
}
