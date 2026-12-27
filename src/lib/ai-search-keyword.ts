// AI search intent normalization, not general catalog search normalization.
// Remove only a budget clause already enforced by the same structured bound.
// Preserve real keywords and do not change category, price, size, color or sort.
type Filters = { q: string | null; category: string | null; minPrice: number | null; maxPrice: number | null };
const digits = (s: string) => s.replace(/[০-৯]/g, d => String("০১২৩৪৫৬৭৮৯".indexOf(d)));
const number = String.raw`(?:\d{1,3}(?:,\d{3})+|\d+)(?:\.\d{1,2})?`;
const amount = String.raw`(?:(?:৳|BDT|TK\.?|taka)\s*)?(${number})(?:\s*(?:৳|BDT|TK\.?|taka|টাকা(?:র)?))?`;
const max = String.raw`(?:under|below|less\s+than|up\s+to|at\s+most|no\s+more\s+than|within|maximum|max|budget(?:\s+of)?)\s*[:=]?\s+${amount}`;
const min = String.raw`(?:over|above|at\s+least|more\s+than|minimum|min)\s*[:=]?\s+${amount}`;
const maxBn = String.raw`${amount}\s+(?:এর\s+)?(?:মধ্যে|ভেতরে|নিচে|কম(?:ে)?|পর্যন্ত)`;
const minBn = String.raw`${amount}\s+(?:এর\s+)?(?:বেশি|উপরে|থেকে\s+বেশি)`;
const range = String.raw`(?:between\s+)?${amount}\s+(?:and|to|থেকে)\s+${amount}(?:\s+পর্যন্ত)?`;
const patterns = [
 {source:range,bounds:["minPrice","maxPrice"] as const},
 {source:max,bounds:["maxPrice"] as const},
 {source:min,bounds:["minPrice"] as const},
 {source:maxBn,bounds:["maxPrice"] as const},
 {source:minBn,bounds:["minPrice"] as const},
];
const equivalent = (value: string, bound: number | null) => {
 const parsed=Number(value.replaceAll(",",""));
 return bound !== null && Number.isFinite(bound) && Number.isFinite(parsed) &&
  Math.round(parsed*100)===Math.round(bound*100);
};
const categoryKey = (x:string) => x.trim().toLowerCase().replace(/[\s-]+/g,"-");
export function normalizeAiSearchFilters<T extends Filters>(filters:T):T {
 if (filters.q === null) return filters;
 if (!filters.q.trim()) return {...filters,q:null};
 let keyword=filters.q.trim();
 // Try at most two explicit clauses, only at a text boundary. Do not
 // strip arbitrary numbers, middle substrings, or conflicting budgets.
 for(let pass=0;pass<2;pass++){
  let removed=false;
  for(const {source,bounds} of patterns){
   for(const side of ["start","end"] as const){
    const expression=side==="start"
     ? new RegExp(String.raw`^(?:${source})(?:\s*[,;:]\s*|\s+|$)`,"iu")
     : new RegExp(String.raw`(?:^|\s+|[,;:]\s*)(?:${source})$`,"iu");
    const match=expression.exec(digits(keyword));
    if(!match || !bounds.every((bound,i)=>equivalent(match[i+1],filters[bound])))continue;
    keyword=(side==="start"?keyword.slice(match[0].length):keyword.slice(0,match.index)).trim().replace(/^[,;:]\s*|\s*[,;:]$/g,"").trim();
    removed=true;break;
   }
   if(removed)break;
  }
  if(!removed||!keyword)break;
 }
 // A category slug expressed verbatim is already represented by the
 // category filter; preserve distinct product types and style keywords.
 if(filters.category&&categoryKey(keyword)===categoryKey(filters.category))keyword="";
 const q=keyword||null;
 return q===filters.q?filters:{...filters,q};
}
