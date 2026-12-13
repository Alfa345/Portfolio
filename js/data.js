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

  // Memos: clean empty structure ready for personal research & memos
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

  // Visual storytelling & ecosystem frameworks for Market Intelligence
  marketVisuals: {
    valueChain: [
      {
        id: "stage-1",
        step: "01",
        label: "Academic Discovery",
        short: "Universities · Inserm · CNRS",
        bottleneck: "Scientific breakthroughs rarely come with IP protection, regulatory framing, or commercial validation.",
        actors: "University labs, hospital-university institutes (IHU), PhD researchers, principal investigators.",
        levers: "Patent filing, translational grants (ERC Proof of Concept, ANR), early clinician co-design.",
        vcLens: "Does the underlying biology or physics actually work outside idealized bench conditions?"
      },
      {
        id: "stage-2",
        step: "02",
        label: "Valley of Death",
        short: "Tech Transfer · Seed",
        bottleneck: "Academic profiles and commercialization profiles require fundamentally different skill sets—most concepts stall here.",
        actors: "SATT / TTOs, Pre-Seed & Seed VCs, Venture Studios, Bpifrance (i-Lab, Deeptech grants).",
        levers: "Recruiting experienced pharma/medtech operators, non-dilutive R&D leverage, clear killer-experiment milestones.",
        vcLens: "Can the team bridge lab science into a reproducible product before capital runs out?"
      },
      {
        id: "stage-3",
        step: "03",
        label: "Clinical & Regulatory",
        short: "Trials · CE MDR · FDA 510(k)",
        bottleneck: "Clinical trials, EU MDR Class IIa/IIb/III, and EU AI Act requirements lengthen timelines and burn cash.",
        actors: "ClinicalTrials.gov registries, CROs, Notified Bodies, FDA CDRH/CDER, ANSM / HAS.",
        levers: "Predicates (510(k)), adaptive trial design, real-world clinical evidence inside partner hospitals.",
        vcLens: "Is the clinical endpoint aligned with what regulators and buyers actually require?"
      },
      {
        id: "stage-4",
        step: "04",
        label: "Reimbursement & Payers",
        short: "PECAN · Art. 51 · DiGA · CPT",
        bottleneck: "Great clinical data fails commercially if nobody has a budget line or billing code to pay for it.",
        actors: "HAS / CNEDiMTS (France), BfArM (Germany), Mutuelles, Pharma PSPs, US CMS / Private Payers.",
        levers: "Early market access (PECAN, DiGA), hospital-ROI operational pricing, pharma co-development.",
        vcLens: "Who pays, from which budget silo, and how long does reimbursement take from Day 1?"
      },
      {
        id: "stage-5",
        step: "05",
        label: "Workflow & Adoption",
        short: "Hospitals · Clinicians · Patients",
        bottleneck: "Three extra clicks in a consultation or broken EHR integration kills adoption regardless of top-down TAM.",
        actors: "Hospital CIOs, department heads, nurses, GPs, outpatient clinics, patient associations.",
        levers: "Zero-friction UX, measurable hours saved per clinician, HL7/FHIR interoperability.",
        vcLens: "Does usage compound organically inside daily clinical routine without heroic change management?"
      }
    ],
    sectorMap: [
      {
        id: "ops-ai",
        title: "Hospital Ops & Workflow AI",
        query: "digital health",
        buyer: "Hospital Admin / Medical Directors",
        salesCycle: "3–9 months",
        regGate: "Low–Medium (GDPR, EU AI Act Admin)",
        capitalNeed: "Low–Medium (Software margins)",
        summary: "Ambient documentation, bed management, coding/billing, and scheduling tools with immediate, measurable time-saving ROI."
      },
      {
        id: "techbio",
        title: "TechBio & Translational Biotech",
        query: "biotech",
        buyer: "Pharma Partnerships / Specialists",
        salesCycle: "Multi-year clinical / licensing",
        regGate: "High (Phase I–III, EMA / FDA)",
        capitalNeed: "High (Syndicated VC + Non-dilutive)",
        summary: "AI-enabled target discovery, programmable biology, biomarkers, and novel modalities crossing the lab-to-clinic Valley of Death."
      },
      {
        id: "diagnostics-medtech",
        title: "Diagnostics & MedTech",
        query: "AI radiology",
        buyer: "Radiology / Pathology / Surgery Depts",
        salesCycle: "6–18 months",
        regGate: "Medium–High (CE MDR, FDA 510(k))",
        capitalNeed: "Medium–High (Hardware / Clinical studies)",
        summary: "Imaging AI, point-of-care diagnostics, and surgical hardware where regulatory clearance and clinical workflow integration gate scale."
      },
      {
        id: "prevention-dtx",
        title: "Prevention, DTx & Chronic Care",
        query: "GLP-1 obesity",
        buyer: "Payers, Mutuelles, Employers, Patients",
        salesCycle: "6–15 months (Payer-dependent)",
        regGate: "Medium (PECAN, DiGA, MDR Class IIa)",
        capitalNeed: "Medium (Evidence + Distribution)",
        summary: "Remote patient monitoring, digital therapeutics, and metabolic/preventive care pathways anchored in reimbursement and outcomes."
      }
    ],
    reimbursementMatrix: [
      {
        pathway: "France · PECAN",
        scope: "Digital Medical Devices & Telemonitoring",
        timeline: "~12 mo bridge funding",
        evidence: "Clinical or organizational benefit + CE mark",
        note: "1-year transitional reimbursement while completing HAS evaluation for LPPR."
      },
      {
        pathway: "France · Article 51",
        scope: "Care Pathway & Payment Innovation",
        timeline: "2–5 yr pilots",
        evidence: "Real-world medico-economic impact",
        note: "Tests bundled or outcome-based care models across hospital and outpatient care."
      },
      {
        pathway: "Germany · DiGA",
        scope: "Prescription Digital Therapeutics",
        timeline: "Fast-track ~3 mo review",
        evidence: "Positive healthcare effect (12-mo trial window)",
        note: "Provisional reimbursement possible while final RCT results are generated."
      },
      {
        pathway: "US · FDA 510(k) + CPT",
        scope: "Medical Devices & SaMD",
        timeline: "3–9 mo FDA + separate payer cycle",
        evidence: "Substantial equivalence to predicate",
        note: "FDA clearance opens marketing, but CPT codes & CMS/commercial coverage drive revenue."
      }
    ]
  },

  // Market Intelligence: verified public sources + empty tracker ready for user-added deals
  marketAnalysis: {
    fundingRounds: [],
    verifiedSources: [
      {
        title: "France Biotech — Panorama France HealthTech",
        date: "Annual Report",
        desc: "Official industry panorama tracking French Biotech, MedTech, and Digital Health fundraising, non-dilutive financing, and company density.",
        url: "https://www.france-biotech.fr/"
      },
      {
        title: "Dealroom — European HealthTech & Biotech Data",
        date: "Ongoing Tracker",
        desc: "European venture capital rounds, ecosystem valuations, and stage-by-stage capital trends across Digital Health and Life Sciences.",
        url: "https://dealroom.co/"
      },
      {
        title: "EUR-Lex — European Health Data Space (EHDS) & EU AI Act",
        date: "EU Official Journal",
        desc: "Primary legislative texts governing health data interoperability, secondary research access, and high-risk medical AI compliance in Europe.",
        url: "https://eur-lex.europa.eu/"
      },
      {
        title: "ClinicalTrials.gov & Europe PMC & openFDA",
        date: "Live Public APIs",
        desc: "Real-time clinical study registries, peer-reviewed biomedical publications, and FDA 510(k) device clearances queried directly below.",
        url: "https://clinicaltrials.gov/"
      }
    ],
    opportunities: []
  },

  // Sourcing: empty placeholders ready for Ruben's own deal sourcing & map
  sourcing: [],
  marketMap: [],

  // Notes & Thoughts: Ruben's authentic personal notes verbatim (light grammar/clarity only)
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


// CV: structured strictly from Ruben's verified background & credentials
cv: {
  summary: "Completing a dual engineering degree in Biomedical Engineering and Digital Health at ISEP in collaboration with Université Paris Cité and Arts et Métiers (Paris). Spent 12 years growing up across the US, Japan, and South Korea before continuing studies in Prague and Paris. Experience in B2B SaaS sales at Vigie AI (Station F) and executive commercial leadership at Junior ISEP.",

  professional: [
    {
      role: "Business Development",
      org: "Vigie AI",
      location: "Station F, Paris · B2B SaaS",
      period: "Dates not specified",
      logo: "/logos/vigie-ai.png",
      link: null,
      metrics: [
        "End-to-end B2B sales cycle",
        "Outbound prospecting to close",
        "Technical discovery"
      ],
      bullets: [
        "Managed full-cycle B2B SaaS sales, from outbound prospecting and technical discovery calls to negotiations and contract closure."
      ]
    }
  ],

  entrepreneurship: [
    {
      role: "Executive Board & Commercial Leadership",
      org: "Junior ISEP",
      location: "Paris · Junior-Enterprise",
      period: "Dates not specified",
      logo: "/logos/junior-isep.png",
      link: null,
      metrics: [
        "€245k annual turnover",
        "27 project managers",
        "€18k personally signed"
      ],
      bullets: [
        "Executive Board leadership within a Top 3 Junior-Enterprise in France.",
        "Contributed to commercial development and personally scoped and signed €18k in client contracts."
      ]
    }
  ],

  projects: [
    {
      title: "Chronix Podcast",
      tag: "Media",
      metric: "Co-Host",
      desc: "Co-hosted a podcast interviewing technology founders.",
      link: null
    },
    {
      title: "Prix de l'Innovation & IA Saint-Gobain",
      tag: "Award",
      metric: "Finalist",
      desc: "Finalist for the Saint-Gobain Innovation & AI Award.",
      link: null
    },
    {
      title: "Prix Alten du Meilleur Développement Commercial",
      tag: "Award",
      metric: "Finalist",
      desc: "Finalist for the Alten Best Commercial Development Award.",
      link: null
    }
  ],

  education: [
    {
      degree: "Dual Engineering Degree — Biomedical Engineering & Digital Health",
      school: "ISEP × Université Paris Cité / Arts et Métiers",
      location: "Paris, France",
      period: "Currently enrolled",
      details: "Interdisciplinary engineering curriculum bridging biomedical science, electronics, AI, medicine, and digital health."
    },
    {
      degree: "International Upbringing & Academic Path",
      school: "Studies in Prague & Paris · 12 Years Abroad",
      location: "United States · Japan · South Korea",
      period: "12 years abroad",
      details: "Cross-cultural background across North America, East Asia, and Central/Western Europe."
    }
  ],

  skillsAndAchievements: [
    {
      group: "Languages",
      items: [
        "French (Native)",
        "English (Bilingual)",
        "Japanese (Currently learning)",
        "Arabic (Next on list)"
      ]
    },
    {
      group: "Athletics & Extracurriculars",
      items: [
        "President of school combat sports club (MMA / Brazilian Jiu-Jitsu)",
        "Former departmental climbing champion",
        "Competitive tournament chess player"
      ]
    }
  ]
 }
}
