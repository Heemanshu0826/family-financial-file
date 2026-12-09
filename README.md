# Family Financial File

A responsive, local-first personal and family financial emergency dossier built with React, TypeScript, Vite, and Tailwind CSS.

## Modules
- **Mobile Number + OTP Verification**: Local mobile number sign-in flow with registered family member recognition, auto-lock inactivity timer, and activity audit log.
- **Dashboard**: Overview of total life/health insurance cover, assets & net worth, loans/EMIs, nomination readiness score, asset allocation, and upcoming renewals.
- **Insurance Policies**: Track LIC, Health, Term, and Motor/Other policies with policy numbers, sum assured, premiums, due/maturity dates, nominees, and one-click due-date advancement.
- **Bank & Investments**: Manage Bank, FD, Demat, Mutual Fund/SIP, and PPF/EPF/NPS accounts with account/folio/UAN/PRAN numbers, holders, balances, and nominees.
- **Loans, EMIs & Budget**: Track active loans, EMI due days, loan protection flags, and monthly household cashflow.
- **Trusted Contacts**: Directory for family members, CA, financial advisor, lawyer, insurance agents, bank RM, and employer HR.
- **Nomination Checker**: Audits all policies and accounts for missing or incomplete (<100%) nominations with inline assignment.
- **Emergency "What To Do" Guide**: Printable one-page emergency action sheet synced live with vault locations, contacts, liquid accounts, policies, EMIs, and phased checklist.
- **Renewal Calendar & Reminders**: Monthly grid calendar, upcoming timeline, custom reminders, and `.ics` calendar export.
- **Profile & Security**: Update owner details, re-verify mobile numbers, manage authorized family logins, and export/import JSON backups.

## Local Development

```bash
npm install
npm run dev
```

Build for production:

```bash
npm run build
```
