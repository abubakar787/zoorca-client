import {test} from "node:test";
import assert from "node:assert/strict";
import {buyerAnalyticsSchema, notificationSchema, barPercent, notificationHref} from "@/lib/buyer-dashboard-model";
import {safeReturnTo} from "@/lib/auth-model";
import {getBuyerAnalytics,getMyReviews,getNotifications,getUnreadCount,markNotificationRead,markAllNotificationsRead} from "@/services/buyer-dashboard";
const id="6b2e7dc5523862cca3c1c4ce";
const timestamp="2026-12-26T00:00:00.000Z";
const summary={totalOrders:2,totalSpentMinor:120000,totalSpent:1200,verifiedPaidOrders:1,refundMarkedOrders:0,unverifiedPaidOrders:0,wishlistCount:3};
const analytics={currency:"BDT",timeZone:"Asia/Dhaka",asOf:timestamp,months:1,salesBasis:"currently_verified_paid_gmv",summary,orderStatusDistribution:[{status:"delivered",count:1},{status:"pending",count:1}],paymentStatusDistribution:[{status:"paid",count:1}],monthly:[{month:"2026-12",orders:2,verifiedPaidOrders:1,paidAmountMinor:120000,paidAmount:1200}],recentOrders:[{id,orderNumber:"Z-1",listingId:id,title:"New shoes",amountMinor:120000,amount:1200,currency:"BDT",status:"delivered",paymentStatus:"paid",verifiedPaid:true,createdAt:timestamp}],recentReviews:[]};
const notification={id,type:"payment_success",title:"Payment successful",message:"Verified by backend",resourceType:"order",resourceId:id,isRead:false,readAt:null,createdAt:timestamp};
const meta={page:1,limit:12,total:1,totalPages:1};
test("analytics schema accepts database-backed values and rejects missing/negative totals",()=>{
 assert.equal(buyerAnalyticsSchema.parse(analytics).summary.totalSpent,1200);
 assert.equal(buyerAnalyticsSchema.safeParse({...analytics,summary:{...summary,totalOrders:-1}}).success,false);
 assert.equal(buyerAnalyticsSchema.safeParse({...analytics,summary:undefined}).success,false);
 assert.equal(buyerAnalyticsSchema.safeParse({...analytics,monthly:[{...analytics.monthly[0],month:"2026-19"}]}).success,false);
});
test("zero-valued and extreme charts are bounded",()=>{
 assert.equal(barPercent(0,0),0);assert.equal(barPercent(2,4),50);assert.equal(barPercent(8,4),100);assert.equal(barPercent(-1,4),0);assert.equal(barPercent(Infinity,4),0);
});
test("buyer login redirects only to approved internal routes",()=>{
 for(const route of ["","/orders","/wishlist","/payments","/reviews","/notifications","/profile","/become-seller","/orders/"+id])assert.equal(safeReturnTo("/dashboard/user"+route),"/dashboard/user"+route);
 for(const route of ["//external.example","https://external.example","/dashboard/user/anything","/dashboard/user/orders/invalid","/dashboard/user#x"])assert.equal(safeReturnTo(route),"/account");
});
test("notification links are restricted to buyer-side events and valid IDs",()=>{
 const n=notificationSchema.parse(notification);
 assert.equal(notificationHref(n),"/dashboard/user/orders/"+id);
 assert.equal(notificationHref({...n,type:"seller_application",resourceType:"sellerApplication"}),"/dashboard/user/become-seller");
 assert.equal(notificationHref({...n,type:"paid_order_received"}),null);
 assert.equal(notificationHref({...n,type:"order_delivered"}),null);
 assert.equal(notificationHref({...n,resourceId:null}),null);
 assert.equal(notificationSchema.safeParse({...notification,resourceId:"https://evil.test"}).success,false);
});
test("buyer APIs use authenticated exact server routes, never send user ID or totals",async()=>{
 const old=globalThis.fetch;const paths:string[]=[];
 globalThis.fetch=async(input,init)=>{
  const url=new URL(String(input));const path=url.pathname+url.search;
  if(path==="/api/auth/token"){assert.equal(init?.credentials,"include");return Response.json({token:"abc.def.ghi"});}
  paths.push(path);assert.equal(new Headers(init?.headers).get("Authorization"),"Bearer abc.def.ghi");assert.equal(init?.cache,"no-store");assert.equal(init?.body,undefined);
  if(path==="/api/v1/analytics/user?months=1")return Response.json({success:true,data:analytics});
  if(path==="/api/v1/reviews/me?page=1&limit=12")return Response.json({success:true,data:[{id,orderId:id,rating:5,comment:"Excellent",isRemoved:false,createdAt:timestamp}],meta});
  if(path==="/api/v1/notifications?page=1&limit=12&status=unread")return Response.json({success:true,data:[notification],meta:{...meta,unreadCount:1}});
  if(path==="/api/v1/notifications/count")return Response.json({success:true,data:{unreadCount:1}});
  if(path==="/api/v1/notifications/"+id+"/read"){assert.equal(init?.method,"PATCH");return Response.json({success:true,data:{...notification,isRead:true,readAt:timestamp},changed:true});}
  if(path==="/api/v1/notifications/read-all"){assert.equal(init?.method,"PATCH");return Response.json({success:true,data:{updatedCount:1}});}
  throw Error("Unexpected path "+path);
 };
 try {
  assert.equal((await getBuyerAnalytics(1)).summary.totalOrders,2);
  assert.equal((await getMyReviews(1)).data[0].rating,5);
  assert.equal((await getNotifications(1,"unread")).meta.unreadCount,1);
  assert.equal(await getUnreadCount(),1);
  assert.equal((await markNotificationRead(id)).data.isRead,true);
  assert.equal((await markAllNotificationsRead()).data.updatedCount,1);
  assert.equal(paths.length,6);await assert.rejects(()=>getBuyerAnalytics(13));assert.equal(paths.length,6);
 }finally{globalThis.fetch=old;}
});
test("invalid notification IDs, API errors, and malformed responses do not create fake data",async()=>{
 const old=globalThis.fetch;let calls=0;
 globalThis.fetch=async(input)=>{calls++;return String(input).endsWith("/api/auth/token")?Response.json({token:"abc.def.ghi"}):Response.json({success:true,data:{}});};
 try{assert.throws(()=>markNotificationRead("../users"));assert.equal(calls,0);await assert.rejects(()=>getBuyerAnalytics(6),/Unexpected account data/);assert.equal(calls,2);}finally{globalThis.fetch=old;}
});
