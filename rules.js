// TypoGrammar Write — Offline rules engine
// All checks run locally. No network. No tracking.
//
// Each rule:
//   id        : stable unique id
//   category  : 'grammar' | 'spelling' | 'style' | 'learner'
//   severity  : 'error' | 'suggestion'
//   pattern   : RegExp (must have /g flag) — capture groups optional
//   replace   : string OR (match) => string
//   short     : short label (shown in suggestion list)
//   message   : title in popup
//   explain   : friendly learner-oriented explanation
//   level     : 'basic' | 'advanced'  (basic = always on, advanced = only in Advanced mode)

(function (root) {
  'use strict';

  const RULES = [
    // ========= SUBJECT–VERB AGREEMENT =========
    {
      id: 'sva-pron-has',
      category: 'grammar', severity: 'error', level: 'basic',
      pattern: /\b(I|we|they|you)\s+has\b/gi,
      replace: (m) => `${m[1]} have`,
      short: 'Subject–verb agreement',
      message: 'Subject–verb agreement',
      explain: 'Use "have" with the pronouns I, we, you, and they. The verb "has" is only used with he, she, or it.'
    },
    {
      id: 'sva-he-have',
      category: 'grammar', severity: 'error', level: 'basic',
      // Lookbehind: "does he have", "will she have", "to have" etc. are correct —
      // after an auxiliary/modal the base form "have" is required.
      pattern: /(?<!\b(?:do|does|did|will|would|shall|should|can|could|may|might|must|to|not|n't)\s)\b(he|she|it)\s+have\b/gi,
      replace: (m) => `${m[1]} has`,
      short: 'Subject–verb agreement',
      message: 'Subject–verb agreement',
      explain: 'Use "has" with he, she, and it. Use "have" with I, you, we, and they.'
    },
    {
      id: 'sva-pron-was-were',
      category: 'grammar', severity: 'error', level: 'basic',
      pattern: /\b(we|they|you)\s+was\b/gi,
      replace: (m) => `${m[1]} were`,
      short: 'Subject–verb agreement',
      message: '"was" should be "were"',
      explain: 'Use "were" with you, we, and they. Use "was" only with I, he, she, or it.'
    },
    {
      id: 'sva-i-are',
      category: 'grammar', severity: 'error', level: 'basic',
      pattern: /\bI\s+are\b/g,
      replace: 'I am',
      short: 'Subject–verb agreement',
      message: '"I are" → "I am"',
      explain: 'Use "am" with the pronoun I. Example: I am ready.'
    },
    {
      id: 'sva-i-is',
      category: 'grammar', severity: 'error', level: 'basic',
      pattern: /\bI\s+is\b/g,
      replace: 'I am',
      short: 'Subject–verb agreement',
      message: '"I is" → "I am"',
      explain: 'Use "am" with I. "Is" is for he, she, or it.'
    },

    // ========= AUXILIARY DO/DOES/DID + BASE FORM =========
    // Catches "does he has", "do they goes", "did she went", "does it works", etc.
    {
      id: 'aux-do-has',
      category: 'grammar', severity: 'error', level: 'basic',
      pattern: /\b(do|does|did)\s+((?:\w+\s+){0,2})has\b/gi,
      replace: (m) => `${m[1]} ${m[2]}have`,
      short: 'Use base form after do/does/did',
      message: 'Use "have" after do/does/did',
      explain: 'After "do", "does", or "did", the main verb must be in its base form. Use "have", not "has". Example: "Does he have the key?"'
    },
    {
      id: 'aux-do-was-were',
      category: 'grammar', severity: 'error', level: 'basic',
      pattern: /\b(do|does|did)\s+((?:\w+\s+){0,2})(was|were|is|are|am)\b/gi,
      replace: (m) => `${m[1]} ${m[2]}be`,
      short: 'Use "be" after do/does/did',
      message: 'Use "be" after do/does/did',
      explain: 'After "do", "does", or "did", use the base form "be" — not "is", "am", "are", "was", or "were". Usually "be" is unnecessary here; rephrase the sentence.'
    },
    {
      id: 'aux-do-went',
      category: 'grammar', severity: 'error', level: 'basic',
      pattern: /\b(do|does|did)\s+((?:\w+\s+){0,2})went\b/gi,
      replace: (m) => `${m[1]} ${m[2]}go`,
      short: 'Use base form after do/does/did',
      message: 'Use "go" after do/does/did',
      explain: 'After "do", "does", or "did", use the base form of the verb. "Did he went?" → "Did he go?"'
    },
    {
      id: 'aux-do-3sg',
      category: 'grammar', severity: 'error', level: 'basic',
      // common 3rd-person singular -s verbs after do/does/did
      pattern: /\b(do|does|did)\s+((?:\w+\s+){0,2})(goes|comes|wants|likes|knows|works|plays|takes|makes|says|sees|gets|gives|finds|needs|reads|writes|runs|sleeps|eats|drinks|opens|closes|starts|stops|loves|lives|moves|brings)\b/gi,
      replace: (m) => `${m[1]} ${m[2]}${m[3].replace(/(s|es)$/i, '').replace(/^goe$/i, 'go')}`,
      short: 'Use base form after do/does/did',
      message: 'Use the base form after do/does/did',
      explain: 'After "do", "does", or "did", the main verb must be in its base form. Drop the -s ending. Example: "Does she goes?" → "Does she go?"'
    },

    // ========= 3rd PERSON SINGULAR -S =========
    {
      id: 'sva-he-base-have',
      category: 'grammar', severity: 'error', level: 'basic',
      // Lookbehind: "does he go", "let it go", "watch him...", "make it do" are correct.
      pattern: /(?<!\b(?:do|does|did|will|would|shall|should|can|could|may|might|must|to|not|n't|let|lets|letting|make|makes|made|making|help|helps|helped|helping|watch|watched|watching|see|saw|seen|hear|heard|that|and|or|nor)\s)\b(he|she|it)\s+(do|go)\b(?!\s+(?:not|n't))/gi,
      replace: (m) => {
        const v = m[2].toLowerCase();
        const map = { do: 'does', go: 'goes' };
        return `${m[1]} ${map[v]}`;
      },
      short: '3rd person singular -s',
      message: 'Add -s/-es for he/she/it',
      explain: 'In the present simple, add -s or -es after he, she, or it. "He do" → "He does". "She go" → "She goes".'
    },

    // ========= COMMON LEARNER PREPOSITION MISTAKES =========
    {
      id: 'prep-capable-to',
      category: 'learner', severity: 'error', level: 'basic',
      pattern: /\bcapable\s+to\b/gi,
      replace: 'capable of',
      short: 'Preposition: capable of',
      message: '"capable to" → "capable of"',
      explain: 'After "capable", use "of" + the -ing form of the verb. Example: capable of working.'
    },
    {
      id: 'prep-discuss-about',
      category: 'learner', severity: 'error', level: 'basic',
      pattern: /\bdiscuss\s+about\b/gi,
      replace: 'discuss',
      short: 'Wordy: discuss',
      message: '"discuss about" → "discuss"',
      explain: '"Discuss" already means "to talk about". You don\'t need "about" after it.'
    },
    {
      id: 'prep-explain-me',
      category: 'learner', severity: 'error', level: 'basic',
      pattern: /\bexplain\s+(me|him|her|us|them)\b/gi,
      replace: (m) => `explain to ${m[1].toLowerCase()}`,
      short: 'Preposition: explain to',
      message: '"explain me" → "explain to me"',
      explain: 'In English, you "explain something to someone". Always add "to" before the person.'
    },
    {
      id: 'prep-different-than',
      category: 'style', severity: 'suggestion', level: 'basic',
      pattern: /\bdifferent\s+than\b/gi,
      replace: 'different from',
      short: 'Preposition: different from',
      message: '"different than" → "different from"',
      explain: 'In standard English, use "different from". "Different than" is informal.'
    },
    {
      id: 'prep-depend-of',
      category: 'learner', severity: 'error', level: 'basic',
      pattern: /\bdepend(s|ed|ing)?\s+of\b/gi,
      replace: (m) => `depend${m[1] || ''} on`,
      short: 'Preposition: depend on',
      message: '"depend of" → "depend on"',
      explain: 'Use "depend on", not "depend of". Example: It depends on the weather.'
    },

    // ========= ARTICLES =========
    {
      id: 'art-a-vowel',
      category: 'grammar', severity: 'error', level: 'basic',
      // Excluded: words starting with a "yu"/"wu" sound (useful, university, European,
      // unanimous, one, once…) and U-acronyms ("a US citizen") — those correctly take "a".
      pattern: /\ba\s+(?=[aeiouAEIOU])(?!one\b|once\b|onesie\b|u[sn]e|usu|uti|unani|ubiq|uni[a-z]|ur[aio]|eu[a-zA-Z]|ewe\b|ufo\b|U[A-Z])([a-zA-Z]+)/g,
      replace: (m) => `an ${m[1]}`,
      short: 'Article: a → an',
      message: 'Use "an" before a vowel sound',
      explain: 'Use "an" before words that start with a vowel sound (a, e, i, o, u). Example: an apple, an idea, an honest person.'
    },
    {
      id: 'art-an-cons',
      category: 'grammar', severity: 'error', level: 'basic',
      // Excluded: silent-h words (hour, honest, honor/honour, heir + derivatives) and
      // acronyms whose first letter is pronounced with a vowel sound ("an MBA", "an FBI",
      // "an SUV", "an X-ray") — F, H, L, M, N, R, S, X read as ef, aitch, el, em, en, ar, es, ex.
      pattern: /\ban\s+(?=[bcdfghjklmnpqrstvwxyzBCDFGHJKLMNPQRSTVWXYZ])(?!hour|honest|honor|honour|heir|[FHLMNRSX][A-Z])([a-zA-Z]+)/g,
      replace: (m) => `a ${m[1]}`,
      short: 'Article: an → a',
      message: 'Use "a" before a consonant sound',
      explain: 'Use "a" before words that start with a consonant sound. Example: a book, a university (sounds like "you"), a European trip.'
    },

    // ========= UNCOUNTABLE NOUNS (very common learner errors) =========
    {
      id: 'unc-informations',
      category: 'learner', severity: 'error', level: 'basic',
      pattern: /\binformations\b/gi,
      replace: 'information',
      short: 'Uncountable noun',
      message: '"informations" → "information"',
      explain: '"Information" is uncountable in English — there is no plural form. Say "some information" or "pieces of information".'
    },
    {
      id: 'unc-advices',
      category: 'learner', severity: 'error', level: 'basic',
      pattern: /\badvices\b/gi,
      replace: 'advice',
      short: 'Uncountable noun',
      message: '"advices" → "advice"',
      explain: '"Advice" is uncountable. Use "some advice" or "a piece of advice".'
    },
    {
      id: 'unc-equipments',
      category: 'learner', severity: 'error', level: 'basic',
      pattern: /\bequipments\b/gi,
      replace: 'equipment',
      short: 'Uncountable noun',
      message: '"equipments" → "equipment"',
      explain: '"Equipment" is uncountable. Use "some equipment" or "pieces of equipment".'
    },
    {
      id: 'unc-furnitures',
      category: 'learner', severity: 'error', level: 'basic',
      pattern: /\bfurnitures\b/gi,
      replace: 'furniture',
      short: 'Uncountable noun',
      message: '"furnitures" → "furniture"',
      explain: '"Furniture" is uncountable. Say "some furniture" or "pieces of furniture".'
    },
    {
      id: 'unc-knowledges',
      category: 'learner', severity: 'error', level: 'basic',
      pattern: /\bknowledges\b/gi,
      replace: 'knowledge',
      short: 'Uncountable noun',
      message: '"knowledges" → "knowledge"',
      explain: '"Knowledge" has no plural. Use "knowledge" or "areas of knowledge".'
    },
    {
      id: 'unc-researches',
      category: 'learner', severity: 'suggestion', level: 'basic',
      pattern: /\bresearches\b/gi,
      replace: 'research',
      short: 'Uncountable noun',
      message: '"researches" → "research"',
      explain: '"Research" is usually uncountable. Use "research" or "research projects".'
    },

    // ========= COMMON LEARNER STRUCTURE =========
    {
      id: 'be-agree',
      category: 'learner', severity: 'error', level: 'basic',
      pattern: /\b(I|we|they|you|he|she)\s+(am|are|is)\s+agree\b/gi,
      replace: (m) => {
        const p = m[1];
        const verb = (/^(i)$/i.test(p)) ? 'agree'
                  : (/^(he|she)$/i.test(p)) ? 'agrees'
                  : 'agree';
        return `${p} ${verb}`;
      },
      short: 'Verb form',
      message: '"am/are/is agree" → "agree"',
      explain: '"Agree" is a verb, not an adjective. Don\'t use "be" before it. Say "I agree", not "I am agree".'
    },
    {
      id: 'more-better',
      category: 'grammar', severity: 'error', level: 'basic',
      pattern: /\bmore\s+(better|worse|bigger|smaller|faster|slower|easier|harder)\b/gi,
      replace: (m) => m[1],
      short: 'Double comparative',
      message: 'Don\'t use "more" with comparatives',
      explain: 'Words like "better" and "bigger" are already comparatives. Don\'t add "more" before them.'
    },
    {
      id: 'most-best',
      category: 'grammar', severity: 'error', level: 'basic',
      pattern: /\bmost\s+(best|worst|biggest|smallest|fastest|easiest|hardest)\b/gi,
      replace: (m) => `the ${m[1]}`,
      short: 'Double superlative',
      message: 'Don\'t use "most" with superlatives',
      explain: 'Superlatives like "best" already mean "most good". Use "the best", not "the most best".'
    },
    {
      id: 'every-people',
      category: 'learner', severity: 'error', level: 'basic',
      pattern: /\bevery\s+people\b/gi,
      replace: 'everyone',
      short: 'Word choice',
      message: '"every people" → "everyone"',
      explain: 'Use "everyone" or "every person". "People" is already plural, so you can\'t say "every people".'
    },
    {
      id: 'peoples-many',
      category: 'learner', severity: 'error', level: 'basic',
      pattern: /\bpeoples\b/gi,
      replace: 'people',
      short: 'Plural form',
      message: '"peoples" → "people"',
      explain: '"People" is already plural. The form "peoples" only refers to nations or ethnic groups.'
    },
    {
      id: 'childrens',
      category: 'learner', severity: 'error', level: 'basic',
      pattern: /\bchildrens\b/gi,
      replace: 'children',
      short: 'Plural form',
      message: '"childrens" → "children"',
      explain: '"Children" is already the plural of "child". There is no "s" at the end.'
    },

    // ========= YOUR / YOU'RE — ITS / IT'S =========
    {
      id: 'your-welcome',
      category: 'spelling', severity: 'error', level: 'basic',
      pattern: /\byour\s+welcome\b/gi,
      replace: "you're welcome",
      short: 'your → you\'re',
      message: '"your welcome" → "you\'re welcome"',
      explain: '"You\'re" means "you are". "Your" shows possession (your book, your house).'
    },
    // ========= SPELLING (very common) =========
    { id:'sp-recieve',  category:'spelling', severity:'error', level:'basic', pattern:/\brecieve(d|s|ing)?\b/gi, replace:(m)=>`receive${m[1]||''}`, short:'Spelling', message:'"recieve" → "receive"', explain:'Remember the rule: "i" before "e", except after "c". So it is r-e-c-e-i-v-e.' },
    { id:'sp-seperate', category:'spelling', severity:'error', level:'basic', pattern:/\bseperate(d|s|ly|ing)?\b/gi, replace:(m)=>`separate${m[1]||''}`, short:'Spelling', message:'"seperate" → "separate"', explain:'It\'s spelled with two A\'s: sep-A-r-A-te.' },
    { id:'sp-occured',  category:'spelling', severity:'error', level:'basic', pattern:/\boccur(ed|ing)\b/gi, replace:(m)=>`occurr${m[1]}`, short:'Spelling', message:'Double the "r" in "occurred"', explain:'When adding -ed or -ing to "occur", double the r: occurred, occurring.' },
    { id:'sp-definately', category:'spelling', severity:'error', level:'basic', pattern:/\bdefinately\b/gi, replace:'definitely', short:'Spelling', message:'"definately" → "definitely"', explain:'It comes from "definite" — so the middle is -i-, not -a-: def-i-n-i-tely.' },
    { id:'sp-alot',     category:'spelling', severity:'error', level:'basic', pattern:/\balot\b/gi, replace:'a lot', short:'Spelling', message:'"alot" → "a lot"', explain:'"A lot" is always two separate words.' },
    { id:'sp-untill',   category:'spelling', severity:'error', level:'basic', pattern:/\buntill\b/gi, replace:'until', short:'Spelling', message:'"untill" → "until"', explain:'"Until" has only one L at the end.' },
    { id:'sp-tommorow', category:'spelling', severity:'error', level:'basic', pattern:/\btomm?orr?ow\b/gi, replace:'tomorrow', short:'Spelling', message:'Spelling: "tomorrow"', explain:'One M, two R\'s: t-o-m-o-r-r-o-w.' },
    { id:'sp-wich',     category:'spelling', severity:'error', level:'basic', pattern:/\bwich\b/g, replace:'which', short:'Spelling', message:'"wich" → "which"', explain:'It starts with "wh-": which.' },
    { id:'sp-thier',    category:'spelling', severity:'error', level:'basic', pattern:/\bthier\b/gi, replace:'their', short:'Spelling', message:'"thier" → "their"', explain:'"i before e, except after c". The correct spelling is t-h-e-i-r.' },
    { id:'sp-becuase',  category:'spelling', severity:'error', level:'basic', pattern:/\bbecuase\b/gi, replace:'because', short:'Spelling', message:'"becuase" → "because"', explain:'The correct order is b-e-c-a-u-s-e.' },
    { id:'sp-goverment',category:'spelling', severity:'error', level:'basic', pattern:/\bgoverment\b/gi, replace:'government', short:'Spelling', message:'"goverment" → "government"', explain:'Don\'t forget the "n" in the middle: govern + ment.' },
    { id:'sp-enviroment',category:'spelling', severity:'error', level:'basic', pattern:/\benviroment\b/gi, replace:'environment', short:'Spelling', message:'"enviroment" → "environment"', explain:'Don\'t forget the "n": environ + ment.' },
    { id:'sp-truely',   category:'spelling', severity:'error', level:'basic', pattern:/\btruely\b/gi, replace:'truly', short:'Spelling', message:'"truely" → "truly"', explain:'Drop the "e" before adding "-ly": truly.' },
    { id:'sp-greatful', category:'spelling', severity:'error', level:'basic', pattern:/\bgreatful\b/gi, replace:'grateful', short:'Spelling', message:'"greatful" → "grateful"', explain:'It comes from "gratitude", not "great". Spell it grate-ful.' },

    // ========= MORE FREQUENT MISSPELLINGS =========
    { id:'sp-simplar',      category:'spelling', severity:'error', level:'basic', pattern:/\bsimplar\b/gi,         replace:'simpler',                        short:'Spelling', message:'"simplar" → "simpler"', explain:'The comparative of "simple" is "simpler" (or "more simple").' },
    { id:'sp-easyer',       category:'spelling', severity:'error', level:'basic', pattern:/\beasyer\b/gi,          replace:'easier',                         short:'Spelling', message:'"easyer" → "easier"', explain:'When -y follows a consonant, change it to -i before adding -er: easy → easier.' },
    { id:'sp-bigest',       category:'spelling', severity:'error', level:'basic', pattern:/\bbigest\b/gi,          replace:'biggest',                        short:'Spelling', message:'"bigest" → "biggest"', explain:'Double the "g": big → bigger → biggest.' },
    { id:'sp-runing',       category:'spelling', severity:'error', level:'basic', pattern:/\bruning\b/gi, replace:'running',                    short:'Spelling', message:'"runing" → "running"', explain:'Double the "n": run → running.' },
    { id:'sp-stoped',       category:'spelling', severity:'error', level:'basic', pattern:/\bstoped\b/gi,          replace:'stopped',                        short:'Spelling', message:'"stoped" → "stopped"', explain:'Double the "p": stop → stopped.' },
    { id:'sp-planed',       category:'spelling', severity:'error', level:'basic', pattern:/\bplaned\b/gi,          replace:'planned',                        short:'Spelling', message:'"planed" → "planned"', explain:'Double the "n": plan → planned.' },
    { id:'sp-begining',     category:'spelling', severity:'error', level:'basic', pattern:/\bbegining\b/gi,        replace:'beginning',                      short:'Spelling', message:'"begining" → "beginning"', explain:'Double the "n": begin → beginning.' },
    { id:'sp-eror',         category:'spelling', severity:'error', level:'basic', pattern:/\beror(s)?\b/gi,        replace:(m)=>`error${m[1]||''}`,         short:'Spelling', message:'"eror" → "error"', explain:'Two R\'s: e-r-r-o-r.' },
    { id:'sp-acommodate',   category:'spelling', severity:'error', level:'basic', pattern:/\bac+om+odate(d|s|ing)?\b/gi, replace:(m)=>`accommodate${m[1]||''}`, short:'Spelling', message:'Spelling: "accommodate"', explain:'Two C\'s and two M\'s: ac-com-mo-date.' },
    { id:'sp-acheive',      category:'spelling', severity:'error', level:'basic', pattern:/\bacheive(d|s|ment|ments|ing)?\b/gi, replace:(m)=>`achieve${m[1]||''}`, short:'Spelling', message:'"acheive" → "achieve"', explain:'"i" before "e": a-c-h-i-e-v-e.' },
    { id:'sp-adress',       category:'spelling', severity:'error', level:'basic', pattern:/\badress(es|ed|ing)?\b/gi, replace:(m)=>`address${m[1]||''}`, short:'Spelling', message:'"adress" → "address"', explain:'Two D\'s: ad-dress.' },
    { id:'sp-arguement',    category:'spelling', severity:'error', level:'basic', pattern:/\barguement(s)?\b/gi,    replace:(m)=>`argument${m[1]||''}`,      short:'Spelling', message:'"arguement" → "argument"', explain:'Drop the "e" from "argue" before -ment.' },
    { id:'sp-beleive',      category:'spelling', severity:'error', level:'basic', pattern:/\bbeleiv(e|ed|es|ing|er|ers)\b/gi, replace:(m)=>`believ${m[1]==='e'?'e':m[1]}`, short:'Spelling', message:'"beleive" → "believe"', explain:'"i" before "e", except after "c": b-e-l-i-e-v-e.' },
    { id:'sp-buisness',     category:'spelling', severity:'error', level:'basic', pattern:/\bbuis?ness(es)?\b/gi,   replace:(m)=>`business${m[1]||''}`,      short:'Spelling', message:'"buisness" → "business"', explain:'It comes from "busy" + ness: bus-i-ness.' },
    { id:'sp-calender',     category:'spelling', severity:'error', level:'basic', pattern:/\bcalender(s)?\b/gi,     replace:(m)=>`calendar${m[1]||''}`,      short:'Spelling', message:'"calender" → "calendar"', explain:'Ends in -ar, not -er: cal-en-dar.' },
    { id:'sp-cemetary',     category:'spelling', severity:'error', level:'basic', pattern:/\bcemetary\b/gi,         replace:'cemetery',                       short:'Spelling', message:'"cemetary" → "cemetery"', explain:'Three E\'s: cem-e-ter-y.' },
    { id:'sp-collegue',     category:'spelling', severity:'error', level:'basic', pattern:/\bcollegue(s)?\b/gi,     replace:(m)=>`colleague${m[1]||''}`,     short:'Spelling', message:'"collegue" → "colleague"', explain:'Has "ea" in the middle: col-lea-gue.' },
    { id:'sp-comming',      category:'spelling', severity:'error', level:'basic', pattern:/\bcomming\b/gi,          replace:'coming',                         short:'Spelling', message:'"comming" → "coming"', explain:'Drop one M: com-ing.' },
    { id:'sp-concious',     category:'spelling', severity:'error', level:'basic', pattern:/\bconcious(ly|ness)?\b/gi, replace:(m)=>`conscious${m[1]||''}`,    short:'Spelling', message:'"concious" → "conscious"', explain:'Has "sc" together: con-sci-ous.' },
    { id:'sp-dissapoint',   category:'spelling', severity:'error', level:'basic', pattern:/\bdis+ap+oint(ed|s|ing|ment|ments)?\b/gi, replace:(m)=>`disappoint${m[1]||''}`, short:'Spelling', message:'Spelling: "disappoint"', explain:'One S, two P\'s: dis-ap-point.' },
    { id:'sp-embarass',     category:'spelling', severity:'error', level:'basic', pattern:/\bembar+as+(ed|ing|ment|ments)?\b/gi, replace:(m)=>`embarrass${m[1]||''}`, short:'Spelling', message:'Spelling: "embarrass"', explain:'Two R\'s and two S\'s: em-bar-rass.' },
    { id:'sp-existance',    category:'spelling', severity:'error', level:'basic', pattern:/\bexistance\b/gi,        replace:'existence',                      short:'Spelling', message:'"existance" → "existence"', explain:'Ends in -ence, not -ance: ex-ist-ence.' },
    { id:'sp-familar',      category:'spelling', severity:'error', level:'basic', pattern:/\bfamilar\b/gi,          replace:'familiar',                       short:'Spelling', message:'"familar" → "familiar"', explain:'Has "li-ar" at the end: fa-mil-iar.' },
    { id:'sp-finaly',       category:'spelling', severity:'error', level:'basic', pattern:/\bfinaly\b/gi,           replace:'finally',                        short:'Spelling', message:'"finaly" → "finally"', explain:'Two L\'s: fi-nal-ly.' },
    { id:'sp-foriegn',      category:'spelling', severity:'error', level:'basic', pattern:/\bforiegn(er|ers)?\b/gi, replace:(m)=>`foreign${m[1]||''}`,       short:'Spelling', message:'"foriegn" → "foreign"', explain:'"e" before "i": for-eign.' },
    { id:'sp-fourty',       category:'spelling', severity:'error', level:'basic', pattern:/\bfourty\b/gi,           replace:'forty',                          short:'Spelling', message:'"fourty" → "forty"', explain:'No "u" in forty (even though "four" has one).' },
    { id:'sp-freind',       category:'spelling', severity:'error', level:'basic', pattern:/\bfreind(s|ly|ship|ships)?\b/gi, replace:(m)=>`friend${m[1]||''}`, short:'Spelling', message:'"freind" → "friend"', explain:'"i" before "e": f-r-i-e-n-d.' },
    { id:'sp-happend',      category:'spelling', severity:'error', level:'basic', pattern:/\bhappend\b/gi,          replace:'happened',                       short:'Spelling', message:'"happend" → "happened"', explain:'Add -ed at the end: hap-pen-ed.' },
    { id:'sp-immediatly',   category:'spelling', severity:'error', level:'basic', pattern:/\bimmediatly\b/gi,       replace:'immediately',                    short:'Spelling', message:'"immediatly" → "immediately"', explain:'Has "ate-ly" at the end: im-me-di-ate-ly.' },
    { id:'sp-independant',  category:'spelling', severity:'error', level:'basic', pattern:/\bindependant(ly)?\b/gi, replace:(m)=>`independent${m[1]||''}`,    short:'Spelling', message:'"independant" → "independent"', explain:'Ends in -ent, not -ant.' },
    { id:'sp-knowlege',     category:'spelling', severity:'error', level:'basic', pattern:/\bknowlege(able)?\b/gi,  replace:(m)=>`knowledge${m[1]||''}`,     short:'Spelling', message:'"knowlege" → "knowledge"', explain:'Has a "d": know-ledge.' },
    { id:'sp-libary',       category:'spelling', severity:'error', level:'basic', pattern:/\blibary\b/gi,           replace:'library',                        short:'Spelling', message:'"libary" → "library"', explain:'Don\'t forget the first "r": lib-rar-y.' },
    { id:'sp-maintainance', category:'spelling', severity:'error', level:'basic', pattern:/\bmaintainance\b/gi,     replace:'maintenance',                    short:'Spelling', message:'"maintainance" → "maintenance"', explain:'Spelled main-ten-ance.' },
    { id:'sp-neccessary',   category:'spelling', severity:'error', level:'basic', pattern:/\bneces+ar+(y|ily)\b/gi, replace:(m)=>`necessar${m[1]==='y'?'y':'ily'}`, short:'Spelling', message:'Spelling: "necessary"', explain:'One C, two S\'s: ne-ces-sary.' },
    { id:'sp-noticable',    category:'spelling', severity:'error', level:'basic', pattern:/\bnoticable\b/gi,        replace:'noticeable',                     short:'Spelling', message:'"noticable" → "noticeable"', explain:'Keep the "e": notice + able.' },
    { id:'sp-occassion',    category:'spelling', severity:'error', level:'basic', pattern:/\bocc?as+ion(s|al|ally)?\b/gi, replace:(m)=>`occasion${m[1]||''}`, short:'Spelling', message:'Spelling: "occasion"', explain:'Two C\'s, one S: oc-ca-sion.' },
    { id:'sp-perminant',    category:'spelling', severity:'error', level:'basic', pattern:/\bperminant(ly)?\b/gi,   replace:(m)=>`permanent${m[1]||''}`,     short:'Spelling', message:'"perminant" → "permanent"', explain:'Has "an-ent": per-man-ent.' },
    { id:'sp-priviledge',   category:'spelling', severity:'error', level:'basic', pattern:/\bpriviledge(d|s)?\b/gi, replace:(m)=>`privilege${m[1]||''}`,     short:'Spelling', message:'"priviledge" → "privilege"', explain:'No "d" in the middle: pri-vi-lege.' },
    { id:'sp-recomend',     category:'spelling', severity:'error', level:'basic', pattern:/\brec+om+end(ed|s|ing|ation|ations)?\b/gi, replace:(m)=>`recommend${m[1]||''}`, short:'Spelling', message:'Spelling: "recommend"', explain:'One C, two M\'s: rec-om-mend.' },
    { id:'sp-refered',      category:'spelling', severity:'error', level:'basic', pattern:/\brefer(ed|ing)\b/gi,    replace:(m)=>`referr${m[1]}`,            short:'Spelling', message:'Double the "r" in "referred"', explain:'When adding -ed/-ing to "refer", double the r: referred, referring.' },
    { id:'sp-rythm',        category:'spelling', severity:'error', level:'basic', pattern:/\brythm(s)?\b/gi,        replace:(m)=>`rhythm${m[1]||''}`,        short:'Spelling', message:'"rythm" → "rhythm"', explain:'Two H\'s: rhy-thm.' },
    { id:'sp-succesful',    category:'spelling', severity:'error', level:'basic', pattern:/\bsuccess?ful(ly)?\b/gi, replace:(m)=>`successful${m[1]||''}`,    short:'Spelling', message:'Spelling: "successful"', explain:'Two C\'s, two S\'s: suc-cess-ful.' },
    { id:'sp-tommorrow',    category:'spelling', severity:'error', level:'basic', pattern:/\btommor+ow\b/gi,        replace:'tomorrow',                       short:'Spelling', message:'Spelling: "tomorrow"', explain:'One M, two R\'s: to-mor-row.' },
    { id:'sp-wierd',        category:'spelling', severity:'error', level:'basic', pattern:/\bwierd(ly|er|est)?\b/gi,replace:(m)=>`weird${m[1]||''}`,         short:'Spelling', message:'"wierd" → "weird"', explain:'"e" before "i": w-e-i-r-d.' },
    { id:'sp-wether',       category:'spelling', severity:'error', level:'basic', pattern:/\bwether\b/gi,           replace:'whether',                        short:'Spelling', message:'"wether" → "whether"', explain:'Starts with "wh-": whether.' },
    { id:'sp-writting',     category:'spelling', severity:'error', level:'basic', pattern:/\bwrit+ing\b/gi,         replace:'writing',                        short:'Spelling', message:'"writting" → "writing"', explain:'One T: writ-ing.' },
    { id:'sp-youre',        category:'spelling', severity:'error', level:'basic', pattern:/\byoure\b/gi,            replace:"you're",                         short:'Spelling', message:'"youre" → "you\'re"', explain:'Add the apostrophe: "you are" → "you\'re".' },
    { id:'sp-im',           category:'spelling', severity:'error', level:'basic', pattern:/\bim\b(?!\s*[A-Z])/g,    replace:"I'm",                            short:'Spelling', message:'"im" → "I\'m"', explain:'"I am" is contracted as "I\'m" — capital I and an apostrophe.' },
    { id:'sp-dont',         category:'spelling', severity:'error', level:'basic', pattern:/\bdont\b/gi,             replace:"don't",                          short:'Spelling', message:'"dont" → "don\'t"', explain:'Add the apostrophe: do not → don\'t.' },
    { id:'sp-cant',         category:'spelling', severity:'error', level:'basic', pattern:/\bcant\b/gi,             replace:"can't",                          short:'Spelling', message:'"cant" → "can\'t"', explain:'Add the apostrophe: cannot → can\'t.' },
    { id:'sp-wont',         category:'spelling', severity:'error', level:'basic', pattern:/\bwont\b(?!\s+to)/gi,    replace:"won't",                          short:'Spelling', message:'"wont" → "won\'t"', explain:'Add the apostrophe: will not → won\'t.' },
    { id:'sp-isnt',         category:'spelling', severity:'error', level:'basic', pattern:/\bisnt\b/gi,             replace:"isn't",                          short:'Spelling', message:'"isnt" → "isn\'t"', explain:'Add the apostrophe: is not → isn\'t.' },
    { id:'sp-doesnt',       category:'spelling', severity:'error', level:'basic', pattern:/\bdoesnt\b/gi,           replace:"doesn't",                        short:'Spelling', message:'"doesnt" → "doesn\'t"', explain:'Add the apostrophe: does not → doesn\'t.' },
    { id:'sp-didnt',        category:'spelling', severity:'error', level:'basic', pattern:/\bdidnt\b/gi,            replace:"didn't",                         short:'Spelling', message:'"didnt" → "didn\'t"', explain:'Add the apostrophe: did not → didn\'t.' },
    { id:'sp-hasnt',        category:'spelling', severity:'error', level:'basic', pattern:/\bhasnt\b/gi,            replace:"hasn't",                         short:'Spelling', message:'"hasnt" → "hasn\'t"', explain:'Add the apostrophe: has not → hasn\'t.' },
    { id:'sp-havent',       category:'spelling', severity:'error', level:'basic', pattern:/\bhavent\b/gi,           replace:"haven't",                        short:'Spelling', message:'"havent" → "haven\'t"', explain:'Add the apostrophe: have not → haven\'t.' },
    { id:'sp-wasnt',        category:'spelling', severity:'error', level:'basic', pattern:/\bwasnt\b/gi,            replace:"wasn't",                         short:'Spelling', message:'"wasnt" → "wasn\'t"', explain:'Add the apostrophe: was not → wasn\'t.' },
    { id:'sp-werent',       category:'spelling', severity:'error', level:'basic', pattern:/\bwerent\b/gi,           replace:"weren't",                        short:'Spelling', message:'"werent" → "weren\'t"', explain:'Add the apostrophe: were not → weren\'t.' },
    { id:'sp-shouldnt',     category:'spelling', severity:'error', level:'basic', pattern:/\bshouldnt\b/gi,         replace:"shouldn't",                      short:'Spelling', message:'"shouldnt" → "shouldn\'t"', explain:'Add the apostrophe: should not → shouldn\'t.' },
    { id:'sp-wouldnt',      category:'spelling', severity:'error', level:'basic', pattern:/\bwouldnt\b/gi,          replace:"wouldn't",                       short:'Spelling', message:'"wouldnt" → "wouldn\'t"', explain:'Add the apostrophe: would not → wouldn\'t.' },
    { id:'sp-couldnt',      category:'spelling', severity:'error', level:'basic', pattern:/\bcouldnt\b/gi,          replace:"couldn't",                       short:'Spelling', message:'"couldnt" → "couldn\'t"', explain:'Add the apostrophe: could not → couldn\'t.' },
    { id:'sp-thats',        category:'spelling', severity:'error', level:'basic', pattern:/\bthats\b/gi,            replace:"that's",                         short:'Spelling', message:'"thats" → "that\'s"', explain:'Add the apostrophe: that is/has → that\'s.' },
    { id:'sp-whats',        category:'spelling', severity:'error', level:'basic', pattern:/\bwhats\b/gi,            replace:"what's",                         short:'Spelling', message:'"whats" → "what\'s"', explain:'Add the apostrophe: what is/has → what\'s.' },
    { id:'sp-lets',         category:'spelling', severity:'error', level:'basic', pattern:/\blets\b(?=\s+(?:us|me|him|her|them|the|a|an|go|do|see|try|be))/gi, replace:"let's", short:'Spelling', message:'"lets" → "let\'s"', explain:'When you mean "let us" do something, use "let\'s" with an apostrophe.' },

    // ========= QUANTIFIER + COUNTABLE NOUN =========
    // "fewer thing", "many time", "several question" → suggest plural
    {
      id: 'count-fewer-singular',
      category: 'grammar', severity: 'error', level: 'basic',
      pattern: /\b(fewer|many|several|various|numerous|both|few|two|three|four|five|six|seven|eight|nine|ten)\s+(thing|time|day|week|month|year|hour|minute|person|child|kid|book|word|idea|reason|question|answer|problem|example|student|teacher|friend|man|woman|country|city|place|car|item|option|step|task|rule|skill|tool|file|page|user|customer|company|product|feature|case|test|result|change|update|note|message|email|comment|review|fact|point|topic|subject|chapter|section|line|item|number|color|name|story|game|movie|song|photo|picture|video|app|site|page|link|button|page|class|level|grade|stage|round|game|match|team|player|goal|win|loss|hour|minute|second|mile|meter|kilometer|pound|kilogram|dollar|cent|euro)\b/gi,
      replace: (m) => {
        const w = m[2].toLowerCase();
        const irregular = { person: 'people', child: 'children', man: 'men', woman: 'women' };
        let plural;
        if (irregular[w]) plural = irregular[w];
        else if (/(s|x|z|ch|sh)$/.test(w)) plural = w + 'es';
        else if (/[^aeiou]y$/.test(w)) plural = w.slice(0, -1) + 'ies';
        else plural = w + 's';
        // preserve original case of noun
        if (m[2][0] === m[2][0].toUpperCase()) plural = plural[0].toUpperCase() + plural.slice(1);
        return `${m[1]} ${plural}`;
      },
      short: 'Use plural form',
      message: 'Use the plural form',
      explain: 'After quantifiers like "fewer", "many", "several", or numbers greater than one, use the plural form of countable nouns. Example: "fewer things", "many books", "three days".'
    },

    // ========= STYLE =========
    {
      id: 'style-double-space',
      category: 'style', severity: 'suggestion', level: 'basic',
      pattern: /  +/g,
      replace: ' ',
      short: 'Extra spaces',
      message: 'Multiple spaces',
      explain: 'Use only one space between words.'
    },
    {
      id: 'style-very-very',
      category: 'style', severity: 'suggestion', level: 'advanced',
      pattern: /\bvery\s+very\b/gi,
      replace: 'extremely',
      short: 'Wordy',
      message: '"very very" is repetitive',
      explain: 'Try a stronger word like "extremely", "really", or just "very" once.'
    },
    {
      id: 'style-in-order-to',
      category: 'style', severity: 'suggestion', level: 'advanced',
      pattern: /\bin\s+order\s+to\b/gi,
      replace: 'to',
      short: 'Wordy: "to"',
      message: '"in order to" → "to"',
      explain: 'Most of the time, just "to" sounds cleaner and more natural.'
    },
    {
      id: 'style-due-to-fact',
      category: 'style', severity: 'suggestion', level: 'advanced',
      pattern: /\bdue\s+to\s+the\s+fact\s+that\b/gi,
      replace: 'because',
      short: 'Wordy: "because"',
      message: '"due to the fact that" → "because"',
      explain: '"Because" is shorter and clearer.'
    },

    // ========= CAPITALIZATION =========
    {
      id: 'cap-i',
      category: 'grammar', severity: 'error', level: 'basic',
      // lowercase i as a standalone pronoun
      pattern: /(^|[\s.,;:!?(\["])i(?=[\s.,;:!?)\]"']|'\w)/g,
      replace: (m) => `${m[1]}I`,
      short: 'Capitalize "I"',
      message: 'The pronoun "I" is always capitalized',
      explain: 'When "I" is used as a pronoun (the person speaking), it must always be a capital letter — even in the middle of a sentence.'
    },

    // ========= IELTS/TOEFL TIPS (advanced + opt-in) =========
    {
      id: 'ielts-nowadays',
      category: 'style', severity: 'suggestion', level: 'advanced',
      pattern: /\bnowadays\b/gi,
      replace: 'today',
      short: 'Formal style',
      message: 'IELTS tip: prefer "today"',
      explain: 'In formal writing (IELTS/TOEFL), "today" or "in modern times" sounds more academic than "nowadays".',
      ielts: true
    },
    {
      id: 'ielts-i-think',
      category: 'style', severity: 'suggestion', level: 'advanced',
      pattern: /\bI\s+think\s+that\b/g,
      replace: 'In my view,',
      short: 'Formal style',
      message: 'IELTS tip: stronger opening',
      explain: 'For academic writing, phrases like "In my view," or "It seems that" feel more formal than "I think that".',
      ielts: true
    },

    // ============================================================
    // ============   PROFESSIONAL RULE PACK (added)   ============
    // ============================================================

    // ---------- CONFUSED WORD PAIRS (with context) ----------
    {
      id: 'cw-your-vs-youre',
      category: 'grammar', severity: 'error', level: 'basic',
      // "your <adj/adv/verb-ing>" patterns where "you are" is likely
      pattern: /\byour\s+(welcome|right|wrong|correct|amazing|awesome|great|kind|nice|funny|smart|beautiful|so|too|very|really|always|going|coming|trying|working|doing|saying|telling|making|getting|being|kidding|joking|wasting|missing|reading|writing|listening|watching|talking|asking|sleeping)\b/gi,
      replace: (m) => `you're ${m[1]}`,
      short: 'your vs you\'re',
      message: 'Did you mean "you\'re"?',
      explain: '"You\'re" = "you are". "Your" shows possession (your book). Example: "You\'re welcome", not "your welcome".'
    },
    {
      id: 'cw-youre-vs-your',
      category: 'grammar', severity: 'error', level: 'basic',
      // "you're <noun>" patterns where possessive is likely
      pattern: /\byou'?re\s+(book|books|car|cars|house|home|family|friend|friends|name|email|phone|number|address|job|work|school|teacher|parents|mom|dad|brother|sister|child|kids|dog|cat|computer|laptop|wallet|keys|bag|life|future|past|opinion|idea|ideas|choice|choices|decision|fault|turn|seat|room|office|account|password|story|fault|problem|question|answer|goal|goals|dream|dreams)\b/gi,
      replace: (m) => `your ${m[1]}`,
      short: 'you\'re vs your',
      message: 'Did you mean "your"?',
      explain: '"Your" shows possession. "You\'re" = "you are". Example: "Your book", not "you\'re book".'
    },
    {
      id: 'cw-their-vs-there',
      category: 'grammar', severity: 'error', level: 'basic',
      pattern: /\btheir\s+(is|are|was|were|will|would|should|can|could|might|may|has|have|been|going|coming)\b/gi,
      replace: (m) => `there ${m[1]}`,
      short: 'their vs there',
      message: 'Did you mean "there"?',
      explain: '"There is/are" describes existence. "Their" shows possession (their house).'
    },
    {
      id: 'cw-there-vs-their',
      category: 'grammar', severity: 'error', level: 'basic',
      pattern: /\bthere\s+(book|books|car|cars|house|home|family|friend|friends|name|names|email|phone|job|jobs|school|teacher|parents|mom|dad|brother|sister|kids|dog|cat|opinion|opinions|idea|ideas|choice|decision|fault|turn|room|office|account|story|problem|problems|question|questions|answer|answers|goal|goals|dream|dreams|own|response|responses)\b/gi,
      replace: (m) => `their ${m[1]}`,
      short: 'there vs their',
      message: 'Did you mean "their"?',
      explain: '"Their" shows possession. "There" refers to a place or used in "there is/are".'
    },
    {
      id: 'cw-theyre-vs-their',
      category: 'grammar', severity: 'error', level: 'basic',
      pattern: /\bthey'?re\s+(book|books|car|cars|house|home|family|friend|friends|name|names|job|jobs|opinion|opinions|idea|ideas|kids|parents|own)\b/gi,
      replace: (m) => `their ${m[1]}`,
      short: 'they\'re vs their',
      message: 'Did you mean "their"?',
      explain: '"They\'re" = "they are". "Their" shows possession.'
    },
    {
      id: 'cw-its-vs-it-is',
      category: 'grammar', severity: 'error', level: 'basic',
      pattern: /\bits\s+(a|an|the|so|too|very|really|going|coming|been|getting|amazing|awesome|great|good|bad|ok|okay|fine|important|necessary|possible|impossible|easy|hard|difficult|simple|true|false|right|wrong|clear|obvious|here|there)\b/gi,
      replace: (m) => `it's ${m[1]}`,
      short: 'its vs it\'s',
      message: 'Did you mean "it\'s"?',
      explain: '"It\'s" = "it is" or "it has". "Its" shows possession (the dog wagged its tail).'
    },
    {
      id: 'cw-itsa-vs-its',
      category: 'grammar', severity: 'error', level: 'basic',
      pattern: /\bit'?s\s+(tail|head|leg|arm|name|color|shape|size|owner|engine|wheels|battery|case|cover|page|title|front|back|side|top|bottom|surface|own)\b/gi,
      replace: (m) => `its ${m[1]}`,
      short: 'it\'s vs its',
      message: 'Did you mean "its"?',
      explain: '"Its" shows possession. "It\'s" = "it is" or "it has".'
    },
    {
      id: 'cw-then-than',
      category: 'grammar', severity: 'error', level: 'basic',
      pattern: /\b(better|worse|bigger|smaller|larger|taller|shorter|faster|slower|stronger|weaker|older|younger|newer|cheaper|more\s+\w+|less\s+\w+|fewer|other|rather|sooner|later)\s+then\b/gi,
      replace: (m) => `${m[1]} than`,
      short: 'then vs than',
      message: 'Use "than" for comparisons',
      explain: '"Than" is for comparisons (bigger than). "Then" is for time or sequence (first... then...).'
    },
    {
      id: 'cw-loose-lose',
      category: 'grammar', severity: 'error', level: 'basic',
      pattern: /\bloose\s+(weight|money|time|the\s+game|the\s+match|my\s+job|interest|control|hope|sight|track|count|patience|focus|momentum)\b/gi,
      replace: (m) => `lose ${m[1]}`,
      short: 'loose vs lose',
      message: 'Did you mean "lose"?',
      explain: '"Lose" (one O) means to no longer have. "Loose" (two O\'s) means not tight.'
    },
    {
      id: 'cw-affect-effect',
      category: 'grammar', severity: 'error', level: 'basic',
      // "an effect" / "the effect" should not be "affect"
      pattern: /\b(an|the|positive|negative|big|small|huge|major|minor|side|adverse|beneficial|long-term|short-term)\s+affect\b/gi,
      replace: (m) => `${m[1]} effect`,
      short: 'affect vs effect',
      message: 'Did you mean "effect"?',
      explain: '"Effect" is usually a noun (the effect). "Affect" is usually a verb (it affects me).'
    },
    {
      id: 'cw-effect-affect',
      category: 'grammar', severity: 'error', level: 'basic',
      pattern: /\b(effects|effected)\s+(me|you|him|her|us|them|my|your|his|her|our|their|the)\b/gi,
      replace: (m) => `${m[1].toLowerCase().startsWith('effects') ? 'affects' : 'affected'} ${m[2]}`,
      short: 'effect vs affect',
      message: 'Did you mean "affect/affected"?',
      explain: '"Affect" is a verb (to influence). "Effect" is a noun (the result). "It affected me", not "it effected me".'
    },
    {
      id: 'cw-accept-except',
      category: 'grammar', severity: 'error', level: 'basic',
      pattern: /\beveryone\s+accept\b/gi,
      replace: 'everyone except',
      short: 'accept vs except',
      message: 'Did you mean "except"?',
      explain: '"Except" means "not including". "Accept" means "to receive or agree".'
    },
    {
      id: 'cw-advice-advise',
      category: 'grammar', severity: 'error', level: 'basic',
      pattern: /\b(please\s+|kindly\s+|to\s+|would\s+|could\s+|will\s+|can\s+|should\s+|must\s+)advice\s+(me|you|him|her|us|them)\b/gi,
      replace: (m) => `${m[1]}advise ${m[2]}`,
      short: 'advice vs advise',
      message: 'Did you mean "advise"?',
      explain: '"Advise" is the verb (to give advice). "Advice" is the noun (a piece of advice).'
    },
    {
      id: 'cw-breath-breathe',
      category: 'grammar', severity: 'error', level: 'basic',
      pattern: /\b(can('?t)?|could(n'?t)?|to|please|deeply|deep|just)\s+breath\b/gi,
      replace: (m) => `${m[1]} breathe`,
      short: 'breath vs breathe',
      message: 'Did you mean "breathe"?',
      explain: '"Breathe" is the verb. "Breath" is the noun. "Take a deep breath", but "breathe deeply".'
    },
    {
      id: 'cw-principal-principle',
      category: 'grammar', severity: 'error', level: 'advanced',
      pattern: /\b(basic|core|fundamental|main|guiding|moral|ethical)\s+principal(s)?\b/gi,
      replace: (m) => `${m[1]} principle${m[2]||''}`,
      short: 'principal vs principle',
      message: 'Did you mean "principle"?',
      explain: '"Principle" = a rule or belief. "Principal" = head of a school, or "main".'
    },
    {
      id: 'cw-led-lead',
      category: 'grammar', severity: 'error', level: 'advanced',
      pattern: /\b(has|have|had|having)\s+lead\s+(to|the|a|an|us|me|him|her|them)\b/gi,
      replace: (m) => `${m[1]} led ${m[2]}`,
      short: 'lead vs led',
      message: 'Past tense is "led"',
      explain: 'The past tense of the verb "lead" is "led" (not "lead").'
    },
    {
      id: 'cw-alright',
      category: 'spelling', severity: 'suggestion', level: 'advanced',
      pattern: /\balright\b/gi,
      replace: 'all right',
      short: 'alright vs all right',
      message: '"Alright" is informal',
      explain: '"All right" (two words) is the standard form in formal writing.'
    },
    {
      id: 'cw-everyday',
      category: 'grammar', severity: 'error', level: 'advanced',
      pattern: /\bI\s+(do|use|wear|see|read|eat|drink|exercise|run|walk|practice)\s+(it|this|that|them)\s+everyday\b/gi,
      replace: (m) => `I ${m[1]} ${m[2]} every day`,
      short: 'everyday vs every day',
      message: 'Use "every day" (two words)',
      explain: '"Every day" (two words) means "each day". "Everyday" (one word) is an adjective meaning "ordinary" (everyday clothes).'
    },

    // ---------- MORE CONTRACTIONS WITH MISSING APOSTROPHES ----------
    { id:'sp-ill',      category:'spelling', severity:'error', level:'advanced', pattern:/\bill\s+(be|have|go|come|do|see|try|let|make|take|tell|call|send|email|text|ask|wait)\b/gi, replace:(m)=>`I'll ${m[1]}`, short:'I\'ll', message:'"ill" → "I\'ll"', explain:'"I\'ll" = "I will". The word "ill" means "sick".' },
    { id:'sp-shes',     category:'spelling', severity:'error', level:'basic',    pattern:/\bshes\b/gi,    replace:"she's",    short:'she\'s',    message:'"shes" → "she\'s"',    explain:'Add the apostrophe: "she is/has" → "she\'s".' },
    { id:'sp-hes',      category:'spelling', severity:'error', level:'basic',    pattern:/\bhes\b(?!\s+a\s+(?:noun|word|name))/gi, replace:"he's", short:'he\'s', message:'"hes" → "he\'s"', explain:'Add the apostrophe: "he is/has" → "he\'s".' },
    { id:'sp-theyre',   category:'spelling', severity:'error', level:'basic',    pattern:/\btheyre\b/gi,  replace:"they're",  short:'they\'re',  message:'"theyre" → "they\'re"',  explain:'Add the apostrophe: "they are" → "they\'re".' },
    { id:'sp-weve',     category:'spelling', severity:'error', level:'basic',    pattern:/\bweve\b/gi,    replace:"we've",    short:'we\'ve',    message:'"weve" → "we\'ve"',    explain:'Add the apostrophe: "we have" → "we\'ve".' },
    { id:'sp-theyve',   category:'spelling', severity:'error', level:'basic',    pattern:/\btheyve\b/gi,  replace:"they've",  short:'they\'ve',  message:'"theyve" → "they\'ve"',  explain:'Add the apostrophe: "they have" → "they\'ve".' },
    { id:'sp-ive',      category:'spelling', severity:'error', level:'basic',    pattern:/\bive\s+(been|got|had|seen|done|made|said|tried|gone|come)\b/gi, replace:(m)=>`I've ${m[1]}`, short:'I\'ve', message:'"ive" → "I\'ve"', explain:'"I\'ve" = "I have". Capital I and an apostrophe.' },
    { id:'sp-id',       category:'spelling', severity:'error', level:'advanced', pattern:/\bid\s+(like|love|prefer|rather|say|think|be|have|go)\b/gi, replace:(m)=>`I'd ${m[1]}`, short:'I\'d', message:'"id" → "I\'d"', explain:'"I\'d" = "I would" or "I had".' },

    // ---------- DO / DOES / DON'T / DOESN'T ----------
    {
      id: 'do-he-dont',
      category: 'grammar', severity: 'error', level: 'basic',
      // "he don't / she don't / it don't" → doesn't
      pattern: /\b(he|she|it)\s+don'?t\b/gi,
      replace: (m) => `${m[1]} doesn't`,
      short: "doesn't (3rd sg.)",
      message: '"___ don\'t" → "___ doesn\'t"',
      explain: 'Use "doesn\'t" with he, she, and it. Use "don\'t" with I, you, we, and they.'
    },
    {
      id: 'do-i-doesnt',
      category: 'grammar', severity: 'error', level: 'basic',
      pattern: /\b(I|we|they|you)\s+doesn'?t\b/gi,
      replace: (m) => `${m[1]} don't`,
      short: "don't",
      message: '"___ doesn\'t" → "___ don\'t"',
      explain: 'Use "don\'t" with I, you, we, and they. "Doesn\'t" only goes with he, she, or it.'
    },
    {
      id: 'do-he-do',
      category: 'grammar', severity: 'error', level: 'basic',
      // "he do" / "she do" / "it do" as a main verb (not auxiliary in question)
      pattern: /\b(he|she|it)\s+do\s+(not\s+)?(\w+)/gi,
      replace: (m) => `${m[1]} ${m[2] ? "does not " : "does "}${m[3]}`,
      short: 'does (3rd sg.)',
      message: '"___ do" → "___ does"',
      explain: 'Use "does" with he, she, and it in the present simple.'
    },
    {
      id: 'do-i-does',
      category: 'grammar', severity: 'error', level: 'basic',
      // "I does / you does / we does / they does"
      pattern: /\b(I|you|we|they)\s+does\b/g,
      replace: (m) => `${m[1]} do`,
      short: 'do',
      message: '"___ does" → "___ do"',
      explain: '"Does" is only used with he, she, or it. With I, you, we, and they, use "do".'
    },
    {
      id: 'aux-do-he',
      category: 'grammar', severity: 'error', level: 'basic',
      // questions: "Do he ___?" → "Does he ___?"
      pattern: /(^|[.!?]\s+|\n)Do\s+(he|she|it)\s+/g,
      replace: (m) => `${m[1]}Does ${m[2]} `,
      short: 'Does (question)',
      message: '"Do he/she/it ___?" → "Does ___?"',
      explain: 'In questions, use "Does" with he, she, and it. Example: "Does she like coffee?"'
    },
    {
      id: 'aux-does-they',
      category: 'grammar', severity: 'error', level: 'basic',
      pattern: /(^|[.!?]\s+|\n)Does\s+(I|you|we|they)\s+/g,
      replace: (m) => `${m[1]}Do ${m[2]} `,
      short: 'Do (question)',
      message: '"Does I/you/we/they ___?" → "Do ___?"',
      explain: 'In questions, use "Do" with I, you, we, and they. "Does" only goes with he, she, or it.'
    },
    {
      id: 'aux-doesnt-3sg',
      category: 'grammar', severity: 'error', level: 'basic',
      // "doesn't likes" → "doesn't like"
      pattern: /\b(doesn'?t|don'?t|didn'?t)\s+(\w+?)(s|es)\b/gi,
      replace: (m) => {
        const verb = m[2].toLowerCase();
        // protect common nouns/adjectives that look like 3rd-person verbs
        const baseList = new Set(['like','want','need','know','work','play','take','make','say','see','get','give','find','read','write','run','sleep','eat','drink','open','close','start','stop','love','live','move','bring','feel','help','call','ask','use','try','tell','seem','show','look','keep','hold','let','put','set','come','go','do','have','think','speak','listen','watch','wait','walk','talk','learn','remember','forget','understand','believe','allow','suggest','include','consider','expect','create','add','choose','decide','explain','describe','enjoy','plan','prepare','agree','answer','arrive','build','buy','carry','catch','change','check','clean','climb','cook','count','cover','cross','cry','cut','dance','draw','drive','drop','enter','fall','fill','finish','fit','fix','grow','hate','hear','hide','hit','hope','imagine','invite','join','jump','kick','laugh','lead','leave','listen','lose','marry','meet','miss','offer','order','paint','pass','pay','pick','point','press','pull','push','rain','reach','realize','receive','refuse','remain','reply','report','rest','return','ride','ring','rise','save','sell','send','share','shoot','shout','sing','sit','smile','smoke','spend','stand','stay','study','suffer','swim','teach','throw','touch','travel','treat','turn','visit','vote','wake','wash','wear','win','wish','wonder','worry']);
        return baseList.has(verb) ? `${m[1]} ${verb}` : m[0];
      },
      short: 'base form',
      message: 'Use the base form after don\'t/doesn\'t/didn\'t',
      explain: 'After don\'t, doesn\'t, or didn\'t, the main verb is in its base form: "She doesn\'t like it" (not "likes").'
    },

    // ---------- TIME PREPOSITIONS ----------
    {
      id: 'prep-in-day',
      category: 'grammar', severity: 'error', level: 'basic',
      // "in Monday" → "on Monday" (days take "on")
      pattern: /\bin\s+(Monday|Tuesday|Wednesday|Thursday|Friday|Saturday|Sunday|monday|tuesday|wednesday|thursday|friday|saturday|sunday)\b/g,
      replace: (m) => `on ${m[1]}`,
      short: 'on + day',
      message: 'Days take "on", not "in"',
      explain: 'Use "on" with days of the week and dates: "on Monday", "on July 4th".'
    },
    {
      id: 'prep-on-month',
      category: 'grammar', severity: 'error', level: 'basic',
      // "on January" → "in January" (months alone take "in")
      pattern: /\bon\s+(January|February|March|April|May|June|July|August|September|October|November|December)\b(?!\s+\d)/g,
      replace: (m) => `in ${m[1]}`,
      short: 'in + month',
      message: 'Months take "in", not "on"',
      explain: 'Use "in" with months and years alone: "in January", "in 2024". Use "on" only when there\'s a specific date: "on January 5".'
    },
    {
      id: 'prep-on-year',
      category: 'grammar', severity: 'error', level: 'basic',
      pattern: /\bon\s+(19\d{2}|20\d{2})\b/g,
      replace: (m) => `in ${m[1]}`,
      short: 'in + year',
      message: 'Years take "in", not "on"',
      explain: 'Use "in" with years: "in 2024", not "on 2024".'
    },
    {
      id: 'prep-in-night',
      category: 'grammar', severity: 'error', level: 'basic',
      pattern: /\bin\s+(the\s+)?night\b/gi,
      replace: 'at night',
      short: 'at night',
      message: '"in (the) night" → "at night"',
      explain: 'Use "at night" — it\'s an idiomatic time expression. "In the morning/afternoon/evening" is correct, but night uses "at".'
    },
    {
      id: 'prep-on-morning-monday',
      category: 'grammar', severity: 'error', level: 'basic',
      // "in the morning of Monday" / "on morning" → "in the morning"
      pattern: /\bon\s+(morning|afternoon|evening)\b(?!\s+(?:of\b|the\b))/g,
      replace: (m) => `in the ${m[1]}`,
      short: 'in the morning',
      message: '"on (morning/afternoon/evening)" → "in the ___"',
      explain: 'Use "in the morning/afternoon/evening". Use "on" only with a day: "on Monday morning".'
    },

    // ---------- COMMA AFTER DEPENDENT CLAUSE ----------
    {
      id: 'comma-after-dep-clause',
      category: 'grammar', severity: 'suggestion', level: 'basic',
      // "If you want to go I will come" → "If you want to go, I will come"
      // Match: subordinator + 3-12 words + space + a clear independent-clause starter (pronoun + verb)
      pattern: /(^|[.!?]\s+|\n)(If|When|Whenever|While|Before|After|Until|Unless|Although|Though|Even though|Because|Since|As|Whereas)\s+([a-z][^,.!?\n]{5,80}?)\s+(I|you|we|they|he|she|it|they're|we're|I'll|you'll|he'll|she'll|we'll|they'll|I've|you've|we've|they've|I'd|you'd|he'd|she'd|we'd|they'd)\s+(will|would|can|could|should|may|might|must|shall|am|is|are|was|were|have|has|had|do|does|did|don't|doesn't|didn't|won't|can't|shouldn't|wouldn't|couldn't)\b/g,
      replace: (m) => `${m[1]}${m[2]} ${m[3]}, ${m[4]} ${m[5]}`,
      short: 'Comma after intro clause',
      message: 'Add a comma after the introductory clause',
      explain: 'When a sentence begins with a dependent clause (If…, When…, Because…, Although…), put a comma before the main clause.'
    },

    // ---------- RUN-ON / OVERLY LONG SENTENCE ----------
    {
      id: 'sent-runon-long',
      category: 'style', severity: 'suggestion', level: 'basic',
      // 45+ words with no sentence-ending punctuation in between
      pattern: /(?:^|[.!?]\s+|\n)((?:[A-Z][^.!?\n]{0,2000}?\s+){44,}[^.!?\n]+?)(?=[.!?](?:\s|$)|\n|$)/g,
      replace: (m) => m[1],
      short: 'Run-on sentence',
      message: 'This sentence is very long — consider splitting it',
      explain: 'Long sentences (45+ words) are hard to read. Try breaking it into two or three shorter sentences for clarity.'
    },
    {
      id: 'sent-runon-comma-splice',
      category: 'grammar', severity: 'suggestion', level: 'advanced',
      // very narrow comma splice: "I went home, I was tired" — independent clause with subject+verb on each side
      pattern: /\b(I|you|we|they|he|she|it)\s+(went|came|saw|got|did|had|was|were|made|took|gave|told|said|felt|knew|thought|liked|wanted|needed)\s+([^,.!?\n]{1,40}?),\s+(I|you|we|they|he|she|it)\s+(am|is|are|was|were|have|has|had|will|would|can|could|should|do|does|did|went|came|saw|got|made|took|gave|told|said|felt|knew|thought|liked|wanted|needed)\b/g,
      replace: (m) => `${m[1]} ${m[2]} ${m[3]}. ${m[4][0].toUpperCase()}${m[4].slice(1)} ${m[5]}`,
      short: 'Comma splice',
      message: 'Two complete sentences joined by only a comma',
      explain: 'Two independent sentences should be separated by a period, semicolon, or a comma + conjunction (and, but, so, or). Don\'t join them with just a comma.'
    },

    // ---------- CAPITALIZATION: PROPER NOUNS ----------
    {
      id: 'cap-nationality',
      category: 'grammar', severity: 'error', level: 'basic',
      pattern: /\b(english|french|spanish|german|italian|russian|chinese|japanese|korean|arabic|portuguese|dutch|polish|turkish|greek|hindi|bengali|vietnamese|thai|swedish|norwegian|danish|finnish|hebrew|persian|urdu|swahili|hungarian|czech|romanian|bulgarian|ukrainian|indonesian|malay|filipino|tagalog|catalan|welsh|irish|scottish|american|british|canadian|australian|mexican|brazilian|argentinian|indian|pakistani|egyptian|nigerian|kenyan|moroccan|algerian|tunisian|saudi|emirati|israeli|palestinian|syrian|lebanese|jordanian|iraqi|iranian|afghan|nepalese|sri\s+lankan)\b/g,
      replace: (m) => m[1].split(/(\s+)/).map(w => w[0] ? w[0].toUpperCase() + w.slice(1) : w).join(''),
      short: 'Capitalize',
      message: 'Languages and nationalities are capitalized',
      explain: 'Names of languages, nationalities, and ethnic groups are always capitalized in English: English, French, Japanese, American.'
    },
    {
      id: 'cap-country',
      category: 'grammar', severity: 'error', level: 'basic',
      pattern: /\b(america|england|britain|france|germany|italy|spain|portugal|netherlands|belgium|switzerland|austria|sweden|norway|denmark|finland|poland|russia|ukraine|greece|turkey|israel|egypt|morocco|nigeria|kenya|china|japan|korea|india|pakistan|bangladesh|vietnam|thailand|indonesia|malaysia|philippines|australia|canada|mexico|brazil|argentina|chile|colombia|peru|venezuela|cuba|jamaica|ireland|scotland|wales|iceland|hungary|romania|bulgaria|croatia|serbia|czechia|slovakia|estonia|latvia|lithuania|iran|iraq|syria|lebanon|jordan|saudi\s+arabia|qatar|kuwait|oman|yemen|afghanistan|nepal|tibet|mongolia|kazakhstan|uzbekistan|ethiopia|ghana|tanzania|uganda|sudan|algeria|tunisia|libya)\b/g,
      replace: (m) => m[1].split(/(\s+)/).map(w => w[0] ? w[0].toUpperCase() + w.slice(1) : w).join(''),
      short: 'Capitalize',
      message: 'Country names are capitalized',
      explain: 'Names of countries, states, cities, and continents are always capitalized.'
    },

    // ---------- APOSTROPHE: POSSESSIVE vs. PLURAL ----------
    {
      id: 'apos-its-own',
      category: 'grammar', severity: 'error', level: 'basic',
      // "it's own" → "its own"
      pattern: /\bit'?s\s+own\b/gi,
      replace: 'its own',
      short: 'its (possessive)',
      message: '"it\'s own" → "its own"',
      explain: '"Its" (no apostrophe) is the possessive. "It\'s" with an apostrophe means "it is" or "it has".'
    },
    {
      id: 'apos-lets-go',
      category: 'spelling', severity: 'error', level: 'basic',
      // "lets go / lets do / lets see" → "let's"
      pattern: /\blets\s+(go|do|see|try|make|start|begin|talk|eat|play|run|walk|think|hope|say|find|get|take|move|stop|finish|build|create|work)\b/g,
      replace: (m) => `let's ${m[1]}`,
      short: "let's",
      message: '"lets ___" → "let\'s ___"',
      explain: '"Let\'s" = "let us". It needs an apostrophe.'
    },
    {
      id: 'apos-arent',
      category: 'spelling', severity: 'error', level: 'basic',
      pattern: /\barent\b/gi,
      replace: "aren't",
      short: "aren't",
      message: '"arent" → "aren\'t"',
      explain: 'Add the apostrophe: are not → aren\'t.'
    },
    {
      id: 'apos-hadnt',
      category: 'spelling', severity: 'error', level: 'basic',
      pattern: /\bhadnt\b/gi,
      replace: "hadn't",
      short: "hadn't",
      message: '"hadnt" → "hadn\'t"',
      explain: 'Add the apostrophe: had not → hadn\'t.'
    },

    // ---------- PUNCTUATION & SPACING ----------
    {
      id: 'punct-multi-bang',
      category: 'style', severity: 'suggestion', level: 'basic',
      pattern: /!{2,}/g,
      replace: '!',
      short: 'Repeated punctuation',
      message: 'Use a single exclamation mark',
      explain: 'In formal writing, one exclamation mark is enough. Multiple !!! looks excited or unprofessional.'
    },
    {
      id: 'punct-multi-q',
      category: 'style', severity: 'suggestion', level: 'basic',
      pattern: /\?{2,}/g,
      replace: '?',
      short: 'Repeated punctuation',
      message: 'Use a single question mark',
      explain: 'One question mark is enough.'
    },
    {
      id: 'punct-no-space-period',
      category: 'grammar', severity: 'error', level: 'basic',
      // ".word" → ". word" (but not for decimals like 3.14, URLs, file names)
      pattern: /([a-z]{2,})([.!?])([A-Z][a-z]+)/g,
      replace: (m) => `${m[1]}${m[2]} ${m[3]}`,
      short: 'Missing space',
      message: 'Add a space after punctuation',
      explain: 'Always put a space after a period, question mark, or exclamation mark before the next sentence.'
    },
    {
      id: 'punct-no-space-comma',
      category: 'grammar', severity: 'error', level: 'basic',
      pattern: /([a-z]{2,}),([a-zA-Z])/g,
      replace: (m) => `${m[1]}, ${m[2]}`,
      short: 'Missing space',
      message: 'Add a space after a comma',
      explain: 'Always put a space after a comma.'
    },
    {
      id: 'punct-space-before',
      category: 'style', severity: 'suggestion', level: 'basic',
      pattern: /\s+([,.;:!?])/g,
      replace: (m) => m[1],
      short: 'Extra space',
      message: 'No space before punctuation',
      explain: 'Don\'t put a space before commas, periods, semicolons, colons, ! or ?.'
    },
    {
      id: 'punct-comma-after-intro',
      category: 'style', severity: 'suggestion', level: 'basic',
      // "However the" → "However, the"
      pattern: /(^|\.\s+|\n)(However|Therefore|Furthermore|Moreover|Meanwhile|Finally|Indeed|Nevertheless|Nonetheless|Consequently|Additionally|Similarly|In contrast|For example|For instance|In fact|In addition|On the other hand|First|Second|Third|Fourth|Lastly|Firstly|Secondly|Thirdly)\s+(?![,])([a-z])/g,
      replace: (m) => `${m[1]}${m[2]}, ${m[3]}`,
      short: 'Missing comma',
      message: 'Add a comma after introductory word',
      explain: 'Put a comma after introductory words like "However", "Therefore", "Finally", etc.'
    },
    {
      id: 'punct-lowercase-after-period',
      category: 'grammar', severity: 'error', level: 'basic',
      // "end. but" → "end. But"
      pattern: /([.!?])\s+([a-z])(?=[a-z])/g,
      replace: (m) => `${m[1]} ${m[2].toUpperCase()}`,
      short: 'Capitalize sentence',
      message: 'Start sentence with a capital letter',
      explain: 'The first letter of a sentence should be capitalized.'
    },
    {
      id: 'punct-lowercase-start',
      category: 'grammar', severity: 'error', level: 'basic',
      // Capitalize the FIRST letter of the entire text. (Mid-text new sentences
      // after a period are handled by punct-lowercase-after-period, whose \s+
      // already covers newlines after .!?). We deliberately do NOT fire on every
      // \n because pasted text often has soft line-wraps mid-sentence, e.g.
      // "...but I\ndont finish..." — there "dont" is a continuation, not a new
      // sentence, so it must stay lowercase.
      pattern: /^([\s\u200B\u200C\u200D\uFEFF]*)([a-z])(?=[a-z])/g,
      replace: (m) => `${m[1]}${m[2].toUpperCase()}`,
      short: 'Capitalize sentence',
      message: 'Start sentence with a capital letter',
      explain: 'The first letter of a sentence (or paragraph) should be capitalized.'
    },
    {
      id: 'punct-double-comma',
      category: 'grammar', severity: 'error', level: 'basic',
      pattern: /,{2,}/g,
      replace: ',',
      short: 'Double comma',
      message: 'Repeated comma',
      explain: 'Use only one comma.'
    },
    {
      id: 'punct-double-period',
      category: 'grammar', severity: 'error', level: 'basic',
      // two periods (but not three — that's an ellipsis)
      pattern: /(?<!\.)\.\.(?!\.)/g,
      replace: '.',
      short: 'Double period',
      message: 'Repeated period',
      explain: 'Use one period to end a sentence, or three (…) for an ellipsis.'
    },
    {
      id: 'punct-ellipsis-too-many',
      category: 'style', severity: 'suggestion', level: 'basic',
      // 4+ dots → 3
      pattern: /\.{4,}/g,
      replace: '...',
      short: 'Ellipsis',
      message: 'Ellipsis is three dots',
      explain: 'An ellipsis is exactly three dots: "..." Don\'t use four or more.'
    },
    {
      id: 'punct-no-space-after-semi',
      category: 'grammar', severity: 'error', level: 'basic',
      pattern: /([a-z]{2,});([a-zA-Z])/g,
      replace: (m) => `${m[1]}; ${m[2]}`,
      short: 'Missing space',
      message: 'Add a space after the semicolon',
      explain: 'Always put a space after a semicolon.'
    },
    {
      id: 'punct-no-space-after-colon',
      category: 'grammar', severity: 'error', level: 'basic',
      // "word:next" → "word: next"  (skip URLs http:// and time 12:30)
      pattern: /([a-z]{3,}):([a-zA-Z])/g,
      replace: (m) => `${m[1]}: ${m[2]}`,
      short: 'Missing space',
      message: 'Add a space after the colon',
      explain: 'Always put a space after a colon.'
    },
    {
      id: 'punct-double-space',
      category: 'style', severity: 'suggestion', level: 'basic',
      // 2+ spaces inside a line collapse to one (don't touch newlines or indentation)
      pattern: /([^\s\n]) {2,}(?=\S)/g,
      replace: (m) => `${m[1]} `,
      short: 'Extra space',
      message: 'Remove extra space',
      explain: 'Use a single space between words.'
    },
    {
      id: 'punct-paren-space-inside',
      category: 'style', severity: 'suggestion', level: 'basic',
      // "( word )" → "(word)"
      pattern: /\(\s+([^)]+?)\s+\)/g,
      replace: (m) => `(${m[1]})`,
      short: 'Spacing in parentheses',
      message: 'No spaces just inside parentheses',
      explain: 'Don\'t put spaces immediately inside parentheses: "(word)", not "( word )".'
    },
    {
      id: 'punct-paren-no-space-before',
      category: 'style', severity: 'suggestion', level: 'basic',
      // "word(extra)" → "word (extra)"   (avoid function-call style like log(x))
      pattern: /([a-zA-Z]{3,})\(([A-Za-z][^)]{2,})\)/g,
      replace: (m) => `${m[1]} (${m[2]})`,
      short: 'Missing space',
      message: 'Add a space before the parenthesis',
      explain: 'Put a space before an opening parenthesis when it follows a word: "the result (yes)", not "the result(yes)".'
    },
    {
      id: 'punct-paren-no-space-after',
      category: 'grammar', severity: 'error', level: 'basic',
      // "(word)next" → "(word) next"
      pattern: /\)([A-Za-z])/g,
      replace: (m) => `) ${m[1]}`,
      short: 'Missing space',
      message: 'Add a space after the closing parenthesis',
      explain: 'Put a space after a closing parenthesis before the next word.'
    },
    {
      id: 'punct-lowercase-i',
      category: 'grammar', severity: 'error', level: 'basic',
      // standalone "i" as pronoun: " i " or start of word boundary, followed by space + verb-ish
      pattern: /(^|[\s,;:!?.\-"'(])i(\s+(?:am|was|will|would|could|should|might|may|must|have|had|has|do|did|don'?t|didn'?t|can|can'?t|won'?t|think|know|like|love|hate|need|want|see|saw|seen|go|went|gone|come|came|been|see|hope|wish|believe|feel|felt|told|said|guess|wonder|prefer|use|used))/g,
      replace: (m) => `${m[1]}I${m[2]}`,
      short: 'Capitalize "I"',
      message: '"i" should be "I"',
      explain: 'The pronoun "I" is always capitalized in English.'
    },
    {
      id: 'punct-lowercase-im',
      category: 'grammar', severity: 'error', level: 'basic',
      pattern: /(^|[\s,;:!?.\-"'(])i'(m|ll|ve|d)\b/g,
      replace: (m) => `${m[1]}I'${m[2]}`,
      short: 'Capitalize "I"',
      message: '"i\'m / i\'ll / i\'ve / i\'d" → capital I',
      explain: 'The pronoun "I" is always capitalized, including in contractions.'
    },
    {
      id: 'punct-lowercase-day',
      category: 'grammar', severity: 'error', level: 'basic',
      pattern: /\b(monday|tuesday|wednesday|thursday|friday|saturday|sunday)\b/g,
      replace: (m) => m[1][0].toUpperCase() + m[1].slice(1),
      short: 'Capitalize day',
      message: 'Days of the week are capitalized',
      explain: 'Days of the week (Monday, Tuesday, …) are always capitalized in English.'
    },
    {
      id: 'punct-lowercase-month',
      category: 'grammar', severity: 'error', level: 'basic',
      // exclude lowercase "may" because it's also a modal verb — only catch when clearly a month
      pattern: /\b(january|february|march|april|june|july|august|september|october|november|december)\b/g,
      replace: (m) => m[1][0].toUpperCase() + m[1].slice(1),
      short: 'Capitalize month',
      message: 'Months are capitalized',
      explain: 'Month names (January, February, …) are always capitalized in English.'
    },
    {
      id: 'punct-decade-apostrophe',
      category: 'style', severity: 'suggestion', level: 'basic',
      // "1990's" → "1990s"
      pattern: /\b(1[89]\d{2}|20[0-3]\d)'s\b/g,
      replace: (m) => `${m[1]}s`,
      short: 'No apostrophe in years',
      message: 'Years and decades take no apostrophe',
      explain: 'Plural years and decades don\'t take an apostrophe: "the 1990s", not "the 1990\'s".'
    },
    {
      id: 'punct-decade-short',
      category: 'style', severity: 'suggestion', level: 'basic',
      // "90's" → "90s"
      pattern: /\b(\d{2})'s\b/g,
      replace: (m) => `${m[1]}s`,
      short: 'No apostrophe in decades',
      message: 'Short decades take no apostrophe',
      explain: 'Write "the 90s", not "the 90\'s".'
    },
    {
      id: 'punct-emdash-space',
      category: 'style', severity: 'suggestion', level: 'advanced',
      // " - " between words → em dash style: word—word OR word — word are both acceptable.
      // Flag the common typo of two hyphens "--" → em dash
      pattern: /([a-zA-Z]) ?-{2,3} ?([a-zA-Z])/g,
      replace: (m) => `${m[1]}—${m[2]}`,
      short: 'Em dash',
      message: 'Use an em dash (—) instead of "--"',
      explain: 'Two hyphens "--" are usually meant to be an em dash: —. Many editors auto-convert this.'
    },
    {
      id: 'punct-quote-space-inside',
      category: 'style', severity: 'suggestion', level: 'advanced',
      // "  word " → " word " inside straight double quotes
      pattern: /"\s+([^"]+?)\s+"/g,
      replace: (m) => `"${m[1]}"`,
      short: 'Spacing in quotes',
      message: 'No extra spaces inside quotes',
      explain: 'Don\'t put spaces immediately inside quotation marks.'
    },
    {
      id: 'punct-comma-before-quote',
      category: 'style', severity: 'suggestion', level: 'advanced',
      // 'said "Hi"' missing comma:  said "Hi" → said, "Hi"   (only when reporting verb)
      pattern: /\b(said|says|asked|asks|replied|replies|answered|whispered|shouted|exclaimed|wrote|writes)\s+"/g,
      replace: (m) => `${m[1]}, "`,
      short: 'Comma before quote',
      message: 'Add a comma before the quote',
      explain: 'Use a comma to introduce a direct quote: She said, "Hello." (American style)'
    },

    // ---------- REPEATED WORDS ----------
    {
      id: 'gr-repeated-word',
      category: 'grammar', severity: 'error', level: 'basic',
      pattern: /\b(the|a|an|is|are|was|were|has|have|had|will|would|can|could|of|to|for|with|in|on|at|and|or|but|that|this|it|he|she|we|they|I|you|my|your|his|her|its|our|their|be|been|do|does|did)\s+\1\b/gi,
      replace: (m) => m[1],
      short: 'Repeated word',
      message: 'Word is repeated',
      explain: 'You wrote the same word twice in a row. Remove the duplicate.'
    },

    // ---------- MORE LEARNER MISTAKES ----------
    { id:'l-since-vs-for',    category:'learner', severity:'error', level:'basic', pattern:/\bsince\s+(\d+|a|two|three|four|five|six|seven|eight|nine|ten|many|several|few)\s+(years?|months?|weeks?|days?|hours?|minutes?)\b/gi, replace:(m)=>`for ${m[1]} ${m[2]}`, short:'since vs for', message:'Use "for" with a duration', explain:'Use "for" with a length of time (for 3 years). Use "since" with a starting point in time (since 2020).' },
    { id:'l-i-am-agree',      category:'learner', severity:'error', level:'basic', pattern:/\bI\s+am\s+(agree|disagree)\b/gi, replace:(m)=>`I ${m[1]}`, short:'Drop "am"', message:'"I am agree" → "I agree"', explain:'"Agree" is a verb on its own. Don\'t use "am/is/are" with it. Say "I agree".' },
    { id:'l-i-am-understand', category:'learner', severity:'error', level:'basic', pattern:/\bI\s+am\s+understand\b/gi, replace:'I understand', short:'Drop "am"', message:'"I am understand" → "I understand"', explain:'"Understand" is a verb on its own. "I understand", not "I am understand".' },
    { id:'l-make-question',   category:'learner', severity:'error', level:'basic', pattern:/\bmake\s+(a\s+)?question(s)?\b/gi, replace:(m)=>`ask ${m[1]||''}question${m[2]||''}`, short:'ask a question', message:'"make a question" → "ask a question"', explain:'In English we "ask" questions, not "make" them.' },
    { id:'l-do-mistake',      category:'learner', severity:'error', level:'basic', pattern:/\bdo\s+(a\s+)?mistake(s)?\b/gi, replace:(m)=>`make ${m[1]||'a '}mistake${m[2]||''}`, short:'make a mistake', message:'"do a mistake" → "make a mistake"', explain:'In English we "make" mistakes, not "do" them.' },
    { id:'l-do-party',        category:'learner', severity:'error', level:'basic', pattern:/\bdo\s+a\s+party\b/gi, replace:'have a party', short:'have a party', message:'"do a party" → "have a party"', explain:'In English we "have" a party, not "do" one.' },
    { id:'l-say-me',          category:'learner', severity:'error', level:'basic', pattern:/\b(can\s+you\s+|please\s+|could\s+you\s+|)say\s+(me|him|her|us|them)\b/gi, replace:(m)=>`${m[1]||''}tell ${m[2]}`, short:'tell vs say', message:'"say me" → "tell me"', explain:'Use "tell" with a person ("tell me"). Use "say" with a thing ("say something").' },
    { id:'l-i-have-years',    category:'learner', severity:'error', level:'basic', pattern:/\bI\s+have\s+(\d{1,3})\s+years?\b(?!\s+old)/gi, replace:(m)=>`I am ${m[1]} years old`, short:'Age in English', message:'Use "I am ___ years old"', explain:'In English we use "be" for age, not "have". "I am 25 years old", not "I have 25 years".' },
    { id:'l-go-home',         category:'learner', severity:'error', level:'basic', pattern:/\bgo\s+to\s+home\b/gi, replace:'go home', short:'go home', message:'"go to home" → "go home"', explain:'No "to" before "home" in this case. We say "go home", "come home", "get home".' },
    { id:'l-in-the-morning-vs-at-night', category:'learner', severity:'error', level:'advanced', pattern:/\bin\s+the\s+night\b/gi, replace:'at night', short:'at night', message:'"in the night" → "at night"', explain:'We say "in the morning/afternoon/evening" but "at night".' },
    { id:'l-listen-to',       category:'learner', severity:'error', level:'basic', pattern:/\blisten\s+(music|the\s+radio|to\s+the\s+music|songs?|him|her|me|us|them)\b/gi, replace:(m)=>`listen to ${m[1].replace(/^to\s+the\s+/, '')}`, short:'listen to', message:'"listen ___" → "listen to ___"', explain:'Always use "to" after "listen": listen to music, listen to me.' },
    { id:'l-married-with',    category:'learner', severity:'error', level:'basic', pattern:/\bmarried\s+with\s+(her|him|me|you|us|them|a\s+\w+|the\s+\w+|\w+)\b/gi, replace:(m)=>`married to ${m[1]}`, short:'married to', message:'"married with" → "married to"', explain:'Use "married to" someone, not "married with".' },
    { id:'l-good-in',         category:'learner', severity:'error', level:'basic', pattern:/\bgood\s+in\s+(\w+ing|math|science|english|history|sports|cooking|writing|reading|languages|that)\b/gi, replace:(m)=>`good at ${m[1]}`, short:'good at', message:'"good in" → "good at"', explain:'Use "good at" for skills and abilities.' },
    { id:'l-think-on',        category:'learner', severity:'error', level:'advanced', pattern:/\bthink\s+on\s+(it|this|that|them)\b/gi, replace:(m)=>`think about ${m[1]}`, short:'think about', message:'"think on" → "think about"', explain:'Use "think about" something or someone.' },
    { id:'l-by-foot',         category:'learner', severity:'error', level:'advanced', pattern:/\bby\s+foot\b/gi, replace:'on foot', short:'on foot', message:'"by foot" → "on foot"', explain:'We say "on foot" (not "by foot"). Other transport uses "by": by car, by bus, by train.' },

    // ---------- WORDINESS / REDUNDANCY ----------
    { id:'w-free-gift',          category:'style', severity:'suggestion', level:'advanced', pattern:/\bfree\s+gift(s)?\b/gi,        replace:(m)=>`gift${m[1]||''}`,         short:'Redundant', message:'"free gift" is redundant', explain:'A gift is by definition free. Just say "gift".' },
    { id:'w-true-fact',          category:'style', severity:'suggestion', level:'advanced', pattern:/\btrue\s+fact(s)?\b/gi,        replace:(m)=>`fact${m[1]||''}`,         short:'Redundant', message:'"true fact" is redundant', explain:'A fact is already true. Just say "fact".' },
    { id:'w-past-history',       category:'style', severity:'suggestion', level:'advanced', pattern:/\bpast\s+history\b/gi,         replace:'history',                       short:'Redundant', message:'"past history" is redundant', explain:'History is already in the past.' },
    { id:'w-future-plans',       category:'style', severity:'suggestion', level:'advanced', pattern:/\bfuture\s+plans?\b/gi,        replace:(m)=>m[0].replace(/future\s+/i, ''), short:'Redundant', message:'"future plans" is redundant', explain:'Plans are by definition about the future.' },
    { id:'w-end-result',         category:'style', severity:'suggestion', level:'advanced', pattern:/\bend\s+result(s)?\b/gi,       replace:(m)=>`result${m[1]||''}`,       short:'Redundant', message:'"end result" is redundant', explain:'A result is the end. Just say "result".' },
    { id:'w-final-outcome',      category:'style', severity:'suggestion', level:'advanced', pattern:/\bfinal\s+outcome(s)?\b/gi,    replace:(m)=>`outcome${m[1]||''}`,      short:'Redundant', message:'"final outcome" is redundant', explain:'An outcome is already final.' },
    { id:'w-each-and-every',     category:'style', severity:'suggestion', level:'advanced', pattern:/\beach\s+and\s+every\b/gi,     replace:'every',                         short:'Wordy', message:'"each and every" → "every"', explain:'They mean the same thing. Use one or the other.' },
    { id:'w-exactly-same',       category:'style', severity:'suggestion', level:'advanced', pattern:/\bexactly\s+the\s+same\b/gi,   replace:'the same',                      short:'Wordy', message:'"exactly the same" is redundant', explain:'"The same" already means exactly that.' },
    { id:'w-completely-finished',category:'style', severity:'suggestion', level:'advanced', pattern:/\bcompletely\s+(finished|empty|full|destroyed|done)\b/gi, replace:(m)=>m[1], short:'Redundant', message:'"completely ___" is often redundant', explain:'These adjectives are already absolute.' },
    { id:'w-very-unique',        category:'style', severity:'suggestion', level:'advanced', pattern:/\b(very|so|quite|really|extremely|totally|absolutely|completely)\s+unique\b/gi, replace:'unique', short:'Redundant', message:'"unique" cannot be modified', explain:'"Unique" already means one-of-a-kind. Don\'t weaken it with "very".' },
    { id:'w-revert-back',        category:'style', severity:'suggestion', level:'advanced', pattern:/\brevert\s+back\b/gi,           replace:'revert',                         short:'Redundant', message:'"revert back" is redundant', explain:'"Revert" already means to go back.' },
    { id:'w-return-back',        category:'style', severity:'suggestion', level:'advanced', pattern:/\breturn\s+back\b/gi,           replace:'return',                         short:'Redundant', message:'"return back" is redundant', explain:'"Return" already means to come/go back.' },
    { id:'w-repeat-again',       category:'style', severity:'suggestion', level:'advanced', pattern:/\brepeat\s+again\b/gi,          replace:'repeat',                         short:'Redundant', message:'"repeat again" is redundant', explain:'"Repeat" already means to do again.' },
    { id:'w-plan-ahead',         category:'style', severity:'suggestion', level:'advanced', pattern:/\bplan\s+ahead\b/gi,            replace:'plan',                            short:'Redundant', message:'"plan ahead" is redundant', explain:'A plan is about the future by definition.' },
    { id:'w-close-proximity',    category:'style', severity:'suggestion', level:'advanced', pattern:/\b(in\s+|)close\s+proximity\b/gi, replace:(m)=>`${m[1]||''}close`,        short:'Wordy', message:'"close proximity" is redundant', explain:'"Proximity" already means closeness.' },
    { id:'w-atm-machine',        category:'style', severity:'suggestion', level:'advanced', pattern:/\bATM\s+machine(s)?\b/g,        replace:(m)=>`ATM${m[1]||''}`,           short:'Redundant', message:'"ATM machine" is redundant', explain:'The "M" already stands for "machine".' },
    { id:'w-pin-number',         category:'style', severity:'suggestion', level:'advanced', pattern:/\bPIN\s+number(s)?\b/g,         replace:(m)=>`PIN${m[1]||''}`,           short:'Redundant', message:'"PIN number" is redundant', explain:'The "N" already stands for "number".' },
    { id:'w-12-noon',            category:'style', severity:'suggestion', level:'advanced', pattern:/\b12\s+noon\b/gi,               replace:'noon',                            short:'Redundant', message:'"12 noon" is redundant', explain:'Noon is always 12.' },
    { id:'w-first-and-foremost', category:'style', severity:'suggestion', level:'advanced', pattern:/\bfirst\s+and\s+foremost\b/gi,  replace:'first',                           short:'Wordy', message:'"first and foremost" → "first"', explain:'They mean the same thing.' },
    { id:'w-at-this-point',      category:'style', severity:'suggestion', level:'advanced', pattern:/\bat\s+this\s+point\s+in\s+time\b/gi, replace:'now',                       short:'Wordy', message:'"at this point in time" → "now"', explain:'"Now" is shorter and clearer.' },
    { id:'w-for-the-purpose-of', category:'style', severity:'suggestion', level:'advanced', pattern:/\bfor\s+the\s+purpose\s+of\b/gi, replace:'to',                            short:'Wordy', message:'"for the purpose of" → "to"', explain:'"To" is shorter and clearer.' },
    { id:'w-in-the-event-that',  category:'style', severity:'suggestion', level:'advanced', pattern:/\bin\s+the\s+event\s+that\b/gi,  replace:'if',                             short:'Wordy', message:'"in the event that" → "if"', explain:'"If" is shorter and clearer.' },
    { id:'w-with-regard-to',     category:'style', severity:'suggestion', level:'advanced', pattern:/\bwith\s+regards?\s+to\b/gi,     replace:'about',                          short:'Wordy', message:'"with regard to" → "about"', explain:'"About" or "regarding" is shorter and clearer.' },
    { id:'w-a-large-number-of',  category:'style', severity:'suggestion', level:'advanced', pattern:/\ba\s+large\s+number\s+of\b/gi,  replace:'many',                           short:'Wordy', message:'"a large number of" → "many"', explain:'"Many" is shorter and clearer.' },
    { id:'w-a-majority-of',      category:'style', severity:'suggestion', level:'advanced', pattern:/\ba\s+majority\s+of\b/gi,        replace:'most',                           short:'Wordy', message:'"a majority of" → "most"', explain:'"Most" is shorter and clearer.' },
    { id:'w-utilize',            category:'style', severity:'suggestion', level:'advanced', pattern:/\butili[sz]e(d|s|ing)?\b/gi,     replace:(m)=>`use${m[1]==='d'?'d':m[1]==='s'?'s':m[1]==='ing'?'ing':''}`, short:'Plain word', message:'"utilize" → "use"', explain:'"Use" is the simpler, clearer word in most cases.' },
    { id:'w-commence',           category:'style', severity:'suggestion', level:'advanced', pattern:/\bcommence(d|s|ing)?\b/gi,        replace:(m)=>`begin${m[1]==='d'?'began':m[1]==='s'?'s':m[1]==='ing'?'ning':''}`, short:'Plain word', message:'"commence" → "begin"', explain:'"Begin" or "start" is plainer than "commence".' },
    { id:'w-prior-to',           category:'style', severity:'suggestion', level:'advanced', pattern:/\bprior\s+to\b/gi,                replace:'before',                         short:'Wordy', message:'"prior to" → "before"', explain:'"Before" is shorter and clearer.' },
    { id:'w-subsequent-to',      category:'style', severity:'suggestion', level:'advanced', pattern:/\bsubsequent\s+to\b/gi,           replace:'after',                          short:'Wordy', message:'"subsequent to" → "after"', explain:'"After" is shorter and clearer.' },
    { id:'w-in-spite-of',        category:'style', severity:'suggestion', level:'advanced', pattern:/\bin\s+spite\s+of\s+the\s+fact\s+that\b/gi, replace:'although',                  short:'Wordy', message:'"in spite of the fact that" → "although"', explain:'"Although" is shorter and clearer.' },
    { id:'w-whether-or-not',     category:'style', severity:'suggestion', level:'advanced', pattern:/\bwhether\s+or\s+not\b/gi,        replace:'whether',                        short:'Wordy', message:'"whether or not" → "whether"', explain:'In most cases "whether" alone is enough.' },

    // ---------- WEAK / FILLER WORDS ----------
    { id:'fl-very',      category:'style', severity:'suggestion', level:'advanced', pattern:/\bvery\s+(important|good|bad|big|small|happy|sad|angry|tired|nice|smart|easy|hard|fast|slow|hot|cold|cheap|expensive|interesting|boring|beautiful|ugly|rich|poor)\b/gi, replace:(m)=>strongerWord(m[1]), short:'Stronger word', message:'Use a stronger word', explain:'Replace "very + adjective" with one stronger word. Example: "very big" → "huge".' },
    { id:'fl-really',    category:'style', severity:'suggestion', level:'advanced', pattern:/\b(really|just|actually|basically|literally|obviously|clearly|simply)\s+/gi, replace:'', short:'Filler word', message:'This word may be unnecessary', explain:'Filler words like "really", "just", "actually", "basically", "literally" often weaken your writing. Try removing them.' },
    { id:'fl-kind-of',   category:'style', severity:'suggestion', level:'advanced', pattern:/\b(kind\s+of|sort\s+of)\s+/gi, replace:'', short:'Vague phrase', message:'Be more specific', explain:'"Kind of" / "sort of" sound vague and uncertain. Either commit to the statement or quantify it precisely.' },

    // ---------- DOUBLE NEGATIVES ----------
    { id:'gr-dont-no',     category:'grammar', severity:'error', level:'basic', pattern:/\bdon'?t\s+have\s+no\b/gi,          replace:"don't have any",      short:'Double negative', message:'Avoid double negatives', explain:'In standard English, use "any" after a negative: "I don\'t have any", not "I don\'t have no".' },
    { id:'gr-cant-no',     category:'grammar', severity:'error', level:'basic', pattern:/\bcan'?t\s+(get|find|see)\s+no\b/gi, replace:(m)=>`can't ${m[1]} any`, short:'Double negative', message:'Avoid double negatives', explain:'Use "any", not "no", after a negative verb.' },
    { id:'gr-aint',        category:'grammar', severity:'error', level:'advanced', pattern:/\bain'?t\b/gi,                    replace:"isn't / aren't / am not", short:'Non-standard', message:'"ain\'t" is non-standard', explain:'In formal writing, use "isn\'t", "aren\'t", "am not", "haven\'t", or "hasn\'t" instead.' },

    // ---------- FORMAL TONE (advanced) ----------
    { id:'tone-gonna',  category:'style', severity:'suggestion', level:'basic', pattern:/\bgonna\b/gi,    replace:'going to', short:'Informal', message:'"gonna" is informal', explain:'In formal writing, use "going to".' },
    { id:'tone-wanna',  category:'style', severity:'suggestion', level:'basic', pattern:/\bwanna\b/gi,    replace:'want to',  short:'Informal', message:'"wanna" is informal', explain:'In formal writing, use "want to".' },
    { id:'tone-gotta',  category:'style', severity:'suggestion', level:'basic', pattern:/\bgotta\b/gi,    replace:'have to',  short:'Informal', message:'"gotta" is informal', explain:'In formal writing, use "have to" or "must".' },
    { id:'tone-cuz',    category:'style', severity:'suggestion', level:'basic', pattern:/\bcu[sz]\b/gi,   replace:'because',  short:'Informal', message:'"cuz" is informal', explain:'In formal writing, use "because".' },
    { id:'tone-thru',   category:'style', severity:'suggestion', level:'basic', pattern:/\bthru\b/gi,     replace:'through',  short:'Informal', message:'"thru" is informal', explain:'In formal writing, use "through".' },
    { id:'tone-tho',    category:'style', severity:'suggestion', level:'basic', pattern:/\btho\b/gi,      replace:'though',   short:'Informal', message:'"tho" is informal', explain:'In formal writing, use "though" or "although".' },
    { id:'tone-ok',     category:'style', severity:'suggestion', level:'advanced', pattern:/\bok\b/gi,       replace:'okay',     short:'Informal', message:'"ok" is informal', explain:'In formal writing, prefer "okay" or "all right".' },

    // ---------- BRITISH vs AMERICAN (variety-aware) ----------
    {
      id: 'var-uk-color',
      category: 'spelling', severity: 'suggestion', level: 'basic',
      pattern: /\b(colou?r|favou?rite|behaviou?r|honou?r|labou?r|neighbou?r|flavou?r|humou?r|odou?r|harbou?r|rumou?r|valou?r|vapou?r)(s|ed|ing|ly|ful|less|hood|able)?\b/gi,
      replace: (m) => varietySwap(m[0], m[1], m[2]),
      short: 'Spelling variety',
      message: 'Spelling variety',
      explain: 'Choose American (color, favorite) or British (colour, favourite) consistently. Set your variety in Settings.'
    },

    // ---------- IELTS / FORMAL CONNECTORS (advanced + opt-in) ----------
    { id:'ielts-also',  category:'style', severity:'suggestion', level:'advanced', pattern:/^(\s*)(Also)\b/gm, replace:(m)=>`${m[1]}In addition`, short:'Formal connector', message:'IELTS tip: "In addition"', explain:'Don\'t start sentences with "Also" in formal writing. Use "In addition", "Furthermore", or "Moreover".', ielts: true },
    { id:'ielts-but-start', category:'style', severity:'suggestion', level:'advanced', pattern:/(^|\.\s+)But\s+/g, replace:(m)=>`${m[1]}However, `, short:'Formal connector', message:'IELTS tip: "However"', explain:'In formal writing, prefer "However" at the start of a sentence over "But".', ielts: true },
    { id:'ielts-and-start', category:'style', severity:'suggestion', level:'advanced', pattern:/(^|\.\s+)And\s+/g, replace:(m)=>`${m[1]}Furthermore, `, short:'Formal connector', message:'IELTS tip: "Furthermore"', explain:'In formal writing, prefer "Furthermore" or "In addition" at the start of a sentence over "And".', ielts: true },
    { id:'ielts-so-start',  category:'style', severity:'suggestion', level:'advanced', pattern:/(^|\.\s+)So\s+/g,  replace:(m)=>`${m[1]}Therefore, `,  short:'Formal connector', message:'IELTS tip: "Therefore"', explain:'In formal writing, prefer "Therefore" or "Thus" over "So".', ielts: true },
    { id:'ielts-a-lot-of',  category:'style', severity:'suggestion', level:'advanced', pattern:/\ba\s+lot\s+of\b/gi, replace:'many', short:'Academic word', message:'IELTS tip: prefer "many"', explain:'In formal writing, "many" or "a great deal of" sounds more academic than "a lot of".', ielts: true },
    { id:'ielts-things',    category:'style', severity:'suggestion', level:'advanced', pattern:/\bthings\b/gi,       replace:'aspects', short:'Specific noun', message:'Be specific', explain:'"Things" is vague. Use a more specific noun like "aspects", "factors", "elements", or "issues".', ielts: true },
    { id:'ielts-good',      category:'style', severity:'suggestion', level:'advanced', pattern:/\bgood\s+(idea|way|reason|point|example|chance|opportunity)\b/gi, replace:(m)=>`excellent ${m[1]}`, short:'Stronger word', message:'IELTS tip: stronger adjective', explain:'In formal writing, use precise adjectives like "excellent", "valuable", or "compelling" instead of "good".', ielts: true },
    { id:'ielts-bad',       category:'style', severity:'suggestion', level:'advanced', pattern:/\bbad\s+(idea|effect|impact|outcome|consequence|result)\b/gi, replace:(m)=>`negative ${m[1]}`, short:'Stronger word', message:'IELTS tip: stronger adjective', explain:'Use "negative", "harmful", or "detrimental" instead of "bad" in formal writing.', ielts: true },

    // ============================================================
    // ============ TypoGrammar.com — extended pack ===============
    // ============================================================

    // ---------- Subject–verb agreement (collective / quantifier) ----------
    { id:'tg-people-is',          category:'grammar', severity:'error', level:'basic', pattern:/\bpeople\s+is\b/gi,                                replace:'people are',           short:'people are', message:'"people is" → "people are"', explain:'"People" is plural and takes "are/were/have", not "is/was/has".' },
    { id:'tg-people-was',         category:'grammar', severity:'error', level:'basic', pattern:/\bpeople\s+was\b/gi,                               replace:'people were',          short:'people were', message:'"people was" → "people were"', explain:'"People" is plural; use "were".' },
    { id:'tg-people-has',         category:'grammar', severity:'error', level:'basic', pattern:/\bpeople\s+has\b/gi,                               replace:'people have',          short:'people have', message:'"people has" → "people have"', explain:'"People" is plural; use "have".' },
    { id:'tg-everyone-are',       category:'grammar', severity:'error', level:'basic', pattern:/\b(everyone|everybody|someone|somebody|anyone|anybody|no\s+one|nobody)\s+are\b/gi, replace:(m)=>`${m[1]} is`, short:'Singular verb', message:'Indefinite pronouns take "is"', explain:'Words like "everyone", "everybody", "someone" are grammatically singular. Use "is/was/has".' },
    { id:'tg-everyone-have',      category:'grammar', severity:'error', level:'basic', pattern:/\b(everyone|everybody|someone|somebody|anyone|anybody|no\s+one|nobody)\s+have\b/gi, replace:(m)=>`${m[1]} has`, short:'Singular verb', message:'Indefinite pronouns take "has"', explain:'"Everyone/everybody/someone..." is singular and takes "has".' },
    { id:'tg-everyone-were',      category:'grammar', severity:'error', level:'basic', pattern:/\b(everyone|everybody|someone|somebody|anyone|anybody|nobody)\s+were\b/gi, replace:(m)=>`${m[1]} was`, short:'Singular verb', message:'Indefinite pronouns take "was"', explain:'"Everyone/everybody..." is singular; use "was".' },
    { id:'tg-each-are',           category:'grammar', severity:'error', level:'basic', pattern:/\beach\s+(of\s+(?:the|these|those|my|your|his|her|our|their)\s+\w+\s+)?(are|were|have)\b/gi, replace:(m)=>`each ${m[1]||''}${m[2]==='are'?'is':m[2]==='were'?'was':'has'}`, short:'Singular verb', message:'"each" is singular', explain:'"Each" is grammatically singular: each is, each was, each has. Even with "each of the students", the verb stays singular.' },
    { id:'tg-one-of-the-x-are',   category:'grammar', severity:'error', level:'basic', pattern:/\bone\s+of\s+(the|my|your|his|her|our|their|these|those)\s+(\w+)\s+(are|were|have)\b/gi, replace:(m)=>`one of ${m[1]} ${m[2]} ${m[3]==='are'?'is':m[3]==='were'?'was':'has'}`, short:'Singular verb', message:'"One of the ___" takes a singular verb', explain:'The subject is "one", which is singular. "One of the students is in the library", not "are".' },
    { id:'tg-a-number-of-is',     category:'grammar', severity:'error', level:'basic', pattern:/\ba\s+number\s+of\s+(\w+)\s+(is|was|has)\b/gi, replace:(m)=>`a number of ${m[1]} ${m[2]==='is'?'are':m[2]==='was'?'were':'have'}`, short:'Plural verb', message:'"a number of ___" takes a plural verb', explain:'"A number of" means "several" — use a plural verb. (Compare: "the number of students is...", which is singular.)' },

    // ---------- Verb-form errors ----------
    { id:'tg-i-done',             category:'grammar', severity:'error', level:'basic', pattern:/\bI\s+done\b/g,                                  replace:'I did',                 short:'past tense', message:'"I done" → "I did"', explain:'Use "did" for the simple past. "Done" is a past participle and needs "have/has/had": "I have done".' },
    { id:'tg-he-done',            category:'grammar', severity:'error', level:'basic', pattern:/\b(he|she|it|we|they|you)\s+done\b/gi,           replace:(m)=>`${m[1]} did`,      short:'past tense', message:'"___ done" → "___ did"', explain:'Use "did" for the simple past. "Done" needs "have/has/had".' },
    { id:'tg-i-seen',             category:'grammar', severity:'error', level:'basic', pattern:/\bI\s+seen\b/g,                                  replace:'I saw',                 short:'past tense', message:'"I seen" → "I saw"', explain:'Use "saw" for the simple past. "Seen" needs "have/has/had": "I have seen".' },
    { id:'tg-he-seen',            category:'grammar', severity:'error', level:'basic', pattern:/\b(he|she|it|we|they|you)\s+seen\b/gi,           replace:(m)=>`${m[1]} saw`,      short:'past tense', message:'"___ seen" → "___ saw"', explain:'Use "saw" for simple past. "Seen" requires "have/has/had".' },
    { id:'tg-have-saw',           category:'grammar', severity:'error', level:'basic', pattern:/\b(have|has|had|having)\s+saw\b/gi,              replace:(m)=>`${m[1]} seen`,    short:'past participle', message:'"___ saw" → "___ seen"', explain:'After have/has/had, use the past participle "seen", not "saw".' },
    { id:'tg-have-ate',           category:'grammar', severity:'error', level:'basic', pattern:/\b(have|has|had|having)\s+ate\b/gi,              replace:(m)=>`${m[1]} eaten`,   short:'past participle', message:'"___ ate" → "___ eaten"', explain:'After have/has/had, use "eaten", the past participle of "eat".' },
    { id:'tg-have-wrote',         category:'grammar', severity:'error', level:'basic', pattern:/\b(have|has|had|having)\s+wrote\b/gi,            replace:(m)=>`${m[1]} written`, short:'past participle', message:'"___ wrote" → "___ written"', explain:'After have/has/had, use "written" (the past participle), not "wrote".' },
    { id:'tg-have-drank',         category:'grammar', severity:'error', level:'basic', pattern:/\b(have|has|had|having)\s+drank\b/gi,            replace:(m)=>`${m[1]} drunk`,   short:'past participle', message:'"___ drank" → "___ drunk"', explain:'After have/has/had, use "drunk". "Drank" is the simple past on its own.' },
    { id:'tg-have-went',          category:'grammar', severity:'error', level:'basic', pattern:/\b(have|has|had|having)\s+went\b/gi,             replace:(m)=>`${m[1]} gone`,    short:'past participle', message:'"___ went" → "___ gone"', explain:'After have/has/had, use "gone". "Went" is the simple past form by itself.' },
    { id:'tg-have-came',          category:'grammar', severity:'error', level:'basic', pattern:/\b(have|has|had|having)\s+came\b/gi,             replace:(m)=>`${m[1]} come`,    short:'past participle', message:'"___ came" → "___ come"', explain:'After have/has/had, use "come". "Came" is the simple past on its own.' },
    { id:'tg-have-took',          category:'grammar', severity:'error', level:'basic', pattern:/\b(have|has|had|having)\s+took\b/gi,             replace:(m)=>`${m[1]} taken`,   short:'past participle', message:'"___ took" → "___ taken"', explain:'After have/has/had, use "taken".' },
    { id:'tg-have-gave',          category:'grammar', severity:'error', level:'basic', pattern:/\b(have|has|had|having)\s+gave\b/gi,             replace:(m)=>`${m[1]} given`,   short:'past participle', message:'"___ gave" → "___ given"', explain:'After have/has/had, use "given".' },
    { id:'tg-have-broke',         category:'grammar', severity:'error', level:'basic', pattern:/\b(have|has|had|having)\s+broke\b/gi,            replace:(m)=>`${m[1]} broken`,  short:'past participle', message:'"___ broke" → "___ broken"', explain:'After have/has/had, use "broken".' },
    { id:'tg-have-spoke',         category:'grammar', severity:'error', level:'basic', pattern:/\b(have|has|had|having)\s+spoke\b/gi,            replace:(m)=>`${m[1]} spoken`,  short:'past participle', message:'"___ spoke" → "___ spoken"', explain:'After have/has/had, use "spoken".' },
    { id:'tg-have-rode',          category:'grammar', severity:'error', level:'basic', pattern:/\b(have|has|had|having)\s+rode\b/gi,             replace:(m)=>`${m[1]} ridden`,  short:'past participle', message:'"___ rode" → "___ ridden"', explain:'After have/has/had, use "ridden".' },
    { id:'tg-have-drove',         category:'grammar', severity:'error', level:'basic', pattern:/\b(have|has|had|having)\s+drove\b/gi,            replace:(m)=>`${m[1]} driven`,  short:'past participle', message:'"___ drove" → "___ driven"', explain:'After have/has/had, use "driven".' },
    { id:'tg-have-fell',          category:'grammar', severity:'error', level:'basic', pattern:/\b(have|has|had|having)\s+fell\b/gi,             replace:(m)=>`${m[1]} fallen`,  short:'past participle', message:'"___ fell" → "___ fallen"', explain:'After have/has/had, use "fallen".' },
    { id:'tg-have-grew',          category:'grammar', severity:'error', level:'basic', pattern:/\b(have|has|had|having)\s+grew\b/gi,             replace:(m)=>`${m[1]} grown`,   short:'past participle', message:'"___ grew" → "___ grown"', explain:'After have/has/had, use "grown".' },
    { id:'tg-have-flew',          category:'grammar', severity:'error', level:'basic', pattern:/\b(have|has|had|having)\s+flew\b/gi,             replace:(m)=>`${m[1]} flown`,   short:'past participle', message:'"___ flew" → "___ flown"', explain:'After have/has/had, use "flown".' },
    { id:'tg-have-knew',          category:'grammar', severity:'error', level:'basic', pattern:/\b(have|has|had|having)\s+knew\b/gi,             replace:(m)=>`${m[1]} known`,   short:'past participle', message:'"___ knew" → "___ known"', explain:'After have/has/had, use "known".' },
    { id:'tg-have-threw',         category:'grammar', severity:'error', level:'basic', pattern:/\b(have|has|had|having)\s+threw\b/gi,            replace:(m)=>`${m[1]} thrown`,  short:'past participle', message:'"___ threw" → "___ thrown"', explain:'After have/has/had, use "thrown".' },
    { id:'tg-have-chose',         category:'grammar', severity:'error', level:'basic', pattern:/\b(have|has|had|having)\s+chose\b/gi,            replace:(m)=>`${m[1]} chosen`,  short:'past participle', message:'"___ chose" → "___ chosen"', explain:'After have/has/had, use "chosen".' },
    { id:'tg-have-froze',         category:'grammar', severity:'error', level:'basic', pattern:/\b(have|has|had|having)\s+froze\b/gi,            replace:(m)=>`${m[1]} frozen`,  short:'past participle', message:'"___ froze" → "___ frozen"', explain:'After have/has/had, use "frozen".' },
    { id:'tg-have-stole',         category:'grammar', severity:'error', level:'basic', pattern:/\b(have|has|had|having)\s+stole\b/gi,            replace:(m)=>`${m[1]} stolen`,  short:'past participle', message:'"___ stole" → "___ stolen"', explain:'After have/has/had, use "stolen".' },
    { id:'tg-have-rang',          category:'grammar', severity:'error', level:'basic', pattern:/\b(have|has|had|having)\s+rang\b/gi,             replace:(m)=>`${m[1]} rung`,    short:'past participle', message:'"___ rang" → "___ rung"', explain:'After have/has/had, use "rung". "Rang" is the simple past on its own.' },
    { id:'tg-have-sang',          category:'grammar', severity:'error', level:'basic', pattern:/\b(have|has|had|having)\s+sang\b/gi,             replace:(m)=>`${m[1]} sung`,    short:'past participle', message:'"___ sang" → "___ sung"', explain:'After have/has/had, use "sung".' },
    { id:'tg-have-began',         category:'grammar', severity:'error', level:'basic', pattern:/\b(have|has|had|having)\s+began\b/gi,            replace:(m)=>`${m[1]} begun`,   short:'past participle', message:'"___ began" → "___ begun"', explain:'After have/has/had, use "begun".' },
    { id:'tg-have-swam',          category:'grammar', severity:'error', level:'basic', pattern:/\b(have|has|had|having)\s+swam\b/gi,             replace:(m)=>`${m[1]} swum`,    short:'past participle', message:'"___ swam" → "___ swum"', explain:'After have/has/had, use "swum".' },

    // did + past tense
    { id:'tg-didnt-went',         category:'grammar', severity:'error', level:'basic', pattern:/\b(did|didn'?t|did\s+not)\s+(?:(?:\w+)\s+)?(went|came|saw|did|ate|drank|wrote|broke|spoke|took|gave|knew|grew|flew|threw|chose|froze|stole|rang|sang|began|swam|fell|drove|rode|got|forgot|brought|caught|taught)\b/gi,
      replace:(m)=>{
        const map = {went:'go', came:'come', saw:'see', did:'do', ate:'eat', drank:'drink', wrote:'write', broke:'break', spoke:'speak', took:'take', gave:'give', knew:'know', grew:'grow', flew:'fly', threw:'throw', chose:'choose', froze:'freeze', stole:'steal', rang:'ring', sang:'sing', began:'begin', swam:'swim', fell:'fall', drove:'drive', rode:'ride', got:'get', forgot:'forget', brought:'bring', caught:'catch', taught:'teach'};
        return m[0].replace(/(went|came|saw|did|ate|drank|wrote|broke|spoke|took|gave|knew|grew|flew|threw|chose|froze|stole|rang|sang|began|swam|fell|drove|rode|got|forgot|brought|caught|taught)$/i, (w)=> map[w.toLowerCase()] || w);
      },
      short: 'Base form after "did"', message: 'After "did/didn\'t", use the base form', explain: 'After "did", "didn\'t", or "did not", the main verb must be in its base form: "I didn\'t go", not "I didn\'t went".' },

    // should/would/could/might/must of
    { id:'tg-should-of',          category:'grammar', severity:'error', level:'basic', pattern:/\b(should|would|could|might|must|may)\s+of\b/gi, replace:(m)=>`${m[1].toLowerCase()} have`, short:'should have', message:'"should of" → "should have"', explain:'It sounds like "should of" because "should\'ve" is a contraction of "should have". Always write "should have / would have / could have".' },

    // ---------- Prepositions ----------
    { id:'tg-interested-on',      category:'learner', severity:'error', level:'basic', pattern:/\binterested\s+on\b/gi,                          replace:'interested in',         short:'interested in', message:'"interested on" → "interested in"', explain:'Use "interested in" + a topic or activity.' },
    { id:'tg-interested-about',   category:'learner', severity:'error', level:'basic', pattern:/\binterested\s+about\b/gi,                       replace:'interested in',         short:'interested in', message:'"interested about" → "interested in"', explain:'The standard preposition with "interested" is "in".' },
    { id:'tg-afraid-from',        category:'learner', severity:'error', level:'basic', pattern:/\bafraid\s+from\b/gi,                            replace:'afraid of',             short:'afraid of', message:'"afraid from" → "afraid of"', explain:'Say "afraid of" + the thing you fear.' },
    { id:'tg-scared-from',        category:'learner', severity:'error', level:'basic', pattern:/\bscared\s+from\b/gi,                            replace:'scared of',             short:'scared of', message:'"scared from" → "scared of"', explain:'Use "scared of" the thing you fear.' },
    { id:'tg-proud-for',          category:'learner', severity:'error', level:'basic', pattern:/\bproud\s+for\b/gi,                              replace:'proud of',              short:'proud of', message:'"proud for" → "proud of"', explain:'Say "proud of" someone or something.' },
    { id:'tg-responsible-of',     category:'learner', severity:'error', level:'basic', pattern:/\bresponsible\s+of\b/gi,                         replace:'responsible for',       short:'responsible for', message:'"responsible of" → "responsible for"', explain:'Say "responsible for" a task or person.' },
    { id:'tg-request-for',        category:'learner', severity:'error', level:'basic', pattern:/\brequest\s+for\s+(\w+ing)\b/gi,                 replace:(m)=>`request ${m[1]}`,  short:'request', message:'"request for ___ing" → "request ___ing"', explain:'"Request" is a transitive verb — drop "for".' },
    { id:'tg-enter-to',           category:'learner', severity:'error', level:'basic', pattern:/\benter\s+(to|in)\s+(the|a|an|my|your|his|her|our|their)\s+(\w+)/gi, replace:(m)=>`enter ${m[2]} ${m[3]}`, short:'enter (no preposition)', message:'"enter to/in ___" → "enter ___"', explain:'"Enter" is a transitive verb. You enter a room, not "enter to a room".' },
    { id:'tg-explain-about',      category:'learner', severity:'error', level:'basic', pattern:/\bexplain\s+about\b/gi,                          replace:'explain',               short:'explain', message:'"explain about" → "explain"', explain:'"Explain" is transitive. Say "explain something", not "explain about".' },
    { id:'tg-complain-of',        category:'learner', severity:'error', level:'basic', pattern:/\bcomplain\s+of\s+(the|my|your|his|her|our|their|a|an)\b/gi, replace:(m)=>`complain about ${m[1]}`, short:'complain about', message:'"complain of ___" → "complain about ___"', explain:'Use "complain about" for everyday complaints. "Complain of" is reserved for symptoms (e.g. "complain of pain").' },
    { id:'tg-in-the-weekend',     category:'learner', severity:'error', level:'basic', pattern:/\bin\s+the\s+weekend\b/gi,                        replace:'on the weekend',        short:'on the weekend', message:'"in the weekend" → "on the weekend"', explain:'Use "on the weekend" (US) or "at the weekend" (UK), never "in the weekend".' },
    { id:'tg-in-weekend',         category:'learner', severity:'error', level:'basic', pattern:/\bin\s+weekends?\b/gi,                            replace:'on weekends',           short:'on weekends', message:'"in weekends" → "on weekends"', explain:'Use "on weekends" or "at weekends".' },
    { id:'tg-arrive-to',          category:'learner', severity:'error', level:'basic', pattern:/\barrive\s+to\s+(the|a|an|my|your|his|her|our|their)\s+(\w+)/gi, replace:(m)=>`arrive at ${m[1]} ${m[2]}`, short:'arrive at', message:'"arrive to" → "arrive at / in"', explain:'Use "arrive at" a specific place (the station, a building) and "arrive in" a city or country. Never "arrive to".' },
    { id:'tg-fond-for',           category:'learner', severity:'error', level:'basic', pattern:/\bfond\s+for\b/gi,                                replace:'fond of',                short:'fond of', message:'"fond for" → "fond of"', explain:'Always "fond of".' },
    { id:'tg-accused-for',        category:'learner', severity:'error', level:'basic', pattern:/\baccused\s+for\b/gi,                             replace:'accused of',             short:'accused of', message:'"accused for" → "accused of"', explain:'Use "accused of" + a crime or wrongdoing.' },
    { id:'tg-discuss-on',         category:'learner', severity:'error', level:'basic', pattern:/\bdiscuss(es|ed|ing)?\s+(about|on)\b/gi,           replace:(m)=>`discuss${m[1]||''}`, short:'discuss', message:'"discuss about/on" → "discuss"', explain:'"Discuss" is transitive — drop the preposition.' },

    // ---------- Quantifiers ----------
    { id:'tg-much-people',        category:'learner', severity:'error', level:'basic', pattern:/\bmuch\s+(people|students|countries|cars|cities|things|ideas|books|jobs|houses|years|days|weeks|months|hours|minutes|kids|children|men|women|friends)\b/gi, replace:(m)=>`many ${m[1]}`, short:'many (countable)', message:'"much" → "many" (countable)', explain:'Use "many" with countable nouns: many people, many students. "Much" is for uncountable nouns (much water, much time).' },
    { id:'tg-many-water',         category:'learner', severity:'error', level:'basic', pattern:/\bmany\s+(water|money|time|information|advice|news|furniture|luggage|baggage|knowledge|research|equipment|homework|traffic|music|rain|snow|sugar|salt|rice|bread|coffee|tea|milk|work)\b/gi, replace:(m)=>`much ${m[1]}`, short:'much (uncountable)', message:'"many" → "much" (uncountable)', explain:'Use "much" with uncountable nouns: much water, much time. "Many" is for countable nouns.' },
    { id:'tg-too-much-countable', category:'learner', severity:'error', level:'basic', pattern:/\btoo\s+much\s+(people|students|countries|cars|cities|things|ideas|books|jobs|houses|kids|children|men|women|friends|problems|questions|examples)\b/gi, replace:(m)=>`too many ${m[1]}`, short:'too many', message:'"too much ___" → "too many ___"', explain:'Use "too many" with countable plural nouns.' },
    { id:'tg-too-many-uncount',   category:'learner', severity:'error', level:'basic', pattern:/\btoo\s+many\s+(water|money|time|information|advice|news|furniture|knowledge|research|homework|traffic|music|rain|snow|sugar|work)\b/gi, replace:(m)=>`too much ${m[1]}`, short:'too much', message:'"too many ___" → "too much ___"', explain:'Use "too much" with uncountable nouns.' },
    { id:'tg-little-people',      category:'learner', severity:'error', level:'basic', pattern:/\b(a\s+)?little\s+(people|students|cars|cities|things|ideas|books|jobs|houses|kids|children|men|women|friends|problems|examples)\b/gi, replace:(m)=>`${m[1]||''}few ${m[2]}`, short:'few (countable)', message:'"little ___" → "few ___" (countable)', explain:'Use "few/a few" with countable nouns. "Little/a little" is for uncountable nouns.' },
    { id:'tg-few-water',          category:'learner', severity:'error', level:'basic', pattern:/\b(a\s+)?few\s+(water|money|time|information|advice|news|furniture|knowledge|research|homework|traffic|music|rain|snow|sugar|salt|rice|bread|coffee|tea|milk|work)\b/gi, replace:(m)=>`${m[1]||''}little ${m[2]}`, short:'little (uncountable)', message:'"few ___" → "little ___" (uncountable)', explain:'Use "little/a little" with uncountable nouns.' },
    { id:'tg-so-much-countable',  category:'learner', severity:'error', level:'basic', pattern:/\bso\s+much\s+(people|students|cars|things|ideas|books|jobs|houses|kids|children|men|women|friends|problems|questions|examples)\b/gi, replace:(m)=>`so many ${m[1]}`, short:'so many', message:'"so much ___" → "so many ___"', explain:'Use "so many" with countable plural nouns.' },

    // ---------- Word confusion (safe surface forms) ----------
    { id:'tg-give-advise',        category:'spelling', severity:'error', level:'basic', pattern:/\bgive\s+(\w+\s+)?advise\b/gi,                  replace:(m)=>`give ${m[1]||''}advice`, short:'advice (noun)', message:'"give advise" → "give advice"', explain:'"Advice" is the noun (what you give). "Advise" is the verb (what you do).' },
    { id:'tg-an-advise',          category:'spelling', severity:'error', level:'basic', pattern:/\b(some|any|good|bad|the|piece\s+of)\s+advise\b/gi, replace:(m)=>`${m[1]} advice`, short:'advice (noun)', message:'"___ advise" → "___ advice"', explain:'Use "advice" as the noun. "Advise" is the verb.' },
    { id:'tg-please-advice',      category:'spelling', severity:'error', level:'basic', pattern:/\bplease\s+advice\b/gi,                          replace:'please advise',          short:'advise (verb)', message:'"please advice" → "please advise"', explain:'"Advise" is the verb. "Advice" is a noun.' },

    { id:'tg-everyday-noun',      category:'spelling', severity:'error', level:'basic', pattern:/\bevery\s*day\s+(life|use|routine|task|tasks|item|items|object|objects|activity|activities|word|words|english|conversation|practice|wear|clothes|things)\b/gi, replace:(m)=>`everyday ${m[1]}`, short:'everyday (adj.)', message:'Use "everyday" before a noun', explain:'"Everyday" (one word) is an adjective meaning "ordinary/daily". "Every day" (two words) means "each day".' },
    { id:'tg-every-day-adv',      category:'spelling', severity:'error', level:'basic', pattern:/\b(I|we|you|he|she|they|it)\s+(\w+\s+)?everyday\b/gi, replace:(m)=>`${m[1]} ${m[2]||''}every day`, short:'every day (adv.)', message:'"___ everyday" → "___ every day"', explain:'When it means "each day" (an adverb of time), write it as two words: every day.' },

    { id:'tg-sometime-frequency', category:'spelling', severity:'error', level:'basic', pattern:/\bsometime\s+(I|we|you|he|she|they|it)\s+(am|is|are|was|were|do|does|did|have|has|had|will|would|can|could|should|may|might|must|go|come|see|feel|like|know|think|say|tell|work|play|run|walk|talk|listen|eat|drink|sleep|read|write)\b/gi, replace:(m)=>`sometimes ${m[1]} ${m[2]}`, short:'sometimes', message:'"sometime" → "sometimes"', explain:'"Sometimes" (with -s) means "occasionally". "Sometime" (no -s) means "at an unspecified time" (e.g., "Let\'s meet sometime next week").' },

    { id:'tg-into-vs-in-to',      category:'grammar', severity:'suggestion', level:'advanced', pattern:/\b(walk|walked|walks|walking|run|ran|runs|running|jump|jumped|jumps|jumping|drive|drove|drives|driving|fall|fell|falls|falling|put|puts|putting|throw|threw|throws|throwing|pour|poured|pours|pouring|move|moved|moves|moving)\s+in\s+to\s+(the|a|an|my|your|his|her|our|their)\s+(\w+)/gi, replace:(m)=>`${m[1]} into ${m[2]} ${m[3]}`, short:'into (motion)', message:'Motion: "in to" → "into"', explain:'When something moves to the inside of a place, use "into" (one word). Use "in to" only when "in" and "to" belong to different parts (e.g. "give in to the demand").' },

    // ---------- Redundancy (extra) ----------
    { id:'tg-advance-planning',   category:'style', severity:'suggestion', level:'advanced', pattern:/\badvance(d?)\s+planning\b/gi,                replace:'planning',               short:'Redundant', message:'"advance planning" is redundant', explain:'All planning happens in advance. "Planning" is enough.' },
    { id:'tg-unexpected-surprise',category:'style', severity:'suggestion', level:'advanced', pattern:/\bunexpected\s+surprise(s)?\b/gi,              replace:(m)=>`surprise${m[1]||''}`, short:'Redundant', message:'"unexpected surprise" is redundant', explain:'A surprise is by definition unexpected.' },
    { id:'tg-added-bonus',        category:'style', severity:'suggestion', level:'advanced', pattern:/\badded\s+bonus(es)?\b/gi,                     replace:(m)=>`bonus${m[1]==='es'?'es':''}`, short:'Redundant', message:'"added bonus" is redundant', explain:'A bonus is by definition something added.' },
    { id:'tg-armed-gunman',       category:'style', severity:'suggestion', level:'advanced', pattern:/\barmed\s+gunman\b/gi,                          replace:'gunman',                  short:'Redundant', message:'"armed gunman" is redundant', explain:'A gunman is armed by definition.' },
    { id:'tg-personal-opinion',   category:'style', severity:'suggestion', level:'advanced', pattern:/\b(my|your|his|her|our|their)\s+personal\s+opinion\b/gi, replace:(m)=>`${m[1]} opinion`, short:'Redundant', message:'"personal opinion" is redundant', explain:'An opinion is always personal.' },
    // ---------- Comma before "and" joining only two short items ----------
    // "simpler, and easier" / "fast, and cheap" — comma not needed when joining two adjectives.
    { id:'tg-comma-two-comparatives', category:'grammar', severity:'suggestion', level:'basic',
      pattern:/\b(\w{3,}er|better|worse|more|less)\s*,\s+(and|or)\s+(\w{3,}er|better|worse|more|less)\b/gi,
      replace:(m)=>`${m[1]} ${m[2]} ${m[3]}`,
      short:'Drop the comma', message:'No comma between two adjectives joined by "and"',
      explain:'When "and" / "or" joins only two adjectives or short items, no comma is needed. Use a comma before "and" only with three or more items (Oxford comma) or to join two complete clauses.' },
    { id:'tg-comma-two-short-adjs', category:'grammar', severity:'suggestion', level:'advanced',
      pattern:/\b(small|big|large|tiny|huge|long|short|tall|high|low|wide|narrow|deep|fast|slow|quick|easy|hard|simple|cheap|expensive|good|bad|nice|new|old|young|strong|weak|heavy|light|hot|cold|warm|cool|wet|dry|clean|dirty|empty|full|safe|happy|sad|angry|tired|busy|ready|sure|clear|funny|smart|kind|rude|polite|fair|honest|brave|shy|rich|poor|bright|dark|loud|quiet|sharp|smooth|rough|soft|firm|fresh|stale|sweet|sour|salty|spicy|tasty|healthy|sick)\s*,\s+(and|or)\s+(small|big|large|tiny|huge|long|short|tall|high|low|wide|narrow|deep|fast|slow|quick|easy|hard|simple|cheap|expensive|good|bad|nice|new|old|young|strong|weak|heavy|light|hot|cold|warm|cool|wet|dry|clean|dirty|empty|full|safe|happy|sad|angry|tired|busy|ready|sure|clear|funny|smart|kind|rude|polite|fair|honest|brave|shy|rich|poor|bright|dark|loud|quiet|sharp|smooth|rough|soft|firm|fresh|stale|sweet|sour|salty|spicy|tasty|healthy|sick)\b/gi,
      replace:(m)=>`${m[1]} ${m[2]} ${m[3]}`,
      short:'Drop the comma', message:'No comma between two short adjectives joined by "and"',
      explain:'When "and" / "or" joins only two adjectives, no comma is needed. Use the Oxford comma only for lists of three or more.' },

    // ---------- Singular subject + plural/base verb (common nouns) ----------
    // Treats these mass/abstract nouns as singular (modern usage): data, information, news,
    // software, hardware, research, equipment, music, traffic, knowledge, advice, content,
    // money, weather, furniture, luggage, work, homework, feedback, progress, evidence.
    { id:'tg-singular-mass-noun-verb', category:'grammar', severity:'error', level:'basic',
      pattern:/\b(?:(?:your|my|his|her|our|their|the|this|that|some|any|all|most|much|no|every)\s+)?(data|information|news|software|hardware|research|equipment|music|traffic|knowledge|advice|content|money|weather|furniture|luggage|baggage|work|homework|feedback|progress|evidence|machinery|jewelry|jewellery|stuff|mail|email|spam|gossip|wildlife|scenery)\s+(stay|come|go|run|work|need|have|do|make|take|give|say|tell|show|seem|appear|become|remain|live|move|change|increase|decrease|grow|happen|exist|matter|help|cause|affect|include|require|provide|allow|prevent|protect|stop|start|begin|end|continue|leave|arrive|belong|depend|differ|relate|refer|apply|reach|cover|fill|fit|fall|rise|sit|stand|lie|hold|keep|let|put|get|find|lose|win|love|like|hate|want|wish|hope|prefer|believe|know|think|feel|hear|see|watch|look|listen|read|write|speak|talk|ask|answer|offer|accept|reject|send|receive|buy|sell|pay|cost|spend|save|earn|use|share|create|build|break|fix|test|check|reveal|prove|suggest|indicate|imply|mean|consist|contain|involve|combine|connect|attach)\b/gi,
      replace:(m)=>{
        const subj = m[1].toLowerCase();
        const verb = m[2].toLowerCase();
        const sForm = verb === 'have' ? 'has'
                     : verb === 'do' ? 'does'
                     : verb === 'go' ? 'goes'
                     : verb === 'say' ? 'says'
                     : verb.endsWith('y') && !/[aeiou]y$/.test(verb) ? verb.slice(0, -1) + 'ies'
                     : verb.endsWith('s') || verb.endsWith('x') || verb.endsWith('z') || verb.endsWith('ch') || verb.endsWith('sh') ? verb + 'es'
                     : verb + 's';
        return m[0].slice(0, m[0].length - verb.length) + sForm;
      },
      short:'Singular verb', message:'Singular subject needs "-s" verb',
      explain:'Mass nouns like "data", "information", "news", "software", "money", "advice" are treated as singular in modern English. Use the verb form ending in -s/-es: "Your data stays", "The news is", "Information helps".' },

    // ---------- "there is/was" + plural ----------
    { id:'tg-there-is-many',      category:'grammar', severity:'error', level:'basic',
      pattern:/\bthere\s+is\s+(many|several|few|some|any|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|hundreds|thousands|millions|lots|plenty|a\s+lot|a\s+few|lots\s+of|plenty\s+of|a\s+lot\s+of|a\s+number\s+of|loads\s+of|tons\s+of)\s+(\w+)\b/gi,
      replace:(m)=>`there are ${m[1]} ${m[2]}`,
      short:'there are', message:'"there is" → "there are"',
      explain:'With plural quantifiers like "many", "several", "two", "lots of", use "there are" (or "there were"), not "there is".' },
    { id:'tg-there-was-many',     category:'grammar', severity:'error', level:'basic',
      pattern:/\bthere\s+was\s+(many|several|few|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|hundreds|thousands|millions|lots|plenty|a\s+few|lots\s+of|plenty\s+of|a\s+lot\s+of|a\s+number\s+of|loads\s+of|tons\s+of)\s+(\w+)\b/gi,
      replace:(m)=>`there were ${m[1]} ${m[2]}`,
      short:'there were', message:'"there was" → "there were"',
      explain:'With plural quantifiers, use "there were" in the past, not "there was".' },
    { id:'tg-theres-many',        category:'grammar', severity:'error', level:'basic',
      pattern:/\bthere'?s\s+(many|several|few|two|three|four|five|six|seven|eight|nine|ten|hundreds|thousands|millions|lots|plenty|a\s+few|lots\s+of|plenty\s+of|a\s+lot\s+of|a\s+number\s+of)\s+(\w+)\b/gi,
      replace:(m)=>`there are ${m[1]} ${m[2]}`,
      short:'there are', message:'"there\'s" → "there are" (plural)',
      explain:'"There\'s" = "there is", which is singular. With plural quantifiers, use "there are".' },

    // ========= PARALLELISM =========
    { id:'par-ger-inf-ger',
      category:'grammar', severity:'suggestion', level:'basic',
      // "reading, to swim, and biking" → "reading, swimming, and biking"
      pattern:/\b(\w+ing),\s+to\s+(\w+),\s+and\s+(\w+ing)\b/gi,
      replace:(m)=>{
        const v = m[2].toLowerCase();
        const ing = /e$/.test(v) ? v.replace(/e$/, 'ing') : (/[^aeiou][aeiou][^aeiouwxy]$/.test(v) ? v + v.slice(-1) + 'ing' : v + 'ing');
        return `${m[1]}, ${ing}, and ${m[3]}`;
      },
      short:'Parallel structure', message:'Mix of -ing and infinitive in a list',
      explain:'Items in a list should share the same form. Use all -ing forms or all infinitives ("to swim"), not a mix.' },
    { id:'par-inf-ger-inf',
      category:'grammar', severity:'suggestion', level:'basic',
      // "to read, swimming, and to bike" → "to read, to swim, and to bike"
      pattern:/\bto\s+(\w+),\s+(\w+ing),\s+and\s+to\s+(\w+)\b/gi,
      replace:(m)=>{
        const base = m[2].replace(/ying$/, 'y').replace(/([^aeiou])\1ing$/, '$1').replace(/ing$/, '');
        return `to ${m[1]}, to ${base}, and to ${m[3]}`;
      },
      short:'Parallel structure', message:'Mix of infinitive and -ing in a list',
      explain:'Keep parallel form. Use "to X, to Y, and to Z" or "X-ing, Y-ing, and Z-ing".' },
    { id:'par-likes-mix',
      category:'grammar', severity:'suggestion', level:'basic',
      // "likes/loves/enjoys/hates X-ing, to Y, and Z-ing"
      pattern:/\b(like|likes|loved|loves|love|enjoy|enjoys|enjoyed|hate|hates|hated|prefer|prefers|preferred)\s+(\w+ing),\s+to\s+(\w+),\s+and\s+(\w+ing)\b/gi,
      replace:(m)=>{
        const v = m[3].toLowerCase();
        const ing = /e$/.test(v) ? v.replace(/e$/, 'ing') : v + 'ing';
        return `${m[1]} ${m[2]}, ${ing}, and ${m[4]}`;
      },
      short:'Parallel structure', message:'Items in a list should match',
      explain:'After verbs like "like/love/enjoy", keep all items in -ing form: "She likes reading, swimming, and biking."' },
    { id:'par-ger-ger-inf',
      category:'grammar', severity:'suggestion', level:'basic',
      // "swimming, running and to read" → "swimming, running and reading"
      pattern:/\b(\w+ing),\s+(\w+ing),?\s+and\s+to\s+(\w+)\b/gi,
      replace:(m)=>{
        const v = m[3].toLowerCase();
        const ing = /e$/.test(v) && !/ee$/.test(v) ? v.replace(/e$/, 'ing') : (/^[^aeiou]*[aeiou][^aeiouwxy]$/.test(v) ? v + v.slice(-1) + 'ing' : v + 'ing');
        return m[0].replace(/,?\s+and\s+to\s+\w+$/i, `, and ${ing}`);
      },
      short:'Parallel structure', message:'Mix of -ing and infinitive in a list',
      explain:'Items in a list should share the same form: "swimming, running, and reading" — not "and to read".' },

    // ========= PRONOUN AGREEMENT (FORMAL STYLE) =========
    { id:'pron-everyone-their',
      category:'style', severity:'suggestion', level:'advanced',
      pattern:/\b(everyone|everybody|someone|somebody|anyone|anybody|nobody|no\s+one|each\s+person|each\s+student|every\s+student|every\s+person|each\s+employee|every\s+employee|each\s+child|every\s+child)\s+(should|must|will|can|may|has\s+to|needs\s+to)\s+([a-z]+)\s+their\b/gi,
      replace:(m)=>`${m[1]} ${m[2]} ${m[3]} his or her`,
      short:'Pronoun agreement', message:'Singular subject + "their" (formal)',
      explain:'In formal writing, indefinite pronouns like "everyone" are singular. Traditional style uses "his or her". Modern usage accepts singular "their" — keep "their" if your audience allows it.' },
    { id:'pron-each-they',
      category:'style', severity:'suggestion', level:'advanced',
      pattern:/\b(each|every)\s+(\w+)\s+(should|must|will|can|may)\s+([a-z]+)\s+they\b/gi,
      replace:(m)=>`${m[1]} ${m[2]} ${m[3]} ${m[4]} he or she`,
      short:'Pronoun agreement', message:'"each/every ___" is singular',
      explain:'In formal writing, "each" and "every" take singular pronouns: he, she, his, her — not "they/their".' },

    // ========= DANGLING / MISPLACED MODIFIERS =========
    { id:'mod-dangling-participle',
      category:'grammar', severity:'suggestion', level:'advanced',
      // "Walking home, the rain started" — participial phrase + non-person subject
      pattern:/(^|[.!?]\s+|\n)((?:Walking|Running|Driving|Sitting|Standing|Looking|Watching|Reading|Writing|Hoping|Feeling|Thinking|Trying|Working|Talking|Eating|Drinking|Listening|Studying|Hearing|Seeing|Holding|Smiling|Laughing|Waiting|Arriving|Leaving)\s+[^,.!?\n]{1,40}),\s+(the|a|an|my|your|his|her|our|their|this|that|these|those)\s+(\w+)\s+(was|were|is|are|started|began|stopped|ended|happened|appeared|seemed|fell|came|went|got)/g,
      replace:(m)=>`${m[1]}${m[2]}, I noticed ${m[3]} ${m[4]} ${m[5]}`,
      short:'Dangling modifier', message:'The opening phrase has no clear subject',
      explain:'A phrase like "Walking home" needs a person who was walking. "Walking home, the rain started" wrongly implies the rain was walking. Rewrite: "Walking home, I noticed the rain started."' },
    { id:'mod-only-misplaced',
      category:'style', severity:'suggestion', level:'advanced',
      // "I only have two dollars" → consider "I have only two dollars"
      pattern:/\bI\s+only\s+(have|need|want|got|brought|saw|see|ate|read)\s+(\w+)\b/gi,
      replace:(m)=>`I ${m[1]} only ${m[2]}`,
      short:'Place "only" carefully', message:'"only" may be misplaced',
      explain:'"Only" should sit just before the word it limits. "I only have two dollars" can be misread; "I have only two dollars" is precise.' },

    // ========= DOUBLE NEGATIVES =========
    { id:'dneg-dont-no',
      category:'grammar', severity:'error', level:'basic',
      pattern:/\b(don'?t|doesn'?t|didn'?t|won'?t|can'?t|cannot|couldn'?t|wouldn'?t|shouldn'?t|haven'?t|hasn'?t|hadn'?t|isn'?t|aren'?t|wasn'?t|weren'?t)\s+(\w+\s+)?(no)\s+(\w+)/gi,
      replace:(m)=>`${m[1]} ${m[2]||''}any ${m[4]}`,
      short:'Double negative', message:'Don\'t use two negatives',
      explain:'Don\'t pair a negative verb with "no". Use "any" instead: "I don\'t need any help" (not "I don\'t need no help").' },
    { id:'dneg-not-nothing',
      category:'grammar', severity:'error', level:'basic',
      pattern:/\b(don'?t|doesn'?t|didn'?t|can'?t|won'?t|haven'?t|hasn'?t|hadn'?t|isn'?t|aren'?t|wasn'?t|weren'?t)\s+(\w+\s+)?(nothing|nobody|nowhere|none|never)\b/gi,
      replace:(m)=>{
        const map={nothing:'anything', nobody:'anybody', nowhere:'anywhere', none:'any', never:'ever'};
        return `${m[1]} ${m[2]||''}${map[m[3].toLowerCase()]}`;
      },
      short:'Double negative', message:'Two negatives in one clause',
      explain:'Pair negative verbs with "any-" words: anything, anybody, anywhere, ever. "I didn\'t see anything," not "I didn\'t see nothing."' },
    { id:'dneg-aint-no',
      category:'grammar', severity:'error', level:'basic',
      pattern:/\bain'?t\s+(no|nothing|nobody|never)\b/gi,
      replace:(m)=>{
        const map={no:'any', nothing:'anything', nobody:'anybody', never:'ever'};
        return `isn't ${map[m[1].toLowerCase()]}`;
      },
      short:'Non-standard', message:'"ain\'t no" is non-standard',
      explain:'"Ain\'t" + a negative is double-negative slang. Standard English: "There isn\'t any...", "I haven\'t ever..."' },

    // ========= PASSIVE VOICE =========
    { id:'voice-passive-by',
      category:'style', severity:'suggestion', level:'advanced',
      // "was/were/been/being + past participle + by"
      pattern:/\b(was|were|is|are|been|being|am)\s+(\w+ed|written|driven|taken|given|seen|done|made|broken|spoken|chosen|frozen|stolen|thrown|known|grown|flown|forgotten|hidden|ridden|fallen|risen|eaten|drunk|sung|sunk|begun|swum|hit|cut|put|set|let|read|built|brought|bought|caught|fought|sought|taught|thought|sent|spent|kept|left|lost|met|paid|said|sold|told|held|heard|felt|found|got|gotten|made|stood|understood)\s+by\s+([a-zA-Z][\w'-]+)/gi,
      replace:(m)=>m[0],
      short:'Passive voice', message:'Consider active voice',
      explain:'Passive: "X was written by Y." Active: "Y wrote X." Active voice is usually clearer and more direct, but passive is fine when the doer is unknown or unimportant.' },

    // ========= SENTENCE VARIETY =========
    { id:'var-repeated-start',
      category:'style', severity:'suggestion', level:'advanced',
      // 3 sentences in a row starting with the same pronoun + space
      pattern:/(?:^|\n|[.!?]\s+)(I|We|They|He|She|It|You|The)\s+\w+[^.!?\n]*[.!?]\s+\1\s+\w+[^.!?\n]*[.!?]\s+\1\s+\w+/g,
      replace:(m)=>m[0],
      short:'Repetitive sentence starts', message:'Three sentences in a row begin with the same word',
      explain:'Vary your sentence beginnings. If three sentences in a row start with "I" or "The", reword one to keep the reader engaged.' },

    // ========= MISSING WORD DETECTOR (basic) =========
    { id:'miss-be-going',
      category:'grammar', severity:'error', level:'basic',
      // "I going home" → "I am going home"
      pattern:/(^|[.!?]\s+|\n|,\s+)(I)\s+(\w+ing)\b/g,
      replace:(m)=>`${m[1]}${m[2]} am ${m[3]}`,
      short:'Missing "am"', message:'Missing auxiliary verb',
      explain:'Continuous tenses need "be": am/is/are + verb-ing. "I am going home", not "I going home".' },
    { id:'miss-be-he-going',
      category:'grammar', severity:'error', level:'basic',
      pattern:/(^|[.!?]\s+|\n|,\s+)(he|she|it)\s+(\w+ing)\b/gi,
      replace:(m)=>`${m[1]}${m[2]} is ${m[3]}`,
      short:'Missing "is"', message:'Missing auxiliary verb',
      explain:'"He/she/it" + verb-ing needs "is": "She is going", not "She going".' },
    { id:'miss-be-they-going',
      category:'grammar', severity:'error', level:'basic',
      pattern:/(^|[.!?]\s+|\n|,\s+)(we|they|you)\s+(\w+ing)\b/gi,
      replace:(m)=>`${m[1]}${m[2]} are ${m[3]}`,
      short:'Missing "are"', message:'Missing auxiliary verb',
      explain:'"We/you/they" + verb-ing needs "are": "They are working", not "They working".' },
    { id:'miss-article-noun',
      category:'grammar', severity:'suggestion', level:'advanced',
      // very narrow: "I bought car" / "I have book"  (singular common nouns most often needing an article)
      pattern:/\b(bought|have|need|want|saw|got|found|read|wrote|made|built|brought)\s+(car|book|dog|cat|pen|computer|phone|house|table|chair|cup|bottle|window|door|key|bag|shirt|hat|umbrella|idea|problem|question|answer|reason|chance|opportunity)\b(?!\s+(?:of|for|to|with|that|which|who))/gi,
      replace:(m)=>`${m[1]} a ${m[2]}`,
      short:'Missing article', message:'Singular noun is missing an article',
      explain:'Most singular countable nouns need an article: "a/an/the". "I bought a car," not "I bought car."' },

    // ========= PUNCTUATION: SEMICOLON / COLON / OXFORD / DASH =========
    { id:'semi-misuse',
      category:'grammar', severity:'suggestion', level:'advanced',
      // "I went home; and I slept" — semicolon before a coordinating conjunction
      pattern:/;\s+(and|but|or|so|yet|nor|because)\b/gi,
      replace:(m)=>`, ${m[1]}`,
      short:'Semicolon + conjunction', message:'Use a comma, not a semicolon, before a conjunction',
      explain:'A semicolon joins two independent clauses without a conjunction. With "and/but/or/so", use a comma instead.' },
    { id:'semi-list-comma',
      category:'grammar', severity:'suggestion', level:'advanced',
      // "I bought apples; oranges; bananas" — semicolons in a simple list
      pattern:/\b(\w+);\s+(\w+);\s+(\w+)\b(?!\s*[,;:])/g,
      replace:(m)=>`${m[1]}, ${m[2]}, ${m[3]}`,
      short:'Use commas in lists', message:'Lists usually use commas, not semicolons',
      explain:'Semicolons in a list are reserved for items that already contain commas. For simple lists, use commas.' },
    { id:'colon-after-verb',
      category:'grammar', severity:'suggestion', level:'advanced',
      // "The colors are: red, blue" — colon after a linking verb
      pattern:/\b(are|is|were|was|include|includes|included|consist\s+of|consists\s+of|consisted\s+of):\s+/gi,
      replace:(m)=>`${m[1]} `,
      short:'Drop the colon', message:'No colon after a linking verb',
      explain:'Don\'t put a colon right after "is/are/include". Either drop the colon ("The colors are red, blue") or rewrite ("The colors are as follows: red, blue").' },
    { id:'oxford-comma',
      category:'style', severity:'suggestion', level:'advanced',
      // "apples, oranges and bananas" → suggest Oxford comma
      pattern:/(\w+),\s+(\w+)\s+and\s+(\w+)\b/g,
      replace:(m)=>`${m[1]}, ${m[2]}, and ${m[3]}`,
      short:'Oxford comma', message:'Add a comma before "and" in a list',
      explain:'The Oxford (serial) comma adds a comma before the final "and" in a list of three or more items. It can prevent ambiguity. Style varies — common in US writing, optional in UK.' },
    { id:'oxford-comma-or',
      category:'style', severity:'suggestion', level:'advanced',
      pattern:/(\w+),\s+(\w+)\s+or\s+(\w+)\b/g,
      replace:(m)=>`${m[1]}, ${m[2]}, or ${m[3]}`,
      short:'Oxford comma', message:'Add a comma before "or" in a list',
      explain:'Adds clarity in a list of three or more items joined by "or".' },
    { id:'hyphen-vs-dash-range',
      category:'style', severity:'suggestion', level:'advanced',
      // " 5 - 10 " (with spaces) in a number range → en dash or no spaces
      pattern:/(\d+)\s+-\s+(\d+)/g,
      replace:(m)=>`${m[1]}–${m[2]}`,
      short:'En dash for range', message:'Use an en dash (–) for number ranges',
      explain:'Number ranges use an en dash (–) without spaces: "5–10". A hyphen (-) is for compound words ("well-known").' },
    { id:'paren-empty',
      category:'style', severity:'suggestion', level:'advanced',
      pattern:/\(\s*\)/g,
      replace:'',
      short:'Empty parentheses', message:'Empty parentheses',
      explain:'Remove empty parentheses, or fill them with the intended content.' },

    // ========= CAPITALIZATION PACK =========
    { id:'cap-internet',
      category:'style', severity:'suggestion', level:'advanced',
      // optional: many style guides now lowercase "internet"
      pattern:/\bInternet\b/g,
      replace:'internet',
      short:'lowercase "internet"', message:'Modern style: lowercase "internet"',
      explain:'Most style guides (AP, NYT) now lowercase "internet". Older formal writing capitalizes it. Pick one and stay consistent.' },
    { id:'cap-title-president',
      category:'grammar', severity:'suggestion', level:'advanced',
      // "the President said" → "the president said" (lowercase when not a name)
      pattern:/\bthe\s+(President|Prime\s+Minister|Senator|Governor|Mayor|Director|Manager|CEO|Chairman|Chairwoman|Secretary)\b(?!\s+[A-Z])/g,
      replace:(m)=>`the ${m[1].toLowerCase()}`,
      short:'Lowercase title', message:'Job titles are lowercase when not before a name',
      explain:'Capitalize a title only before a name: "President Lincoln". When standing alone, it\'s lowercase: "the president".' },
    { id:'cap-allcaps-shouting',
      category:'style', severity:'suggestion', level:'advanced',
      // 4+ ALLCAPS words in a row (not common acronyms)
      pattern:/\b([A-Z]{2,}\s+){3,}[A-Z]{2,}\b/g,
      replace:(m)=>m[0].toLowerCase().replace(/(^|\.\s+)([a-z])/g, (s, p, c)=>p + c.toUpperCase()),
      short:'Avoid ALL CAPS', message:'ALL CAPS reads as shouting',
      explain:'Long stretches of capital letters are hard to read and can sound aggressive. Use sentence case for emphasis.' },

    // ========= TONE & FORMALITY =========
    { id:'tone-a-lot-of',
      category:'style', severity:'suggestion', level:'advanced',
      pattern:/\ba\s+lot\s+of\b/gi,
      replace:'many',
      short:'Formal: many', message:'"a lot of" → "many" / "much"',
      explain:'In formal writing, prefer "many" (countable) or "much" (uncountable) over "a lot of".' },
    { id:'tone-lots-of',
      category:'style', severity:'suggestion', level:'advanced',
      pattern:/\blots\s+of\b/gi,
      replace:'many',
      short:'Formal: many', message:'"lots of" → "many"',
      explain:'"Lots of" is informal. In academic or business writing, use "many" or "much".' },
    { id:'tone-kids',
      category:'style', severity:'suggestion', level:'advanced',
      pattern:/\bkids\b/gi,
      replace:'children',
      short:'Formal: children', message:'"kids" → "children"',
      explain:'In formal writing, prefer "children" over "kids".' },
    { id:'tone-stuff',
      category:'style', severity:'suggestion', level:'advanced',
      pattern:/\bstuff\b/gi,
      replace:'items',
      short:'Be specific', message:'"stuff" is vague',
      explain:'"Stuff" is informal and unclear. Replace with a specific noun: "items", "materials", "things", "equipment", etc.' },
    { id:'tone-things',
      category:'style', severity:'suggestion', level:'advanced',
      pattern:/\b(some|many|several|a\s+few|a\s+lot\s+of)\s+things\b/gi,
      replace:(m)=>`${m[1]} matters`,
      short:'Be specific', message:'"things" is vague',
      explain:'Replace "things" with a specific noun for clearer writing.' },
    { id:'tone-got',
      category:'style', severity:'suggestion', level:'advanced',
      // "got a letter / got a job" → "received"
      pattern:/\bgot\s+(a|an|the|my|your|his|her|our|their)\s+(letter|email|message|job|offer|gift|present|reply|response|invitation|prize|award|degree|certificate|loan|grant)\b/gi,
      replace:(m)=>`received ${m[1]} ${m[2]}`,
      short:'Formal: received', message:'"got" → "received"',
      explain:'In formal writing, "received" is preferred over "got".' },
    { id:'tone-contraction-academic',
      category:'style', severity:'suggestion', level:'advanced',
      // contractions are discouraged in academic writing
      pattern:/\b(don't|doesn't|didn't|isn't|aren't|wasn't|weren't|hasn't|haven't|hadn't|won't|wouldn't|couldn't|shouldn't|can't|cannot|it's|that's|what's|there's|here's|let's|I'm|I've|I'll|I'd|you're|you've|you'll|you'd|he's|he'll|she's|she'll|we're|we've|we'll|they're|they've|they'll)\b/g,
      replace:(m)=>{
        const map={"don't":'do not',"doesn't":'does not',"didn't":'did not',"isn't":'is not',"aren't":'are not',"wasn't":'was not',"weren't":'were not',"hasn't":'has not',"haven't":'have not',"hadn't":'had not',"won't":'will not',"wouldn't":'would not',"couldn't":'could not',"shouldn't":'should not',"can't":'cannot',"cannot":'cannot',"it's":'it is',"that's":'that is',"what's":'what is',"there's":'there is',"here's":'here is',"let's":'let us',"I'm":'I am',"I've":'I have',"I'll":'I will',"I'd":'I would',"you're":'you are',"you've":'you have',"you'll":'you will',"you'd":'you would',"he's":'he is',"he'll":'he will',"she's":'she is',"she'll":'she will',"we're":'we are',"we've":'we have',"we'll":'we will',"they're":'they are',"they've":'they have',"they'll":'they will'};
        return map[m[1]] || m[0];
      },
      short:'Avoid contraction', message:'Contractions are informal',
      explain:'In formal/academic writing, expand contractions: "do not" instead of "don\'t", "I am" instead of "I\'m".' },
    { id:'tone-weak-hedge',
      category:'style', severity:'suggestion', level:'advanced',
      pattern:/\b(I\s+think\s+that|I\s+believe\s+that|I\s+feel\s+that|in\s+my\s+opinion,?\s*|to\s+be\s+honest,?\s*|honestly,?\s*|basically,?\s*|kind\s+of\s+|sort\s+of\s+)/gi,
      replace:(m)=>'',
      short:'Weak hedging', message:'Weak hedge phrase',
      explain:'Phrases like "I think that" or "kind of" weaken your point. In strong writing, state the idea directly.' },
    { id:'tone-very-adj',
      category:'style', severity:'suggestion', level:'advanced',
      pattern:/\bvery\s+(important|good|bad|big|small|happy|sad|angry|tired|nice|smart|easy|hard|fast|slow|hot|cold|cheap|expensive|interesting|boring|beautiful|ugly|rich|poor)\b/gi,
      replace:(m)=>strongerWord(m[1]),
      short:'Stronger word', message:'"very ___" → a stronger single word',
      explain:'Replace "very + adjective" with one strong word: "very important" → "crucial", "very tired" → "exhausted".' },

    // ========= TRANSITION OVERUSE =========
    { id:'trans-also-overuse',
      category:'style', severity:'suggestion', level:'advanced',
      // "Also, ... Also, ... Also,"
      pattern:/(^|\n|[.!?]\s+)(Also|However|Moreover|Furthermore|Therefore|Additionally|Besides|In\s+addition|Then|Finally),\s+[^.!?\n]+[.!?]\s+\2,\s+[^.!?\n]+[.!?]\s+\2,/g,
      replace:(m)=>m[0],
      short:'Vary transitions', message:'The same transition word starts three sentences in a row',
      explain:'Vary your transition words. Alternatives: "In addition", "Furthermore", "Moreover", "On the other hand", or simply joining two sentences.' },
    { id:'trans-firstly',
      category:'style', severity:'suggestion', level:'advanced',
      pattern:/\b(Firstly|Secondly|Thirdly|Lastly)\b/g,
      replace:(m)=>({Firstly:'First', Secondly:'Second', Thirdly:'Third', Lastly:'Finally'}[m[1]]),
      short:'Cleaner transition', message:'Prefer "First", "Second", "Third"',
      explain:'Modern style prefers "First, Second, Third, Finally" over "Firstly, Secondly, Thirdly, Lastly".' },

    // ========= ACADEMIC WEAK OPENERS / CLICHÉS =========
    { id:'acad-since-beginning',
      category:'style', severity:'suggestion', level:'advanced',
      pattern:/\bsince\s+the\s+beginning\s+of\s+(time|history|mankind|humanity)\b/gi,
      replace:'For centuries,',
      short:'Cliché', message:'Tired opener',
      explain:'"Since the beginning of time…" is a worn cliché. Replace with a specific time frame: "For centuries", "Over the past 50 years".' },
    { id:'acad-in-this-essay',
      category:'style', severity:'suggestion', level:'advanced',
      pattern:/\bIn\s+this\s+(essay|paper|article|report),?\s+I\s+will\s+(discuss|talk\s+about|describe|explain|argue|present|examine|explore|analyze|analyse)\b/gi,
      replace:(m)=>`This ${m[1]} ${m[2]==='talk about'?'examines':m[2]==='discuss'?'examines':m[2]}s`,
      short:'Stronger opener', message:'Weak opening sentence',
      explain:'"In this essay I will discuss…" is weak. Make the subject the work itself: "This essay examines…".' },
    { id:'acad-it-is-said',
      category:'style', severity:'suggestion', level:'advanced',
      pattern:/\bit\s+is\s+said\s+that\s*/gi,
      replace:'',
      short:'Vague attribution', message:'"It is said that" — say who',
      explain:'Avoid vague attributions. Name the source: "Researchers report that…", "According to Smith (2020)…".' },

    // ========= VERB TENSE & FORM =========
    // Irregular past simple / past participle map (only verbs we actually use in rules below)
    // Note: helpers live in the IIFE scope so they're shared by all rules in this block.

    // 1) PAST CONTINUOUS — "was/were + base" → "was/were + base-ing"
    //    e.g. "I was study" → "I was studying", "we was drinking" handled separately
    { id:'tense-was-base-ing',
      category:'grammar', severity:'error', level:'basic',
      pattern:/\b(was|were)\s+(study|work|play|walk|talk|read|write|eat|drink|run|swim|sleep|sit|stand|watch|listen|cook|clean|drive|ride|fly|sing|dance|cry|laugh|think|wait|look|live|stay|learn|teach|help|build|paint|fix|drive)\b(?!\s*-?ing)/gi,
      replace:(m)=>{
        const v = m[2].toLowerCase();
        const ing = (v==='run'?'running': v==='swim'?'swimming': v==='sit'?'sitting': v==='write'?'writing': v==='ride'?'riding': v==='drive'?'driving': v==='live'?'living': v==='dance'?'dancing': v==='fly'?'flying': v==='cry'?'crying': v.endsWith('e')?v.slice(0,-1)+'ing': v+'ing');
        return `${m[1]} ${ing}`;
      },
      short:'Past continuous', message:'Use "-ing" form after "was/were"',
      explain:'Past continuous = "was/were" + verb + "-ing": "I was studying", "they were running".' },

    // 2) PRESENT CONTINUOUS — "am/is/are + base" → "am/is/are + ing"
    //    e.g. "I am go to school" → "I am going to school"
    { id:'tense-am-base-ing',
      category:'grammar', severity:'error', level:'basic',
      pattern:/\b(am|is|are)\s+(go|come|do|make|take|give|get|see|say|know|think|feel|want|need|like|love|hate|try|use|find|tell|ask|work|play|study|live|stay|sit|run|walk|talk|read|write|eat|drink|sleep|watch|listen|cook|clean|drive|fly|wait|help|build|teach|learn)\b(?!\s*-?ing)/gi,
      replace:(m)=>{
        const v = m[2].toLowerCase();
        const irreg = { go:'going', come:'coming', do:'doing', make:'making', take:'taking', give:'giving', get:'getting', see:'seeing', say:'saying', know:'knowing', think:'thinking', feel:'feeling', want:'wanting', need:'needing', like:'liking', love:'loving', hate:'hating', try:'trying', use:'using', find:'finding', tell:'telling', ask:'asking', live:'living', sit:'sitting', run:'running', write:'writing', drive:'driving', fly:'flying' };
        const ing = irreg[v] || (v.endsWith('e')?v.slice(0,-1)+'ing':v+'ing');
        return `${m[1]} ${ing}`;
      },
      short:'Present continuous', message:'Use "-ing" form after "am/is/are"',
      explain:'Present continuous = "am/is/are" + verb + "-ing": "I am going", "she is studying".' },

    // 3) "will going to" → "will" (drop redundant "going to")
    //    e.g. "I will going to visit" → "I will visit"
    { id:'tense-will-going-to',
      category:'grammar', severity:'error', level:'basic',
      pattern:/\bwill\s+going\s+to\s+([a-z]+)\b/gi,
      replace:(m)=>`will ${m[1]}`,
      short:'Drop "going to"', message:'"will going to" is not valid',
      explain:'Use either "will + verb" OR "be going to + verb", not both: "I will visit" or "I am going to visit".' },

    // 4) "will + verb-s" → "will + base"  (modal + base form)
    //    e.g. "I will helps" → "I will help", "I will checking" handled separately
    { id:'tense-will-plus-s',
      category:'grammar', severity:'error', level:'basic',
      pattern:/\b(will|would|shall|should|can|could|may|might|must)\s+(helps|works|plays|walks|talks|reads|writes|eats|drinks|runs|sleeps|sits|stands|watches|listens|cooks|cleans|drives|rides|flies|sings|dances|cries|laughs|thinks|waits|looks|lives|stays|learns|teaches|builds|paints|fixes|goes|comes|does|makes|takes|gives|gets|sees|says|knows|feels|wants|needs|likes|loves|hates|tries|uses|finds|tells|asks|studies)\b/gi,
      replace:(m)=>{
        const v = m[2].toLowerCase();
        const base = { goes:'go', does:'do', has:'have', tries:'try', studies:'study', cries:'cry', flies:'fly', watches:'watch', fixes:'fix' }[v]
          || (v.endsWith('ies')? v.slice(0,-3)+'y' : v.endsWith('es') && v.length>3 && !/[aeiou]es$/.test(v) ? v.slice(0,-2) : v.endsWith('s')? v.slice(0,-1) : v);
        return `${m[1]} ${base}`;
      },
      short:'Modal + base verb', message:'After a modal, use the base form',
      explain:'After modals (will, would, can, could, may, might, must, should), use the base form: "I will help", not "I will helps".' },

    // 5) "will + verb-ing" → "will + base"
    //    e.g. "I will checking" → "I will check"
    { id:'tense-will-plus-ing',
      category:'grammar', severity:'error', level:'basic',
      pattern:/\b(will|would|shall|should|can|could|may|might|must)\s+([a-z]+ing)\b/gi,
      replace:(m)=>{
        const ing = m[2].toLowerCase();
        // strip -ing, restore base (handle doubled consonants, dropped e)
        let base = ing.slice(0,-3);
        const doubled = { runn:'run', swimm:'swim', sitt:'sit', gett:'get', putt:'put', cutt:'cut', stopp:'stop', plann:'plan', begg:'beg', shopp:'shop' }[base];
        if (doubled) base = doubled;
        else if (/[^aeiou][^aeiouwy]$/.test(base) && base.length>=3 && base[base.length-1]===base[base.length-2]) base = base.slice(0,-1);
        else if (!['be','see','agree','free'].includes(base+'e') && /[bcdfghjklmnpqrstvwxz]$/.test(base) && !'aeiou'.includes(base.slice(-2,-1))) {
          // try adding -e back if base looks incomplete (e.g. "writ" -> "write", "tak" -> "take")
          if (['writ','tak','mak','giv','liv','com','driv','rid','danc','us','hat','lov','lik','hop','smil','wak','bak','clos','fac','plac','prov','rais','sav','ston','typ','wast','sit','arriv'].includes(base)) base = base+'e';
        }
        return `${m[1]} ${base}`;
      },
      short:'Modal + base verb', message:'After a modal, use the base form (not -ing)',
      explain:'After modals (will, would, can, should, etc.), use the base form: "I will check", not "I will checking".' },

    // 6) "should + base-ing" → "should + base"
    //    e.g. "I should staying" → "I should stay"  (covered by rule 5 above, but keep as documentation)

    // 7) "if + subject + will" → drop "will" (first conditional)
    //    e.g. "if I will have time" → "if I have time"
    { id:'tense-if-will',
      category:'grammar', severity:'error', level:'basic',
      pattern:/\bif\s+(i|you|he|she|it|we|they|[A-Z][a-z]+)\s+will\s+([a-z]+)\b/gi,
      replace:(m)=>`if ${m[1]} ${m[2]}`,
      short:'First conditional', message:'No "will" in the "if" clause',
      explain:'In a first conditional, the "if" clause uses present tense, not "will": "If I have time, I will help" (not "If I will have time").' },

    // 8) "use to" → "used to"  (only when preceded by subject pronoun / noun and not "be used to")
    //    e.g. "I use to play" → "I used to play"
    { id:'tense-use-to',
      category:'grammar', severity:'error', level:'basic',
      pattern:/\b(i|you|he|she|it|we|they)\s+use\s+to\s+([a-z]+)\b/gi,
      replace:(m)=>`${m[1]} used to ${m[2]}`,
      short:'"used to"', message:'Past habit = "used to" (with -d)',
      explain:'For past habits use "used to + base verb": "I used to play football", not "I use to play".' },

    // 9) "has/have + base" → "has/have + past participle"
    //    e.g. "she has visit us" → "she has visited us"
    { id:'tense-have-pp',
      category:'grammar', severity:'error', level:'basic',
      pattern:/\b(has|have|had)\s+(visit|work|play|walk|talk|study|finish|start|stop|help|cook|clean|watch|listen|learn|teach|use|try|stay|live|arrive|happen|change|open|close|paint|fix|wait|look|ask|answer|call|move|pick|push|pull|jump|join|kick|land|laugh|smile|miss|need|order|own|pass|plan|reach|return|share|show|turn|wash|return|knock|count|cover)\b/gi,
      replace:(m)=>{
        const v = m[2].toLowerCase();
        const pp = v.endsWith('e') ? v+'d'
          : /[^aeiou]y$/.test(v) ? v.slice(0,-1)+'ied'
          : (['stop','plan'].includes(v)) ? v+v.slice(-1)+'ed'
          : v+'ed';
        return `${m[1]} ${pp}`;
      },
      short:'Past participle', message:'After "has/have/had" use the past participle',
      explain:'Present/past perfect = "has/have/had" + past participle (-ed for regular verbs): "she has visited us", "I had finished".' },

    // 10) Irregular: "had buyed" → "had bought", "would have know" → "would have known", etc.
    { id:'tense-irreg-pp',
      category:'grammar', severity:'error', level:'basic',
      pattern:/\b(has|have|had|having|been)\s+(buyed|knowed|goed|comed|seed|eated|drinked|runned|swimmed|writed|readed|telled|catched|teached|bringed|thinked|fighted|builded|maked|taked|gived|getted|finded|losed|leaved|feeled|meeted|sleeped|breaked|choosed|speaked|stealed|weared|winned|growed|throwed|drawed|flied|rided|sitted|hided|standed)\b/gi,
      replace:(m)=>{
        const map = { buyed:'bought', knowed:'known', goed:'gone', comed:'come', seed:'seen', eated:'eaten', drinked:'drunk', runned:'run', swimmed:'swum', writed:'written', readed:'read', telled:'told', catched:'caught', teached:'taught', bringed:'brought', thinked:'thought', fighted:'fought', builded:'built', maked:'made', taked:'taken', gived:'given', getted:'got', finded:'found', losed:'lost', leaved:'left', feeled:'felt', meeted:'met', sleeped:'slept', breaked:'broken', choosed:'chosen', speaked:'spoken', stealed:'stolen', weared:'worn', winned:'won', growed:'grown', throwed:'thrown', drawed:'drawn', flied:'flown', rided:'ridden', sitted:'sat', hided:'hidden', standed:'stood' };
        return `${m[1]} ${map[m[2].toLowerCase()]}`;
      },
      short:'Irregular past participle', message:'Wrong past participle form',
      explain:'Many common verbs have irregular past participles: "bought" (not "buyed"), "known" (not "knowed"), "gone" (not "goed"), "told" (not "telled").' },

    // 11) "would + base" past-counterfactual without "have"
    //     e.g. "I would brought my jacket" → "I would have brought"
    { id:'tense-would-pp-have',
      category:'grammar', severity:'error', level:'basic',
      pattern:/\b(would|could|should|might)\s+(brought|been|gone|seen|eaten|drunk|written|read|told|caught|taught|bought|thought|fought|built|made|taken|given|got|gotten|found|lost|left|felt|met|slept|broken|chosen|spoken|stolen|worn|won|grown|thrown|drawn|flown|ridden|sat|hidden|stood|known|come|run|swum|done|had|said|put|let|cut|hit|set|cost)\b/gi,
      replace:(m)=>`${m[1]} have ${m[2]}`,
      short:'Add "have"', message:'Past unreal needs "would/could/should + have + past participle"',
      explain:'For past hypotheticals use "would/could/should + have + past participle": "I would have brought my jacket".' },

    // 12) "could not + past tense" → "could not + base"
    //     e.g. "could not went" → "could not go"
    { id:'tense-could-not-past',
      category:'grammar', severity:'error', level:'basic',
      pattern:/\b(can|could|would|should|will|may|might|must)\s+(not|n't)\s+(went|came|did|made|took|gave|got|saw|said|knew|thought|felt|wanted|needed|liked|loved|hated|tried|used|found|told|asked|worked|played|studied|lived|stayed|sat|ran|walked|talked|read|wrote|ate|drank|slept|watched|listened|cooked|cleaned|drove|flew|waited|helped|built|taught|learned|brought|bought|caught|fought|left|met|won|grew|threw|drew|flew|rode|stood|hid|broke|chose|spoke|stole|wore|knew|swam|hit|set|cost|put|let|cut)\b/gi,
      replace:(m)=>{
        const v = m[3].toLowerCase();
        const base = { went:'go', came:'come', did:'do', made:'make', took:'take', gave:'give', got:'get', saw:'see', said:'say', knew:'know', thought:'think', felt:'feel', wanted:'want', needed:'need', liked:'like', loved:'love', hated:'hate', tried:'try', used:'use', found:'find', told:'tell', asked:'ask', worked:'work', played:'play', studied:'study', lived:'live', stayed:'stay', sat:'sit', ran:'run', walked:'walk', talked:'talk', read:'read', wrote:'write', ate:'eat', drank:'drink', slept:'sleep', watched:'watch', listened:'listen', cooked:'cook', cleaned:'clean', drove:'drive', flew:'fly', waited:'wait', helped:'help', built:'build', taught:'teach', learned:'learn', brought:'bring', bought:'buy', caught:'catch', fought:'fight', left:'leave', met:'meet', won:'win', grew:'grow', threw:'throw', drew:'draw', rode:'ride', stood:'stand', hid:'hide', broke:'break', chose:'choose', spoke:'speak', stole:'steal', wore:'wear', swam:'swim', hit:'hit', set:'set', cost:'cost', put:'put', let:'let', cut:'cut' }[v] || v;
        return `${m[1]} ${m[2]} ${base}`;
      },
      short:'Modal + base verb', message:'After "could not / will not / etc.", use the base form',
      explain:'After modals (including negatives), use the base verb: "could not go" (not "could not went"), "will not help" (not "will not helped").' },

    // 13) "is/are + base + since" → "has/have + past participle + since"
    //     e.g. "is live in canada since 2019" → "has lived in canada since 2019"
    { id:'tense-since-perfect',
      category:'grammar', severity:'error', level:'basic',
      pattern:/\b(is|are|am)\s+(live|work|study|stay|teach|learn|wait|play|read|write|know)\b([^.!?]{0,80}?)\bsince\s+(\d{4}|january|february|march|april|may|june|july|august|september|october|november|december|monday|tuesday|wednesday|thursday|friday|saturday|sunday|yesterday|last\s+\w+)\b/gi,
      replace:(m)=>{
        const aux = (m[1].toLowerCase()==='am')?'have':(m[1].toLowerCase()==='is'?'has':'have');
        const v = m[2].toLowerCase();
        const pp = { live:'lived', work:'worked', study:'studied', stay:'stayed', teach:'taught', learn:'learned', wait:'waited', play:'played', read:'read', write:'written', know:'known' }[v];
        return `${aux} ${pp}${m[3]}since ${m[4]}`;
      },
      short:'Present perfect with "since"', message:'Use "has/have + past participle" with "since"',
      explain:'"Since" + a starting point needs the present perfect: "She has lived in Canada since 2019" (not "is live since 2019").' },

    // 14) "yesterday / last X + base verb" → past simple
    //     e.g. "yesterday I go" → "yesterday I went", "last night I was study" handled by tense-was-base-ing
    { id:'tense-yesterday-past',
      category:'grammar', severity:'error', level:'basic',
      pattern:/\b(yesterday|last\s+(?:night|week|month|year|monday|tuesday|wednesday|thursday|friday|saturday|sunday)),?\s+(i|you|he|she|it|we|they)\s+(go|come|do|make|take|give|get|see|say|know|think|feel|eat|drink|run|swim|sit|stand|write|read|tell|catch|teach|bring|fight|build|find|lose|leave|meet|sleep|break|choose|speak|steal|wear|win|grow|throw|draw|fly|ride|hide|stand|hit|set|cost|put|let|cut|have|do)\b/gi,
      replace:(m)=>{
        const past = { go:'went', come:'came', do:'did', make:'made', take:'took', give:'gave', get:'got', see:'saw', say:'said', know:'knew', think:'thought', feel:'felt', eat:'ate', drink:'drank', run:'ran', swim:'swam', sit:'sat', stand:'stood', write:'wrote', read:'read', tell:'told', catch:'caught', teach:'taught', bring:'brought', fight:'fought', build:'built', find:'found', lose:'lost', leave:'left', meet:'met', sleep:'slept', break:'broke', choose:'chose', speak:'spoke', steal:'stole', wear:'wore', win:'won', grow:'grew', throw:'threw', draw:'drew', fly:'flew', ride:'rode', hide:'hid', hit:'hit', set:'set', cost:'cost', put:'put', let:'let', cut:'cut', have:'had' }[m[3].toLowerCase()];
        return `${m[1]}, ${m[2]} ${past}`;
      },
      short:'Past simple', message:'Past-time markers need past tense',
      explain:'After past time markers ("yesterday", "last night", "last week"), use the past simple: "Yesterday I went" (not "Yesterday I go").' },

    // 15) "after/before/when + subject + base verb" + past-time context → past simple
    //     e.g. "it start to rain" (in past narrative) → "it started to rain"
    //     We restrict to common verbs at sentence/clause start where the simple present is unlikely.
    { id:'tense-bare-past-narrative',
      category:'grammar', severity:'suggestion', level:'basic',
      pattern:/\b(it|he|she|they|we|i|you)\s+(start|stop|happen|arrive|finish|continue|begin|decide|return|open|close|change|jump|land|laugh|smile|miss|move|pass|reach|share|show|turn|wait|walk|talk|work|play|cook|clean|watch|listen|help|cry|call)\s+(to\s+[a-z]+|very|so|really|then|again|back|home|here|there)\b/gi,
      replace:(m)=>{
        const v = m[2].toLowerCase();
        const past = v.endsWith('e')? v+'d'
          : (v==='begin'?'began': v==='cry'?'cried':
            /[^aeiou]y$/.test(v)? v.slice(0,-1)+'ied':
            (['stop','plan'].includes(v))? v+v.slice(-1)+'ed':
            v+'ed');
        return `${m[1]} ${past} ${m[3]}`;
      },
      short:'Past simple', message:'Likely past tense in narrative',
      explain:'In narratives about past events, use the past simple: "It started to rain" (not "It start to rain").' },

    // 16) "after the X finish/start/end" 3rd-person -s
    //     e.g. "after the school finish" → "after the school finishes"
    { id:'tense-3ps-after-the',
      category:'grammar', severity:'error', level:'basic',
      pattern:/\b(after|before|when|until|while|once|as\s+soon\s+as)\s+the\s+([a-z]+)\s+(finish|start|end|begin|close|open|stop)\b(?!es|s)/gi,
      replace:(m)=>{
        const v = m[3].toLowerCase();
        const s = (v==='finish')?'finishes': v+'s';
        return `${m[1]} the ${m[2]} ${s}`;
      },
      short:'Third-person singular -s', message:'Singular noun needs verb-s',
      explain:'A singular subject needs a verb with -s in the present: "after the school finishes", "when the movie ends".' },

    // ========= v1.3 GAP-FIX PACK (from live-testing misses) =========

    // Bare irregular past forms without an auxiliary: "she gived us" → "she gave us"
    { id:'tense-irreg-bare-past',
      category:'grammar', severity:'error', level:'basic',
      pattern:/\b(buyed|knowed|goed|comed|seed|eated|drinked|runned|swimmed|writed|telled|catched|teached|bringed|thinked|fighted|builded|maked|taked|gived|getted|finded|losed|leaved|feeled|meeted|sleeped|breaked|choosed|speaked|stealed|weared|winned|growed|throwed|drawed|flied|rided|sitted|hided|standed|payed|sayed)\b/gi,
      replace:(m)=>{
        const map = { buyed:'bought', knowed:'knew', goed:'went', comed:'came', seed:'saw', eated:'ate', drinked:'drank', runned:'ran', swimmed:'swam', writed:'wrote', telled:'told', catched:'caught', teached:'taught', bringed:'brought', thinked:'thought', fighted:'fought', builded:'built', maked:'made', taked:'took', gived:'gave', getted:'got', finded:'found', losed:'lost', leaved:'left', feeled:'felt', meeted:'met', sleeped:'slept', breaked:'broke', choosed:'chose', speaked:'spoke', stealed:'stole', weared:'wore', winned:'won', growed:'grew', throwed:'threw', drawed:'drew', flied:'flew', rided:'rode', sitted:'sat', hided:'hid', standed:'stood', payed:'paid', sayed:'said' };
        return map[m[1].toLowerCase()] || m[0];
      },
      short:'Irregular past tense', message:'Wrong past tense form',
      explain:'This verb has an irregular past tense: "gave" (not "gived"), "went" (not "goed"), "taught" (not "teached").' },

    // "me and my friend goes" → "my friend and I go" (subject pronoun + polite order + agreement)
    { id:'pron-me-and-subject',
      category:'grammar', severity:'error', level:'basic',
      pattern:/\bme\s+and\s+((?:my|his|her|our|their|the)\s+)?(\w+)\s+(go|goes|went|am|is|are|was|were|has|have|had|do|does|did|want|wants|like|likes|love|loves|play|plays|played|work|works|worked|study|studies|studied|think|thinks|live|lives)\b/gi,
      replace:(m)=>{
        const v = m[3].toLowerCase();
        const fix = { goes:'go', is:'are', am:'are', was:'were', has:'have', does:'do', wants:'want', likes:'like', loves:'love', plays:'play', works:'work', studies:'study', thinks:'think', lives:'live' }[v] || v;
        return `${m[1] || ''}${m[2]} and I ${fix}`;
      },
      short:'Subject pronoun "I"', message:'"me and ___" → "___ and I"',
      explain:'When it is the subject of the sentence, use "I" (not "me"), and put yourself last: "My friend and I go", not "Me and my friend goes". With two subjects, the verb is plural.' },

    // "me think / me want" → "I think / I want"
    { id:'pron-me-verb',
      category:'grammar', severity:'error', level:'basic',
      // Lookbehind: "let me know", "make me feel", "tell me", "help me think" are correct.
      pattern:/(?<!\b(?:let|lets|letting|make|makes|made|making|help|helps|helped|helping|watch|watched|see|saw|seen|hear|heard|tell|told|show|showed|shown|teach|taught|ask|asked|to|of)\s)\bme\s+(think|thinks|thought|believe|believes|want|wants|like|likes|need|needs|know|knows|hope|hopes|feel|feels|say|says)\b/gi,
      replace:(m)=>{
        const v = m[1].toLowerCase();
        const base = { thinks:'think', believes:'believe', wants:'want', likes:'like', needs:'need', knows:'know', hopes:'hope', feels:'feel', says:'say' }[v] || v;
        return `I ${base}`;
      },
      short:'Subject pronoun "I"', message:'"me think" → "I think"',
      explain:'"Me" cannot be the subject of a verb. Use "I": "I think", "I want".' },

    // "to many / to late" → "too many / too late"
    { id:'cw-to-vs-too',
      category:'grammar', severity:'error', level:'basic',
      pattern:/\bto\s+(many|much|late|early|big|small|hard|easy|fast|slow|soon|often|far|expensive|cheap|difficult|young|old|hot|cold|long|short|tired|busy|loud|quiet|heavy|light|strong|weak|dangerous|complicated)\b/gi,
      replace:(m)=>`too ${m[1]}`,
      short:'to vs too', message:'Did you mean "too"?',
      explain:'"Too" (double o) means "excessively" or "also": too many, too late. "To" is a preposition (go to school) or part of a verb (to run).' },

    // "less minutes" → "fewer minutes" (less + plural countable noun)
    { id:'count-less-plural',
      category:'grammar', severity:'error', level:'basic',
      pattern:/\bless\s+(minutes|hours|days|weeks|months|years|seconds|people|students|teachers|books|cars|things|mistakes|words|items|options|problems|questions|errors|dollars|euros|calories|jobs|children|friends|chances|opportunities|ideas|reasons|examples|pages|steps|tasks|rules|files|users|customers|products|features|tests|results|changes|messages|emails|comments|reviews|points|topics|classes|levels|games|movies|songs|photos|pictures|videos|apps|sites|links|buttons)\b/gi,
      replace:(m)=>`fewer ${m[1]}`,
      short:'less vs fewer', message:'Use "fewer" with countable nouns',
      explain:'Use "fewer" with things you can count (fewer minutes, fewer books). "Less" is for uncountable amounts (less time, less money).' },

    // "the teacher, which is" → "the teacher, who is" (who for people)
    { id:'rel-which-for-person',
      category:'grammar', severity:'error', level:'basic',
      pattern:/\b(teacher|man|woman|person|student|friend|doctor|nurse|boy|girl|child|children|people|brother|sister|neighbor|neighbour|colleague|manager|worker|driver|lady|guy|professor|employee|customer|author|writer|singer|player|parent|mother|father|uncle|aunt|cousin)(s)?(,)?\s+which\b/gi,
      replace:(m)=>`${m[1]}${m[2]||''}${m[3]||''} who`,
      short:'who for people', message:'Use "who" for people, not "which"',
      explain:'"Which" refers to things; "who" refers to people: "the teacher, who is very nice" (not "which is").' },

    // relative "what" after a noun: "students what arrive late" → "students that arrive late"
    { id:'rel-what-for-that',
      category:'grammar', severity:'error', level:'basic',
      pattern:/\b(students|people|things|mistakes|words|books|ideas|persons|children|friends|teachers|places|reasons|problems|questions|everything|something|anything|all)\s+what\s+(i|you|he|she|it|we|they|is|are|was|were|arrives?|arrived|happens?|happened|comes?|came|makes?|made)\b/gi,
      replace:(m)=>`${m[1]} that ${m[2]}`,
      short:'that, not what', message:'Use "that" (or "which/who"), not "what"',
      explain:'"What" cannot introduce a relative clause after a noun. Use "that": "the mistakes that I made" (not "the mistakes what I made").' },

    // "irregardless" → "regardless"
    { id:'sp-irregardless',
      category:'spelling', severity:'error', level:'basic',
      pattern:/\birregardless\b/gi,
      replace:'regardless',
      short:'Non-standard word', message:'"irregardless" → "regardless"',
      explain:'"Irregardless" is non-standard — the "ir-" prefix makes it a double negative. The correct word is "regardless".' },

    // "the reason is because" → "the reason is that"
    { id:'style-reason-is-because',
      category:'style', severity:'suggestion', level:'basic',
      pattern:/\b(the\s+)?reason\s+((?:\w+\s+){0,3}?)(is|was)\s+because\b/gi,
      replace:(m)=>`${m[1]||''}reason ${m[2]||''}${m[3]} that`,
      short:'Redundant', message:'"The reason is because" is redundant',
      explain:'"Reason" already means "because". Say "The reason is that…" or simply "…because…", not both.' },

    // "everythings / everyones" → contraction with apostrophe
    { id:'sp-everythings',
      category:'spelling', severity:'error', level:'basic',
      pattern:/\b(everythings|everyones|everybodys|somethings\s+wrong)\b/gi,
      replace:(m)=>{
        const w = m[1].toLowerCase();
        if (w === 'somethings wrong') return "something's wrong";
        return w.slice(0, -1) + "'s";
      },
      short:'Missing apostrophe', message:'Add the apostrophe',
      explain:'"Everything\'s" = "everything is". Add the apostrophe before the s.' },

    // "was exited" → "was excited" (real-word confusable)
    { id:'cw-exited-excited',
      category:'grammar', severity:'error', level:'basic',
      pattern:/\b(am|is|are|was|were|be|been|being|so|very|really|super|get|gets|got|getting|feel|feels|felt|feeling|quite|pretty)\s+exited\b/gi,
      replace:(m)=>`${m[1]} excited`,
      short:'exited vs excited', message:'Did you mean "excited"?',
      explain:'"Excited" (with a c) means thrilled or enthusiastic. "Exited" means went out of a place.' },

    // do/does/did (+ n't) followed by a past-tense verb: "didn't did" → "didn't do", "didn't went" → "didn't go"
    { id:'aux-do-past-verb',
      category:'grammar', severity:'error', level:'basic',
      pattern:/\b(do|does|did|don'?t|doesn'?t|didn'?t)\s+(did|went|came|made|took|gave|got|saw|said|knew|thought|felt|told|found|ate|drank|wrote|slept|drove|flew|bought|brought|caught|taught|left|met|won|ran|sat|stood|spoke|broke|chose|stole|wore|grew|threw|drew|rode|hid|swam|had|was|paid|sold|held|heard|kept|sent|spent|lost|built|fought)\b/gi,
      replace:(m)=>{
        const base = { did:'do', went:'go', came:'come', made:'make', took:'take', gave:'give', got:'get', saw:'see', said:'say', knew:'know', thought:'think', felt:'feel', told:'tell', found:'find', ate:'eat', drank:'drink', wrote:'write', slept:'sleep', drove:'drive', flew:'fly', bought:'buy', brought:'bring', caught:'catch', taught:'teach', left:'leave', met:'meet', won:'win', ran:'run', sat:'sit', stood:'stand', spoke:'speak', broke:'break', chose:'choose', stole:'steal', wore:'wear', grew:'grow', threw:'throw', drew:'draw', rode:'ride', hid:'hide', swam:'swim', had:'have', was:'be', paid:'pay', sold:'sell', held:'hold', heard:'hear', kept:'keep', sent:'send', spent:'spend', lost:'lose', built:'build', fought:'fight' }[m[2].toLowerCase()] || m[2];
        return `${m[1]} ${base}`;
      },
      short:'Base form after do/does/did', message:'Use the base verb after "do/does/did"',
      explain:'After "do", "does", "did" (and their negatives), the main verb stays in the base form: "didn\'t do", "didn\'t go" — not "didn\'t did", "didn\'t went".' },

    // "for receive / for get" → "to receive / to get" (purpose = to + infinitive)
    { id:'prep-for-infinitive',
      category:'grammar', severity:'error', level:'basic',
      pattern:/\bfor\s+(receive|get|buy|see|visit|learn|study|find|make|take|do|meet|ask|collect|obtain|discuss|improve|understand|know)\s+(a|an|the|some|any|my|your|his|her|our|their|this|that|these|those|more|it|them|him|her|us|information|money|help)\b/gi,
      replace:(m)=>`to ${m[1]} ${m[2]}`,
      short:'Purpose = "to + verb"', message:'"for + verb" → "to + verb"',
      explain:'To express purpose, use "to + verb": "I went there to receive information", not "for receive".' },

    // singular institution + don't: "the university don't" → "the university doesn't"
    { id:'sva-institution-dont',
      category:'grammar', severity:'error', level:'basic',
      pattern:/\b(the|this|that|my|your|his|her|our|their)\s+(university|school|company|government|team|bank|store|city|country|hotel|restaurant|hospital|office|club|shop|system|website|app|program|library|museum|airline|factory)\s+don'?t\b/gi,
      replace:(m)=>`${m[1]} ${m[2]} doesn't`,
      short:'Singular subject', message:'Singular noun takes "doesn\'t"',
      explain:'A singular subject like "the university" needs "doesn\'t": "the university doesn\'t accept", not "don\'t accept".' },

    // plural noun + that/who + singular verb: "students that arrives" → "students that arrive"
    { id:'rel-plural-verb',
      category:'grammar', severity:'error', level:'basic',
      pattern:/\b(students|people|teachers|children|friends|things|mistakes|words|books|workers|customers|users|players|parents|men|women|kids|persons)\s+(that|who|which)\s+(arrives|comes|goes|makes|takes|wants|needs|likes|works|lives|has|is|was|does|says|gets|gives|knows|thinks|helps|plays|studies|teaches|watches)\b/gi,
      replace:(m)=>{
        const v = m[3].toLowerCase();
        const plural = { has:'have', is:'are', was:'were', does:'do', goes:'go', says:'say', studies:'study', teaches:'teach', watches:'watch' }[v] || v.slice(0, -1);
        return `${m[1]} ${m[2]} ${plural}`;
      },
      short:'Plural agreement', message:'Plural noun needs a plural verb',
      explain:'The verb agrees with the plural noun before "that/who": "students that arrive late", not "arrives".' },

    // "he like pizza" → "he likes pizza" (3rd-person singular -s on common verbs).
    // Lookbehind excludes contexts where the base form is correct: after
    // do/does/did, modals, "to", causatives (make/let/help/watch/see/hear),
    // and subjunctive triggers (suggest/insist/demand + that).
    { id:'sva-he-base-verb',
      category:'grammar', severity:'error', level:'basic',
      pattern:/(?<!\b(?:do|does|did|will|would|shall|should|can|could|may|might|must|to|not|n't|make|makes|made|making|let|lets|letting|help|helps|helped|helping|watch|watched|see|saw|seen|hear|heard|that|and|or|nor)\s)\b(he|she)\s+(like|want|need|know|think|live|work|play|study|watch|eat|drink|say|come|make|take|get|feel|look|seem|run|walk|talk|read|write|teach|learn|help|love|hate|use|try|start|stop|open|close|speak|listen|cook|clean|drive|sing|dance|wait|stay|agree|remember|forget|understand|believe|prefer|enjoy)\b(?!\s*(?:and|or|,))/gi,
      replace:(m)=>{
        const v = m[2].toLowerCase();
        const s = /(s|x|z|ch|sh)$/.test(v) ? v + 'es' : /[^aeiou]y$/.test(v) ? v.slice(0,-1) + 'ies' : v + 's';
        return `${m[1]} ${s}`;
      },
      short:'Third-person singular -s', message:'"he/she" needs the verb + -s',
      explain:'With "he" and "she" in the present simple, add -s to the verb: "he likes pizza", "she works here".' }
  ];

  // Helper: stronger word for "very + adjective"
  function strongerWord(adj) {
    const map = {
      'important':'crucial','good':'excellent','bad':'terrible','big':'huge','small':'tiny',
      'happy':'thrilled','sad':'miserable','angry':'furious','tired':'exhausted','nice':'wonderful',
      'smart':'brilliant','easy':'effortless','hard':'difficult','fast':'rapid','slow':'sluggish',
      'hot':'scorching','cold':'freezing','cheap':'inexpensive','expensive':'costly',
      'interesting':'fascinating','boring':'tedious','beautiful':'stunning','ugly':'hideous',
      'rich':'wealthy','poor':'destitute'
    };
    return map[adj.toLowerCase()] || adj;
  }

  // Helper: swap UK <-> US spelling based on settings (read at check-time below)
  let __variety = 'us';
  function varietySwap(orig, base, suffix) {
    suffix = suffix || '';
    const ukMap = { color:'colour', favorite:'favourite', behavior:'behaviour', honor:'honour', labor:'labour', neighbor:'neighbour', flavor:'flavour', humor:'humour', odor:'odour', harbor:'harbour', rumor:'rumour', valor:'valour', vapor:'vapour' };
    const lower = base.toLowerCase();
    const isUK = /our$/i.test(base);
    if (__variety === 'uk' && !isUK && ukMap[lower]) {
      return preserveCase(base, ukMap[lower]) + suffix;
    }
    if (__variety === 'us' && isUK) {
      const reverse = Object.fromEntries(Object.entries(ukMap).map(([a,b]) => [b, a]));
      if (reverse[lower]) return preserveCase(base, reverse[lower]) + suffix;
    }
    return orig;
  }
  function preserveCase(src, dst) {
    if (src === src.toUpperCase()) return dst.toUpperCase();
    if (src[0] === src[0].toUpperCase()) return dst[0].toUpperCase() + dst.slice(1);
    return dst;
  }

  // ---- Engine ----

  function _normalizeMatch(rule, m) {
    const start = m.index;
    const end = m.index + m[0].length;
    let suggestion;
    if (typeof rule.replace === 'function') {
      try { suggestion = rule.replace(m); } catch (e) { suggestion = m[0]; }
    } else {
      suggestion = rule.replace;
    }
    // Confidence:
    //   high  = clear grammar/spelling error, safe to auto-fix
    //   low   = style/preference, show as a suggestion only
    // Warn-only: rule deliberately returns the original text (passive voice, repeated
    // sentence starts, etc.) — flag it but don't propose a replacement.
    const warnOnly = suggestion === m[0];
    let confidence;
    if (rule.confidence) confidence = rule.confidence;
    else if (rule.category === 'style' || rule.severity === 'suggestion') confidence = 'low';
    else confidence = 'high';
    return {
      ruleId: rule.id,
      category: rule.category,
      severity: rule.severity,
      confidence,
      warnOnly,
      start, end,
      original: m[0],
      suggestion,
      short: rule.short,
      message: rule.message,
      explain: rule.explain,
      ielts: !!rule.ielts
    };
  }

  function check(text, settings) {
    if (!text || !text.length) return [];
    settings = settings || {};
    const cats = settings.categories || { grammar:true, spelling:true, style:true, learner:true };
    const advanced = settings.mode === 'advanced';
    const ielts = !!settings.ieltsTips;
    __variety = settings.variety === 'uk' ? 'uk' : 'us';
    const ignored = new Set((settings.ignored || []).map(i => i.ruleId + '::' + i.text.toLowerCase()));

    const results = [];

    for (const rule of RULES) {
      if (!cats[rule.category]) continue;
      if (rule.level === 'advanced' && !advanced) continue;
      if (rule.ielts && !ielts) continue;

      // Reuse a compiled, global-flagged regex (built once at load) and just
      // reset its lastIndex — recompiling ~200 patterns on every keystroke was
      // needlessly expensive.
      const re = rule._re || (rule._re = new RegExp(
        rule.pattern.source,
        rule.pattern.flags.includes('g') ? rule.pattern.flags : rule.pattern.flags + 'g'
      ));
      re.lastIndex = 0;
      let m;
      let safety = 0;
      while ((m = re.exec(text)) !== null && safety++ < 500) {
        if (m[0].length === 0) { re.lastIndex++; continue; }
        const item = _normalizeMatch(rule, m);
        // Drop no-op fixes UNLESS the rule is intentionally warn-only style.
        if (item.suggestion === item.original && rule.category !== 'style') continue;
        const key = item.ruleId + '::' + item.original.toLowerCase();
        if (ignored.has(key)) continue;
        results.push(item);
      }
    }

    // Post-process: end-of-sentence period as a zero-width insertion so it never blocks other rules
    if (cats.grammar !== false) {
      const trimmedLen = text.trimEnd().length;
      if (trimmedLen >= 8 && !/[.!?\u2026]/.test(text[trimmedLen - 1]) && countWords(text) >= 4) {
        if (!ignored.has('end-missing-period::')) {
          results.push({
            ruleId: 'end-missing-period',
            category: 'grammar', severity: 'suggestion', confidence: 'low',
            warnOnly: false,
            start: trimmedLen, end: trimmedLen,
            original: '', suggestion: '.',
            short: 'Missing end punctuation',
            message: 'Add a period at the end of the sentence',
            explain: 'Every sentence should end with a period (.), question mark (?), or exclamation mark (!).',
            ielts: false
          });
        }
      }
    }

    // Sort by start; on ties prefer errors over suggestions, then longer spans
    // (a substantive match like "we was" beats a 1-letter capitalization span).
    results.sort((a, b) =>
      a.start - b.start ||
      (a.severity === b.severity ? 0 : a.severity === 'error' ? -1 : 1) ||
      (b.end - b.start) - (a.end - a.start));

    // De-overlap. Special case: the sentence-capitalization rules match
    // "<.!?> <letter>" — that 1-letter tail used to swallow a real grammar
    // match starting at the same letter (e.g. "? we was" lost "we was → we
    // were"). Instead of dropping the grammar match, fold the capitalization
    // into it: keep the grammar card and uppercase its suggestion.
    const CAP_IDS = new Set(['punct-lowercase-after-period', 'punct-lowercase-start']);
    const filtered = [];
    for (const r of results) {
      const prev = filtered[filtered.length - 1];
      if (!prev || r.start >= prev.end) { filtered.push(r); continue; }
      if (CAP_IDS.has(prev.ruleId) && prev.end - 1 === r.start &&
          !r.warnOnly && /^[a-z]/.test(r.suggestion || '')) {
        r.suggestion = r.suggestion[0].toUpperCase() + r.suggestion.slice(1);
        filtered[filtered.length - 1] = r;
      }
    }
    return filtered;
  }

  function applyAll(text, suggestions) {
    // Apply suggestions from end to start so indices remain valid.
    // Skip warn-only items and low-confidence style suggestions — those need explicit user accept.
    const sorted = [...suggestions]
      .filter(s => !s.warnOnly && s.suggestion !== s.original)
      .sort((a, b) => b.start - a.start);
    let out = text;
    for (const s of sorted) {
      out = out.slice(0, s.start) + s.suggestion + out.slice(s.end);
    }
    return out;
  }

  function applyOne(text, suggestion) {
    return text.slice(0, suggestion.start) + suggestion.suggestion + text.slice(suggestion.end);
  }

  function countWords(text) {
    if (!text) return 0;
    const m = text.match(/\b[\p{L}\p{N}'’-]+\b/gu);
    return m ? m.length : 0;
  }

  function readabilityScore(text) {
    // Tiny Flesch-like score → returns {label, score 0-100}
    if (!text) return { label: '–', score: 0, level: 'A1' };
    const words = countWords(text);
    if (words < 5) return { label: 'Too short', score: 0, level: 'A1' };
    const sentences = (text.match(/[.!?]+/g) || []).length || 1;
    const syllables = (text.toLowerCase().match(/[aeiouy]+/g) || []).length;
    const asl = words / sentences;
    const asw = syllables / words;
    const flesch = Math.max(0, Math.min(100, 206.835 - 1.015 * asl - 84.6 * asw));
    let level = 'C1', label = 'Advanced';
    if (flesch >= 90)      { level = 'A1'; label = 'Very easy'; }
    else if (flesch >= 75) { level = 'A2'; label = 'Easy'; }
    else if (flesch >= 60) { level = 'B1'; label = 'Plain'; }
    else if (flesch >= 45) { level = 'B2'; label = 'Fairly hard'; }
    else if (flesch >= 30) { level = 'C1'; label = 'Hard'; }
    else                   { level = 'C2'; label = 'Very hard'; }
    return { score: Math.round(flesch), label, level };
  }

  function grammarScore(text, suggestions) {
    const words = countWords(text);
    if (!words) return 100;
    const errors = suggestions.filter(s => s.severity === 'error').length;
    const ratio = errors / Math.max(words, 1);
    return Math.max(0, Math.min(100, Math.round(100 - ratio * 400)));
  }

  const api = { RULES, check, applyAll, applyOne, countWords, readabilityScore, grammarScore };

  // Expose to content script (browser globals) and node-style for tests
  root.TGEngine = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;

})(typeof window !== 'undefined' ? window : globalThis);
