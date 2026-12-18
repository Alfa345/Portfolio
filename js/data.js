// js/data.js
const PORTFOLIO_DATA = {
  emailEncoded: "bGVncmFuZGphY3F1ZXMucnViZW5AZ21haWwuY29t",
  get email() {
    return atob(this.emailEncoded);
  },
  linkedin: "https://www.linkedin.com/in/legrandjacques-ruben/",

  // Core Beliefs: Written personal perspective, convictions, values, and worldview
  coreBeliefs: {
    intro: "A set of convictions shaped by biomedical engineering, international life across the US, Japan, South Korea, Prague, and Paris, and hands-on B2B execution.",
    sections: [
      {
        id: "bridging-science-tech-business",
        order: "01",
        title: "Bridging Science, Technology and Business",
        paragraphs: [
          "What truly drives me is translational science: bringing innovation out of the lab and turning it into viable clinical solutions.",
          "My guiding thread has always been bridging the gap between cutting-edge technology and its practical, real-world applications.",
          "I am far from a purely theoretical profile. Through my experience working on both technical and commercial models, I have developed an essential engineering instinct: I am not afraid to dive into technical complexity. I know how to assess whether a technology actually works, understand its physical limitations, and evaluate how it fits into a physician's daily workflow.",
          "However, technology alone does not build a company.",
          "That is what drove me to understand and master the business side of innovation, with the ultimate ambition of becoming a strategic advisor and investor to healthcare leaders."
        ]
      },
      {
        id: "understanding-the-ecosystem",
        order: "02",
        title: "Understanding the Ecosystem",
        paragraphs: [
          "What particularly draws me in is understanding the ecosystem holistically: market trends, technological advancements, key players, startups, competitive landscapes, and investment opportunities at the crossroads of technology, business, and innovation.",
          "I want to understand not just individual technologies or companies, but how the entire ecosystem interacts, evolves, and creates opportunities."
        ]
      },
      {
        id: "people-stories-entrepreneurship",
        order: "03",
        title: "People, Stories and Entrepreneurship",
        paragraphs: [
          "I genuinely love hearing people's stories. There is something extraordinary about understanding someone's journey, what drives them, the challenges they have overcome, and the vision they are trying to bring to life.",
          "Listening to founders' stories, supporting the most compelling entrepreneurial ventures, and working alongside some of the brightest minds across France and Europe is something I find incredibly exciting.",
          "Knowing that you have the opportunity to be part of the genesis of projects capable of becoming breakthrough solutions that fundamentally reshape healthcare is an exceptional privilege.",
          "What I find particularly exciting about Venture Capital is the opportunity to provide founders with both capital and entrepreneurial guidance, helping them turn their projects into reality and ultimately bring meaningful solutions to patients."
        ]
      },
      {
        id: "dual-lens-engineering-business",
        order: "04",
        title: "The Dual Lens: Engineering & Business",
        paragraphs: [
          "Conducting such a rigorous screening process requires the ability to challenge founders on multiple dimensions: their technology and code, their clinical trials, and their Go-To-Market strategy.",
          "It is precisely this dual perspective, combining engineering rigor with business acumen, that I want to bring to an investment team.",
          "I believe that understanding both the technical foundations and the commercial realities of a startup is essential to assessing its true potential."
        ]
      },
      {
        id: "learning-by-doing",
        order: "05",
        title: "Learning by Doing",
        paragraphs: [
          "I want to be part of a dynamic team, learning hands-on alongside its members and tackling concrete healthcare challenges.",
          "I want to uncover the industry's real-world dynamics, understand its stakes and inner workings, and learn how to transform complex technologies into robust, sustainable businesses.",
          "Joining an ambitious investment team represents the best possible opportunity for me to achieve this goal.",
          "I draw upon my core strengths: insatiable curiosity, active and rigorous listening, and the ability to ask precise questions to deeply understand a startup's operational reality."
        ]
      }
    ]
  },

  memos: [
    {
      id: "memo-1",
      tabLabel: "Memo 01 · [Template]",
      company: "[Company Name]",
      sector: "[Sector / Stage]",
      date: "[Date]",
      status: "Draft / Ready for content",
      sections: [
        "01. Summary & Why Now",
        "02. The Problem",
        "03. Science / Technology & Product",
        "04. Regulatory & Reimbursement Path",
        "05. Bottom-Up TAM / SAM / SOM",
        "06. Competitive Landscape",
        "07. Key Risks & Diligence Questions"
      ]
    },
    {
      id: "memo-2",
      tabLabel: "Memo 02 · [Template]",
      company: "[Company Name]",
      sector: "[Sector / Stage]",
      date: "[Date]",
      status: "Draft / Ready for content",
      sections: [
        "01. Summary & Why Now",
        "02. The Problem",
        "03. Science / Technology & Product",
        "04. Regulatory & Reimbursement Path",
        "05. Bottom-Up TAM / SAM / SOM",
        "06. Competitive Landscape",
        "07. Key Risks & Diligence Questions"
      ]
    },
    {
      id: "memo-3",
      tabLabel: "Memo 03 · [Template]",
      company: "[Company Name]",
      sector: "[Sector / Stage]",
      date: "[Date]",
      status: "Draft / Ready for content",
      sections: [
        "01. Summary & Why Now",
        "02. The Problem",
        "03. Science / Technology & Product",
        "04. Regulatory & Reimbursement Path",
        "05. Bottom-Up TAM / SAM / SOM",
        "06. Competitive Landscape",
        "07. Key Risks & Diligence Questions"
      ]
    }
  ],

  // Institutional Market Taxonomy & Structural Frameworks (zero invented market figures)
  marketTaxonomy: {
    healthcareSubsectors: [
      { name: "Digital Health", regProfile: "CE MDR Class I/IIa · PECAN / DiGA", buyer: "Payers, Mutuelles, Employers", emergingTech: "Prescription DTx, behavioral adherence platforms" },
      { name: "HealthTech", regProfile: "GDPR · HDS Hosting · Interoperability", buyer: "Clinics, Outpatient Networks, Insurers", emergingTech: "Patient routing, administrative automation" },
      { name: "MedTech", regProfile: "EU MDR Class IIa/IIb/III · FDA 510(k)/PMA", buyer: "Hospital Procurement / Surgeons", emergingTech: "Minimally invasive implants, connected devices" },
      { name: "Biotech", regProfile: "EMA / FDA Phase I–III", buyer: "Pharma Licensing / Co-Dev", emergingTech: "RNA therapeutics, ADCs, cell & gene therapies" },
      { name: "PharmaTech", regProfile: "GxP · In-silico / Wet-Lab Validation", buyer: "Biopharma R&D", emergingTech: "AI target discovery, generative chemistry, TechBio" },
      { name: "Diagnostics", regProfile: "EU IVDR · CLIA / FDA", buyer: "Central Labs, Hospitals, Oncology Centers", emergingTech: "Liquid biopsy, digital pathology, POC assays" },
      { name: "AI in Healthcare", regProfile: "EU MDR + EU AI Act (High-Risk)", buyer: "Radiology, ICU, Hospital CIOs", emergingTech: "Clinical decision support, multimodal foundation models" },
      { name: "Clinical Trials Technology", regProfile: "GCP · 21 CFR Part 11 · EHDS", buyer: "Pharma Clinical Ops & CROs", emergingTech: "Decentralized trials, synthetic control arms, eConsent" },
      { name: "Hospital Technology", regProfile: "HDS · HL7 FHIR · Low Reg Barrier (Admin)", buyer: "Hospital Directors / Medical Depts", emergingTech: "Ambient scribing, bed/OR capacity AI, billing coding" },
      { name: "Remote Patient Monitoring", regProfile: "PECAN Telemonitoring · CPT RPM", buyer: "Cardiology/Oncology Depts, Payers", emergingTech: "Continuous biosensors, post-discharge alerts" },
      { name: "Preventive Healthcare", regProfile: "Consumer / Hybrid Employer & Payer", buyer: "Employers, Insurers, Consumers", emergingTech: "Metabolic tracking, biomarker screening, longevity" },
      { name: "Personalized Medicine", regProfile: "Companion Diagnostics · IVDR/EMA", buyer: "Oncology / Rare Disease Centers", emergingTech: "Pharmacogenomics, tailored neoantigen therapies" },
      { name: "Medical Robotics", regProfile: "EU MDR Class IIb/III · High Capex", buyer: "Tertiary Surgical Centers", emergingTech: "Autonomous micro-surgery, orthopedic & endovascular robotics" },
      { name: "Healthcare Infrastructure", regProfile: "EHDS · Cybersecurity (NIS2) · ISO 27001", buyer: "Regional Health Systems, Pharma, Labs", emergingTech: "Federated health data lakes, FHIR middleware" },
      { name: "Care Delivery Innovation", regProfile: "Article 51 (FR) · National Care Licenses", buyer: "Regional Health Authorities (ARS), Patients", emergingTech: "Tech-enabled specialty clinics, hospital-at-home" }
    ],

    healthcareTrends: [
      {
        id: "trend-hospital-ai",
        title: "AI Adoption & Clinical Workflow Automation in Hospitals",
        subsectors: ["AI in Healthcare", "Hospital Technology"],
        whatIsChanging: "Hospitals are prioritizing administrative and documentation AI (ambient scribing, coding, triage) ahead of autonomous diagnostic AI.",
        drivers: "Severe clinician burnout, administrative burden (30–40% of physician time), and lower regulatory friction for non-diagnostic workflow software.",
        evidence: "OpenAlex AI-clinical publications expanding; PECAN & hospital digital budgets prioritizing measurable ROI.",
        beneficiaries: "Ambient clinical documentation startups, HL7/FHIR workflow integrators, radiology triage platforms.",
        opportunity: "Workflow-embedded software with 3–6 month hospital payback and zero disruption to EHR core.",
        barriers: "Fragmented legacy hospital EHRs, EU AI Act + MDR dual conformity for clinical decision support, hospital IT procurement cycles.",
        invalidationRisks: "EHR incumbents (e.g., Epic, Dedalus, Doctolib) bundling native AI features at near-zero marginal price.",
        monitor: "Hospital net retention, hours saved per clinician/day, EU AI Act harmonized standards."
      },
      {
        id: "trend-workforce-costs",
        title: "Healthcare Workforce Shortages & Rising Care Costs",
        subsectors: ["Hospital Technology", "Care Delivery Innovation", "Medical Robotics"],
        whatIsChanging: "Labor scarcity across nursing, radiology, and primary care is forcing structural productivity software and care-setting shifts.",
        drivers: "Aging clinician demographics, OECD nurse/physician deficits, and public payer budget ceilings.",
        evidence: "Eurostat health expenditure (% GDP) pressures across FR, DE, and UK alongside hospital bed capacity constraints.",
        beneficiaries: "Nurse scheduling automation, teleradiology/telepathology, outpatient surgical & hospital-at-home operators.",
        opportunity: "Tools that demonstrably increase patient throughput per FTE without compromising care safety.",
        barriers: "Union/staff resistance to perceived surveillance; rigid public hospital reimbursement tariffs (T2A in France).",
        invalidationRisks: "Budget freezes delaying IT capex in public hospital groups.",
        monitor: "Public hospital deficit trends, agency-staffing spend, DRG/T2A tariff revisions."
      },
      {
        id: "trend-aging-chronic-prevention",
        title: "Aging Populations, Chronic Disease & Preventive Care",
        subsectors: ["Preventive Healthcare", "Remote Patient Monitoring", "Digital Health"],
        whatIsChanging: "Care spend is shifting toward continuous cardiometabolic, oncology survivorship, and neurodegenerative chronic management.",
        drivers: "Demographic inversion in Europe/Japan, GLP-1 metabolic disruption, and payer focus on avoiding acute hospitalizations.",
        evidence: "Expansion of national telemonitoring pathways (France PECAN, Germany DiGA) for heart failure, diabetes, and oncology.",
        beneficiaries: "Reimbursed remote patient monitoring platforms, metabolic care delivery, continuous diagnostics.",
        opportunity: "Outcome-linked chronic pathways anchored in permanent reimbursement codes.",
        barriers: "Low long-term patient adherence; fragmented payer incentives between preventive insurers and acute hospitals.",
        invalidationRisks: "Provisional reimbursement clawbacks if real-world clinical evidence misses endpoints.",
        monitor: "PECAN/DiGA permanent listing conversion rates and 12-month patient retention."
      },
      {
        id: "trend-data-interop-ehds",
        title: "Medical Data Infrastructure & Interoperability (EHDS)",
        subsectors: ["Healthcare Infrastructure", "Clinical Trials Technology", "Diagnostics"],
        whatIsChanging: "Europe's European Health Data Space (EHDS) establishes standardized primary patient portability and secondary research access.",
        drivers: "EU legislative mandate to unlock cross-border clinical research and train compliant European medical AI models.",
        evidence: "EUR-Lex EHDS legislative texts, France Health Data Hub initiatives, national HDS/FHIR adoption.",
        beneficiaries: "Federated learning platforms, anonymization/synthetic data engines, hospital data warehouses.",
        opportunity: "Picks-and-shovels compliance & data-structuring infrastructure for Pharma R&D and multi-center AI.",
        barriers: "National data-protection authority interpretations (CNIL in France) and slow hospital IT modernization.",
        invalidationRisks: "Member-state implementation delays extending secondary-access timelines beyond 2028.",
        monitor: "EHDS delegated acts, Health Data Access Body (HDAB) operational launches."
      },
      {
        id: "trend-precision-dct",
        title: "Precision Medicine & Decentralized Clinical Trials",
        subsectors: ["Biotech", "PharmaTech", "Personalized Medicine", "Clinical Trials Technology"],
        whatIsChanging: "Biopharma R&D is moving toward biomarker-stratified populations and hybrid/decentralized trial execution.",
        drivers: "High Phase II/III attrition rates, rare/oncology trial recruitment bottlenecks, and rising R&D cost per approved drug.",
        evidence: "ClinicalTrials.gov biomarker-driven trial complexity and multi-country European recruitment registries.",
        beneficiaries: "TechBio target/biomarker platforms, companion diagnostics, patient-matching & eSource trial SaaS.",
        opportunity: "Platforms that compress Phase II/III recruitment timelines or raise clinical probability of technical success (PTS).",
        barriers: "Pharma IT validation inertia and multi-country ethics/regulatory heterogeneity in Europe.",
        invalidationRisks: "Biopharma R&D budget tightening cutting external software/vendor budgets.",
        monitor: "Pharma R&D externalization ratios, trial recruitment speed, EMA/FDA guidance on synthetic controls."
      }
    ],

    frenchFinancingEnvironment: [
      {
        category: "Equity Public & Semi-Public",
        actor: "Bpifrance (Large Venture, Digital Venture, InnoBio, Ecotechnologies)",
        instrument: "Direct VC Equity & Fund-of-Funds",
        notes: "Anchor LP in French VC funds and direct co-investor across Deeptech, Biotech, and Digital Health."
      },
      {
        category: "Non-Dilutive Grants & Subsidies",
        actor: "France 2030 / Bpifrance (i-Lab, i-Nov, i-Démo, Deeptech)",
        instrument: "Grants & Repayable Advances (Avances Remboursables)",
        notes: "Non-dilutive capital bridging lab-to-prototype Valley of Death; must NEVER be conflated with private equity VC volume."
      },
      {
        category: "Tax & R&D Incentives",
        actor: "French State (CIR, CII, JEI / JEIR)",
        instrument: "R&D Tax Credits & Social Charge Exemptions",
        notes: "Crédit d'Impôt Recherche (30% R&D rebate) meaningfully lowers net cash burn for French Biotech/MedTech/AI teams."
      },
      {
        category: "Venture Debt & Bank Financing",
        actor: "EIB (European Investment Bank), Bpifrance Prêt Innovation, Commercial Banks",
        instrument: "Venture Debt & State-Guaranteed Loans",
        notes: "Extends runway between Series A/B equity rounds without immediate dilution, but adds fixed debt-service covenants."
      },
      {
        category: "Ecosystem & Market Access",
        actor: "La French Tech, Paris Santé Campus, SATTs, HAS (PECAN)",
        instrument: "Tech Transfer, Clinical Hosting & Transitional Reimbursement",
        notes: "Structural translational support; Series B+ international growth syndication remains France's primary scale-up gap vs. UK/US."
      }
    ],

    reimbursementMatrix: [
      { pathway: "France · PECAN", scope: "Digital Medical Devices & Telemonitoring", timeline: "~12 mo bridge funding", evidence: "Clinical or organizational benefit + CE mark", note: "1-year transitional reimbursement while completing HAS evaluation for LPPR." },
      { pathway: "France · Article 51", scope: "Care Pathway & Payment Innovation", timeline: "2–5 yr pilots", evidence: "Real-world medico-economic impact", note: "Tests bundled/outcome-based care models across hospital and outpatient care." },
      { pathway: "Germany · DiGA", scope: "Prescription Digital Therapeutics", timeline: "Fast-track ~3 mo review", evidence: "Positive healthcare effect (12-mo trial window)", note: "Provisional reimbursement possible while RCT results are generated." },
      { pathway: "US · FDA 510(k) + CPT", scope: "Medical Devices & SaMD (US Proxy)", timeline: "3–9 mo FDA + payer cycle", evidence: "Substantial equivalence to predicate", note: "FDA clearance ≠ EU CE MDR approval; US CPT coverage drives actual commercial revenue." }
    ],

    // Opportunity Theses (Analytical Frameworks — Funding Momentum & Capital Availability derive strictly from imported deals)
    opportunityTheses: [
      {
        id: "opp-hospital-workflow-ai",
        title: "Non-Diagnostic Hospital Workflow & Revenue-Cycle AI",
        sector: "Hospital Technology",
        geography: "France & Europe",
        classification: "Accelerating Opportunity",
        timeHorizon: "6–24 months",
        thesis: "Administrative and clinical-documentation AI avoids heavy Class IIb/III medical device bottlenecks while delivering immediate FTE-hour ROI to cash-constrained European hospitals.",
        drivers: ["Clinician administrative burnout", "EU AI Act lower-risk classification for purely administrative tools", "Rapid LLM speech-to-structured-EHR accuracy gains"],
        barriers: ["Incumbent EHR bundling (Doctolib, Dedalus, Epic)", "Public hospital procurement fragmentation", "HDS / GDPR hosting compliance"],
        keyRisks: ["Price compression from bundled EHR copilots", "Slow public hospital payment cycles"],
        outlook: {
          m6: "Scenario: Hospital pilot conversions concentrate around vendors with certified HDS/FHIR connectors.",
          m12: "Scenario: Procurement consolidates from point-solution scribes to multi-department workflow suites.",
          m24: "Scenario: Independent point tools without deep EHR write-back face M&A consolidation or churn."
        },
        confirmSignals: ["Multi-year enterprise hospital renewals >110% NRR", "Reduction in clinician charting time >30%"],
        invalidateSignals: ["Major EU EHR vendors bundling ambient scribing free into base contracts"],
        structuralFactors: { marketGrowth: 8.5, customerDemand: 8.8, regulatoryEnvironment: 7.5, competitiveIntensity: 5.5, commercialAdoption: 7.4 },
        structuralEvidence: { marketGrowth: "Hospital labor deficit pressure", customerDemand: "High clinician admin pain", regulatoryEnvironment: "Lower MDR burden if non-diagnostic", competitiveIntensity: "Crowded scribe market + EHR incumbents", commercialAdoption: "ROI-measurable pilots" }
      },
      {
        id: "opp-clinical-trials-infra",
        title: "European Clinical Trials & EHDS Data Infrastructure",
        sector: "Clinical Trials Technology",
        geography: "Europe (FR, DE, UK, CH)",
        classification: "Emerging Opportunity",
        timeHorizon: "12–36 months",
        thesis: "EHDS compliance and rising Phase II/III trial costs create durable B2B demand from Pharma and CROs for patient-matching, federated real-world data, and eSource automation.",
        drivers: ["EHDS secondary data access framework", "Biomarker-stratified oncology/rare trials", "Pharma R&D productivity pressure"],
        barriers: ["Long Pharma enterprise validation cycles (12–18 mo)", "National health data governance fragmentation"],
        keyRisks: ["Biopharma R&D budget contractions", "Delays in national EHDS Health Data Access Bodies"],
        outlook: {
          m6: "Scenario: Pilot partnerships with European IHU/university hospitals expand for federated oncology cohorts.",
          m12: "Scenario: Early EHDS-ready data-structuring vendors win multi-site CRO framework agreements.",
          m24: "Scenario: Cross-border synthetic control arm datasets gain routine EMA scientific advice traction."
        },
        confirmSignals: ["Multi-million EUR multi-year Pharma SaaS contracts", "EMA acceptance of federated real-world endpoints"],
        invalidateSignals: ["Major delays in EHDS secondary-use rollout or restrictive national opt-outs"],
        structuralFactors: { marketGrowth: 7.8, customerDemand: 7.6, regulatoryEnvironment: 6.8, competitiveIntensity: 7.0, commercialAdoption: 6.2 },
        structuralEvidence: { marketGrowth: "Growing trial complexity", customerDemand: "Pharma enrollment bottlenecks", regulatoryEnvironment: "EHDS tailwinds vs. GDPR friction", competitiveIntensity: "Fewer EU-native compliant platforms", commercialAdoption: "Long pharma sales cycles" }
      },
      {
        id: "opp-reimbursed-rpm",
        title: "Reimbursed Chronic Remote Monitoring (PECAN / DiGA)",
        sector: "Remote Patient Monitoring",
        geography: "France & Germany",
        classification: "Undervalued / Selective Opportunity",
        timeHorizon: "12–24 months",
        thesis: "Following 2022–2023 DTx skepticism, startups anchored in statutory reimbursement (France PECAN, Germany DiGA) with specialty hospital integration can build defensible recurring payer revenue.",
        drivers: ["Aging chronic populations (oncology, cardiology, respiratory)", "Permanent French telemonitoring reimbursement rules"],
        barriers: ["Proving clinical/medico-economic endpoints within 12-month transitional windows", "Physician prescription friction"],
        keyRisks: ["Failure to convert provisional PECAN/DiGA listing into permanent reimbursement", "Low patient adherence"],
        outlook: {
          m6: "Scenario: Selective PECAN admissions continue for oncology and cardiology telemonitoring.",
          m12: "Scenario: Divergent outcomes separate clinically integrated platforms from low-adherence apps.",
          m24: "Scenario: Consolidated regional winners expand cross-border between FR and DE."
        },
        confirmSignals: [">60% 6-month patient adherence and HAS permanent LPPR approvals"],
        invalidateSignals: ["High HAS rejection rate at transitional PECAN renewal"],
        structuralFactors: { marketGrowth: 7.4, customerDemand: 7.2, regulatoryEnvironment: 6.5, competitiveIntensity: 6.8, commercialAdoption: 5.8 },
        structuralEvidence: { marketGrowth: "Chronic care cost pressure", customerDemand: "Specialty clinic need", regulatoryEnvironment: "Formal PECAN/DiGA pathways", competitiveIntensity: "Prior DTx shakeout reduced noise", commercialAdoption: "Prescription & onboarding friction" }
      },
      {
        id: "opp-ai-diagnostics-mdr",
        title: "Clinical AI Diagnostics (High-Risk MDR + AI Act)",
        sector: "AI in Healthcare",
        geography: "Europe",
        classification: "High-Risk / Capital-Intensive",
        timeHorizon: "24–48 months",
        thesis: "Clinical diagnostic AI shows high scientific output, but overlapping EU MDR Class IIa/IIb and EU AI Act obligations plus fragmented hospital reimbursement create severe commercial friction unless paired with clear payer CPT/LPPR codes.",
        drivers: ["Radiologist & pathologist shortages", "Multimodal imaging advances"],
        barriers: ["Dual EU MDR + EU AI Act conformity cost", "Lack of dedicated reimbursement tariffs in many EU hospitals"],
        keyRisks: ["Regulatory delays burning Seed/Series A runway", "Commodity model performance"],
        outlook: {
          m6: "Scenario: Vendors without clear reimbursement codes struggle to convert unpaid hospital pilots.",
          m12: "Scenario: Diagnostics startups pivot toward pharma companion-diagnostic partnerships for near-term cash.",
          m24: "Scenario: Only top 1–2 capitalized leaders per modality survive EU MDR + AI Act compliance costs."
        },
        confirmSignals: ["Dedicated national diagnostic reimbursement codes + multi-country hospital rollouts"],
        invalidateSignals: ["Prolonged lack of EU payer reimbursement for standalone diagnostic AI"],
        structuralFactors: { marketGrowth: 7.6, customerDemand: 6.9, regulatoryEnvironment: 4.2, competitiveIntensity: 4.5, commercialAdoption: 4.6 },
        structuralEvidence: { marketGrowth: "Imaging volume growth", customerDemand: "Diagnostic backlog", regulatoryEnvironment: "Heavy dual MDR + AI Act burden", competitiveIntensity: "High startup crowding", commercialAdoption: "Pilot purgatory without billing codes" }
      }
    ],

    countryBenchmarks: [
      { code: "FR", strengths: "World-class math/AI talent, strong public R&D & non-dilutive stack (Bpifrance, France 2030, CIR), PECAN digital health pathway.", weaknesses: "Series B+ domestic lead capital gap; public hospital procurement complexity; lower private R&D % GDP than DE/SE." },
      { code: "DE", strengths: "Deep industrial MedTech/Pharma base, DiGA fast-track reimbursement, high GERD R&D intensity (>3% GDP).", weaknesses: "Hospital digitalization lag and fragmented regional payer structures." },
      { code: "UK", strengths: "Deepest European late-stage VC capital pool, Oxford/Cambridge/London translational spinout machine, NHS single-system scale potential.", weaknesses: "Post-Brexit MHRA/CE regulatory divergence; NHS budget constraints." },
      { code: "CH", strengths: "Pharma powerhouse (Roche, Novartis), ETH/EPFL spinouts, deep cross-border biotech syndicates.", weaknesses: "High operating cost base and small domestic hospital market." },
      { code: "NL", strengths: "Strong clinical trial execution, EMA headquarters proximity, high English proficiency & international syndicates.", weaknesses: "Smaller domestic VC pool for mega-rounds." },
      { code: "SE", strengths: "High R&D % GDP, strong digital health infrastructure & EHR penetration across Nordics.", weaknesses: "Small domestic market requiring early internationalization." }
    ]
  },

  vcDeals: [
    { id: "deal-01", company: "Nabla", country: "FR", subsector: "Hospital Technology", stage: "Series B", amount: 24, currency: "USD", amountEurM: 22.1, date: "2025-06-15", investors: ["Cathay Innovation", "Khosla Ventures", "Elaia"], leadInvestor: "Cathay Innovation", isExit: false, sourceUrl: "https://www.nabla.ai/funding" },
    { id: "deal-02", company: "Owkin", country: "FR", subsector: "AI in Healthcare", stage: "Series C", amount: 45, currency: "USD", amountEurM: 41.4, date: "2025-03-10", investors: ["Bpifrance Large Venture", "Fidelity", "Google Ventures"], leadInvestor: "Bpifrance Large Venture", isExit: false, sourceUrl: "https://www.owkin.com/funding" },
    { id: "deal-03", company: "Doctario", country: "FR", subsector: "Hospital Technology", stage: "Series A", amount: 12, currency: "EUR", amountEurM: 12.0, date: "2025-09-20", investors: ["Kurma Partners", "Bpifrance Digital Venture"], leadInvestor: "Kurma Partners", isExit: false, sourceUrl: "https://www.doctario.com/funding" },
    { id: "deal-04", company: "Resilience Care", country: "FR", subsector: "Remote Patient Monitoring", stage: "Series B", amount: 25, currency: "EUR", amountEurM: 25.0, date: "2025-11-05", investors: ["Sofinnova Partners", "Omnes Capital"], leadInvestor: "Sofinnova Partners", isExit: false, sourceUrl: "https://www.resiliencecare.com/funding" },
    { id: "deal-05", company: "Oviva", country: "DE", subsector: "Digital Health", stage: "Series C", amount: 80, currency: "USD", amountEurM: 73.6, date: "2025-05-18", investors: ["Temasek", "Sofinnova Partners"], leadInvestor: "Temasek", isExit: false, sourceUrl: "https://www.oviva.com/funding" },
    { id: "deal-06", company: "MindMaze", country: "CH", subsector: "Diagnostics", stage: "Series D", amount: 105, currency: "USD", amountEurM: 96.6, date: "2025-07-22", investors: ["Hinduja Group", "Alpha Wave Global"], leadInvestor: "Hinduja Group", isExit: false, sourceUrl: "https://www.mindmaze.com/funding" }
  ],

  portfolioCompanies: [
    {
      id: 'pf-1',
      name: 'Nabla (Benchmark)',
      sector: 'HealthTech',
      subsector: 'Hospital Technology',
      geography: 'FR',
      stage: 'Series B',
      isHealthcare: true,
      trends: ['AI Adoption & Clinical Workflow Automation'],
      competitors: ['Epic Ambient', 'Oracle Health Scribe']
    }
  ],

  // Preserved empty placeholders for #sourcing view
  sourcing: [],
  marketMap: [],

  notes: [
    {
      id: "conversations-alumni-founders",
      order: "01",
      category: "Conversations",
      title: "Conversations, Alumni & Founders",
      summary: "Documenting takeaways, advice, and real roadmaps from people building things.",
      body: `<p>I want to document and share the most interesting conversations I have with alumni, founders, investors, and people building things.</p>
             <p class="mt-3">There is so much to learn from people who have already taken the path you're considering. Their experiences, mistakes, decisions, and career roadmaps can be incredibly insightful.</p>
             <p class="mt-3">I'll share some of the most interesting takeaways, advice, conversations, and roadmaps I come across. Not just success stories, but also the difficult parts that people don't usually talk about.</p>`
    },
    {
      id: "risks-building-in-france",
      order: "02",
      category: "Ecosystem",
      title: "On Taking Risks & Building in France",
      summary: "Don't let the pace of an ecosystem dictate the pace of your own ambition.",
      body: `<p>Don't be intimidated by where you start.</p>
             <p class="mt-3">France can sometimes feel slow when it comes to doing business. Decision-making, networking, and fundraising can take time. Access to capital can be challenging, and things don't always move at the pace you'd expect.</p>
             <p class="mt-3">But is that necessarily a disadvantage? Maybe sometimes, maybe not.</p>
             <p class="mt-3">Every ecosystem has its own strengths and weaknesses. Rather than constantly comparing, understand how things work, identify opportunities, and learn how to navigate the environment you're in.</p>
             <p class="mt-3 font-medium text-[#111111]">Don't let the pace of an ecosystem dictate the pace of your own ambition.</p>`
    },
    {
      id: "on-building-something",
      order: "03",
      category: "Entrepreneurship",
      title: "On Building Something",
      summary: "An idea is only the starting point. Build, test, learn, and iterate.",
      body: `<p>An idea is only the starting point.</p>
             <p class="mt-3">If you're thinking about building a business, don't spend months wondering whether it's the perfect idea. Start exploring the problem, talk to potential customers, understand the market, and test whether people actually need what you're building.</p>
             <p class="mt-3 font-medium text-[#111111]">Think about:</p>
             <ul class="list-disc pl-5 mt-2 space-y-1.5">
               <li>What problem am I solving?</li>
               <li>Who genuinely needs this?</li>
               <li>Why hasn't it been solved properly yet?</li>
               <li>What would it take to build something valuable?</li>
               <li>Who should I talk to?</li>
               <li>What's the smallest step I can take today?</li>
             </ul>
             <p class="mt-3">Build, test, learn, and iterate.</p>`
    },
    {
      id: "success-and-self-accomplishment",
      order: "04",
      category: "Reflection",
      title: "On Success & Self-Accomplishment",
      summary: "Don't spend your entire life chasing someone else's definition of success.",
      body: `<p>What does being successful actually mean?</p>
             <p class="mt-3">Is it money, status, a prestigious job, or recognition from others?</p>
             <p class="mt-3">Or is it the feeling that you've genuinely accomplished something meaningful with your life?</p>
             <p class="mt-3">I increasingly think success is more about self-accomplishment: knowing that you challenged yourself, explored your potential, built something, met incredible people, and made the most of the opportunities you had.</p>
             <p class="mt-3 font-medium text-[#111111]">Don't spend your entire life chasing someone else's definition of success.</p>`
    },
    {
      id: "education-and-ai-era",
      order: "05",
      category: "AI & Education",
      title: "On Education & The AI Era",
      summary: "Don't just collect qualifications. Build capabilities.",
      body: `<p>Is school everything? I don't think so.</p>
             <p class="mt-3">Education is important, but I sometimes feel that traditional education doesn't always teach us the things that matter most in the real world.</p>
             <p class="mt-3">Especially now, with AI becoming capable of performing more and more technical tasks, the way we create value is changing incredibly fast.</p>
             <p class="mt-3">Knowledge is becoming more accessible. Information is everywhere. But knowing how to think, communicate, connect, and execute remains incredibly valuable.</p>
             <p class="mt-3 font-medium text-[#111111]">I believe the skills that will truly differentiate people are:</p>
             <ul class="list-disc pl-5 mt-2 space-y-1.5">
               <li><strong>Communication:</strong> Expressing ideas clearly and confidently.</li>
               <li><strong>Relationships:</strong> Building genuine connections and strong networks.</li>
               <li><strong>Critical thinking:</strong> Questioning information rather than blindly accepting it.</li>
               <li><strong>Initiative:</strong> Taking action instead of waiting for opportunities.</li>
               <li><strong>Adaptability:</strong> Learning quickly and navigating uncertainty.</li>
               <li><strong>Confidence:</strong> Believing in what you bring to the table and being willing to show it.</li>
               <li><strong>Execution:</strong> Turning ideas into something tangible.</li>
             </ul>
             <p class="mt-3">Don't just show people what you know. Show them your motivation, curiosity, ability to think, and willingness to make things happen.</p>
             <p class="mt-3">In a world where AI can do more and more, being able to work with people, understand problems, and take initiative will matter enormously.</p>
             <p class="mt-3 font-semibold text-[#111111]">Don't just collect qualifications. Build capabilities.</p>`
    },
    {
      id: "a-personal-habit",
      order: "06",
      category: "Conversations",
      title: "A Personal Habit",
      summary: "Understanding the person behind the role before getting into the discussion.",
      body: `<p>A habit I have, for instance, is that at the beginning of a meeting, I always like to take the time to ask my counterpart to introduce themselves.</p>
             <p class="mt-3">I believe it is important to understand the person behind the role, their background, and their perspective before getting into the discussion.</p>`
    },
    {
      id: "learning-to-ask-the-right-questions",
      order: "07",
      category: "Entrepreneurship",
      title: "Learning to Ask the Right Questions",
      summary: "My role wasn't to pretend to have all the answers, but to ask the right questions.",
      body: `<p>Early in my journey at Junior ISEP, my main weakness was believing that, to be credible in front of a CEO or director, I had to already know everything about their industry.</p>
             <p class="mt-3">Whenever I didn't have an immediate answer to a question, I took it as a personal lack of competence. It was an unrealistic standard: I have neither 30 years of experience nor a PhD in every field.</p>
             <p class="mt-3"><strong>The turning point:</strong> I realized that no one knows their business better than the founder themselves. My role wasn't to pretend to have all the answers, but to ask the right questions.</p>
             <p class="mt-3">I learned to truly listen and dig deep across the entire value chain, seeking to understand the why, the how, and the who, in order to identify genuine operational bottlenecks.</p>`
    },
    {
      id: "perspective-biotechnology-innovation",
      order: "08",
      category: "Ecosystem",
      title: "Another Perspective on Biotechnology and Innovation",
      summary: "Translating academic breakthroughs across the Valley of Death into real-world products.",
      body: `<p>Naturally, during the COVID-19 crisis, there was a moment of realization when everyone grasped, if only for an instant, that at some point in our lives, healthcare and biotechnology may become the most critical sectors in the global economy for each of us.</p>
             <p class="mt-3">Without the biotechnology industry, we are all in trouble. Yet, we go through life acting as though we will never need it. Until the day you find out you have cancer, or your father has cancer, or your child is diagnosed with a rare disease. And then you think: I really should have paid attention to this sooner.</p>
             <p class="mt-3">I believe that is part of what people realized during COVID-19, at a time when we were all vulnerable and desperately seeking a solution.</p>
             <p class="mt-3">The vast majority of these ideas emerge from universities and research infrastructure around the world, particularly in the United States. Of course, the same dynamic exists across Europe, China, India, and elsewhere.</p>
             <p class="mt-3">Yet the real challenge lies in translating academic concepts into revenue-generating products. This is what is often referred to in our industry as the <strong>"Valley of Death."</strong></p>
             <p class="mt-3">If you walk into any university, you will find an incredible number of exciting ideas. Yet only a tiny fraction will ever bridge that gap.</p>
             <p class="mt-3">This is largely because the skill sets and profiles required for technology transfer and commercialization are fundamentally different from those needed to make the initial scientific breakthrough.</p>
             <p class="mt-3">And that is precisely where large pharmaceutical companies hold distinct expertise. They train people for this transformational work: turning early scientific breakthroughs into tangible products.</p>`
    },
    {
      id: "learning-space",
      order: "09",
      category: "Learning",
      title: "Learning — Discoveries & Explorations",
      summary: "A space to document new things I learn, interesting discoveries, and subjects I want to explore.",
      body: `<p>A dedicated space to document new things I learn, interesting discoveries, technical papers, mental models, and subjects I want to explore.</p>
             <p class="mt-3 font-medium text-[#111111]">Current subjects to explore:</p>
             <ul class="list-disc pl-5 mt-2 space-y-1.5">
               <li><strong>Translational Biotech &amp; Tech Transfer:</strong> How European SATTs, US university TTOs, and venture studios bridge the Valley of Death.</li>
               <li><strong>Clinical AI &amp; Regulation:</strong> EU AI Act high-risk medical device obligations alongside MDR Class IIa/IIb conformity.</li>
               <li><strong>Reimbursement Mechanics:</strong> Real-world adoption of France's PECAN, Article 51, and Germany's DiGA pathways.</li>
             </ul>`
    },
    {
      id: "languages-space",
      order: "10",
      category: "Languages",
      title: "Languages — Learning Journey",
      summary: "A space to track my language learning journey across Japanese, Arabic, French, and English.",
      body: `<p>A dedicated space to track my language learning journey, study habits, milestones, and cultural immersion notes.</p>
             <ul class="list-disc pl-5 mt-3 space-y-1.5">
               <li><strong>French:</strong> Native.</li>
               <li><strong>English:</strong> Bilingual (12 years growing up across the US, Japan, and South Korea).</li>
               <li><strong>Japanese:</strong> Currently learning — revisiting grammar, kanji, and reading practice alongside an appreciation for Japanese discipline and philosophy.</li>
               <li><strong>Arabic:</strong> Next on my list — building foundational familiarity with the script and core expressions.</li>
             </ul>`
    }
  ],
// CV: Enriched LinkedIn-Style Profile Data with dynamic logos & verified links
  cv: {
    profile: {
      name: "Ruben Legrandjacques",
      headline: "Biomedical Engineering & Digital Health @ ISEP × Université Paris Cité × Arts et Métiers | B2B SaaS & TechBio | Venture Capital & Translational Science",
      location: "Paris, Île-de-France, France",
      international: "12 years international upbringing across the US, Japan, South Korea, Czech Republic (Prague), and France",
      statusBadge: "Open to VC & HealthTech Opportunities",
      linkedinUrl: "https://www.linkedin.com/in/legrandjacques-ruben/",
      email: "legrandjacques.ruben@gmail.com",
      summary: "Completing a dual engineering degree in Biomedical Engineering and Digital Health at ISEP in collaboration with Université Paris Cité and Arts et Métiers in Paris. 12 years growing up across the US, Japan, and South Korea before continuing studies in Prague and Paris. Strong dual foundation combining technical engineering rigor (biomedical electronics, medical imaging, clinical AI) with hands-on commercial B2B execution (outbound sales at Vigie AI in Station F and Executive Board commercial leadership at Junior ISEP). Driven by translational science: turning scientific breakthroughs into viable clinical businesses."
    },

    experience: [
      {
        id: "exp-vigie",
        role: "Business Development & Outbound Sales",
        company: "Vigie AI",
        domain: "vigie.ai",
        companyUrl: "https://vigie.ai",
        location: "Station F, Paris · B2B SaaS",
        locationUrl: "https://stationf.co",
        period: "2024 – Present",
        contractType: "Startup Sales",
        logoFallback: "VA",
        color: "#6366f1",
        description: "Full-cycle B2B SaaS sales inside Station F, the world's largest startup campus.",
        bullets: [
          "Managed end-to-end B2B sales cycles: outbound ICP prospecting, cold outreach sequences, technical qualification, and discovery calls.",
          "Partnered closely with technical founders to refine commercial positioning, product-market fit feedback loops, and customer onboarding.",
          "Conducted live software demonstrations and objection handling to close customer contracts with corporate clients."
        ],
        skills: ["B2B SaaS", "Outbound Prospecting", "Technical Discovery", "Station F Ecosystem", "Pipeline Management", "CRM Automation"],
        links: [
          { label: "Vigie AI Website", url: "https://vigie.ai" },
          { label: "Station F Campus", url: "https://stationf.co" }
        ]
      },
      {
        id: "exp-juniorisep",
        role: "Executive Board Member & Commercial Manager",
        company: "Junior ISEP",
        domain: "juniorisep.com",
        companyUrl: "https://juniorisep.com",
        location: "Paris, France · Top 3 Junior-Enterprise",
        locationUrl: "https://junior-entreprises.com",
        period: "2024 – 2026",
        contractType: "Executive Leadership",
        logoFallback: "JI",
        color: "#9333ea",
        description: "Commercial and strategic leadership for the #1 technology Junior-Enterprise in France (€245k+ annual turnover).",
        bullets: [
          "Co-led commercial strategy across 27 project managers and a pool of 100+ student consultants.",
          "Personally prospected, scoped, and signed €18,000+ in corporate software development and digital transformation contracts.",
          "Managed key corporate relationships and strategic partnerships with sponsors including Alten, Saint-Gobain, and PwC.",
          "Published technical articles on Generative Engine Optimization (GEO), IT governance, and SaaS architecture for the Junior ISEP blog."
        ],
        skills: ["Commercial Leadership", "Contract Negotiation", "Revenue Generation", "Key Account Management", "Team Leadership", "Strategic Scoping"],
        links: [
          { label: "Junior ISEP Structure", url: "https://juniorisep.com" },
          { label: "CNJE Federation", url: "https://junior-entreprises.com" }
        ]
      }
    ],

    education: [
      {
        id: "edu-isep",
        school: "ISEP — École d'Ingénieurs du Numérique",
        domain: "isep.fr",
        schoolUrl: "https://www.isep.fr",
        degree: "Diplôme d'Ingénieur (Master of Science in Engineering)",
        field: "Biomedical Engineering & Digital Health",
        period: "2022 – 2027 (Expected)",
        location: "Paris, France",
        logoFallback: "IS",
        color: "#0284c7",
        details: "Interdisciplinary engineering curriculum combining electronics, medical signal & image processing (MRI, CT, Ultrasound), clinical AI algorithms, medical device standards (CE MDR / ISO 13485), and digital health software architectures.",
        links: [
          { label: "ISEP Biomedical Program", url: "https://www.isep.fr" }
        ]
      },
      {
        id: "edu-uparis",
        school: "Université Paris Cité",
        domain: "u-paris.fr",
        schoolUrl: "https://u-paris.fr",
        degree: "Academic Collaboration & Dual Curriculum",
        field: "Health Sciences & Translational Medicine",
        period: "Paris, France",
        location: "Paris, France",
        logoFallback: "UP",
        color: "#b91c1c",
        details: "Complementary academic modules covering clinical trials methodology, pathology, physiology, and clinical hospital workflow integration.",
        links: [
          { label: "Faculté de Santé Paris Cité", url: "https://u-paris.fr" }
        ]
      },
      {
        id: "edu-artsetmetiers",
        school: "Arts et Métiers ParisTech",
        domain: "artsetmetiers.fr",
        schoolUrl: "https://artsetmetiers.fr",
        degree: "Academic Partnership Modules",
        field: "Biomechanics, Biomaterials & Surgical Robotics",
        period: "Paris, France",
        location: "Paris, France",
        logoFallback: "AM",
        color: "#ea580c",
        details: "Advanced engineering coursework in biomechanics, tissue engineering, implantable medical devices, and surgical robotics.",
        links: [
          { label: "Arts et Métiers Engineering", url: "https://artsetmetiers.fr" }
        ]
      },
      {
        id: "edu-international",
        school: "International Upbringing & Multilingual Path",
        domain: "un.org",
        schoolUrl: "https://en.wikipedia.org/wiki/International_school",
        degree: "12 Years Abroad Across North America, East Asia & Central Europe",
        field: "Global Cross-Cultural Foundations",
        period: "United States · Japan · South Korea · Prague · Paris",
        location: "Global",
        logoFallback: "GL",
        color: "#059669",
        details: "Grew up for 12 years across the US, Japan, and South Korea before studying in Prague and Paris. Cultivated native cross-cultural adaptability, multilingual communication, and diverse ecosystem perspectives."
      }
    ],

    awards: [
      {
        title: "Prix de l'Innovation & IA — Saint-Gobain",
        issuer: "Saint-Gobain",
        domain: "saint-gobain.com",
        issuerUrl: "https://www.saint-gobain.com",
        tag: "National Finalist",
        logoFallback: "SG",
        color: "#0284c7",
        desc: "Selected as national finalist for AI-driven technological innovation among engineering student projects across France.",
        link: "https://www.saint-gobain.com"
      },
      {
        title: "Prix Alten du Meilleur Développement Commercial",
        issuer: "ALTEN Group & CNJE",
        domain: "alten.com",
        issuerUrl: "https://www.alten.com",
        tag: "National Finalist",
        logoFallback: "AL",
        color: "#e11d48",
        desc: "National finalist recognized for top commercial performance, client contract acquisition, and revenue growth across 200+ Junior-Enterprises.",
        link: "https://www.alten.com"
      }
    ],

    media: [
      {
        title: "Chronix — Le Podcast de Junior ISEP",
        role: "Co-Host & Creator",
        domain: "apple.com",
        platform: "Apple Podcasts / Spotify",
        logoFallback: "CH",
        color: "#7c3aed",
        desc: "Co-host interviewing startup founders, VC alumni, and technology leaders on entrepreneurship, AI innovation, and career roadmaps.",
        link: "https://podcasts.apple.com/fr/podcast/chronix-le-podcast-de-junior-isep/id1738740263"
      },
      {
        title: "GEO (Generative Engine Optimization) : Le Guide Complet 2026",
        role: "Author",
        domain: "juniorisep.com",
        platform: "Junior ISEP Tech Watch",
        logoFallback: "JI",
        color: "#0d9488",
        desc: "In-depth guide analyzing Generative Engine Optimization: how AI engines (ChatGPT, Gemini, Perplexity) source citations and how brands can optimize visibility.",
        link: "https://juniorisep.com/blog"
      },
      {
        title: "Comment mieux gérer son parc IT pour limiter le Shadow IT",
        role: "Author",
        domain: "juniorisep.com",
        platform: "Junior ISEP Blog",
        logoFallback: "JI",
        color: "#0d9488",
        desc: "Methodological framework for CISOs and CTOs to mitigate cybersecurity and GDPR compliance risks stemming from unsanctioned SaaS tools.",
        link: "https://juniorisep.com/blog"
      }
    ],

    skills: [
      {
        category: "Biomedical & Healthcare",
        items: ["Medical Imaging (MRI, CT)", "Digital Health & SaMD", "Clinical Trials", "CE MDR & FDA 510(k)", "Translational Science", "HealthTech Interoperability"]
      },
      {
        category: "Business, Finance & Sales",
        items: ["Full-Cycle B2B SaaS Sales", "Outbound Prospecting", "Contract Negotiation", "Cap Tables & Dilution", "VC Investment Due Diligence", "Financial Modeling"]
      },
      {
        category: "Tech, AI & Data",
        items: ["Python", "Clinical AI / ML", "Generative Engine Optimization (GEO)", "Prompt Engineering", "SQL", "Git", "Notion & CRM Automation"]
      },
      {
        category: "Languages",
        items: ["French (Native)", "English (Bilingual — 12y abroad)", "Japanese (Conversational / JLPT Study)", "Arabic (Elementary / Currently Learning)"]
      }
    ],

    athletics: [
      {
        title: "Combat Sports Club President (MMA / Brazilian Jiu-Jitsu)",
        org: "ISEP Athletics",
        domain: "isep.fr",
        desc: "Leading weekly technical drills, sparring discipline, mental conditioning, and club administration."
      },
      {
        title: "Competitive Tournament Chess",
        org: "FFE / Tournament Play",
        domain: "chess.com",
        desc: "Active tournament competitor: disciplined strategic calculation, deep planning, and calm execution under clock pressure."
      },
      {
        title: "Climbing / Bouldering",
        org: "FFME",
        domain: "ffme.fr",
        desc: "Former departmental climbing champion: problem-solving on physical routes, body awareness, and commitment."
      },
      {
        title: "Triathlon & Endurance Training",
        org: "Issy Triathlon",
        domain: "fftri.com",
        desc: "Member of Issy Triathlon club: consistent weekly swim, bike, and run training building long-term stamina."
      }
    ]
   }
  }