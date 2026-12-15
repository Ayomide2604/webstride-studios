import React from "react";
import { Body, Container, Head, Html, Img, Link, Preview, Section, Text } from "@react-email/components";
import { brand } from "./theme";

export interface BillingLineItem { description: string; amount: number }
export interface BillingData {
  invoiceNumber: string;
  clientName: string;
  description?: string;
  lineItems: BillingLineItem[];
  subtotal: number;
  gstRate: number; // percent, e.g. 5 = 5%
  gstAmount: number;
  total: number;
  issueDate?: string;
  dueDate?: string | null;
  paidAt?: string | null;
  paymentMethod?: string | null;
  notes?: string | null;
}

export const cad = (n: number) =>
  new Intl.NumberFormat("en-CA", { style: "currency", currency: "CAD" }).format(Number(n) || 0);

export const fmtDate = (d?: string | null) =>
  d ? new Date(String(d).slice(0, 10) + "T00:00:00").toLocaleDateString("en-CA", { month: "long", day: "numeric", year: "numeric" }) : "—";

// Shared branded shell for invoice + receipt emails:
// white PNG logo on purple gradient header, white card, dark footer.
export function BillingShell({ preview, badge, badgeColor, title, intro, data, children }: {
  preview: string;
  badge: string;
  badgeColor: string;
  title: string;
  intro: string;
  data: BillingData;
  children?: React.ReactNode;
}) {
  const rows: Array<[string, string]> = [
    ["Invoice", data.invoiceNumber],
    ["Billed to", data.clientName || "—"],
    ...(data.issueDate ? [["Issue date", fmtDate(data.issueDate)] as [string, string]] : []),
    ...(data.dueDate ? [["Due date", fmtDate(data.dueDate)] as [string, string]] : []),
    ...(data.paidAt ? [["Paid", fmtDate(data.paidAt)] as [string, string]] : []),
    ...(data.paymentMethod ? [["Payment method", data.paymentMethod] as [string, string]] : []),
  ];
  const cell: React.CSSProperties = { padding: "10px 14px", fontSize: "14px", color: brand.body, borderBottom: `1px solid ${brand.border}` };
  return (
    <Html>
      <Head />
      <Preview>{preview}</Preview>
      <Body style={{ backgroundColor: brand.bg, fontFamily: brand.font, margin: 0, padding: "32px 12px" }}>
        <Container style={{ maxWidth: "600px", margin: "0 auto" }}>
          <Section style={{ backgroundColor: brand.purple, backgroundImage: `linear-gradient(135deg, ${brand.purple} 0%, #9a94ff 100%)`, borderRadius: "20px 20px 0 0", padding: "26px 36px" }}>
            <Img src={brand.logoUrl} alt="Webstride Studios" width="180" style={{ display: "block", marginBottom: "18px" }} />
            <Text style={{ display: "inline-block", backgroundColor: badgeColor, color: "#ffffff", borderRadius: "999px", padding: "5px 14px", fontSize: "12px", fontWeight: 700, letterSpacing: "1px", margin: 0 }}>{badge}</Text>
          </Section>
          <Section style={{ backgroundColor: brand.white, borderRadius: "0 0 20px 20px", padding: "34px 36px", boxShadow: "0 8px 30px rgba(23,20,46,0.08)" }}>
            <Text style={{ color: brand.ink, fontSize: "24px", fontWeight: 800, margin: "0 0 10px" }}>{title}</Text>
            <Text style={{ color: brand.body, fontSize: "16px", lineHeight: "25px", margin: "0 0 22px", whiteSpace: "pre-line" }}>{intro}</Text>

            <Section style={{ backgroundColor: brand.lavenderSoft, borderRadius: "14px", padding: "6px 8px", marginBottom: "22px" }}>
              <table width="100%" cellPadding="0" cellSpacing="0" role="presentation">
                <tbody>
                  {rows.map(([k, v]) => (
                    <tr key={k}>
                      <td style={{ ...cell, color: brand.muted, fontWeight: 700, width: "42%" }}>{k}</td>
                      <td style={{ ...cell, textAlign: "right", fontWeight: 600 }}>{v}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </Section>

            <table width="100%" cellPadding="0" cellSpacing="0" role="presentation" style={{ marginBottom: "6px" }}>
              <tbody>
                {data.lineItems.map((item, i) => (
                  <tr key={i}>
                    <td style={cell}>{item.description}</td>
                    <td style={{ ...cell, textAlign: "right", whiteSpace: "nowrap" }}>{cad(item.amount)}</td>
                  </tr>
                ))}
                <tr>
                  <td style={{ ...cell, color: brand.muted }}>Subtotal</td>
                  <td style={{ ...cell, textAlign: "right" }}>{cad(data.subtotal)}</td>
                </tr>
                {data.gstRate > 0 ? (
                  <tr>
                    <td style={{ ...cell, color: brand.muted }}>GST ({data.gstRate}%)</td>
                    <td style={{ ...cell, textAlign: "right" }}>{cad(data.gstAmount)}</td>
                  </tr>
                ) : null}
                <tr>
                  <td style={{ padding: "14px", fontSize: "17px", fontWeight: 800, color: brand.ink }}>Total (CAD)</td>
                  <td style={{ padding: "14px", fontSize: "17px", fontWeight: 800, color: brand.purpleDark, textAlign: "right" }}>{cad(data.total)}</td>
                </tr>
              </tbody>
            </table>

            {data.notes ? (
              <Text style={{ color: brand.muted, fontSize: "14px", lineHeight: "21px", margin: "10px 0 0", whiteSpace: "pre-line" }}>{data.notes}</Text>
            ) : null}
            {children}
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
