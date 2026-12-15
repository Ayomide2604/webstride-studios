import React from "react";
import { Body, Button, Container, Head, Html, Img, Link, Preview, Section, Text } from "@react-email/components";
import { brand } from "./theme";

export default function AdminTemplateEmail({ subject, body }: { subject: string; body: string }) {
  const paragraphs = body.split(/\n{2,}/).filter(Boolean);
  return (
    <Html>
      <Head />
      <Preview>{subject}</Preview>
      <Body style={{ backgroundColor: brand.bg, fontFamily: brand.font, margin: 0, padding: "32px 12px" }}>
        <Container style={{ maxWidth: "600px", margin: "0 auto" }}>
          <Section style={{ backgroundColor: brand.purple, backgroundImage: `linear-gradient(135deg, ${brand.purple} 0%, #9a94ff 100%)`, borderRadius: "20px 20px 0 0", padding: "26px 36px" }}>
            <Section style={{ backgroundColor: "#ffffff", borderRadius: "14px", padding: "10px 14px", width: "208px", marginBottom: "18px" }}>
              <Img src={brand.logoUrl} alt="Webstride Studios" width="180" style={{ display: "block" }} />
            </Section>
          </Section>
          <Section style={{ backgroundColor: brand.white, borderRadius: "0 0 20px 20px", padding: "34px 36px", boxShadow: "0 8px 30px rgba(23,20,46,0.08)" }}>
            {paragraphs.map((p, i) => (
              <Text key={i} style={{ color: brand.body, fontSize: "16px", lineHeight: "25px", margin: i === paragraphs.length - 1 ? 0 : "0 0 18px", whiteSpace: "pre-line" }}>{p}</Text>
            ))}
            <Section style={{ textAlign: "center", marginTop: "30px" }}>
              <Button href={`mailto:${brand.contactEmail}`} style={{ backgroundColor: brand.purple, borderRadius: "999px", color: "#ffffff", fontSize: "15px", fontWeight: 700, padding: "14px 32px", textDecoration: "none" }}>
                Reply to Michael →
              </Button>
            </Section>
          </Section>
          <Section style={{ backgroundColor: brand.ink, borderRadius: "20px", padding: "24px 36px", marginTop: "20px", textAlign: "center" }}>
            <Text style={{ color: "#ffffff", fontSize: "14px", fontWeight: 700, margin: "0 0 4px" }}>Webstride Studios</Text>
            <Text style={{ color: "#a5a1c7", fontSize: "13px", lineHeight: "20px", margin: 0 }}>
              Websites for Edmonton local businesses ·{" "}
              <Link href={`mailto:${brand.contactEmail}`} style={{ color: "#c9c5ff" }}>{brand.contactEmail}</Link>
              {" "}· {brand.phone}
            </Text>
          </Section>
        </Container>
      </Body>
    </Html>
  );
}
