import { LISTING_CONDITIONS,conditionLabel,isListingCondition } from "@/lib/listing-condition";
import { listingInputSchema } from "@/lib/seller-dashboard-model";
import { aiFiltersSchema } from "@/types/catalog";
import {test} from "node:test";
import assert from "node:assert/strict";
import {publicCategory,publicCategories,publicReviews,categoryPath,sellerPath,categoryPicture,orderedCategories} from "@/lib/public-marketplace-model";
import {getPublicCategories,getPublicCategory,getPublicStore,getPublicReviews,getCommunityReviews,recordPublicView} from "@/services/public-marketplace";
import {announcementInput,dateTimeToIso,announcementRow} from "@/lib/announcement-model";
import {saveAnnouncement,hideAnnouncement} from "@/services/announcements";
const oid="a".repeat(24);
const category={id:oid,name:"Footwear",slug:"footwear",description:"Shoes",imageUrl:null,isActive:true};
const meta={page:1,limit:50,total:1,totalPages:1};
test("Only active categories, safe local routes and curated photo fallback",()=>{
 assert.equal(categoryPath("three-piece"),"/categories/three-piece");
 assert.equal(sellerPath("seller-a"),"/seller/seller-a");
 assert.throws(()=>categoryPath("../private"));
 assert.throws(()=>sellerPath("https://example.invalid"));
 assert(!publicCategory.safeParse({...category,isActive:false}).success);
 assert.equal(categoryPicture(publicCategory.parse(category)),"/images/zoorca/footwear.jpg");
 assert.equal(categoryPicture(publicCategory.parse({...category,slug:"new-category",imageUrl:"javascript:alert(1)"})),null);
 const sorted=orderedCategories([publicCategory.parse({...category,slug:"new-category"}),publicCategory.parse(category)]);
 assert.equal(sorted[0].slug,"footwear");
});
const review={id:oid,rating:5,comment:"Synthetic test feedback",reviewerName:"Verified buyer",verifiedPurchase:true,createdAt:"2026-12-26T00:00:00.000Z"};
const reviewData={success:true,data:[review],meta,summary:{totalReviews:1,averageRating:5,distribution:[{rating:5,count:1}]}};
test("Public service endpoints are read-only except view tracking; no session credentials",async()=>{
 const original=globalThis.fetch;
 const calls:string[]=[];
 try{
  globalThis.fetch=async(url,opts)=>{
   const path=new URL(String(url)).pathname;calls.push(path);
   assert.equal(opts?.credentials,"omit");
   if(path.endsWith("/view")){assert.equal(opts?.method,"POST");return Response.json({success:true});}
   assert.equal(opts?.method,undefined);
   if(path.endsWith("/categories"))return Response.json({success:true,data:[category],meta});
   if(path.endsWith("/categories/footwear"))return Response.json({success:true,data:category});
   if(path.endsWith("/store"))return Response.json({success:true,seller:{id:"seller-a",name:"Fixture"},data:[],meta});
   if(path.endsWith("/community"))return Response.json({success:true,data:[review]});
   return Response.json(reviewData);
  };
  assert.equal((await getPublicCategories()).data[0].slug,"footwear");
  assert.equal((await getPublicCategory("footwear")).data.name,"Footwear");
  assert.equal((await getPublicStore("seller-a")).seller.id,"seller-a");
  assert.equal((await getPublicReviews("listing",oid)).data[0].verifiedPurchase,true);
  assert.equal((await getPublicReviews("seller","seller-a")).data.length,1);
  assert.equal((await getCommunityReviews()).data.length,1);
  await recordPublicView(oid);assert.equal(calls.length,7);
 }finally{globalThis.fetch=original;}
});
test("Public review schema rejects unverified reviews and strips private identifiers",()=>{
 assert(!publicReviews.safeParse({...reviewData,data:[{...review,verifiedPurchase:false}]}).success);
 const result=publicReviews.parse({...reviewData,data:[{...review,reviewerId:"not-public",email:"private@example.invalid"}]});
 assert(!("email" in result.data[0]));assert(!("reviewerId" in result.data[0]));
 assert(!publicCategories.safeParse({success:true,data:[{...category,isActive:false}],meta}).success);
});
const input={message:"New arrivals",href:"/listings" as const,priority:2,durationSeconds:5,isActive:true,startsAt:"2026-12-26T01:00:00.000Z",endsAt:"2026-12-27T01:00:00.000Z"};
test("Announcement schedule and allowlist validation",()=>{
 assert(announcementInput.safeParse(input).success);
 for(const bad of [{...input,message:"<img>"},{...input,href:"https://example.invalid"},{...input,priority:1001},{...input,endsAt:input.startsAt},{...input,actorId:"override"}])assert(!announcementInput.safeParse(bad).success);
 assert.equal(dateTimeToIso(""),null);
 assert.throws(()=>dateTimeToIso("not-a-date"));
 assert.throws(()=>dateTimeToIso("2026-02-31T12:00"));
 const row=announcementRow.parse({...input,id:oid,revision:1,state:"live",createdAt:input.startsAt,updatedAt:input.startsAt});
 assert.equal(row.revision,1);
});
test("Announcement writes send valid revision but not actor or status overrides",async()=>{
 const original=globalThis.fetch,calls:string[]=[];
 try{
  globalThis.fetch=async(url,opts)=>{
   const path=new URL(String(url)).pathname;
   if(path.endsWith("/api/auth/token"))return Response.json({token:"abc.def.ghi"});
   calls.push(path);
   assert.equal(new Headers(opts?.headers).get("Authorization"),"Bearer abc.def.ghi");
   const body=JSON.parse(String(opts?.body));
   assert(!("actorId" in body));assert(!("state" in body));
   if(opts?.method==="PATCH")assert.equal(body.revision,7);
   if(body.isActive===false)assert.deepEqual(body,{revision:7,isActive:false});
   return Response.json({success:true,data:{...input,...body,id:oid,state:"live",revision:8,createdAt:input.startsAt,updatedAt:input.startsAt}});
  };
  await saveAnnouncement(input,{id:oid,revision:7});await hideAnnouncement(oid,7);
  assert.equal(calls.length,2);
 }finally{globalThis.fetch=original;}
});

test("All four assignment conditions have validated models and bilingual labels", async()=>{
 for(const condition of LISTING_CONDITIONS){
  assert(isListingCondition(condition));assert(conditionLabel(condition));assert(conditionLabel(condition,"bn"));
  assert(listingInputSchema.safeParse({title:"Test shoes",description:"Synthetic test product",categoryId:oid,condition,price:100,location:"Cumilla",mediaIds:[oid],sizes:[],colors:[]}).success);
  assert(aiFiltersSchema.safeParse({q:null,category:null,minPrice:null,maxPrice:null,condition,location:null,sort:"newest"}).success);
 }
 assert(!isListingCondition("fake"));
 assert.equal(new Set(LISTING_CONDITIONS.map(v=>conditionLabel(v))).size,4);
});
