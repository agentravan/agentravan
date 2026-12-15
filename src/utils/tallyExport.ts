import { SCHOOL, classLabel, splitFeeHeads } from "@/data/mockSchoolData";
import type { Payment, Student } from "@/data/types";

function esc(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function tallyDate(iso: string): string {
  return iso.slice(0, 10).replace(/-/g, "");
}

function amt(n: number): string {
  return n.toFixed(2);
}

/**
 * Builds a Tally Prime / Tally.ERP 9 compatible XML import file with one
 * Receipt voucher per fee payment.
 *
 * Convention used by Tally XML: a debit entry carries ISDEEMEDPOSITIVE=Yes
 * and a negative AMOUNT; credit entries carry ISDEEMEDPOSITIVE=No and a
 * positive AMOUNT. Each voucher debits the bank (or cash) ledger and credits
 * the four fee-income ledgers.
 *
 * Import in Tally: Gateway of Tally > Import > Transactions > select file.
 * Ledgers named here must already exist in the company (or be created once).
 */
export function buildTallyXml(payments: Payment[], students: Map<string, Student>): string {
  const vouchers = payments
    .map((p) => {
      const s = students.get(p.studentId);
      const studentLabel = s ? `${s.name} (${s.id}, Class ${classLabel(s.classLevel, s.section)})` : p.studentId;
      const debitLedger = p.mode === "Cash" ? SCHOOL.cashLedger : SCHOOL.bankLedger;
      const heads = splitFeeHeads(p.amount);
      const credits = heads
        .filter((h) => h.amount > 0)
        .map(
          (h) => `          <ALLLEDGERENTRIES.LIST>
            <LEDGERNAME>${esc(h.ledger)}</LEDGERNAME>
            <ISDEEMEDPOSITIVE>No</ISDEEMEDPOSITIVE>
            <AMOUNT>${amt(h.amount)}</AMOUNT>
          </ALLLEDGERENTRIES.LIST>`,
        )
        .join("\n");
      const bankAlloc =
        p.mode === "Cash"
          ? ""
          : `
            <BANKALLOCATIONS.LIST>
              <DATE>${tallyDate(p.paidAt)}</DATE>
              <INSTRUMENTDATE>${tallyDate(p.paidAt)}</INSTRUMENTDATE>
              <TRANSACTIONTYPE>${p.mode === "Cheque" ? "Cheque/DD" : "e-Fund Transfer"}</TRANSACTIONTYPE>
              <PAYMENTFAVOURING>${esc(SCHOOL.trust)}</PAYMENTFAVOURING>
              <INSTRUMENTNUMBER>${esc(p.ref)}</INSTRUMENTNUMBER>
              <AMOUNT>-${amt(p.amount)}</AMOUNT>
            </BANKALLOCATIONS.LIST>`;
      return `      <TALLYMESSAGE xmlns:UDF="TallyUDF">
        <VOUCHER VCHTYPE="Receipt" ACTION="Create" OBJVIEW="Accounting Voucher View">
          <DATE>${tallyDate(p.paidAt)}</DATE>
          <EFFECTIVEDATE>${tallyDate(p.paidAt)}</EFFECTIVEDATE>
          <VOUCHERTYPENAME>Receipt</VOUCHERTYPENAME>
          <VOUCHERNUMBER>${esc(p.id)}</VOUCHERNUMBER>
          <REFERENCE>${esc(p.ref)}</REFERENCE>
          <PARTYLEDGERNAME>${esc(debitLedger)}</PARTYLEDGERNAME>
          <PERSISTEDVIEW>Accounting Voucher View</PERSISTEDVIEW>
          <NARRATION>${esc(`${p.quarter} fee received from ${studentLabel} via ${p.mode} (${p.ref})`)}</NARRATION>
          <ALLLEDGERENTRIES.LIST>
            <LEDGERNAME>${esc(debitLedger)}</LEDGERNAME>
            <ISDEEMEDPOSITIVE>Yes</ISDEEMEDPOSITIVE>
            <AMOUNT>-${amt(p.amount)}</AMOUNT>${bankAlloc}
          </ALLLEDGERENTRIES.LIST>
${credits}
        </VOUCHER>
      </TALLYMESSAGE>`;
    })
    .join("\n");

  return `<?xml version="1.0" encoding="UTF-8"?>
<ENVELOPE>
  <HEADER>
    <TALLYREQUEST>Import Data</TALLYREQUEST>
  </HEADER>
  <BODY>
    <IMPORTDATA>
      <REQUESTDESC>
        <REPORTNAME>Vouchers</REPORTNAME>
        <STATICVARIABLES>
          <SVCURRENTCOMPANY>${esc(SCHOOL.trust)}</SVCURRENTCOMPANY>
        </STATICVARIABLES>
      </REQUESTDESC>
      <REQUESTDATA>
${vouchers}
      </REQUESTDATA>
    </IMPORTDATA>
  </BODY>
</ENVELOPE>
`;
}
