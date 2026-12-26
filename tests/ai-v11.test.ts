import { test } from "node:test";
import assert from "node:assert/strict";
import { aiResponseSchema, aiFiltersSchema } from "@/types/catalog";
import { assistantBrowseHref, assistantFilterLabels, assistantError } from "@/lib/ai-shopping-model";
import { chatWithAssistant } from "@/services/storefront";
const filters=aiFiltersSchema.parse({q:null,category:"footwear",minPrice:0,maxPrice:2500,condition:"new",location:null,size:"42",color:"Black & White",sort:"price_asc"});
const product={id:"a".repeat(24),title:"DEMO — Shoes",price:1990,currency:"BDT",location:"Cumilla",category:"Footwear",categorySlug:"footwear",condition:"new",imageUrl:"https://example.invalid/shoes.webp",sizes:["42"],colors:["Black & White"]};
const response={success:true,data:{kind:"products",message:"Matches",products:[product],filters}};
test("Assistant browse link preserves real public filters including zero budget, escapes values",()=>{
 const url=new URL(assistantBrowseHref(filters),"https://example.invalid");
 assert.equal(url.pathname,"/listings");
 assert.equal(url.searchParams.get("minPrice"),"0");
 assert.equal(url.searchParams.get("maxPrice"),"2500");
 assert.equal(url.searchParams.get("size"),"42");
 assert.equal(url.searchParams.get("color"),"Black & White");
 assert.equal(assistantBrowseHref(),"/listings");
 assert(assistantFilterLabels(filters,"bn").includes("সাইজ: 42"));
 assert(assistantFilterLabels(filters,"en").includes("৳0–2500"));
});
test("Validate product IDs, actual positive BDT prices and safe public schema",()=>{
 assert.equal(aiResponseSchema.parse(response).data.products.length,1);
 for(const invalid of [{...product,id:"/admin"},{...product,currency:"USD"},{...product,price:-1}])
   assert(!aiResponseSchema.safeParse({...response,data:{...response.data,products:[invalid]}}).success);
 assert(!aiResponseSchema.safeParse({...response,data:{...response.data,products:Array(7).fill(product)}}).success);
 assert.equal(aiResponseSchema.parse({...response,data:{...response.data,products:[{...product,sellerId:"hidden",href:"https://example.invalid"}]}}).data.products[0].id,product.id);
});
test("Chat request sends only public filters, not credentials or raw transcript",async()=>{
 const original=globalThis.fetch;
 try{
  globalThis.fetch=async(_url,opts)=>{
   assert.equal(opts?.credentials,"omit");
   assert.equal(opts?.method,"POST");
   assert.deepEqual(JSON.parse(String(opts?.body)),{message:"Only new",language:"bn",context:[],previousFilters:filters});
   return Response.json(response);
  };
  assert.equal((await chatWithAssistant("Only new","bn",filters)).data.kind,"products");
  globalThis.fetch=async()=>new Response("Rate limit",{status:429});
  await assert.rejects(()=>chatWithAssistant("Shoes","en"),{status:429});
  assert.match(assistantError(429,"en"),/wait/i);
 }finally{globalThis.fetch=original;}
});
