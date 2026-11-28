/*
 * The source material every answer must come from.
 *
 * Each passage is copied word for word from Muhammad Nami's official campaign
 * website (muhammadnami.com), retrieved 28 November 2026. Nothing here is
 * paraphrased or invented: the answer engine may only say what these passages
 * say, and every answer shows the passages it used.
 *
 * To add material (the manifesto when it is published, a new speech, a press
 * statement), append a passage with its own id. Never edit an existing id: it
 * is stored with past answers as their citation.
 */

export type Passage = {
  id: string
  /** Source name shown on the citation slip. */
  doc: string
  /** Section heading shown on the citation slip. */
  section: string
  /** Publication date, as the source gives it. Empty when the source gives none. */
  date: string
  url: string
  text: string
  /** Hausa text, only where the campaign itself has published a Hausa version. */
  textHa?: string
}

const SITE = 'muhammadnami.com'
const U = 'https://muhammadnami.com'

export const PASSAGES: Passage[] = [
  {
    id: 'vision-finance',
    doc: SITE,
    section: 'Vision: A state that funds itself',
    date: '',
    url: `${U}/vision/finance`,
    text:
      'A state that funds itself. Transparent internally generated revenue, digitised collection and open budgets — the FIRS playbook applied to Niger.\n\n' +
      'Niger State should not wait on Abuja for every naira. We will digitise revenue collection end to end, publish the budget and its execution every quarter, and put every kobo of public money where citizens can see it.',
    textHa:
      'Jiha mai ciyar da kanta. Kuɗin shiga na cikin gida a bayyane, tara haraji ta hanyar zamani da kasafin kuɗi a fili — dabarun FIRS a Jihar Neja.\n\n' +
      'Bai kamata Jihar Neja ta jira Abuja don kowace naira ba. Za mu mayar da tara kuɗin shiga ta hanyar zamani gaba ɗaya, mu buga kasafin kuɗi da yadda ake aiwatar da shi kowane wata uku, kuma mu sa kowane kobo na kuɗin jama’a inda ’yan ƙasa za su iya gani.',
  },
  {
    id: 'vision-security',
    doc: SITE,
    section: 'Vision: Safe communities',
    date: '',
    url: `${U}/vision/security`,
    text:
      'Safe communities. Close cooperation with federal forces, community policing that people trust, and protection for farming corridors.\n\n' +
      'Families in Mariga, Shiroro, Rafi and Munya have lived with banditry for too long. We will work with federal security agencies, invest in forward operating bases where they are needed, and build community policing that answers to the people it protects.',
    textHa:
      'Al’ummomi masu tsaro. Haɗin gwiwa mai ƙarfi da jami’an tsaro na tarayya, ’yan sandan al’umma da jama’a ke amincewa da su, da kare hanyoyin noma.\n\n' +
      'Iyalai a Mariga, Shiroro, Rafi da Munya sun daɗe suna fama da ’yan bindiga. Za mu yi aiki da hukumomin tsaro na tarayya, mu kafa sansanonin tsaro na gaba inda ake buƙata, kuma mu gina tsarin ’yan sandan al’umma da ke amsa wa jama’ar da yake karewa.',
  },
  {
    id: 'vision-agriculture',
    doc: SITE,
    section: 'Vision: Farm to market',
    date: '',
    url: `${U}/vision/agriculture`,
    text:
      'Farm to market. Rural roads, storage, irrigation along the Niger and Kaduna rivers, and flood resilience for Mokwa and riverine communities.\n\n' +
      'Niger is Nigeria\'s largest state by land and one of its most fertile. We will treat agriculture as an industry: rural roads to move harvests, storage to stop waste, irrigation to farm year-round, and flood defences so that Mokwa never happens again.',
    textHa:
      'Daga gona zuwa kasuwa. Hanyoyin ƙauye, rumbunan ajiya, ban ruwa a gefen kogunan Neja da Kaduna, da kariya daga ambaliya ga Mokwa da al’ummomin bakin kogi.\n\n' +
      'Neja ita ce jiha mafi girma a Najeriya ta fuskar faɗin ƙasa kuma ɗaya daga cikin mafi albarka. Za mu ɗauki noma a matsayin masana’anta: hanyoyin ƙauye don jigilar amfanin gona, rumbuna don hana ɓarna, ban ruwa don noma a duk shekara, da kariya daga ambaliya domin abin da ya faru a Mokwa kada ya sake faruwa.',
  },
  {
    id: 'vision-youth',
    doc: SITE,
    section: 'Vision: Young Niger',
    date: '',
    url: `${U}/vision/youth`,
    text:
      'Young Niger. Schools that teach, skills that pay, and digital jobs for the state\'s largest generation.\n\n' +
      'More than half of Niger State is under 20. We will rebuild basic education, fund technical and digital skills, and make the state a place where young people build a life instead of leaving to find one.',
    textHa:
      'Matasan Neja. Makarantu masu koyarwa, sana’o’i masu riba, da ayyukan zamani na dijital ga mafi yawan al’ummar jihar.\n\n' +
      'Fiye da rabin al’ummar Jihar Neja ba su kai shekara 20 ba. Za mu sake gina ilimin firamare, mu ɗauki nauyin koyon sana’o’i da fasahar zamani, kuma mu mayar da jihar wurin da matasa ke gina rayuwarsu maimakon barin ta don neman rayuwa.',
  },
  {
    id: 'vision-manifesto',
    doc: SITE,
    section: 'Vision: The full manifesto',
    date: '',
    url: `${U}/vision`,
    text:
      'The full manifesto. The campaign\'s manifesto is being finalised with input from all 25 local government areas. It will be published here in English, Nupe, Hausa and Gwari.',
    textHa:
      'Cikakkun manufofi. Ana kammala manufofin yaƙin neman zaɓe da gudummawa daga dukkan ƙananan hukumomi 25. Za a buga su a nan da Turanci, Nupe, Hausa da Gwari.',
  },
  {
    id: 'nami-2027',
    doc: SITE,
    section: 'Nami 2027',
    date: '',
    url: `${U}/nami-2027`,
    text:
      'The man who made Nigeria\'s revenue work can make Niger State greater. Muhammad Nami led the Federal Inland Revenue Service to the first ₦10 trillion tax year in Nigeria\'s history. He is coming home to bring the same discipline, transparency and results to Niger State.\n\n' +
      'Proof, not promises. ₦10.1tn: First ₦10 trillion tax year in Nigeria\'s history — 2022, under his leadership at FIRS. (Source: FIRS 2022 collection figures, reported by Leadership, Guardian and ThisDay, January 2023.) 59% of that year came from non-oil taxes — a state can fund itself without waiting on crude. 2021: TaxPro Max launched: Nigerians could register, file and pay tax from anywhere. 30+ years in tax, audit and public finance before he ran for anything.\n\n' +
      'Four commitments to Niger State, drawn from what people across the three zones say they need most: A state that funds itself; Safe communities; Farm to market; Young Niger.',
  },
  {
    id: 'diaspora',
    doc: SITE,
    section: 'Niger indigenes abroad',
    date: '',
    url: `${U}/nami-2027`,
    text:
      'Niger indigenes abroad. Whether you are in London, Houston, Toronto, Dubai or Johannesburg, you have family, land and a future in Niger State. Join a diaspora chapter and help shape the campaign from where you are.\n\n' +
      'Diaspora chapters. Chapters are forming in the United Kingdom, United States, Canada, the Gulf and South Africa.',
  },
  {
    id: 'about-life',
    doc: SITE,
    section: 'About: Life and career',
    date: '',
    url: `${U}/about`,
    text:
      '1968 — Born in Nami, Niger South. Raised in the Nupe heartland of Niger State.\n' +
      '1990s — Bayero University Kano and Ahmadu Bello University. BSc Sociology, then an MBA. Professional licences from the Chartered Institute of Taxation of Nigeria, ANAN and the Chartered Institute of Forensic and Investigation Professionals.\n' +
      '1993 — Joins PKF International. Rises to senior consultant in charge of tax management and advisory services.\n' +
      '2018 — Managing partner, Manam Professional Services. A chartered tax practice with offices in Kaduna, Abuja and Minna.\n' +
      '2019 – 2023 — Executive Chairman, Federal Inland Revenue Service. Appointed November 2019. Delivered record collections of ₦6.4 trillion in 2021 and ₦10.1 trillion in 2022, and rolled out the TaxPro Max digital tax platform. Also chaired the Joint Tax Board and the African Tax Administrators Forum, and served as President of the Commonwealth Association of Tax Administrators.\n' +
      'Ongoing — Chairman, Nigersouth Foundation. Transformers for 14 communities in Agaie, boreholes in Niger and Kaduna, hospital wards in Nami, classroom blocks and hostels, scholarships, and security equipment for vigilante groups.\n' +
      '2026 — PDP candidate for Governor of Niger State. Affirmed by the party\'s State Executive Committee in Minna in September 2026.\n' +
      'Fellow of the Chartered Institute of Taxation of Nigeria, ANAN and CMAN; Associate of NIM, CIS and ICAN. Executive training at ASCON and the Harvard Kennedy School of Government.',
  },
  {
    id: 'about-values',
    doc: SITE,
    section: 'About: What he stands for',
    date: '',
    url: `${U}/about`,
    text:
      'Results you can audit. Every claim on this site is backed by a public record.\n' +
      'Niger first. The state race is about competence and delivery, not national party politics.\n' +
      'Service, not office. Thirty years of building institutions that outlast the people who run them.',
  },
  {
    id: 'home-roles',
    doc: SITE,
    section: 'Home: Roles',
    date: '',
    url: U,
    text:
      'Mazhi Raban Nupe · Former Executive Chairman, FIRS. A tax administrator and public servant with more than three decades in accounting, audit and tax advisory. He led the Federal Inland Revenue Service from 2019 to 2023, chairs the Nigersouth Foundation, and is the PDP candidate for Governor of Niger State.\n\n' +
      'Executive Chairman, FIRS (2019–2023): Led the reforms that delivered the first ₦10 trillion tax year in Nigerian history. Chairman, Joint Tax Board: Coordinated federal and state tax authorities across Nigeria. Chairman, African Tax Administrators Forum: Represented Nigeria among Africa’s revenue authorities. President, Commonwealth Association of Tax Administrators: Led the Commonwealth body of tax administrations. Chairman, Nigersouth Foundation: Schools, boreholes, transformers, hospital wards and scholarships across Niger South.',
  },
  {
    id: 'record-firs',
    doc: SITE,
    section: 'Record: Annual FIRS collections under Nami',
    date: '',
    url: `${U}/record`,
    text:
      '2019 — Took office November 2019. Inherited a service under pressure to lift non-oil revenue. (Source: State House press release, Dec 2019.)\n' +
      '2021 — ₦6.4 trillion. Then the highest annual collection on record; TaxPro Max deployed end to end in June 2021. (Source: Leadership, “FIRS’ 4 years of sustained tax revenue growth”.)\n' +
      '2022 — ₦10.1 trillion. First ₦10 trillion year in Nigerian history; non-oil taxes were 59% of the total. (Source: Guardian, “FIRS collects ₦10.1 trillion, non-oil taxes 59%”.)\n' +
      '2023 — Automated Tax Clearance Certificates. Certificates issued online without visiting an office; tenure ended 14 September 2023. (Source: Leadership.)',
  },
  {
    id: 'record-reforms',
    doc: SITE,
    section: 'Record: Reforms that outlasted his tenure',
    date: '',
    url: `${U}/record`,
    text:
      'TaxPro Max. A home-grown platform that lets taxpayers register, file and pay from anywhere.\n' +
      'A data-centred institution. Restructured administration around taxpayer service and evidence.\n' +
      'Non-oil revenue. Shifted the country\'s revenue base away from crude oil — the same shift Niger State\'s finances need.\n\n' +
      'Recognition: Receiving an award at the 42nd Annual Technical Conference of the Commonwealth Association of Tax Administrators (CATA), which he served as President. ICAN Merit Award. BusinessDay Excellence in Public Service Award. Leadership Newspaper Public Service Person of the Year. (Source: Leadership, “Nami wins ICAN Merit Award, BusinessDay public service award”.)',
  },
  {
    id: 'projects',
    doc: SITE,
    section: 'Projects (from the campaign’s project brochure)',
    date: '',
    url: `${U}/projects`,
    text:
      'Zone A · Niger South: NITDA ICT Centre, Agaie. NITDA ICT Centre, Nami, at the Police Secondary School. Reconstruction of the Agaie – Katcha Road, Niger State. Nami Rural Hospital. Nami Police Secondary School. Dualisation of the Ilorin – Jebba – Mokwa/Bokani road in Kwara and Niger States. Senate Building, IBB University, Lapai: Facilitated over ₦3.0bn from TETFund to complete the Senate Building at IBB University, Lapai — abandoned since Engr. Abdullahi Kure.\n' +
      'Zone B · Niger East: The residential area by and behind Mobile Police Quarters, Tunga by Federal Prison, turned into a mini G.R.A. Rehabilitation of the Minna – Zungeru – Tegina Road. Dualisation of the Suleja – Minna Road, Phase II (KM 40+000 – KM 101+000). Regional FIRS office for the North Central states, Minna. Reconstruction of the Bida – Lambata Road. Land for a befitting FIRS-owned hotel and accommodation for staff. FIRS Training School, Minna.\n' +
      'Zone C · Niger North: Rehabilitation of the Tegina – Kontagora Road, Section II.\n' +
      'Photographs and project names are taken from the campaign’s project brochure.',
  },
  {
    id: 'foundation-about',
    doc: SITE,
    section: 'Nigersouth Foundation: Background and objectives',
    date: '',
    url: `${U}/foundation`,
    text:
      'Nigersouth Foundation is the Corporate Social Responsibility (CSR) initiative of Nigersouth Limited, established to promote sustainable social impact and community development through purposeful intervention programmes. Muhammad Nami (Mazhi Raban Nupe) is Chairman of its Board of Trustees.\n\n' +
      'Core objectives: Rehabilitate and restore damaged school facilities. Provide decent educational facilities and infrastructure. Prepare the younger generation for future leadership roles. Access to clean and sustainable water supply systems. Access to basic healthcare services within communities. Promote community safety, social stability and sustainable development.',
  },
  {
    id: 'foundation-plan',
    doc: SITE,
    section: 'Nigersouth Foundation: Developmental plan',
    date: '',
    url: `${U}/foundation`,
    text:
      'Education: Pay JAMB registration fees for 1,000 candidates every year for the next ten years across the eight local government areas of Niger South. Sponsor the five best graduating pupils from each of the eight LGAs through Police Secondary School Nami, junior to senior secondary. Pay all graduating pupils’ junior and senior WAEC exam fees. Pay school fees for all primary pupils at Police Secondary School Nami, regardless of tribe, religion or state of origin. Sponsor three students from each of the eight LGAs annually to study Accountancy, ICT & Computer Science or Medical Sciences at IBB University, Lapai. Sponsor three students annually from Nupe-speaking communities in Lokoja and Kaduna at Kogi and Kaduna State universities, and three from the Lafiagi, Tsonga and Patigi emirates at Kwara State University.\n' +
      'Power: Complete ongoing electricity projects in villages in Agaie LGA and initiate new projects for other communities in Niger South.\n' +
      'Health: Provide rural hospital wards for women and children and facilitate critical healthcare interventions in communities across the eight LGAs.\n' +
      'Security: Provide operational vehicles and motorcycles for security, and fence area police divisions and primary schools in the eight LGAs.\n' +
      'Humanitarian: Orphans — scholarships and healthcare support. Widows — skills acquisition and empowerment. Women and out-of-school children — skills acquisition and empowerment.',
  },
  {
    id: 'foundation-done',
    doc: SITE,
    section: 'Nigersouth Foundation: Completed projects',
    date: '',
    url: `${U}/foundation`,
    text:
      '14 transformers provided to communities in Agaie Local Government Area. New classroom blocks and male and female hostels; scholarships through school fees and educational materials. Manual and solar-powered boreholes for communities in Kaduna and Niger States. Operational equipment and logistics for vigilante operations in Nami, Agaie and other Niger State communities. Access road: Ibrahim Crescent, off Mashi Road, Kaduna South. Nami Rural Hospital: doctors’ and nurses’ quarters and male and female wards.',
  },
  {
    id: 'news-abduction',
    doc: 'Press release',
    section: 'Nami condemns abduction of 15 Islamiyyah girls, demands immediate rescue',
    date: '13 November 2026',
    url: `${U}/news/nami-condemns-abduction-15-islamiyyah-girls-maikujeri`,
    text:
      'The Governorship Candidate of the Peoples Democratic Party (PDP) in Niger State in the 2027 General Elections, Malam Muhammad Nami, has condemned in the strongest terms the abduction of 15 Islamiyyah girls and one teacher in Maikujeri village, Rafi Local Government Area of Niger State, on the 31st of October 2026.\n\n' +
      'Nami described the abduction as "wicked, heartless and a painful reminder of the deepening insecurity that has continued to ravage communities across Niger State."\n\n' +
      '"There has been no pledge, no plan, and no commitment to address the security challenges in the state. This silence is a betrayal of leadership and an abandonment of the victims and their families," the PDP governorship candidate added.\n\n' +
      'Nami demanded the immediate and unconditional rescue of the abducted girls and their teacher, calling on the State Government and all security agencies to act without further delay to secure their safe return. He said the people of Niger State deserved a government that would stand with them in times of pain.\n\n' +
      'Nami emphasised that he is coming to end the current spate of insecurity in Niger State. According to him, "Under our leadership, the safety of every child, every community, and every citizen will be a top priority. We will not be silent while our people are being kidnapped, killed, and displaced."',
  },
  {
    id: 'news-rural-women',
    doc: 'Statement',
    section: 'International Day of Rural Women 2026: six priorities for rural women',
    date: '15 October 2026',
    url: `${U}/news/nami-rural-women-dignity-livelihood-niger`,
    text:
      'Marking the International Day of Rural Women, PDP governorship candidate Malam Muhammad Nami called for urgent action to protect rural women in Niger State from insecurity, displacement and poverty. Real commitment, he argued, means guaranteeing women\'s safety, protecting their livelihoods and restoring their dignity.\n\n' +
      'Citing Niger State government reports of more than 300,000 people displaced across 10 local government areas, he said the situation demands immediate humanitarian intervention and a comprehensive security strategy.\n\n' +
      '"Rural women must not be forgotten in the conversation about security and development in Niger State," he said.\n\n' +
      'He outlined six priorities for rural women: Treating security as a fundamental right and protecting vulnerable farming communities; Safe, voluntary return and the rebuilding of homes and services; Humanitarian support for displaced women and children, including health, water and hygiene; Protecting farm livelihoods through land, inputs and financial support; Economic empowerment via cooperatives, credit, training and small-business support; Inclusive governance and transparent monitoring of public resources for women\'s welfare.\n\n' +
      'He added that communities hosting displaced families should receive adequate support. (Source: The Dream Daily, 15 October 2026.)',
  },
  {
    id: 'news-rural-women-ltv',
    doc: 'Statement',
    section: 'Nami seeks protection, economic support for rural women',
    date: '15 October 2026',
    url: `${U}/news/nami-protection-economic-support-rural-women-ltv`,
    text:
      'He called for a security framework to protect rural settlements and farming communities, rescue abducted persons and restore peace; humanitarian aid, reconstruction and safe, voluntary returns for displaced families, with support for host communities; and economic support for farmers through land, seeds, fertilisers, equipment and finance.\n\n' +
      'For rural women specifically, Nami advocated agricultural cooperatives, affordable credit, vocational training and small-business support, and urged that rural women be given a greater role in decisions on security, resettlement and recovery, alongside transparency in the use of public funds for affected communities. He said protecting rural women was essential to restoring food security. (Source: LTV (Lapai TV), 15 October 2026.)',
  },
  {
    id: 'news-affirmed',
    doc: 'Press release',
    section: 'PDP affirms Muhammad Nami as governorship candidate',
    date: '6 September 2026',
    url: `${U}/news/nami-affirmed-pdp-candidate`,
    text:
      'The Peoples Democratic Party (PDP) in Niger State has affirmed Muhammad Nami as its candidate for the 2027 governorship election, following a resolution of the State Executive Committee meeting with local government party chairmen held in Minna, after the voluntary withdrawal of Arch. Abubakar Sulaiman.\n\n' +
      'Nami, who served as Executive Chairman of the Federal Inland Revenue Service from 2019 to 2023, thanked the party and pledged a campaign focused on public finance, security, agriculture and jobs for young people across all 25 local government areas.',
  },
  {
    id: 'news-inec',
    doc: 'News',
    section: 'INEC declares Nami as PDP governorship candidate in Niger State',
    date: '11 October 2026',
    url: `${U}/news/inec-declares-nami-pdp-governorship-candidate-niger`,
    text:
      'The Independent National Electoral Commission (INEC) has officially recognised Malam Muhammad Nami as the Peoples Democratic Party (PDP) governorship candidate for Niger State, following INEC\'s release of its final list of gubernatorial candidates for the 2027 general election, which names Nami as the PDP\'s candidate for the governorship poll scheduled for 6 February 2027.\n\n' +
      'Supporters were urged to collect their Permanent Voter\'s Cards (PVCs) during INEC\'s ongoing collection exercise ahead of the election. (Source: The Dream Daily, 11 October 2026.)',
  },
  {
    id: 'news-council',
    doc: 'News',
    section: 'Niger PDP unveils campaign council for Nami',
    date: '8 October 2026',
    url: `${U}/news/niger-pdp-unveils-campaign-council-for-governorship-candidate-nami`,
    text:
      'The Niger State chapter of the Peoples Democratic Party (PDP) has unveiled the leadership structure that will drive the governorship campaign of its candidate, Malam Muhammad Nami. State PDP Chairman, Hon. Halidu Aliyu Muhammad (Kauran Bargu), announced the campaign council, while the party\'s 2027 deputy governorship candidate, Hon. Dahiru DanAzumi, presented the official appointment letters.\n\n' +
      'Key appointments include: Alhaji Gambo Ladan — Director-General of the Nami Campaign Organisation; Arc. Suleiman (Maibabur) — Campaign Advisory Chairman. (Source: The Dream Daily, 8 October 2026.)',
  },
  {
    id: 'news-top10',
    doc: 'News',
    section: 'The Top 10 Magazine cover: “A Man of Excellence on a Rescue Mission”',
    date: '15 September 2026',
    url: `${U}/news/muhammad-nami-the-top10-magazine-cover-sept-2026`,
    text:
      'Born in 1968 in Nami village, Agaie Local Government Area of Niger State, he holds a bachelor\'s degree in Sociology from Bayero University, Kano and a Master\'s in Business Administration from Ahmadu Bello University, Zaria, and is a Fellow of the Chartered Institute of Taxation of Nigeria. He founded Manam Professional Services, a tax and business advisory firm, and served on the 2017 Presidential Committee on Audit of Recovered Stolen Assets.\n\n' +
      'The edition examines the proposition Nami is placing before the people of Niger State as the PDP governorship candidate for 2027 — a transformation agenda centred on financial discipline, agriculture, industrialisation, human-capital development, security, infrastructure and transparent governance. (Source: The Top 10 Magazine, Vol. 3, Issue 74, September 2026.)',
  },
  {
    id: 'news-miners',
    doc: 'News',
    section: 'Nami donates N15 million, 38 motorcycles to families of deceased miners',
    date: '15 October 2026',
    url: `${U}/news/nami-donates-15m-38-motorcycles-miners-ltv`,
    text:
      'The Peoples Democratic Party (PDP) governorship candidate for Niger State, Malam Muhammad Nami, has donated N15 million and 38 motorcycles to the families of 37 artisanal miners who died in the custody of the Nigeria Security and Civil Defence Corps (NSCDC) in Niger State, fulfilling an earlier pledge. Nami said the donation was intended to show solidarity and provide practical help during a time of hardship. (Source: LTV (Lapai TV), 15 October 2026.)',
  },
  {
    id: 'news-neco',
    doc: 'News',
    section: 'Hadiza Nami donates 500 NECO forms to students',
    date: '16 October 2026',
    url: `${U}/news/hadiza-nami-donates-500-neco-forms-students`,
    text:
      'Hajiya Hadiza Muhammad Nami, wife of the Peoples Democratic Party (PDP) governorship candidate in Niger State, Malam Muhammad Nami, has donated National Examinations Council (NECO) forms to 500 indigent students across the state\'s three senatorial zones, as part of her ongoing grassroots empowerment support. (Source: Sky Bullet News, 16 October 2026.)',
  },
  {
    id: 'niger-facts',
    doc: SITE,
    section: 'Niger State at a glance',
    date: '',
    url: `${U}/niger`,
    text:
      'Niger State is a state in central Nigeria — not the Republic of Niger. Capital: Minna. Land area: about 76,000 km² — Nigeria\'s largest state. Local government areas: 25. Senatorial zones: 3 — Niger South, Niger East, Niger North. Major peoples: Nupe, Gbagyi, Hausa, Kambari, Kamuku, Fulani and others. Rivers and dams: Niger and Kaduna rivers; Kainji, Jebba and Shiroro hydroelectric dams.\n\n' +
      'Niger South (Zone A): Agaie, Bida, Edati, Gbako, Katcha, Lapai, Lavun, Mokwa. Niger East (Zone B): Bosso, Chanchaga, Gurara, Munya, Paikoro, Rafi, Shiroro, Suleja, Tafa. Niger North (Zone C): Agwara, Borgu, Kontagora, Magama, Mariga, Mashegu, Rijau, Wushishi.',
  },
]

export const PASSAGE_BY_ID = new Map(PASSAGES.map((p) => [p.id, p]))

export type Citation = { id: string; doc: string; section: string; date: string; url: string; text: string }

export function citationFor(id: string, lang: string): Citation | null {
  const p = PASSAGE_BY_ID.get(id)
  if (!p) return null
  return { id: p.id, doc: p.doc, section: p.section, date: p.date, url: p.url, text: lang === 'ha' && p.textHa ? p.textHa : p.text }
}

/** The corpus as the model sees it: stable order, stable bytes, so the prompt cache holds. */
export function corpusForPrompt(): string {
  return PASSAGES.map((p) =>
    `<passage id="${p.id}" source="${p.doc}" section="${p.section}"${p.date ? ` date="${p.date}"` : ''}>\n${p.text}${p.textHa ? `\n[Campaign's own Hausa version]\n${p.textHa}` : ''}\n</passage>`,
  ).join('\n\n')
}
