import { normalizePersian, tokenize, wordFrequencies, splitSentences } from "./engine.mjs";

const lower = (s) => normalizePersian(s).toLocaleLowerCase("fa");
const MAX = 20000;

export function corpusExplorer(input, query, limit = 10) {
  const text = normalizePersian(input);
  const needle = lower(query).trim();
  if (!Number.isInteger(limit) || limit < 1 || limit > 50) throw new RangeError("Invalid limit");
  if (query.length > 100) throw new RangeError("Query is too long");
  const corpus = text.toLocaleLowerCase("fa");
  const contexts = [];
  let count = 0;
  if (needle) {
    let pos = 0, at;
    while ((at = corpus.indexOf(needle, pos)) !== -1) {
      count++;
      if (contexts.length < limit) {
        const start = Math.max(0, at - 42);
        const end = Math.min(text.length, at + needle.length + 42);
        contexts.push((start ? "…" : "") + text.slice(start, end) + (end < text.length ? "…" : ""));
      }
      pos = at + Math.max(1, needle.length);
    }
  }
  const words = tokenize(text).map(x => x.toLocaleLowerCase("fa"));
  const pairs = new Map();
  for (const sentence of sentences(text)) {
    const tokens = tokenize(sentence).map(word => word.toLocaleLowerCase("fa"));
    for (let i=1;i<tokens.length;i++) {
      const pair = tokens[i-1] + " " + tokens[i];
      pairs.set(pair,(pairs.get(pair)??0)+1);
    }
  }
  const bigrams = [...pairs].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], "fa"))
    .slice(0, 8).map(([phrase, occurrences]) => ({ phrase, occurrences }));
  return { occurrences: count, contexts, bigrams, totalWords: words.length };
}

export function heKasrehReview(input) {
  const text = normalizePersian(input);
  const candidates = [];
  const patterns = [
    { regex: /(^|[^\p{L}\p{N}])([\p{L}]{2,}ه)[ \t]+ی(?=$|[^\p{L}\p{N}])/gu, label: "فاصله + ی", exampleSuffix: "ٔ" },
    { regex: /(^|[^\p{L}\p{N}])([\p{L}]{2,}ه)\u200cی(?=$|[^\p{L}\p{N}])/gu, label: "نیم‌فاصله + ی", exampleSuffix: "ٔ" }
  ];
  for (const {regex, label, exampleSuffix} of patterns) {
    for (const match of text.matchAll(regex)) {
      const word = match[2];
      candidates.push({
        position: match.index + match[1].length,
        observed: match[0].slice(match[1].length),
        variant: label,
        alternative: word + exampleSuffix,
        note: "این یک شکل نوشتاری جایگزین برای بررسی دستی است، نه تصحیح قطعی."
      });
    }
  }
  candidates.sort((a,b) => a.position - b.position);
  return { candidates: candidates.slice(0, 30), totalCandidates: candidates.length };
}

export function poetryStructure(input) {
  const lines = normalizePersian(input).split("\n").map(x=>x.trim()).filter(Boolean);
  const tailGroups = new Map();
  const endings = [];
  for (const line of lines) {
    const words = tokenize(line);
    const final = words.at(-1) ?? "";
    if (!final) continue;
    const ending = Array.from(final).slice(-2).join("");
    endings.push(final);
    const entry = tailGroups.get(ending) ?? [];
    entry.push(final);
    tailGroups.set(ending,entry);
  }
  const repeatedEndings=[...tailGroups].filter(([,words])=>words.length>1)
    .map(([ending,words])=>({ending,words,count:words.length}))
    .sort((a,b)=>b.count-a.count || a.ending.localeCompare(b.ending,"fa"))
    .slice(0,8);
  const wordCounts = lines.map(line=>tokenize(line).length);
  const frequentWords=wordFrequencies(lines.join("\n"),6);
  return {
    lines:lines.length,
    possibleCouplets:Math.floor(lines.length/2),
    words:wordCounts.reduce((a,b)=>a+b,0),
    averageWordsPerLine:lines.length?Math.round(wordCounts.reduce((a,b)=>a+b,0)/lines.length*10)/10:0,
    endings:endings.slice(0,25),
    repeatedEndings,
    frequentWords
  };
}


export function editDistance(a, b) {
  const aa = Array.from(a), bb = Array.from(b);
  let prev = Array.from({ length: bb.length + 1 }, (_, i) => i);
  for (let i = 0; i < aa.length; i++) {
    const next = [i + 1];
    for (let j = 0; j < bb.length; j++) {
      next[j + 1] = Math.min(
        next[j] + 1, prev[j + 1] + 1,
        prev[j] + (aa[i] === bb[j] ? 0 : 1)
      );
    }
    prev = next;
  }
  return prev[bb.length];
}


const positiveWords = new Set(["خوب","عالی","زیبا","جذاب","دلنشین","درخشان","موفق","روان","لذت‌بخش","دوست‌داشتنی","قوی","شاد","امیدبخش","خوشایند","آرام"]);
const negativeWords = new Set(["بد","ضعیف","افتضاح","کسل‌کننده","خسته‌کننده","نامناسب","ناراحت","ناموفق","آزاردهنده","کند","خسته","بی‌کیفیت","بی‌معنا","ناامیدکننده","ترسناک"]);

export function sentences(input) {
  return splitSentences(normalizePersian(input));
}

const aspects={
  all:[],story:["داستان","فیلمنامه","قصه"],acting:["بازیگری","بازیگران","بازیگر","نقش"],
  music:["موسیقی","آهنگ","صدا"],direction:["کارگردانی","کارگردان","ساخت"]
};
export function evidenceFor(input,aspect="all") {
  if(!Object.hasOwn(aspects,aspect))throw new RangeError("موضوع نامعتبر است.");
  const markers=aspects[aspect];
  const evidence=[];
  const negators=new Set(['نیست','نبود','نشد','نه']);
  for (const [sentenceIndex, sentence] of sentences(input).entries()) {
    const words=tokenize(sentence);
    const positions=words.flatMap((word,i)=>markers.includes(word)?[i]:[]);
    for(const [index, word] of words.entries()){
      if(markers.length&&!positions.some(position=>Math.abs(position-index)<=6))continue;
      const stem=word.replace(/\u200c(?:است|ست)$/u,'');
      const sign=positiveWords.has(stem)?1:negativeWords.has(stem)?-1:0;
      if(!sign)continue;
      const negation=[words[index-2],words[index-1],words[index+1],words[index+2]].find(word=>negators.has(word));
      evidence.push({word,stem,sign:negation?-sign:sign,negation,sentenceIndex,sentence:sentence.trim()});
    }
  }
  return evidence;
}

// Approved prototype subset. Persian is an attested transcription.
export const documentedNames=[
  {fa:'متفورمین',en:'Metformin',source:'https://atcddd.fhi.no/atc_ddd_index/?code=A10BA02',persianSource:'https://boroshor.ir/drug/metformin-hydrochloride/'},
  {fa:'ایبوپروفن',en:'Ibuprofen',source:'https://atcddd.fhi.no/atc_ddd_index/?code=M01AE01',persianSource:'https://boroshor.ir/drug/ibuprofen/'},
  {fa:'امپرازول',en:'Omeprazole',source:'https://atcddd.fhi.no/atc_ddd_index/?code=A02BC01',persianSource:'https://boroshor.ir/drug/omeprazole/'}
];

export function spellingMatches(input){
  if(typeof input!=='string'||input.length>100)throw new RangeError('نام حداکثر ۱۰۰ واحد UTF-16 دارد.');
  const spelling=value=>normalizePersian(value).toLocaleLowerCase('fa').replace(/[\s\u200c-]+/gu,'');
  const query=spelling(input);
  if(query.length<2)return [];
  return documentedNames.flatMap(entry=>{
    const names=[entry.fa,entry.en].map(spelling);
    if(names.includes(query))return [{entry,type:'تطبیق دقیق'}];
    if(query.length>=3&&names.some(name=>name.startsWith(query)))return [{entry,type:'تطبیق پیشوند'}];
    if(query.length>=5&&names.some(name=>editDistance(name,query)<=1))return [{entry,type:'شباهت املایی'}];
    return [];
  });
}
