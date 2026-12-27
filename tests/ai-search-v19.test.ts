import { test } from "node:test";
import assert from "node:assert/strict";
import { assistantBrowseHref, assistantFilterLabels } from "@/lib/ai-shopping-model";
import { chatWithAssistant } from "@/services/storefront";
import { aiFiltersSchema } from "@/types/catalog";
const base=aiFiltersSchema.parse({q:"under 3000",category:"three-piece",minPrice:null,maxPrice:3000,condition:null,location:null,size:null,color:null,sort:"price_asc"});
test("Screenshot link: retain exact category, budget, sort, omit misleading q",()=>{
 const href=assistantBrowseHref(base);
 assert.equal(href,"/listings?category=three-piece&maxPrice=3000&sort=price_asc");
 assert.deepEqual(assistantFilterLabels(base,"en"),["three piece","≤ ৳3000"]);
});
test("Specific style and other requested filters remain",()=>{
 const filters={...base,q:"floral under 3000",color:"Blue & White",size:"XL",minPrice:0};
 const url=new URL(assistantBrowseHref(filters),"https://example.invalid");
 assert.equal(url.searchParams.get("q"),"floral");assert.equal(url.searchParams.get("color"),"Blue & White");
 assert.equal(url.searchParams.get("size"),"XL");assert.equal(url.searchParams.get("minPrice"),"0");
});
test("Conflicting or uncorroborated budgets are not silently removed",()=>{
 const url=new URL(assistantBrowseHref({...base,q:"under 2000"}),"https://example.invalid");
 assert.equal(url.searchParams.get("q"),"under 2000");
 assert.equal(url.searchParams.get("maxPrice"),"3000");
});
test("Clean stale previous filters and older API filter snapshots",async()=>{
 const real=globalThis.fetch;
 try{
  globalThis.fetch=async(_url,opts)=>{
   const body=JSON.parse(String(opts?.body));
   assert.equal(body.previousFilters.q,null);
   assert.equal(body.previousFilters.maxPrice,3000);
   assert.equal(opts?.credentials,"omit");
   return Response.json({success:true,data:{kind:"empty",message:"No matches",products:[],filters:base}});
  };
  const reply=await chatWithAssistant("Only new","en",base);
  assert.equal(reply.data.filters?.q,null);assert.equal(reply.data.filters?.maxPrice,3000);
 }finally{globalThis.fetch=real;}
});
