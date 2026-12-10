export interface SampleContract {
  id: string;
  title: string;
  fileName: string;
  category: string;
  summary: string;
  wordHint: string;
  text: string;
}

export const SAMPLE_CONTRACTS: SampleContract[] = [
  {
    id: "sample-saas-msa",
    title: "Enterprise SaaS Master Services Agreement",
    fileName: "Vertex_Cloud_SaaS_MSA_2026.txt",
    category: "SaaS & Vendor",
    summary: "Vendor-drafted MSA featuring an evergreen auto-renewal window, unilateral pricing updates, and asymmetric liability caps.",
    wordHint: "9 sections · Commercial risks",
    text: `MASTER SERVICES AGREEMENT

This Master Services Agreement ("Agreement") is entered into as of March 15, 2026 ("Effective Date"), by and between Vertex Cloud Systems Inc., a Delaware corporation ("Provider"), and Northstar Logistics Group LLC, a California limited liability company ("Customer").

1. SCOPE OF SERVICES AND ACCESS
1.1 Platform Subscription. Subject to timely payment of all Fees, Provider grants Customer a non-exclusive, non-transferable right to access and use the "Vertex Supply Chain Intelligence Platform" during the Term solely for Customer's internal business operations up to 150 named seats.
1.2 Unilateral Modification. Provider reserves the right, in its sole discretion, to modify the Platform features, service level metrics, or these Terms of Service at any time without prior notice, and continued use constitutes binding acceptance of such modified terms.

2. FEES, PAYMENT, AND ESCALATION
2.1 Subscription Fees. Customer shall pay an annual subscription fee of $144,000 USD, invoiced annually in advance and payable within fifteen (15) days of invoice date. Late payments shall accrue interest at 1.5% per month or the maximum rate permitted by law.
2.2 Renewal Price Escalation. Upon each renewal term, Provider may increase the Subscription Fees by up to 12% over the prior term's fees without requiring Customer's written sign-off.

3. TERM AND AUTO-RENEWAL
3.1 Initial Term. This Agreement commences on the Effective Date and continues for an initial period of twenty-four (24) months ("Initial Term").
3.2 Evergreen Auto-Renewal. Thereafter, this Agreement shall automatically renew for successive twelve (12) month periods unless Customer delivers written notice of non-renewal at least ninety (90) days prior to the end of the then-current term.
3.3 Early Termination Acceleration. Customer may not terminate for convenience. If Provider terminates for Customer's breach, all remaining unpaid Fees for the balance of the then-current Term shall become immediately due and payable as liquidated damages.

4. DATA OWNERSHIP AND CONFIDENTIALITY
4.1 "Confidential Information" means all non-public business, technical, or pricing information disclosed by one party to the other, excluding information already public through no fault of the receiving party.
4.2 Aggregated Usage License. Customer grants Provider a perpetual, irrevocable, worldwide, royalty-free license to collect, analyze, and commercialize de-identified telemetry and operational metrics derived from Customer Data to improve Provider's models and commercial offerings.

5. INTELLECTUAL PROPERTY AND WORK PRODUCT
5.1 Any custom integration scripts, connectors, or configurations created by Provider during onboarding shall remain the sole and exclusive Intellectual Property of Provider, even if paid for by Customer under a Statement of Work.

6. INDEMNIFICATION
6.1 Customer Indemnity. Customer shall defend, indemnify, and hold harmless Provider, its affiliates, and its officers from and against any and all third-party claims, damages, fines, and legal fees arising out of Customer's use of the Platform, Customer Data, or breach of this Agreement, without any monetary cap.
6.2 Provider Indemnity. Provider shall indemnify Customer solely against direct third-party US patent infringement claims up to a maximum aggregate cap of $50,000 USD.

7. LIMITATION OF LIABILITY
7.1 Liability Cap. IN NO EVENT SHALL PROVIDER'S AGGREGATE LIABILITY ARISING OUT OF OR RELATED TO THIS AGREEMENT EXCEED THE FEES ACTUALLY PAID BY CUSTOMER IN THE THREE (3) MONTHS IMMEDIATELY PRECEDING THE EVENT GIVING RISE TO LIABILITY.
7.2 Customer Exclusions. The foregoing cap and exclusion of consequential damages shall not apply to Customer's payment obligations or Customer's indemnification obligations under Section 6.1.

8. NON-SOLICITATION
8.1 During the Term and for twenty-four (24) months thereafter, Customer shall not directly or indirectly solicit or hire any employee or contractor of Provider. Breach of this Section 8.1 obligates Customer to pay Provider a placement fee equal to 100% of such employee's annual compensation.

9. GOVERNING LAW AND BINDING ARBITRATION
9.1 This Agreement is governed by the laws of the State of Delaware. Any dispute shall be resolved exclusively by binding arbitration in Wilmington, Delaware, and both parties waive any right to a jury trial or class action.`,
  },
  {
    id: "sample-mutual-nda",
    title: "Mutual Non-Disclosure Agreement",
    fileName: "Horizon_BioLabs_Mutual_NDA.txt",
    category: "Confidentiality",
    summary: "Bilateral NDA for joint R&D evaluation with a 5-year confidentiality tail, residuals clause, and injunctive relief.",
    wordHint: "7 sections · IP & residuals check",
    text: `MUTUAL NON-DISCLOSURE AGREEMENT

This Mutual Non-Disclosure Agreement ("Agreement") is made effective as of April 2, 2026 ("Effective Date"), between Horizon BioLabs Ltd., a corporation organized in Massachusetts ("Horizon"), and Pacific Robotics Corp., a California corporation ("Pacific").

1. PURPOSE
The parties wish to exchange certain confidential technical and commercial information solely to evaluate a potential robotic lab automation partnership ("Purpose").

2. DEFINITION OF CONFIDENTIAL INFORMATION
"Confidential Information" means any non-public technical data, trade secrets, prototypes, source code, clinical workflows, financial projections, or business plans disclosed in written, oral, or electronic form that is marked confidential or would reasonably be understood as confidential given the nature of the disclosure.

3. OBLIGATIONS AND STANDARD OF CARE
Each receiving party shall protect the disclosing party's Confidential Information using at least the same degree of care it uses for its own confidential information of similar sensitivity, and never less than reasonable care. Access shall be restricted to employees, legal counsel, and contractors who have a strict need to know for the Purpose and are bound by written confidentiality obligations at least as protective as this Agreement.

4. EXCLUSIONS
Confidential Information does not include information that: (a) becomes publicly available without breach of this Agreement; (b) was lawfully known to the receiving party prior to disclosure as shown by contemporaneous written records; (c) is independently developed without reference to the disclosing party's Confidential Information; or (d) is received from a third party without breach of any duty.

5. RESIDUALS CLAUSE
Notwithstanding Section 3, a receiving party shall be free to use for any purpose the Residuals resulting from access to Confidential Information. "Residuals" means information in intangible form retained in the unaided memories of persons who have had access to Confidential Information, including ideas, concepts, know-how, or techniques.

6. TERM AND RETURN OF MATERIALS
6.1 This Agreement remains in effect for two (2) years from the Effective Date, unless terminated earlier upon thirty (30) days' written notice.
6.2 Confidentiality obligations under Section 3 shall survive expiration or termination for five (5) years, and indefinitely with respect to trade secrets. Upon written request, the receiving party shall certify destruction or return of all Confidential Information within fifteen (15) business days.

7. REMEDIES AND GOVERNING LAW
Each party acknowledges that unauthorized disclosure may cause irreparable harm for which monetary damages are inadequate, entitling the disclosing party to seek immediate injunctive relief in any court of competent jurisdiction without posting bond. This Agreement is governed by the laws of the State of California, with exclusive venue in San Francisco County.`,
  },
  {
    id: "sample-employment-ip",
    title: "Senior Engineer Employment & IP Agreement",
    fileName: "Kestrel_AI_Offer_IP_Agreement.txt",
    category: "Employment & IP",
    summary: "Full-time offer & PIIA featuring broad invention assignment, post-employment non-compete, and 4-year equity cliff.",
    wordHint: "7 sections · Invention assignment",
    text: `EXECUTIVE EMPLOYMENT AND PROPRIETARY INVENTIONS AGREEMENT

This Employment Agreement ("Agreement") is entered into on May 1, 2026 ("Start Date"), between Kestrel Systems Inc. ("Company") and Maya Patel ("Employee").

1. POSITION AND COMPENSATION
1.1 Role. Employee is hired as Principal Distributed Systems Engineer, reporting to the Chief Technology Officer. Employment is strictly at-will and may be terminated by either party at any time, with or without cause or advance notice.
1.2 Base Salary and Bonus. Company shall pay Employee an annual base salary of $215,000 USD, payable bi-weekly, plus an annual discretionary target bonus of up to 15% based on Company and individual performance, contingent upon Employee remaining actively employed on the bonus payout date.

2. EQUITY GRANT
2.1 Subject to Board approval, Employee will be granted options to purchase 40,000 shares of Common Stock vesting over four (4) years: 25% after twelve (12) months of continuous service, and 1/48th monthly thereafter. No accelerated vesting applies upon termination without cause or change of control.

3. CONFIDENTIALITY
3.1 Employee agrees during and indefinitely after employment to hold in strict confidence all Company trade secrets, customer lists, pricing models, and unreleased product roadmaps.

4. ASSIGNMENT OF INVENTIONS (WORK MADE FOR HIRE)
4.1 Broad Assignment. Employee hereby irrevocably assigns to Company all right, title, and interest worldwide in any and all inventions, software code, algorithms, designs, and works of authorship ("Inventions") conceived, developed, or reduced to practice by Employee, whether alone or jointly with others, during the period of employment—whether during or outside normal working hours and whether or not using Company equipment—that relate to Company's actual or demonstrably anticipated business or research.
4.2 Prior Inventions. Employee must attach Schedule A listing all prior inventions to exclude them; failure to list a prior invention creates a rebuttable presumption of Company ownership.

5. RESTRICTIVE COVENANTS
5.1 Non-Competition. During employment and for twelve (12) months immediately following termination for any reason, Employee shall not directly or indirectly work for, advise, or invest in any business anywhere in North America or Europe that develops enterprise workflow software competitive with Company.
5.2 Non-Solicitation. For eighteen (18) months post-termination, Employee shall not solicit any Company employee or customer.

6. DISPUTE RESOLUTION
6.1 All claims arising from employment or termination shall be resolved by final and binding individual arbitration under JAMS rules. Employee waives any right to bring or participate in a class or collective action.

7. GOVERNING LAW
7.1 This Agreement is governed by the laws of the State of New York.`,
  },
];
