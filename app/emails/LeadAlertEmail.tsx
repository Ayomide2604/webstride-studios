import React from "react";
import {
  Body, Button, Container, Head, Hr, Html, Img, Link, Preview, Section, Text,
} from "@react-email/components";
import { brand, LeadData } from "./theme";

export default function LeadAlertEmail({ lead }: { lead: LeadData }) {
  const { name, business, email, phone, type, plan, extras = [], estimateLine, message } = lead;
  return (
    <Html>
      <Head />
      <Preview>{`New lead: ${business}${plan ? ` — ${plan}` : ""}`}</Preview>
      <Body style={{ backgroundColor: brand.bg, fontFamily: brand.font, margin: 0, padding: "32px 12px" }}>
        <Container style={{ maxWidth: "600px", margin: "0 auto" }}>
          {/* Gradient header */}
          <Section style={{ backgroundColor: brand.purple, backgroundImage: `linear-gradient(135deg, ${brand.purple} 0%, #9a94ff 100%)`, borderRadius: "20px 20px 0 0", padding: "28px 36px" }}>
            <Section style={{ backgroundColor: "#ffffff", borderRadius: "14px", padding: "10px 14px", width: "208px", marginBottom: "18px" }}>
              <Img src={brand.logoUrl} alt="Webstride Studios" width="180" style={{ display: "block" }} />
            </Section>
            <Text style={{ color: "#ffffff", fontSize: "26px", fontWeight: 800, lineHeight: "32px", margin: "0 0 6px" }}>🎉 New lead</Text>
            <Text style={{ color: "#e9e7ff", fontSize: "15px", lineHeight: "22px", margin: 0 }}>
              {business} just asked about a website.
            </Text>
          </Section>

          {/* Card */}
          <Section style={{ backgroundColor: brand.white, borderRadius: "0 0 20px 20px", padding: "32px 36px", boxShadow: "0 8px 30px rgba(23,20,46,0.08)" }}>
            {/* Pill badges */}
            <Section style={{ marginBottom: "24px" }}>
              {plan ? (
                <span style={{ display: "inline-block", backgroundColor: brand.lavender, color: brand.purpleDark, borderRadius: "999px", padding: "6px 14px", fontSize: "13px", fontWeight: 700, marginRight: "8px" }}>
                  {plan}
                </span>
              ) : null}
              {estimateLine ? (
                <span style={{ display: "inline-block", backgroundColor: brand.greenBg, color: brand.green, borderRadius: "999px", padding: "6px 14px", fontSize: "13px", fontWeight: 700 }}>
                  Est. {estimateLine}
                </span>
              ) : null}
            </Section>

            {/* Detail rows */}
            {[
              ["👤 Name", name],
              ["🏢 Business", business],
              ...(type ? [["🧰 Business type", type]] : []),
              ["✉️ Email", email],
              ...(phone ? [["📞 Phone", phone]] : []),
              ...(extras.length ? [["✨ Extras", extras.join(", ")]] : []),
            ].map(([label, value]) => (
              <Section key={label} style={{ borderBottom: `1px solid ${brand.border}`, padding: "12px 0" }}>
                <Text style={{ color: brand.muted, fontSize: "12px", fontWeight: 700, letterSpacing: "0.06em", textTransform: "uppercase", margin: "0 0 3px" }}>{label}</Text>
                <Text style={{ color: brand.ink, fontSize: "16px", fontWeight: 600, lineHeight: "22px", margin: 0 }}>{value}</Text>
              </Section>
            ))}

            {message ? (
              <Section style={{ backgroundColor: brand.lavenderSoft, borderRadius: "14px", padding: "18px 20px", marginTop: "24px" }}>
                <Text style={{ color: brand.muted, fontSize: "12px", fontWeight: 700, letterSpacing: "0.06em", textTransform: "uppercase", margin: "0 0 8px" }}>💬 What they need</Text>
                <Text style={{ color: brand.body, fontSize: "15px", lineHeight: "23px", margin: 0 }}>{message}</Text>
              </Section>
            ) : null}

            <Section style={{ textAlign: "center", marginTop: "30px" }}>
              <Button href={`mailto:${email}`} style={{ backgroundColor: brand.purple, borderRadius: "999px", color: "#ffffff", fontSize: "16px", fontWeight: 700, padding: "15px 36px", textDecoration: "none" }}>
                Reply to {name.split(" ")[0]} →
              </Button>
              <Text style={{ color: brand.muted, fontSize: "13px", margin: "16px 0 0" }}>
                Saved in Supabase · leads table · status: new
              </Text>
            </Section>
          </Section>

          {/* Dark footer */}
          <Section style={{ backgroundColor: brand.ink, borderRadius: "20px", padding: "24px 36px", marginTop: "20px", textAlign: "center" }}>
            <Text style={{ color: "#ffffff", fontSize: "14px", fontWeight: 700, margin: "0 0 4px" }}>Webstride Studios</Text>
            <Text style={{ color: "#a5a1c7", fontSize: "13px", lineHeight: "20px", margin: 0 }}>
              Websites for Edmonton local businesses ·{" "}
              <Link href={`mailto:${brand.contactEmail}`} style={{ color: "#c9c5ff" }}>{brand.contactEmail}</Link>
            </Text>
          </Section>
        </Container>
      </Body>
    </Html>
  );
}
