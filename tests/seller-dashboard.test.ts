import {test} from "node:test";
import assert from "node:assert/strict";
import {canArchiveListing,canEditListing,isApprovedSeller,listingChanges,listingInputSchema,sellerListingSchema,sellerAnalyticsSchema,businessSchema} from "@/lib/seller-dashboard-model";
import {safeReturnTo,type Profile} from "@/lib/auth-model";
import {getSellerAnalytics,getSellerListings,getSellerListing,createSellerListing,updateSellerListing,archiveSellerListing,getActiveCategories,getSellerBusiness,updateSellerBusiness,uploadProductImage} from "@/services/seller-dashboard";
import {getSellerPayments} from "@/services/payment";
const id="6b2e7dc5523862cca3c1c4ce",categoryId="6b2e7dc5523862cca3c1c4cf",mediaId="6b2e7dc5523862cca3c1c4d0",createdAt="2026-12-26T00:00:00.000Z";
const input={title:"Leather loafer",description:"Handcrafted leather shoes",categoryId,condition:"new" as const,price:1234.50,location:"Cumilla",mediaIds:[mediaId],sizes:["40"],colors:["Brown"]};
const item={...input,id,sellerId:"seller-1",category:"Footwear",categorySlug:"footwear",currency:"BDT",images:["https://example.test/shoe.webp"],status:"active",isFeatured:false,views:7,isArchived:false,isReserved:false,moderationReason:null,revision:1,createdAt,updatedAt:createdAt};
const listing=sellerListingSchema.parse(item);
const profile:Profile={id:"seller-1",name:"Seller",email:"seller@example.test",image:null,phone:null,address:null,role:"seller",sellerStatus:"approved",sellerSuspended:false,isBanned:false};
const metrics={currency:"BDT",timeZone:"Asia/Dhaka",asOf:createdAt,months:6,salesBasis:"currently_verified_paid_gmv",summary:{totalListings:1,activeListings:1,pendingListings:0,soldListings:0,rejectedListings:0,archivedListings:0,totalOrders:0,verifiedPaidOrders:0,totalSalesAmount:0,totalSalesAmountMinor:0,pendingShipments:0},orderStatusDistribution:[],listingStatusDistribution:[{status:"active",count:1}],paymentStatusDistribution:[],paymentMethodBreakdown:[],monthly:[{month:"2026-12",orders:0,newListings:1,verifiedPaidOrders:0,paidAmount:0}],recentOrders:[]};
const business={businessName:"Demo fashion",businessDescription:"Local clothing and footwear."};
const meta={page:1,limit:12,total:1,totalPages:1};
test("approved seller permission and listing restrictions",()=>{
 assert.equal(isApprovedSeller(profile),true);
 for(const extra of [{role:"buyer"},{role:"admin"},{sellerStatus:"pending"},{sellerStatus:"rejected"},{sellerSuspended:true},{isBanned:true}] as Partial<Profile>[])assert.equal(isApprovedSeller({...profile,...extra}),false);
 assert.equal(canEditListing(listing),true);assert.equal(canEditListing({...listing,status:"sold"}),false);
 assert.equal(canEditListing({...listing,isReserved:true}),false);assert.equal(canArchiveListing({...listing,isReserved:true}),false);
 assert.equal(canArchiveListing({...listing,status:"sold"}),true);assert.equal(canArchiveListing({...listing,isArchived:true}),false);
});
test("listing validation prevents invalid amounts, duplicate images, hidden role/status overrides",()=>{
 assert.deepEqual(listingInputSchema.parse(input),input);
 for(const bad of [{price:0},{price:1.001},{mediaIds:[]},{mediaIds:[mediaId,mediaId]},{categoryId:"invalid"},{status:"active"},{sellerId:"another"}])assert.equal(listingInputSchema.safeParse({...input,...bad}).success,false);
 assert.equal(sellerListingSchema.safeParse({...item,mediaIds:[]}).success,false);
 assert.deepEqual(listingChanges(listing,input),{});assert.deepEqual(listingChanges(listing,{...input,price:2000}),{price:2000});
});
test("safe login destinations and analytics validation",()=>{
 for(const route of ["","/listings","/listings/create","/listings/"+id+"/edit","/sales","/sales/"+id,"/purchases","/purchases/"+id,"/payments","/profile","/notifications"])assert.equal(safeReturnTo("/dashboard/seller"+route),"/dashboard/seller"+route);
 assert.equal(safeReturnTo("/dashboard/seller/listings/invalid/edit"),"/account");assert.equal(safeReturnTo("//example.test"),"/account");
 assert.equal(sellerAnalyticsSchema.parse(metrics).summary.activeListings,1);
 assert.equal(sellerAnalyticsSchema.safeParse({...metrics,summary:{...metrics.summary,pendingShipments:-1}}).success,false);
 assert.equal(businessSchema.safeParse({...business,role:"admin"}).success,false);
});
test("authenticated seller endpoints, scopes, multipart image upload, no actor overrides",async()=>{
 const old=globalThis.fetch;const calls:string[]=[];
 globalThis.fetch=async(inputUrl,init)=>{
  const u=new URL(String(inputUrl)),path=u.pathname,method=init?.method??"GET";
  if(path==="/api/auth/token"){assert.equal(init?.credentials,"include");return Response.json({token:"abc.def.ghi"});}
  if(path==="/api/v1/categories"){assert.equal(init?.credentials,"omit");return Response.json({success:true,data:[{id:categoryId,name:"Footwear",slug:"footwear",isActive:true}],meta:{...meta,limit:50}});}
  calls.push(method+" "+path);
  assert.equal(new Headers(init?.headers).get("Authorization"),"Bearer abc.def.ghi");assert.equal(init?.cache,"no-store");
  if(path==="/api/v1/analytics/seller"){assert.equal(u.searchParams.get("months"),"6");return Response.json({success:true,data:metrics});}
  if(path==="/api/v1/seller/listings"&&method==="GET"){assert.equal(u.searchParams.get("archived"),"false");return Response.json({success:true,data:[item],meta});}
  if(path==="/api/v1/seller/listings"&&method==="POST"){assert.deepEqual(JSON.parse(String(init?.body)),input);return Response.json({success:true,data:{...item,status:"pending"}});}
  if(path.endsWith("/seller/listings/"+id)){if(method==="PATCH")assert.deepEqual(JSON.parse(String(init?.body)),{price:2000});if(method==="DELETE")assert.equal(init?.body,undefined);return Response.json({success:true,data:method==="DELETE"?{...item,isArchived:true}:item,changed:true});}
  if(path==="/api/v1/users/me/business"){if(method==="PATCH")assert.deepEqual(JSON.parse(String(init?.body)),business);return Response.json({success:true,data:business});}
  if(path==="/api/v1/uploads/product"){assert.ok(init?.body instanceof FormData);assert.ok(init.body.get("image"));return Response.json({success:true,data:{id:mediaId,purpose:"product",url:item.images[0]}});}
  if(path==="/api/v1/payments/sales"){return Response.json({success:true,data:[],meta:{...meta,total:0,totalPages:0}});}
  throw Error("Unexpected path: "+path);
 };
 try {
  assert.equal((await getSellerAnalytics(6)).summary.totalListings,1);
  assert.equal((await getSellerListings({page:1,q:"",archived:false})).data[0].id,id);
  assert.equal((await getSellerListing(id)).sellerId,"seller-1");
  assert.equal((await createSellerListing(input)).status,"pending");assert.equal((await updateSellerListing(id,{price:2000})).changed,true);
  assert.equal((await archiveSellerListing(id)).data.isArchived,true);
  assert.equal((await getActiveCategories())[0].id,categoryId);
  assert.equal((await getSellerBusiness()).businessName,business.businessName);
  assert.deepEqual(await updateSellerBusiness(business),business);
  assert.equal((await uploadProductImage(new File(["a"],"shoe.png",{type:"image/png"}))).id,mediaId);
  assert.equal((await getSellerPayments(1)).data.length,0);
  assert.equal(calls.length,10);
 }finally{globalThis.fetch=old;}
});
test("invalid input and failed API responses do not invent success",async()=>{
 const old=globalThis.fetch;let calls=0;
 globalThis.fetch=async(url)=>{calls++;return String(url).endsWith("/api/auth/token")?Response.json({token:"abc.def.ghi"}):Response.json({success:false},{status:403});};
 try{await assert.rejects(()=>createSellerListing({...input,price:-1}));assert.throws(()=>archiveSellerListing("../users"));assert.equal(calls,0);await assert.rejects(()=>getSellerListing(id),/access/i);assert.equal(calls,2);}finally{globalThis.fetch=old;}
});
