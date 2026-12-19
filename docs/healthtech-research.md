# HealthTech research workflow

## Market Analysis Agent

`hermes chat -s healthtech-market-intelligence -q "Run a France-first market scan and save a dated draft" --oneshot`

The local knowledge base is `C:/Users/legra/Desktop/HERMES/WORKTODO/market-kb.md`. Keep private inputs and dated drafts in that directory, never in the web project. Start with the prior checkpoint and review the current scans by thesis and region. Look at HAS/ANS, DREES, French Tech, Bpifrance and French or EU lab and accelerator portfolios. Use EUR-Lex for EU rules, FDA/CMS for US comparisons, HSA/NMPA/PMDA in Asia, and CDSCO/NHA in India. Search PubMed, journal sites and trial registries for clinical evidence, Consensus for discovery when available, medRxiv/arXiv for preprints, and Espacenet/WIPO for patent families. Capture the exact identifier, date, claims, studied cohort, maturity and relevant outcome. A study, patent, market clearance and reimbursed deployment are different kinds of evidence.

Only retain signals that change diligence, business model, regulatory timing or realistic procurement. Compare named cohorts and definitions. Distinguish audited facts, company announcements, estimates and hypotheses, and share the next verification step. Forward specific quantitative decisions to Finance; no routine finance invocation.

## Finance, Investment & Private Equity Agent

`hermes chat -s healthtech-finance-diligence -q "Produce a public-source financial diligence memo for [issuer]; address [decision] as of [date]" --oneshot`

Start with issuer and counterparty disclosures/filings, reconcile legal-entity scope and periods, and separate equity, committed contractual consideration, and milestone potential. Require direct citations and numerator/denominator definitions for every metric. Leave unreported inputs and unsupported derived values null; preserve real zeroes. Show investment decision, outstanding evidence, risk sensitivities, and valuation scenarios only when appropriate. For PE transaction returns, model the actual waterfall, debt and fees separately; the simple tool does not handle these.

`node scripts/health-finance.mjs docs/examples/owkin-public-inputs.json` exercises the calculation layer. All amounts use a single currency; annual revenue and comparable prior revenue share a period, and cash burn is normalized monthly. Dollar-denominated public financing does not fill the cash or ARR fields. To run a labeled hypothetical scenario, specify actual assumptions in a separate input file and set `simplePariPassu` only when strictly applicable. Source diligence happens before calculating; the CLI does not source or validate financial disclosures. CLI outputs are not investment recommendations.

## Publication gate

1. Review the draft, open citations, check the exact claim/period, and record inaccessible sources as gaps. Do not copy private OneTab content or editorialize a search phrase as evidence.
2. Add the public brief, qualifying sourcing entries and approved financial memo to `js/researchData.js`. All named sources require direct HTTPS links. Review by intended use, sector and observable decision criteria. Reviewed briefs are dated and not affected by the terminal filters.
3. Run `node --test test/analytics.test.mjs` and `npm run verify`. Test mobile and desktop navigation Market → Memo → Sourcing. Check responsive CV and logo image loading without inventing CV data. Review the exact Git diff before staging.
4. Commit and push only approved paths; deploy with `npx vercel --prod --yes` from a clean linked checkout; check the production alias and render the actual pages on the live site. Scheduled draft work does not publish or deploy.

The initial linked report is the France-first briefing at `/#market`, the watchlist at `/#sourcing`, and the Owkin memo at `/#memos/owkin`. A local intake inventory tracks access gaps; linked company pages are discovery and disclosed evidence, not independent diligence or endorsements.
