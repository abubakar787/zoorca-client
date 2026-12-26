import {test} from "node:test";
import assert from "node:assert/strict";
import {adminAnalyticsSchema,adminListingSchema,adminOrderSchema,adminPaymentSchema,categoryInput,canRefund,isAdmin,moderationInput,publicHttps} from "@/lib/admin-dashboard-model";
import {safeReturnTo,type Profile} from "@/lib/auth-model";
import {getAdminAnalytics,getAdminUsers,getAdminListings,getAdminTransactions,getApplicationDocument,decideApplication,moderateListing,saveCategory,removeCategory,refundStripe,setUserBan,adminQuery} from "@/services/admin-dashboard";
const id="6b2e7dc5523862cca3c1c4ce",id2="6b2e7dc5523862cca3c1c4cf",ts="2026-12-26T00:00:00.000Z";
const profile:Profile={id:"admin-a",name:"Admin",email:"admin@example.test",image:null,phone:null,address:null,role:"admin",sellerStatus:null,sellerSuspended:false,isBanned:false};
const listing={id,sellerId:"seller-a",title:"Brown shoe",description:"Premium leather shoes",categoryId:id2,category:"Footwear",categorySlug:"footwear",seller:{id:"seller-a",name:"Seller"},price:1000,currency:"BDT",condition:"new",location:"Cumilla",images:["https://example.test/shoe.webp"],mediaIds:[id2],sizes:[],colors:[],status:"pending",isFeatured:false,views:0,isArchived:false,isReserved:false,moderationReason:null,revision:1,createdAt:ts,updatedAt:ts};
const order=adminOrderSchema.parse({id,listingId:id2,orderNumber:"Z-1",buyerId:"buyer-a",buyerName:"Buyer",sellerId:"seller-a",amount:1000,currency:"BDT",status:"confirmed",paymentStatus:"paid",refundPending:false,listingSnapshot:{title:"Brown shoe",images:[],sellerName:"Seller",price:1000},reservationExpiry:ts,reservationExpired:false,createdAt:ts});
const payment=adminPaymentSchema.parse({id:id2,transactionId:"txn-01",orderId:id,buyerId:"buyer-a",sellerId:"seller-a",provider:"stripe",amount:1000,currency:"BDT",status:"paid",createdAt:ts,paidAt:ts,expiresAt:ts,verifiedAt:ts,requiresReview:false});
const app={id,userId:"buyer-a",applicantName:"Buyer",applicantEmail:"buyer@example.test",businessName:"Fashion business",description:"A local shop",status:"pending",hasVerificationDocument:true,reviewedAt:null,rejectionReason:null,createdAt:ts};
const category={name:"Footwear",slug:"footwear",description:"Shoes",imageUrl:"https://example.test/category.webp",isActive:true};
const summary={totalUsers:4,buyers:2,admins:1,totalSellers:1,pendingSellerAccounts:0,approvedSellerAccounts:1,activeApprovedSellers:1,bannedUsers:0,suspendedSellers:0,totalListings:1,activeListings:0,pendingListings:1,soldListings:0,rejectedListings:0,archivedListings:0,totalOrders:1,verifiedPaidOrders:1,totalSalesAmount:1000,totalSalesAmountMinor:100000,pendingShipments:1,pendingApplications:1,approvedApplications:1,rejectedApplications:0,totalApplications:2,refundMarkedOrders:0,unverifiedPaidOrders:0};
const analytics={currency:"BDT",timeZone:"Asia/Dhaka",asOf:ts,months:6,salesBasis:"currently_verified_paid_gmv",summary,listingStatusDistribution:[],orderStatusDistribution:[],applicationStatusDistribution:[],paymentStatusDistribution:[],paymentMethodBreakdown:[],monthly:[],popularCategories:[],categorySales:[],recentOrders:[]};
const meta={page:1,limit:12,total:1,totalPages:1};
test("administrator only and internal login destinations",()=>{
 assert.equal(isAdmin(profile),true);assert.equal(isAdmin({...profile,isBanned:true}),false);assert.equal(isAdmin({...profile,role:"seller"}),false);
 for(const route of ["","/users","/users/buyer-a","/applications","/applications/"+id,"/listings/"+id,"/orders/"+id,"/transactions","/reviews","/categories","/profile"])assert.equal(safeReturnTo("/dashboard/admin"+route),"/dashboard/admin"+route);
 assert.equal(safeReturnTo("/dashboard/admin/orders/invalid"),"/account");assert.equal(safeReturnTo("//evil.test"),"/account");
});
test("validate financial metrics, listing schemas and immutable revision moderation",()=>{
 assert.equal(adminAnalyticsSchema.parse(analytics).summary.totalSalesAmount,1000);
 assert.equal(adminAnalyticsSchema.safeParse({...analytics,summary:{...summary,totalSalesAmount:-1}}).success,false);
 assert.equal(adminListingSchema.parse(listing).revision,1);
 assert.equal(moderationInput.safeParse({decision:"approved",revision:1}).success,true);
 assert.equal(moderationInput.safeParse({decision:"rejected",revision:1}).success,false);
 assert.equal(moderationInput.safeParse({decision:"approved",revision:1,status:"active"}).success,false);
});
test("categories accept public HTTPS, reject private/signed or unsafe URLs",()=>{
 assert.equal(categoryInput.safeParse(category).success,true);
 for(const url of ["http://example.test/image","https://id.r2.cloudflarestorage.com/image","https://example.test/image?X-Amz-Signature=secret","https://who:pass@example.test/image","javascript:alert(1)"])assert.equal(publicHttps(url),false);
});
test("refund offered only for same verified Stripe unshipped order and allowed reconciliation",()=>{
 assert.equal(canRefund(order,payment),true);
 assert.equal(canRefund({...order,status:"shipped"},payment),false);
 assert.equal(canRefund(order,{...payment,provider:"sslcommerz"}),false);
 assert.equal(canRefund(order,{...payment,verifiedAt:null}),false);
 assert.equal(canRefund(order,{...payment,orderId:id2}),false);
 assert.equal(canRefund({...order,refundPending:true},{...payment,refundStatus:"processing"}),true);
});
test("admin API filters and mutations use authenticated endpoints without actor/amount override",async()=>{
 const old=globalThis.fetch;let count=0;
 globalThis.fetch=async(input,init)=>{
  const u=new URL(String(input)),method=init?.method??"GET",path=u.pathname;
  if(path==="/api/auth/token")return Response.json({token:"abc.def.ghi"});
  count++;assert.equal(new Headers(init?.headers).get("Authorization"),"Bearer abc.def.ghi");assert.equal(init?.cache,"no-store");
  const reply=(data:unknown,withMeta=false)=>Response.json({success:true,data,...(withMeta?{meta}:{})});
  if(path==="/api/v1/analytics/admin")return reply(analytics);
  if(path==="/api/v1/admin/users"){assert.equal(u.searchParams.get("search"),"Buyer");return reply([{...profile,createdAt:ts}],true);}
  if(path==="/api/v1/admin/listings"){assert.equal(u.searchParams.get("sellerId"),"seller-a");return reply([listing],true);}
  if(path==="/api/v1/admin/transactions"){assert.equal(u.searchParams.get("orderId"),id);return reply([payment],true);}
  if(path.endsWith("/document"))return reply({url:"https://example.test/temporary?signature=private",expiresInSeconds:120});
  if(path.endsWith("/review")){assert.deepEqual(JSON.parse(String(init?.body)),{decision:"approved",reason:"Document checked"});return reply({...app,status:"approved"});}
  if(path.endsWith("/moderation")){assert.deepEqual(JSON.parse(String(init?.body)),{decision:"approved",revision:1});return reply({...listing,status:"active"});}
  if(path.endsWith("/categories")&&method==="POST"){assert.deepEqual(JSON.parse(String(init?.body)),category);return reply({...category,id});}
  if(path.endsWith("/categories/"+id)&&method==="DELETE")return reply({id,deleted:true});
  if(path.endsWith("/refund")){assert.deepEqual(JSON.parse(String(init?.body)),{});return reply({orderId:id,transactionId:"txn-01",provider:"stripe",amount:1000,currency:"BDT",paymentStatus:"paid",refundStatus:"processing"});}
  if(path.endsWith("/ban")){assert.deepEqual(JSON.parse(String(init?.body)),{isBanned:true,reason:"Abuse report confirmed"});return reply({...profile,createdAt:ts,isBanned:true});}
  throw Error("Unexpected path "+path);
 };
 try{
  assert.equal((await getAdminAnalytics(6)).summary.totalUsers,4);assert.equal((await getAdminUsers(1,{search:"Buyer"})).data.length,1);
  assert.equal((await getAdminListings(1,{sellerId:"seller-a"})).data[0].id,id);assert.equal((await getAdminTransactions(1,{orderId:id})).data[0].buyerId,"buyer-a");
  assert.equal((await getApplicationDocument(id)).expiresInSeconds,120);assert.equal((await decideApplication(id,"approved","Document checked")).status,"approved");
  assert.equal((await moderateListing(id,{decision:"approved",revision:1})).status,"active");assert.equal((await saveCategory(category)).id,id);assert.equal((await removeCategory(id)).data.deleted,true);
  assert.equal((await refundStripe(id)).refundStatus,"processing");assert.equal((await setUserBan("buyer-a",true,"Abuse report confirmed")).isBanned,true);
  assert.equal(count,11);assert.equal(new URLSearchParams(adminQuery(2,{page:"99",q:" x "}).slice(1)).get("page"),"2");
 }finally{globalThis.fetch=old;}
});
