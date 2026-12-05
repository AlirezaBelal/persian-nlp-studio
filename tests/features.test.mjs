import test from "node:test";
import assert from "node:assert/strict";
import {
  corpusExplorer, heKasrehReview, spellingMatches, editDistance,
  evidenceFor, poetryStructure, documentedNames
} from "../src/features.mjs";

test("corpus concordance counts occurrences and shows safe bounded contexts",()=>{
  const r=corpusExplorer("زبان فارسی. زبان مادری.", "زبان");
  assert.equal(r.occurrences,2);
  assert.equal(r.contexts.length,2);
  assert.equal(r.totalWords,4);
  assert.equal(corpusExplorer("", "زبان").occurrences,0);
  assert.equal(corpusExplorer("آب آب آب", "آب",1).contexts.length,1);
});
test("corpus bigrams are ranked and there is no remote corpus dependency",()=>{
  const r=corpusExplorer("من فارسی دارم. من فارسی می‌خوانم.","فارسی");
  assert.equal(r.bigrams[0].phrase,"من فارسی");
  assert.equal(r.bigrams[0].occurrences,2);
  assert.throws(()=>corpusExplorer("الف","الف".repeat(101)),RangeError);
});
test("he-kasreh flags variant spellings without silently modifying text",()=>{
  const input="خانه ی ما، خانه‌ی شما و خانهٔ بزرگ";
  const r=heKasrehReview(input);
  assert.equal(r.totalCandidates,2);
  assert.ok(r.candidates.every(x=>x.alternative.endsWith("هٔ")));
  assert.equal(heKasrehReview("خانهٔ ما").totalCandidates,0);
  assert.equal(heKasrehReview("زبان خوب").totalCandidates,0);
});
test("he-kasreh does not silently classify correct prose as incorrect",()=>{
  const r=heKasrehReview("این جمله هیچ شکل خاصی ندارد.");
  assert.equal(r.totalCandidates,0);
});
test("the public spelling catalog contains only names with bilingual evidence",()=>{
  assert.equal(documentedNames.length,3);
  assert(documentedNames.every(row=>row.source && row.persianSource));
  assert.deepEqual(spellingMatches("Acetaminophen"),[]);
  assert.deepEqual(spellingMatches("استامينوفن"),[]);
});
test("medicine exact, prefix and spelling-only matches in Persian and English",()=>{
  assert.equal(spellingMatches("متفورمين")[0].entry.en,"Metformin");
  assert.equal(spellingMatches("Metformin")[0].type,"تطبیق دقیق");
  assert.equal(spellingMatches("متف")[0].type,"تطبیق پیشوند");
  const hit=spellingMatches("metfornin")[0];
  assert.equal(hit.entry.en,"Metformin");
  assert.equal(hit.type,"شباهت املایی");
  assert(!("score" in hit));
  assert.deepEqual(spellingMatches("م"),[]);
  assert.deepEqual(spellingMatches("notanevidencedmedicine"),[]);
  assert.throws(()=>spellingMatches("a".repeat(101)),RangeError);
  assert.equal(editDistance("abc","adc"),1);
});
test("sentiment evidence shows positive and negative witnesses",()=>{
  assert.deepEqual(evidenceFor("فیلم عالی و داستان ضعیف بود").map(x=>x.sign),[1,-1]);
});
test("the thematic filter preserves local evidence and rejects unknown aspects",()=>{
  assert(evidenceFor("داستان عالی بود اما موسیقی ضعیف بود","music").some(x=>x.sign===-1));
  assert.deepEqual(evidenceFor("فقط داستان خوب بود","music"),[]);
  assert.throws(()=>evidenceFor("متن","unknown"),RangeError);
});
test("negation proximity changes signal instead of hiding it",()=>{
  const [x]=evidenceFor("داستان خوب نیست");
  assert.equal(x.sign,-1);
  assert.equal(x.negation,"نیست");
});
test("poetry metrics and tentative repeated endings",()=>{
  const r=poetryStructure("درخت بیدار\nدلم بی‌قرار\nو باز روز روشن");
  assert.equal(r.lines,3);
  assert.equal(r.possibleCouplets,1);
  assert.equal(r.repeatedEndings[0].ending,"ار");
  assert.equal(r.repeatedEndings[0].count,2);
  assert.ok(r.words>5);
});
test("poetry empty input is well-defined",()=>{
  const x=poetryStructure("");
  assert.equal(x.lines,0);
  assert.deepEqual(x.endings,[]);
  assert.deepEqual(x.frequentWords,[]);
});
test("author-supplied fixtures remain independent of built-in examples",()=>{
  assert.equal(corpusExplorer("درخت و درخت","درخت").occurrences,2);
});
