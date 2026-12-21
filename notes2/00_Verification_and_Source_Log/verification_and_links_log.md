# Verification and link resolution

21 December 2026 · Original HTTP GETs with redirects, no login. 42 IDs: 1 deferred, 1 title only and 44 supplied URLs across the other 40 IDs. Of the 44, 37 returned direct 200, one 301 → 200, five 403 and one connection failure. A 200 may be a storefront or challenge. HTTP results are session observations, not permanent availability. No paid report or authenticated product was assumed read. Letters preserve the order within multi-link entries.

| SRC | Original · GET | Page or issue | Title match / alternative · separate GET |
|---|---|---|---|
| SRC-01 | [input](https://www.seedtable.com) 403 | Generic domain; directory also challenged. | [seedtable.com](https://seedtable.com/companies) 403 |
| SRC-02 | [input](https://vcbacked.com) 200 | VCBacked.com is for sale · Parked .com, not the database. .co candidate blocked. | [www.vcbacked.co](https://www.vcbacked.co/startup-database) 403 |
| SRC-03 | [input](https://ec-europa.libguides.com/startups) ConnectionError | Connection failed; alternate EC library host and path match. | [ec-europa-eu.libguides.com](https://ec-europa-eu.libguides.com/startups-and-scaleups/data/find-more) 200 |
| SRC-04 | [input](https://www.oecd.org) 403 | Root and OECD publication challenged; use DOI below if available. | [www.oecd.org](https://www.oecd.org/en/publications/the-oecd-start-ups-database_be8e5317-en.html) 403 |
| SRC-05 | [input](https://www.f6s.com) 200 | Checking your browser · F6S returned a browser check, not the titled directory. | [global-startup.org](https://global-startup.org/en) 200 |
| SRC-06 | [input](https://www.statista.com) 200 | Statista - The Statistics Portal for Market Data, Market Research and Market S · Portal only. Premium tables not inspected. |  |
| SRC-07 | [input](https://explodingtopics.com) 200 | Exploding Topics - Discover the hottest new trends. · Generic, wrong publisher; DemandSage matches title. | [www.demandsage.com](https://www.demandsage.com/startup-statistics/) 200 |
| SRC-08 | [input](https://growthlist.co) 200 | Growth List - B2B Sales Leads · Generic, wrong publisher; Exploding Topics matches. | [explodingtopics.com](https://explodingtopics.com/blog/startup-databases) 200 |
| SRC-09 | [input](https://fitsmallbusiness.com) 200 | Fit Small Business: Get Your Business Into Shape! · Generic, wrong publisher; GrowthList matches. | [growthlist.co](https://growthlist.co/startup-statistics/) 200 |
| SRC-10 | [input](https://www.embroker.com/blog/startup-statistics/) 200 | 110 must-know startup statistics for 2025 · Public listicle; vintage matters. |  |
| SRC-11 | [input](https://lightcast.io) 200 | Lightcast · Lightcast root. TalentNeuron also matches this generic title; ambiguous. | [www.talentneuron.com](https://www.talentneuron.com/lp/labor-market-intelligence) 200 |
| SRC-12 | [input](https://www.crunchbase.com) 200 | Crunchbase · Public homepage, no paid dataset/API access. |  |
| SRC-13 | — | Title only. Public report found, not a private dossier. | [www.bionixus.com](https://www.bionixus.com/france-healthcare-market-report) 200 |
| SRC-14 | [input](https://www.marketresearchfuture.com) 200 | Market Research Future - Industry Analysis Report, Business Consulting and Res · MRFR homepage. Title matches SRC-16 URL. | [www.marknteladvisors.com](https://www.marknteladvisors.com/research-library/france-healthcare-market-report.html) 200 |
| SRC-15 | [input](https://www.euronext.com) 301 → 200 [final](https://www.euronext.com/en) | Euronext: the European stock market and infrastructure · Exchange homepage. Title matches Simply Wall St sector, not index. | [simplywall.st](https://simplywall.st/markets/fr/healthcare) 200 |
| SRC-16 | [input](https://www.marknteladvisors.com/research-library/france-healthcare-market-report.html) 200 | France Healthcare Market Size, Trends & Forecast 2026-2032 · MarkNtel public preview, paid full report; supplied title instead matches DelveInsight. | [www.delveinsight.com](https://www.delveinsight.com/report-store/france-healthcare-outlook-report) 200 |
| SRC-17 | [input](https://www.sciencedirect.com/science/article/pii/S2666535225000394#abs0010) 403 | Blocked. Actual topic: financialization, not a pricing manual. |  |
| SRC-18 | [input](https://www.ey.com/fr_fr/insights/life-sciences/panorama-france-healthtech) 200 | Panorama France HealthTech 2026 : les nouvelles dynamiques du financement |  |
| SRC-19 | — | D.A. Wallach / Odd Lots · Deferred. User watched this podcast and plans to add detailed notes and quotes in a future session. |  |
| SRC-20 | [input](https://www.coherentmarketinsights.com/industry-reports/healthtech-market) 200 | Healthtech Market Size, Opportunities & YoY Growth Rate, 2033 · Vendor summary; full model not inspected. |  |
| SRC-21 | [input](https://www.jpmorgan.com/insights/markets-and-economy/outlook/healthtech-trends) 200 | 2026 HealthTech trends: AI adoption and investment |  |
| SRC-22 | [input](https://albion.vc/spotlight/deep-dives/european-healthtech-market-map-2026/) 403 | Browser challenge. |  |
| SRC-23 | [input](https://www.ey.com/en_us/life-sciences/pulse-of-medtech-industry-outlook) 200 | EY Pulse of the MedTech Industry Report 2026 |  |
| SRC-24 | [input](https://www.deloitte.com/us/en/insights/industry/health-care/healthcare-technology-trends.html) 200 | Health tech trends |  |
| SRC-25 | [input](https://innovation.firstcitizens.com/trends-insights/reports/healthtech-trends-report) 200 | The Future of Healthtech · Public highlights only unless noted. |  |
| SRC-26 | [input](https://www.sciencetimes.com/articles/61266/20260205/7-breakthrough-medical-technologies-revolutionizing-healthcare-2026.htm) 200 | 7 Breakthrough Medical Technologies Revolutionizing Healthcare in 2026 |  |
| SRC-27 | [input](https://www.techmagic.co/blog/top-health-tech-trends) 200 | Top 10 Healthcare Technology Trends in 2026 |  |
| SRC-28 | [input](https://www.forbes.com/sites/digital-assets/2026/01/13/ces-2026-10-healthtech-innovations-driving-a-2-trillion-revolution/) 403 | JavaScript/ad-block challenge; subscription status unknown. |  |
| SRC-29 | [input](https://www.jpmorgan.com/insights/global-research/current-events/obesity-drugs) 200 | How Supply and Demand for Weight Loss Drugs is Playing Out in 2026 |  |
| SRC-30a | [input](https://www.jpmorgan.com/insights/banking/investment-banking/healthcare-mid-year-outlook) 200 | Mid-Year Outlook for Healthcare Investment Banking I J.P Morgan |  |
| SRC-30b | [input](https://www.jpmorgan.com/insights/banking/investment-banking/health-care-conference-2026-trends) 200 | Five trends shaping healthcare in 2026 I J.P. Morgan Healthcare Conference |  |
| SRC-31 | [input](https://www.towardshealthcare.com/insights/healthcare-market-sizing) 200 | Healthcare Market Size, Shares and Trends 2026 to 2035 · Commercial summary; not a healthtech-only denominator. |  |
| SRC-32 | [input](https://www.nationalbusinesscapital.com/blog/healthcare-industry-trends-medical-practice-financing/) 200 | Healthcare Industry Trends: 2026 Financing Analysis |  |
| SRC-33 | [input](https://www.snsinsider.com/reports/europe-healthcare-market-10990) 200 | Europe Healthcare Market Size & Growth Outlook 2035 · Commercial summary; full model not inspected. |  |
| SRC-34 | [input](https://claude.com/solutions/healthcare) 200 | Healthcare |  |
| SRC-35 | [input](https://www.anthropic.com/news/healthcare-life-sciences) 200 | Advancing Claude in healthcare and the life sciences \ Anthropic |  |
| SRC-36 | [input](https://www.flobotics.io/blog/claude-for-healthcare) 200 | Claude for Healthcare Overview · External implementer, not Anthropic. |  |
| SRC-37 | [input](https://www.anthropic.com/conjectures) 200 | Introducing Claude Conjectures \ Anthropic · Conjectures project, not the Amodei essay. |  |
| SRC-38 | [input](https://www.anthropic.com/research/early-progress-drug-development) 200 | Early progress on accelerating drug development with Claude \ Anthropic |  |
| SRC-39 | [input](https://www.anthropic.com/research/claude-scorpion-toxin-binder-design) 200 | How Claude designed protein binders against scorpion neurotoxins \ Anthropic |  |
| SRC-40a | [input](https://www.anthropic.com/research/claude-shaped-science) 200 | Claude-shaped science \ Anthropic |  |
| SRC-40b | [input](https://www.anthropic.com/research/claude-uplifts-biomolecular-modeling) 200 | How Claude is uplifting biomolecular modeling \ Anthropic |  |
| SRC-41 | [input](https://www.anthropic.com/research/making-claude-a-chemist) 200 | Making Claude a chemist \ Anthropic |  |
| SRC-42a | [input](https://www.anthropic.com/research/agents-in-biology) 200 | Paving the way for AI agents in biology \ Anthropic |  |
| SRC-42b | [input](https://www.anthropic.com/research/introducing-anthropic-science) 200 | Introducing our Science Blog \ Anthropic |  |
| SRC-42c | [input](https://www.anthropic.com/research/accelerating-scientific-research) 200 | How scientists use Claude to accelerate research \ Anthropic |  |
