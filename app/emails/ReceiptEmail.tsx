import React from "react";
import { Section, Text } from "@react-email/components";
import { brand } from "./theme";
import { BillingShell, BillingData, cad } from "./BillingShell";

export type { BillingData };

// Sent automatically the moment an invoice / recurring payment is marked paid.
export default function ReceiptEmail({ data }: { data: BillingData }) {
  const firstName = (data.clientName || "").trim().split(/\s+/)[0];
  return (
    <BillingShell
      preview={`Receipt for invoice ${data.invoiceNumber} — ${cad(data.total)} paid. Thank you!`}
      badge="✓ PAID"
      badgeColor={brand.green}
      title="Payment received — thank you! 🎉"
      intro={`Hi${firstName ? ` ${firstName}` : ""},\n\nYour payment of ${cad(data.total)} for invoice ${data.invoiceNumber}${data.description ? ` (${data.description})` : ""} has been received. This email is your receipt — please keep it for your records.`}
      data={data}
    >
      <Section style={{ backgroundColor: brand.greenBg, borderRadius: "14px", padding: "18px 20px", marginTop: "24px" }}>
        <Text style={{ color: brand.ink, fontSize: "15px", fontWeight: 800, margin: "0 0 6px" }}>Balance due: $0.00</Text>
        <Text style={{ color: brand.body, fontSize: "14px", lineHeight: "22px", margin: 0 }}>
          Nothing further is owing on this invoice. Questions about this receipt? Just reply to this email.
        </Text>
      </Section>
      <Text style={{ color: brand.body, fontSize: "15px", lineHeight: "23px", margin: "24px 0 0" }}>
        Thanks for choosing Webstride Studios.\n— Michael
      </Text>
    </BillingShell>
  );
}
