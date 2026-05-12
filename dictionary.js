// TypoGrammar Write — offline dictionary spellcheck
// Embeds a list of ~3500 common English words. Words not on the list (and longer than 3
// characters, lowercase, non-numeric) get flagged with a closest-match suggestion via
// Levenshtein distance ≤ 2.
//
// Exposed as window.TGDict with .has(word), .check(text, opts), .suggest(word).

(function (root) {
  'use strict';

  // Compact common-words list. Includes contractions and inflected forms (s, ed, ing).
  // Source: blended from common-word frequency lists, expanded with inflections.
  const RAW = [
    // articles, pronouns, common verbs, prepositions, conjunctions
    "a","an","the","and","or","but","nor","so","yet","for","because","if","unless","until",
    "while","when","where","why","how","what","which","who","whom","whose","that","this",
    "these","those","there","here","then","than","i","me","my","mine","myself","you","your",
    "yours","yourself","yourselves","he","him","his","himself","she","her","hers","herself",
    "it","its","itself","we","us","our","ours","ourselves","they","them","their","theirs",
    "themselves","am","is","are","was","were","be","been","being","do","does","did","done",
    "doing","have","has","had","having","will","would","shall","should","can","could","may",
    "might","must","ought","of","to","in","on","at","by","with","without","from","into",
    "onto","upon","over","under","above","below","across","through","between","among",
    "around","near","far","behind","ahead","before","after","during","since","about","against",
    "along","beside","beyond","inside","outside","throughout","within","besides","despite",
    "except","like","unlike","off","out","up","down","not","no","yes","ok","okay","very",
    "really","just","also","too","still","already","ever","never","always","often","sometimes",
    "usually","rarely","seldom","once","twice","again","soon","later","early","late","first",
    "second","third","fourth","fifth","next","last","other","another","each","every","all",
    "any","some","none","most","many","much","more","less","fewer","several","few","little",
    "plenty","enough","both","either","neither","such","same","different","new","old","young",
    "good","bad","great","poor","nice","fine","best","worst","better","worse","big","small",
    "large","tiny","huge","long","short","tall","high","low","wide","narrow","deep","shallow",
    "fast","slow","quick","easy","hard","difficult","simple","complex","important","useful",
    "useless","strong","weak","heavy","light","cold","hot","warm","cool","wet","dry","clean",
    "dirty","empty","full","open","closed","right","wrong","true","false","real","fake",
    "free","busy","ready","sure","certain","clear","obvious","strange","weird","funny",
    "happy","sad","angry","tired","sleepy","hungry","thirsty","sick","ill","well","healthy",
    "safe","dangerous","beautiful","ugly","cute","pretty","handsome","smart","clever",
    "stupid","crazy","kind","mean","rude","polite","fair","unfair","honest","brave","shy",
    "rich","wealthy","poor","cheap","expensive",
    // numbers + time
    "zero","one","two","three","four","five","six","seven","eight","nine","ten","eleven",
    "twelve","thirteen","fourteen","fifteen","sixteen","seventeen","eighteen","nineteen",
    "twenty","thirty","forty","fifty","sixty","seventy","eighty","ninety","hundred",
    "thousand","million","billion","trillion","dozen","half","quarter",
    "today","tomorrow","yesterday","tonight","morning","afternoon","evening","night","noon",
    "midnight","day","days","week","weeks","weekend","weekday","month","months","year","years",
    "decade","century","hour","hours","minute","minutes","second","seconds","time","times",
    "moment","moments","monday","tuesday","wednesday","thursday","friday","saturday","sunday",
    "january","february","march","april","may","june","july","august","september","october",
    "november","december","spring","summer","autumn","fall","winter","season","seasons",
    // common nouns
    "person","people","man","men","woman","women","boy","boys","girl","girls","child","children",
    "kid","kids","baby","babies","family","families","parent","parents","mother","mom","mum",
    "father","dad","brother","sister","son","daughter","wife","husband","friend","friends",
    "neighbor","neighbour","colleague","boss","teacher","student","doctor","nurse","driver",
    "writer","author","artist","singer","actor","actress","worker","manager","engineer",
    "developer","designer","scientist","officer","police","soldier","customer","client",
    "user","reader","speaker","leader","player","team","group","class","crowd","audience",
    "company","business","office","store","shop","mall","market","factory","school","university",
    "college","hospital","library","museum","theater","cinema","park","garden","yard","street",
    "road","avenue","city","town","village","country","state","nation","world","earth","planet",
    "moon","sun","star","sky","cloud","rain","snow","wind","storm","weather","temperature",
    "house","home","apartment","room","bedroom","kitchen","bathroom","living","door","window",
    "wall","floor","ceiling","roof","stairs","table","chair","desk","bed","sofa","couch",
    "car","cars","bus","train","plane","airplane","ship","boat","bike","bicycle","truck",
    "vehicle","road","traffic","engine","wheel","wheels","fuel","gas","gasoline","battery",
    "phone","mobile","laptop","computer","keyboard","mouse","screen","monitor","camera",
    "tv","television","radio","speaker","headphone","headphones","watch","clock","game",
    "games","toy","toys","ball","music","song","movie","film","video","photo","picture",
    "book","books","page","pages","chapter","story","stories","novel","article","note",
    "notes","letter","letters","email","emails","message","messages","text","texts","word",
    "words","sentence","paragraph","question","questions","answer","answers","problem",
    "problems","solution","solutions","idea","ideas","plan","plans","goal","goals","dream",
    "dreams","hope","hopes","fear","fears","love","life","death","health","disease",
    "money","cash","price","cost","budget","income","salary","tax","loan","bank","account",
    "credit","debit","card","food","drink","water","milk","juice","tea","coffee","beer",
    "wine","bread","rice","pasta","pizza","burger","sandwich","salad","soup","fruit",
    "vegetable","apple","banana","orange","tomato","potato","onion","carrot","meat","chicken",
    "beef","pork","fish","egg","eggs","cheese","butter","sugar","salt","pepper","oil","sauce",
    "color","colors","colour","colours","red","blue","green","yellow","black","white","gray",
    "grey","brown","pink","purple","orange","gold","silver",
    "head","face","eye","eyes","ear","ears","nose","mouth","tooth","teeth","tongue","hair",
    "neck","shoulder","arm","arms","hand","hands","finger","leg","legs","foot","feet","heart",
    "brain","skin","bone","blood","body","stomach","back","chest",
    "dog","dogs","cat","cats","bird","birds","fish","horse","cow","pig","sheep","mouse","rat",
    "rabbit","wolf","fox","bear","lion","tiger","monkey","elephant","snake","frog","insect",
    "tree","trees","flower","plant","grass","leaf","leaves","forest","river","lake","sea",
    "ocean","beach","mountain","hill","valley","field","stone","rock","sand","fire","ice",
    // common verbs + inflections
    "go","goes","going","went","gone","come","comes","coming","came","get","gets","getting","got",
    "gotten","make","makes","making","made","take","takes","taking","took","taken","give","gives",
    "giving","gave","given","find","finds","finding","found","know","knows","knowing","knew","known",
    "think","thinks","thinking","thought","say","says","saying","said","tell","tells","telling","told",
    "see","sees","seeing","saw","seen","look","looks","looking","looked","watch","watches","watching",
    "watched","feel","feels","feeling","felt","try","tries","trying","tried","want","wants","wanting",
    "wanted","need","needs","needing","needed","like","likes","liking","liked","love","loves","loving",
    "loved","hate","hates","hating","hated","work","works","working","worked","play","plays","playing",
    "played","run","runs","running","ran","walk","walks","walking","walked","talk","talks","talking",
    "talked","speak","speaks","speaking","spoke","spoken","read","reads","reading","write","writes",
    "writing","wrote","written","listen","listens","listening","listened","hear","hears","hearing",
    "heard","eat","eats","eating","ate","eaten","drink","drinks","drinking","drank","drunk","sleep",
    "sleeps","sleeping","slept","wake","wakes","waking","woke","woken","sit","sits","sitting","sat",
    "stand","stands","standing","stood","lie","lies","lying","lay","lain","stay","stays","staying",
    "stayed","leave","leaves","leaving","left","arrive","arrives","arriving","arrived","start","starts",
    "starting","started","stop","stops","stopping","stopped","begin","begins","beginning","began","begun",
    "end","ends","ending","ended","finish","finishes","finishing","finished","continue","continues",
    "continuing","continued","wait","waits","waiting","waited","help","helps","helping","helped","ask",
    "asks","asking","asked","answer","answers","answering","answered","call","calls","calling","called",
    "send","sends","sending","sent","receive","receives","receiving","received","buy","buys","buying",
    "bought","sell","sells","selling","sold","pay","pays","paying","paid","spend","spends","spending",
    "spent","save","saves","saving","saved","keep","keeps","keeping","kept","lose","loses","losing","lost",
    "win","wins","winning","won","beat","beats","beating","beaten","carry","carries","carrying","carried",
    "bring","brings","bringing","brought","catch","catches","catching","caught","throw","throws",
    "throwing","threw","thrown","push","pushes","pushing","pushed","pull","pulls","pulling","pulled",
    "open","opens","opening","opened","close","closes","closing","closed","cut","cuts","cutting","break",
    "breaks","breaking","broke","broken","build","builds","building","built","fix","fixes","fixing","fixed",
    "create","creates","creating","created","change","changes","changing","changed","remove","removes",
    "removing","removed","add","adds","adding","added","include","includes","including","included","use",
    "uses","using","used","try","trying","tried","prove","proves","proving","proved","show","shows",
    "showing","showed","shown","share","shares","sharing","shared","check","checks","checking","checked",
    "test","tests","testing","tested","follow","follows","following","followed","lead","leads","leading",
    "led","teach","teaches","teaching","taught","learn","learns","learning","learned","learnt","study",
    "studies","studying","studied","practice","practises","practising","practiced","train","trains",
    "training","trained","grow","grows","growing","grew","grown","develop","develops","developing",
    "developed","improve","improves","improving","improved","increase","increases","increasing","increased",
    "decrease","decreases","decreasing","decreased","reduce","reduces","reducing","reduced","cause",
    "causes","causing","caused","affect","affects","affecting","affected","effect","effects","mean",
    "means","meaning","meant","matter","matters","mattered","seem","seems","seeming","seemed","appear",
    "appears","appearing","appeared","happen","happens","happening","happened","occur","occurs",
    "occurring","occurred","exist","exists","existing","existed","remain","remains","remaining","remained",
    "become","becomes","becoming","became","turn","turns","turning","turned","move","moves","moving",
    "moved","drive","drives","driving","drove","driven","fly","flies","flying","flew","flown","jump",
    "jumps","jumping","jumped","ride","rides","riding","rode","ridden","swim","swims","swimming","swam",
    "swum","dance","dances","dancing","danced","sing","sings","singing","sang","sung","wear","wears",
    "wearing","wore","worn","wash","washes","washing","washed","cook","cooks","cooking","cooked",
    "clean","cleans","cleaning","cleaned","draw","draws","drawing","drew","drawn","paint","paints",
    "painting","painted","plant","plants","planting","planted",
    // tech / modern words
    "internet","website","site","sites","page","link","links","email","login","logout","signup","signin",
    "password","username","account","accounts","app","apps","application","software","hardware","device",
    "devices","data","database","file","files","folder","folders","backup","upload","uploaded","download",
    "downloaded","install","installed","installation","update","updates","updated","upgrade","version",
    "browser","chrome","firefox","safari","edge","extension","extensions","plugin","plugins","feature",
    "features","function","functions","setting","settings","option","options","button","buttons","menu",
    "icon","icons","image","images","photo","photos","video","videos","audio","music","podcast",
    "stream","streaming","online","offline","privacy","secure","security","encrypted","encryption",
    "server","client","cloud","local","remote","sync","syncing","tracking","analytics","cookie","cookies",
    // misc useful
    "yes","no","maybe","perhaps","please","thanks","thank","welcome","sorry","excuse","hello","hi",
    "hey","goodbye","bye","ok","okay","sure","right","wrong","exactly","almost","nearly","probably",
    "definitely","absolutely","completely","totally","entirely","mainly","mostly","partly","barely",
    "hardly","quite","rather","fairly","pretty","extremely","incredibly","relatively","approximately",
    "exactly","specifically","generally","typically","normally","actually","basically","essentially",
    "literally","obviously","clearly","apparently","supposedly","reportedly","allegedly","officially",
    "personally","frankly","honestly","truly","really","seriously","accurately","carefully","quickly",
    "slowly","easily","hardly","barely","clearly","loudly","quietly","gently","strongly","heavily",
    "lightly","badly","poorly","greatly","highly","deeply","fully","partially","completely","totally",
    "above","below","behind","beneath","beside","beyond","between","beneath","through","throughout",
    "across","along","amid","among","despite","during","except","inside","outside","regarding","toward",
    "towards","via","versus","without",
    // common business/professional words
    "project","projects","task","tasks","deadline","meeting","meetings","schedule","calendar","report",
    "reports","review","reviews","feedback","update","updates","status","priority","resource","resources",
    "team","teams","leader","leadership","strategy","strategic","goal","goals","objective","objectives",
    "result","results","outcome","outcomes","performance","quality","standard","standards","process",
    "processes","procedure","procedures","policy","policies","rule","rules","regulation","regulations",
    "compliance","contract","contracts","agreement","agreements","proposal","proposals","budget","budgets",
    "expense","expenses","revenue","profit","loss","investment","investments","investor","investors",
    "stakeholder","stakeholders","partner","partners","partnership","partnerships","collaboration",
    "communication","conversation","discussion","negotiation","decision","decisions","approval","rejection",
    "presentation","conference","interview","application","applications","candidate","candidates","resume",
    "experience","skill","skills","ability","abilities","qualification","qualifications","certificate",
    "certificates","degree","degrees","training","education","knowledge","expertise","specialty",
    "industry","industries","market","markets","customer","customers","client","clients","service",
    "services","product","products","quality","quantity","price","prices","cost","costs","value",
    "values","benefit","benefits","advantage","advantages","disadvantage","disadvantages","risk","risks",
    "opportunity","opportunities","challenge","challenges","issue","issues","conflict","resolution",
    // extra useful inflections / forms
    "won't","can't","don't","doesn't","didn't","isn't","aren't","wasn't","weren't","haven't","hasn't",
    "hadn't","wouldn't","couldn't","shouldn't","mustn't","needn't","i'm","i've","i'll","i'd","you're",
    "you've","you'll","you'd","he's","he'll","he'd","she's","she'll","she'd","it's","it'll","we're",
    "we've","we'll","we'd","they're","they've","they'll","they'd","that's","there's","here's","what's",
    "where's","when's","who's","how's","let's"
  ];

  // Build set
  const SET = new Set();
  for (const w of RAW) SET.add(w.toLowerCase());

  function has(word) {
    if (!word) return true;
    const w = word.toLowerCase();
    if (SET.has(w)) return true;
    return hasMorph(w);
  }

  // Check if `w` is a known inflection of a base word in SET.
  // Handles: -s, -es, -ed, -ied, -d, -ing, -ying, -er, -est, -ier, -iest,
  //          -ly, -ily, doubled-consonant -ed/-ing/-er/-est, and possessive 's.
  function hasMorph(w) {
    if (w.length < 4) return false;
    const tries = new Set();
    const add = (s) => { if (s && s.length >= 2) tries.add(s); };

    // possessive
    if (w.endsWith("'s")) add(w.slice(0, -2));

    // simple plurals / 3rd-person singular
    if (w.endsWith('s')) {
      add(w.slice(0, -1));                 // dogs -> dog, runs -> run
      if (w.endsWith('es')) {
        add(w.slice(0, -2));               // boxes -> box
        if (w.endsWith('ies')) add(w.slice(0, -3) + 'y'); // tries -> try
      }
    }
    // past tense / participle
    if (w.endsWith('ed')) {
      add(w.slice(0, -2));                 // worked -> work
      add(w.slice(0, -1));                 // liked -> like
      if (w.endsWith('ied')) add(w.slice(0, -3) + 'y'); // tried -> try
      // doubled consonant: stopped -> stop
      if (w.length >= 5 && w[w.length - 3] === w[w.length - 4]) {
        add(w.slice(0, -3));
      }
    }
    // -ing
    if (w.endsWith('ing')) {
      add(w.slice(0, -3));                 // working -> work
      add(w.slice(0, -3) + 'e');           // making -> make
      if (w.endsWith('ying')) add(w.slice(0, -4) + 'ie'); // dying -> die (rare)
      // doubled consonant: running -> run
      if (w.length >= 6 && w[w.length - 4] === w[w.length - 5]) {
        add(w.slice(0, -4));
      }
    }
    // comparative -er / superlative -est
    if (w.endsWith('er')) {
      add(w.slice(0, -2));                 // smaller -> small
      add(w.slice(0, -1));                 // larger -> large
      if (w.length >= 5 && w[w.length - 3] === w[w.length - 4]) {
        add(w.slice(0, -3));               // bigger -> big
      }
    }
    if (w.endsWith('est')) {
      add(w.slice(0, -3));                 // smallest -> small
      add(w.slice(0, -2));                 // largest -> large
      if (w.length >= 6 && w[w.length - 4] === w[w.length - 5]) {
        add(w.slice(0, -4));               // biggest -> big
      }
    }
    // -ier / -iest from -y stems
    if (w.endsWith('ier')) add(w.slice(0, -3) + 'y');   // easier -> easy
    if (w.endsWith('iest')) add(w.slice(0, -4) + 'y');  // easiest -> easy

    // -ly / -ily adverbs
    if (w.endsWith('ly')) {
      add(w.slice(0, -2));                 // quickly -> quick
      add(w.slice(0, -2) + 'e');           // surely -> sure (already in set, but safe)
    }
    if (w.endsWith('ily')) add(w.slice(0, -3) + 'y');   // happily -> happy

    // -ness, -less, -ful, -able, -ible, -ment, -tion, -sion (very common derivations)
    if (w.endsWith('ness')) add(w.slice(0, -4));
    if (w.endsWith('less')) add(w.slice(0, -4));
    if (w.endsWith('ful')) add(w.slice(0, -3));
    if (w.endsWith('able')) add(w.slice(0, -4));
    if (w.endsWith('ible')) add(w.slice(0, -4));
    if (w.endsWith('ment')) add(w.slice(0, -4));

    for (const t of tries) if (SET.has(t)) return true;
    return false;
  }

  // Levenshtein distance (limited at maxDist for speed)
  function lev(a, b, maxDist) {
    if (a === b) return 0;
    const al = a.length, bl = b.length;
    if (Math.abs(al - bl) > maxDist) return maxDist + 1;
    if (!al) return bl; if (!bl) return al;
    let prev = new Array(bl + 1);
    let curr = new Array(bl + 1);
    for (let j = 0; j <= bl; j++) prev[j] = j;
    for (let i = 1; i <= al; i++) {
      curr[0] = i;
      let rowMin = curr[0];
      for (let j = 1; j <= bl; j++) {
        const cost = a.charCodeAt(i - 1) === b.charCodeAt(j - 1) ? 0 : 1;
        curr[j] = Math.min(curr[j - 1] + 1, prev[j] + 1, prev[j - 1] + cost);
        if (curr[j] < rowMin) rowMin = curr[j];
      }
      if (rowMin > maxDist) return maxDist + 1;
      [prev, curr] = [curr, prev];
    }
    return prev[bl];
  }

  function suggest(word, maxDist) {
    maxDist = maxDist || 2;
    word = word.toLowerCase();
    let best = null, bestD = maxDist + 1;
    for (const cand of SET) {
      if (Math.abs(cand.length - word.length) > maxDist) continue;
      const d = lev(word, cand, maxDist);
      if (d < bestD) { bestD = d; best = cand; if (d === 0) break; }
    }
    return best && bestD <= maxDist ? best : null;
  }

  // Skip patterns: URLs, emails, file names, code, hashtags, mentions
  const SKIP_RE = /(https?:\/\/\S+|www\.\S+|\S+@\S+\.\S+|#\w+|@\w+|\b\w*\d\w*\b)/gi;

  function check(text, opts) {
    if (!text) return [];
    opts = opts || {};
    const ignored = opts.ignored || new Set();
    // mask skipped regions with spaces
    let masked = text.replace(SKIP_RE, (m) => ' '.repeat(m.length));
    const re = /\b([A-Za-z][a-z']{2,})\b/g;
    const out = [];
    let m, safety = 0;
    while ((m = re.exec(masked)) !== null && safety++ < 1000) {
      const word = m[1];
      // skip ALLCAPS (acronyms) and TitleCase mid-sentence (proper nouns)
      const start = m.index;
      const isStartOfSentence = start === 0 || /[.!?]\s+$/.test(text.slice(0, start));
      const firstUpper = /^[A-Z]/.test(word);
      if (firstUpper && !isStartOfSentence) continue;            // probable proper noun
      if (word === word.toUpperCase() && word.length > 1) continue; // acronym
      const lower = word.toLowerCase();
      if (lower.length < 4) continue;
      if (SET.has(lower)) continue;
      if (hasMorph(lower)) continue;       // accept comparatives, plurals, -ed/-ing, -ly, etc.
      if (ignored.has(lower)) continue;
      const sug = suggest(lower, 2);
      if (!sug || sug === lower) continue;
      // preserve original case
      let suggestion = sug;
      if (firstUpper) suggestion = sug[0].toUpperCase() + sug.slice(1);
      out.push({
        ruleId: 'dict-spell',
        category: 'spelling',
        severity: 'error',
        confidence: 'high',
        start,
        end: start + word.length,
        original: word,
        suggestion,
        short: 'Spelling',
        message: `"${word}" → "${suggestion}"`,
        explain: `"${word}" is not in the offline dictionary. The closest match is "${suggestion}".`,
        source: 'dict'
      });
    }
    return out;
  }

  root.TGDict = { has, check, suggest, _size: SET.size };

})(typeof window !== 'undefined' ? window : globalThis);
