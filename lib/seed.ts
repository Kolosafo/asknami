/*
 * Answers available from the first day, before the team has answered anything.
 *
 * Each one is the campaign's own published wording, word for word, from
 * muhammadnami.com (English) and its Hausa pages (Hausa), so nothing here is
 * composed by this platform. They are labelled "From my published documents"
 * and cite the passage they come from. The team can unpublish or replace them
 * from the dashboard.
 */

type Seed = { question: string; answer: string; lang: 'en' | 'ha'; topic: string; citations: string[]; source: 'official' }

export const SEED_ANSWERS: Seed[] = [
  {
    lang: 'en', topic: 'finance', citations: ['vision-finance'], source: 'official',
    question: 'How will Niger State fund itself?',
    answer:
      'Niger State should not wait on Abuja for every naira. We will digitise revenue collection end to end, publish the budget and its execution every quarter, and put every kobo of public money where citizens can see it.\n\n' +
      'Transparent internally generated revenue, digitised collection and open budgets — the FIRS playbook applied to Niger.',
  },
  {
    lang: 'en', topic: 'security', citations: ['vision-security'], source: 'official',
    question: 'What will you do about insecurity?',
    answer:
      'Families in Mariga, Shiroro, Rafi and Munya have lived with banditry for too long. We will work with federal security agencies, invest in forward operating bases where they are needed, and build community policing that answers to the people it protects.\n\n' +
      'Close cooperation with federal forces, community policing that people trust, and protection for farming corridors.',
  },
  {
    lang: 'en', topic: 'agriculture', citations: ['vision-agriculture'], source: 'official',
    question: 'What is your plan for agriculture?',
    answer:
      'Niger is Nigeria\'s largest state by land and one of its most fertile. We will treat agriculture as an industry: rural roads to move harvests, storage to stop waste, irrigation to farm year-round, and flood defences so that Mokwa never happens again.\n\n' +
      'Rural roads, storage, irrigation along the Niger and Kaduna rivers, and flood resilience for Mokwa and riverine communities.',
  },
  {
    lang: 'en', topic: 'youth', citations: ['vision-youth'], source: 'official',
    question: 'What is your plan for young people and jobs?',
    answer:
      'More than half of Niger State is under 20. We will rebuild basic education, fund technical and digital skills, and make the state a place where young people build a life instead of leaving to find one.\n\n' +
      'Schools that teach, skills that pay, and digital jobs for the state\'s largest generation.',
  },
  {
    lang: 'en', topic: 'governance', citations: ['vision-manifesto'], source: 'official',
    question: 'When will your manifesto be published?',
    answer:
      'The campaign\'s manifesto is being finalised with input from all 25 local government areas. It will be published in English, Nupe, Hausa and Gwari.',
  },
  {
    lang: 'ha', topic: 'finance', citations: ['vision-finance'], source: 'official',
    question: 'Ta yaya Jihar Neja za ta ciyar da kanta?',
    answer:
      'Bai kamata Jihar Neja ta jira Abuja don kowace naira ba. Za mu mayar da tara kuɗin shiga ta hanyar zamani gaba ɗaya, mu buga kasafin kuɗi da yadda ake aiwatar da shi kowane wata uku, kuma mu sa kowane kobo na kuɗin jama’a inda ’yan ƙasa za su iya gani.\n\n' +
      'Kuɗin shiga na cikin gida a bayyane, tara haraji ta hanyar zamani da kasafin kuɗi a fili — dabarun FIRS a Jihar Neja.',
  },
  {
    lang: 'ha', topic: 'security', citations: ['vision-security'], source: 'official',
    question: 'Me za ka yi game da rashin tsaro?',
    answer:
      'Iyalai a Mariga, Shiroro, Rafi da Munya sun daɗe suna fama da ’yan bindiga. Za mu yi aiki da hukumomin tsaro na tarayya, mu kafa sansanonin tsaro na gaba inda ake buƙata, kuma mu gina tsarin ’yan sandan al’umma da ke amsa wa jama’ar da yake karewa.\n\n' +
      'Haɗin gwiwa mai ƙarfi da jami’an tsaro na tarayya, ’yan sandan al’umma da jama’a ke amincewa da su, da kare hanyoyin noma.',
  },
  {
    lang: 'ha', topic: 'agriculture', citations: ['vision-agriculture'], source: 'official',
    question: 'Menene shirinka na noma?',
    answer:
      'Neja ita ce jiha mafi girma a Najeriya ta fuskar faɗin ƙasa kuma ɗaya daga cikin mafi albarka. Za mu ɗauki noma a matsayin masana’anta: hanyoyin ƙauye don jigilar amfanin gona, rumbuna don hana ɓarna, ban ruwa don noma a duk shekara, da kariya daga ambaliya domin abin da ya faru a Mokwa kada ya sake faruwa.\n\n' +
      'Hanyoyin ƙauye, rumbunan ajiya, ban ruwa a gefen kogunan Neja da Kaduna, da kariya daga ambaliya ga Mokwa da al’ummomin bakin kogi.',
  },
  {
    lang: 'ha', topic: 'youth', citations: ['vision-youth'], source: 'official',
    question: 'Menene shirinka ga matasa da ayyukan yi?',
    answer:
      'Fiye da rabin al’ummar Jihar Neja ba su kai shekara 20 ba. Za mu sake gina ilimin firamare, mu ɗauki nauyin koyon sana’o’i da fasahar zamani, kuma mu mayar da jihar wurin da matasa ke gina rayuwarsu maimakon barin ta don neman rayuwa.\n\n' +
      'Makarantu masu koyarwa, sana’o’i masu riba, da ayyukan zamani na dijital ga mafi yawan al’ummar jihar.',
  },
  {
    lang: 'ha', topic: 'governance', citations: ['vision-manifesto'], source: 'official',
    question: 'Yaushe za a wallafa manufofinka?',
    answer:
      'Ana kammala manufofin yaƙin neman zaɓe da gudummawa daga dukkan ƙananan hukumomi 25. Za a buga su da Turanci, Nupe, Hausa da Gwari.',
  },
]
