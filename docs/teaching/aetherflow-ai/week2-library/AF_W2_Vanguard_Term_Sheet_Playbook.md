> **Kendry & Slate — document received**\
> **From:** Vanguard Emerging Growth LLP\
> **Received:** Mon 22 Feb 2027, 6:05 am AEDT\
> **Matter:** KS-2027-0112 AetherFlow AI\
> **About this document:** Vanguard's negotiation playbook for US Series A term sheets. It is written for Delaware companies and US law. K&S uses it to understand the commercial positions, not as authority on US law.\
> *Reproduced as received. K&S has not verified its contents. Fictional teaching document — not legal advice.*

---

# Series A Term Sheet Negotiation Playbook & Red-Line Assessment Matrix

**Jurisdiction:** State of Delaware (DGCL) & U.S. Federal Securities / Tax Law  
**Benchmark Framework:** National Venture Capital Association (NVCA) Model Legal Documents & *Venture Deals* (4th Edition)  
**Target Use:** Company Counsel & Founder Red-Line Assessment of Series A Memorandum of Terms

---

## 1. Jurisdictional & Regulatory Baseline (United States / Delaware)

Before red-lining commercial terms, counsel must verify that the Memorandum of Terms aligns with mandatory statutory and regulatory rules in Delaware and the United States:

* **Corporate Governance & Charter Mechanics (DGCL § 151 & § 242):** Under **DGCL § 151(a)**, economic preferences (dividends, liquidation preference, conversion rights, and anti-dilution) and special voting powers of Preferred Stock are legally unenforceable unless expressly stated in the Amended and Restated Certificate of Incorporation (the Charter). Under **DGCL § 242(b)(2)**, holders of a class of stock have a statutory right to vote separately as a class on amendments that adversely alter their special rights—though companies routinely opt out of § 242(b)(2) for authorized share increases so future financings are not held hostage by a single series.
* **Voting Agreements & Drag-Along Enforcement (DGCL § 218(c) & § 262):** Board seat designations and drag-along obligations are enforced via stockholder voting agreements under **DGCL § 218(c)**. Under Delaware case law (*Halpin v. Riverstone National, Inc.*), drag-along covenants must explicitly waive statutory appraisal rights under **DGCL § 262** and cap stockholder indemnification exposure at actual net proceeds received.
* **Contractual Duty to Negotiate (*SIGA Technologies* Risk):** Under *SIGA Technologies, Inc. v. PharmAthene, Inc.* (Del. 2013), an express or implied agreement in a term sheet to negotiate definitive agreements in good faith—even inside an otherwise "non-binding" term sheet—can expose a party to expectation damages if it re-trades material economic terms in bad faith. Counsel must explicitly disclaim any obligation to negotiate in good faith or consummate a financing.
* **Federal Securities Laws (Regulation D):** Series A Preferred Stock is issued as a private placement under **Section 4(a)(2)** and **Rule 506(b)** (or Rule 506(c)) of Regulation D under the Securities Act of 1933, restricting participation to Accredited Investors and requiring post-closing Form D and state Blue Sky filings.
* **Federal Tax Compliance (IRC § 409A, § 83(b), & § 1202):**
  * **IRC § 409A:** Series A preferred share pricing directly impacts the Fair Market Value (FMV) of Common Stock, requiring an updated 409A valuation immediately post-closing before issuing new employee options.
  * **IRC § 83(b):** Any restructuring or re-vesting of founder shares involving a new restricted stock issuance requires filing a fresh § 83(b) election within 30 calendar days.
  * **IRC § 1202 (QSBS):** Preserving Delaware C-Corp status and keeping aggregate gross assets under the statutory threshold ($75M under updated federal rules) preserves Qualified Small Business Stock capital gains exclusions for founders and investors.
* **National Security & Data Compliance (CFIUS & Outbound Investment):** Modern NVCA drafts include representations regarding Critical Technologies, Critical Infrastructure, and Sensitive Personal Data ("TID U.S. Business" status under **31 C.F.R. Part 800**) as well as U.S. Outbound Investment Security rules. Granting board, observer, or technical information rights to foreign investors in sensitive sectors can trigger mandatory CFIUS declarations.

---

## 2. Master Red-Line Negotiation Matrix

### Category A: Offering & Economic Terms

| Issue / Clause | Preferred Position (Company-Favorable) | Fall-Back Position (Market Standard / NVCA) | Not Acceptable (Walk-Away / Red Flag) | Statutory / Case Law & Red-Line Guidance |
| :--- | :--- | :--- | :--- | :--- |
| **1. Option Pool Sizing ("Option Pool Shuffle")** | Post-money option pool calculated *after* investment, or sized strictly to a bottom-up 12-month hiring plan (~8%–10%). | Included in Pre-Money Valuation, sized to a documented 18-month hiring plan (**10%–12%** unallocated post-closing). | Arbitrary 15%–20%+ post-money pool stuffed entirely into the pre-money valuation without hiring justification. | **Red-Line Check:** Ensure the definition of "Fully Diluted Capitalization" excludes future unallocated increases beyond the agreed percentage and specifies whether promised/pending grants count toward the pool. |
| **2. SAFE / Convertible Note Conversion** | Post-money SAFEs convert strictly per their written terms into Shadow Preferred Stock (Series A-1) with liquidation preference capped at actual cash invested, not the cap price. | SAFEs convert into Shadow Preferred Stock (Series A-1) matching original purchase price for liquidation preference, avoiding "phantom liquidation preference" overhang. | SAFEs convert into standard Series A Preferred carrying the full Series A Original Issue Price liquidation preference (giving SAFE holders a 2x–3x phantom liquidation overhang). | **DGCL § 151:** Create a separate sub-series ("Series A-1") in the Charter so SAFE holders receive a 1x liquidation preference equal to their actual SAFE investment amount. |
| **3. Liquidation Preference** | **1.0x Non-Participating Preferred** (investor takes 1x OIP *or* converts to Common, whichever is greater). | **1.0x Non-Participating Preferred** with automatic as-converted treatment in M&A waterfalls. | **Participating Preferred** ("double-dipping") with no cap, or any multiple greater than 1.0x (e.g., 1.5x or 2.0x). | **Red-Line Check:** Verify that a Deemed Liquidation Event triggers the waterfall only if not waived by the Requisite Holders, and confirm non-participating language explicitly cuts off further sharing after 1x payout. |
| **4. Dividends** | Non-cumulative dividends (6%–8% per annum) payable *only* when, as, and if declared by the Board. | Non-cumulative 8% dividend payable only if declared; no dividend on Common unless Preferred receives an equal as-converted dividend. | **Cumulative dividends** (accruing annually and compounding into the liquidation preference or conversion ratio). | **DGCL § 170:** Dividends are payable only out of surplus or net profits. Cumulative dividends act as a disguised interest rate and erode founder common equity every year. |
| **5. Anti-Dilution Protection** | No price-based anti-dilution protection (adjustments limited strictly to stock splits and dividends). | **Broad-Based Weighted Average** anti-dilution (including all common, preferred, and vested/unvested options in the denominator). | **Full-Ratchet** anti-dilution (repricing all Series A shares to the lowest down-round price regardless of shares issued) or Narrow-Based Weighted Average. | **Red-Line Check:** Confirm the formula includes all issued and reserved shares in the denominator and includes standard NVCA carve-outs (options, strategic/bank warrants, M&A). |
| **6. Redemption Rights** | None. Preferred stock is perpetual unless converted or liquidated. | None at Series A; if forced by institutional LPs, exercisable no earlier than **5–7 years** post-closing, paid in 3 annual installments, only out of legally available funds. | Mandatory redemption within 3–4 years, default interest penalties, or redemption triggered by a single minority investor. | **DGCL § 160:** A Delaware corporation cannot redeem stock if its capital is impaired. Strike redemption rights entirely in early-stage deals. |

---

### Category B: Control & Governance Terms

| Issue / Clause | Preferred Position (Company-Favorable) | Fall-Back Position (Market Standard / NVCA) | Not Acceptable (Walk-Away / Red Flag) | Statutory / Case Law & Red-Line Guidance |
| :--- | :--- | :--- | :--- | :--- |
| **7. Board of Directors Composition** | **3-person Board:** 2 Common (Founders) + 1 Preferred (Lead VC). | **4- or 5-person Board:** 2 Common (Founders) + 1 Preferred (Lead VC) + 1 Independent mutually agreed upon by Founders and Lead VC. | **2-2-1 Board** where Lead VC selects the Independent seat, or any structure giving investors immediate majority board control at Series A. | **DGCL § 141(a) & § 218(c):** Enforce via Voting Agreement. Tie Common seats to continuing service as CEO/officer so departed founders cannot retain board control indefinitely. |
| **8. Protective Provisions (Investor Vetoes)** | Narrow list limited strictly to actions that directly alter Series A rights, create senior/pari passu stock, or sell/liquidate the Company; voted as a **single combined Preferred class**. | Standard NVCA list (Charter/Bylaw changes adverse to Series A, senior/pari passu issuances, redemptions/dividends, M&A/liquidation, Board size changes, debt >$1M), voting as a single class. | Series-by-series vetoes (giving a small prior investor a hold-up veto), or operational vetoes over hiring/firing executives, annual budgets, or routine commercial contracts. | **DGCL § 242(b)(2):** Opt out of § 242(b)(2) for authorized share increases so future rounds aren't blocked by a single series. |
| **9. Drag-Along Rights** | Requires approval of: (1) the Board, (2) majority of Preferred, **AND** (3) majority of Common held by current employee/founder stockholders. | Requires Board approval + Requisite Preferred + majority of Founder/Employee Common; includes liability caps (capped at actual proceeds received) and no non-competes for non-employee investors. | Unilateral drag-along exercisable solely by Preferred Stockholders without Board or Common Stockholder approval. | **DGCL § 218(c) & *Halpin v. Riverstone*:** Drag-along covenants must explicitly waive statutory appraisal rights under **DGCL § 262** and cap stockholder indemnification liability at net deal proceeds. |
| **10. Founder Stock Vesting** | Full credit for time served since incorporation; no re-vesting; **100% single-trigger** or **100% double-trigger** acceleration on Change of Control. | 4-year vesting from original grant date (retaining accrued vesting credit), 1-year cliff, plus **100% double-trigger acceleration** (termination without Cause or resignation for Good Reason within 12 months of Change of Control). | Full reset of founder vesting clock to 0% at Series A closing, or zero acceleration upon post-acquisition termination. | **IRC § 83(b):** If any unvested shares are newly issued or restructured, founders must file new § 83(b) elections within 30 days to avoid ordinary income taxation. |

---

### Category C: Investor Rights, Diligence & Binding Process Clauses

| Issue / Clause | Preferred Position (Company-Favorable) | Fall-Back Position (Market Standard / NVCA) | Not Acceptable (Walk-Away / Red Flag) | Statutory / Case Law & Red-Line Guidance |
| :--- | :--- | :--- | :--- | :--- |
| **11. Pro-Rata / Preemptive Rights** | Limited strictly to **Major Investors** (e.g., $\ge\$1.0\text{M}$ invested), terminating upon IPO or M&A; includes a "Pay-to-Play" loss of rights if not exercised. | Granted to Major Investors ($\ge\$1.0\text{M}$ invested) on a pro-rata fully diluted basis, with standard NVCA carve-outs (ESOP, M&A, strategic partnerships). | "Super pro-rata" rights (right to buy >1x pro-rata share) or pro-rata rights granted to every small angel investor (creating administrative bottlenecks). | **Red-Line Check:** Ensure pro-rata rights can be waived for all Major Investors by the Requisite Holders so future lead VCs do not have to chase dozens of individual waivers. |
| **12. Registration & Information Rights** | Information rights limited to Major Investors (annual audited within 120 days, quarterly unaudited within 45 days); registration rights only post-IPO. | Standard NVCA S-1 (2 demands after 5 years / 180 days post-IPO), S-3 (2 per year), and Piggyback rights; monthly financials + annual budget for Major Investors. | Demand registration rights exercisable *prior* to an IPO (forcing the company public), or broad inspection/audit rights for minor investors without NDA protections. | **Securities Act of 1933:** Ensure all registration expenses (other than underwriting discounts) are capped and company obligation to file S-1 is excused during blackouts/material developments. |
| **13. Exclusivity / No-Shop (Binding)** | **15–21 days**, automatically terminating if Lead VC fails to deliver first drafts within 7 days or proposes any downward valuation adjustment. | **30 days** maximum, with an explicit "fiduciary/re-trade out" terminating exclusivity immediately if Lead VC attempts to alter valuation or material economic terms. | **45–90 days** exclusivity, binding break-up fees, or open-ended extensions tied to subjective investor satisfaction. | **Delaware Law (*SIGA* Risk):** Pair the 30-day No-Shop with an explicit disclaimer that neither party has a binding obligation to close or negotiate in good faith. |
| **14. Investor Legal Fees (Binding)** | Each party bears its own legal fees and expenses. | Company reimburses reasonable, documented Lead Investor counsel fees **capped at $35,000–$50,000**, payable **solely upon and contingent on Closing**. | Uncapped legal fee reimbursement, or obligation to pay investor legal fees if the deal fails to close. | **Red-Line Check:** Strike any obligation to pay fees prior to closing or if the investor walks away; require itemized invoices. |
| **15. National Security & Regulatory Compliance** | Standard representation that Company is not a "TID U.S. Business" under CFIUS; no foreign investor governance rights triggering mandatory filings. | Standard NVCA representations covering CFIUS (31 C.F.R. Part 800), Outbound Investment Security Program, and bulk sensitive data rules, qualified by Disclosure Schedules. | Unqualified strict-liability indemnities for foreign investor CFIUS clearances, or granting board/observer/information rights to restricted foreign entities. | **31 C.F.R. § 800.401:** If the syndicate includes foreign LPs or funds, verify whether access to "material nonpublic technical information" triggers a mandatory CFIUS declaration. |

---

## 3. Step-by-Step Red-Line Assessment Protocol

When reviewing an incoming draft Memorandum of Terms (such as **AetherFlow AI's Series A Term Sheet**), counsel should execute the following four-pass red-line protocol:

### Pass 1: Binding Clause & Liability Audit
1. **Verify Non-Binding Preamble:** Confirm that only *Expenses*, *Exclusivity/No-Shop*, *Confidentiality*, and *Governing Law* are binding, and add explicit *SIGA Technologies* disclaimer language stating that no duty to negotiate in good faith or close exists.
2. **Cap Exclusivity & Add Re-Trade Out:** Limit the No-Shop period to **30 calendar days** and insert an automatic termination clause if the Lead Investor lowers the pre-money valuation or materially degrades economic terms.
3. **Cap Legal Fee Reimbursement:** Ensure investor legal fee reimbursement is capped (e.g., **$45,000**) and payable **solely upon Closing**.

### Pass 2: Cap Table & Waterfall Stress Test
1. **Audit the Option Pool Shuffle:** Confirm the unallocated post-closing option pool is tied to a realistic hiring plan (e.g., **11.0%**) rather than an arbitrary 15%–20% figure.
2. **Verify SAFE Shadow Preferred Conversion:** Confirm converting SAFEs receive Series A-1 Shadow Preferred Stock with a 1x liquidation preference tied to their actual investment amount rather than the full Series A Original Issue Price ($3.75/share).
3. **Eliminate Double-Dipping & Ratchets:** Confirm **1x Non-Participating Preferred**, **Non-Cumulative Dividends**, **Broad-Based Weighted Average Anti-Dilution**, and **zero Redemption Rights**.

### Pass 3: Governance & Control Triage
1. **Verify Board Balance:** Confirm founders cannot be outvoted on Day 1 (e.g., 2 Founders + 1 Lead VC + 1 mutually agreed Independent director).
2. **Audit Protective Provisions:** Confirm all Preferred series vote together as a **single combined class** (majority threshold) and strike any operational vetoes over budgets, executive hiring, or ordinary-course contracts.
3. **Protect Founder Vesting & Drag-Along:** Ensure founders retain credit for time already vested, secure **100% double-trigger acceleration**, and require Common Stockholder majority approval alongside Board and Preferred approval to trigger a Drag-Along sale.

### Pass 4: Regulatory & Operational Feasibility Check
1. **Cross-Check Covenants:** Verify that D&O insurance minimums ($3M), financial reporting timelines (monthly/quarterly/annual), and audit requirements match the company's stage and budget.
2. **Screen Syndicate for CFIUS / Regulatory Triggers:** Confirm no foreign investor in the syndicate is receiving governance or technical access rights that would trigger a mandatory CFIUS filing or delay closing.