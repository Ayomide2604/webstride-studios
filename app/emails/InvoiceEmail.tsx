import React from "react";
import { Section, Text } from "@react-email/components";
import { brand } from "./theme";
import { BillingShell, BillingData, cad, fmtDate } from "./BillingShell";

export type { BillingData };

export default function InvoiceEmail({ data }: { data: BillingData }) {
  const firstName = (data.clientName || "").trim().split(/\s+/)[0];
  return (
    <BillingShell
      preview={`Invoice ${data.invoiceNumber} from Webstride Studios — ${cad(data.total)} due${data.dueDate ? ` ${fmtDate(data.dueDate)}` : ""}`}
      badge="INVOICE"
      badgeColor="rgba(255,255,255,0.25)"
      title={`Invoice ${data.invoiceNumber}`}
      intro={`Hi${firstName ? ` ${firstName}` : ""},\n\nThanks for working with Webstride Studios. Here's your invoice${data.description ? ` for ${data.description}` : ""} — details below.`}
      data={data}
    >
      <Section style={{ backgroundColor: brand.lavender, borderRadius: "14px", padding: "18px 20px", marginTop: "24px" }}>
        <Text style={{ color: brand.ink, fontSize: "15px", fontWeight: 800, margin: "0 0 6px" }}>How to pay</Text>
        <Text style={{ color: brand.body, fontSize: "14px", lineHeight: "22px", margin: 0 }}>
          Interac e-Transfer to <strong>{brand.contactEmail}</strong> — please include invoice {data.invoiceNumber} in the message.
          {data.dueDate ? ` Payment is due by ${fmtDate(data.dueDate)}.` : ""}
          {" "}Questions? Just reply to this email.
        </Text>
      </Section>
      <Text style={{ color: brand.body, fontSize: "15px", lineHeight: "23px", margin: "24px 0 0" }}>
        — Michael, Webstride Studios
      </Text>
    </BillingShell>
  );
}
