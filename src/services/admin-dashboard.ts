import {z} from "zod";
import {privateRequest} from "@/services/account";
import {idSchema,pageMeta} from "@/lib/commerce-model";
import {paymentResultSchema} from "@/lib/payment-model";
import {accountId,adminAnalyticsSchema,adminListingSchema,adminOrderSchema,adminPaymentSchema,adminProfileSchema,adminReviewSchema,applicationAdminSchema,categoryInput,categorySchema,moderationInput,reasonSchema,reviewReasonSchema,userSummarySchema} from "@/lib/admin-dashboard-model";
const envelope=<T extends z.ZodType>(data:T)=>z.object({success:z.literal(true),data});
const list=<T extends z.ZodType>(schema:T)=>envelope(z.array(schema)).extend({meta:pageMeta});
const json=(data:object,method="PATCH"):RequestInit=>({method,headers:{"Content-Type":"application/json"},body:JSON.stringify(data)});
const objectId=(v:string)=>idSchema.parse(v);
const actorId=(v:string)=>accountId.parse(v);
const base="/admin";
export type Filters=Record<string,string|undefined>;
export function adminQuery(page:number,filters:Filters={}){
 const params=new URLSearchParams({page:String(z.number().int().min(1).max(10000).parse(page)),limit:"12"});
 for(const [k,v] of Object.entries(filters)){if(v?.trim()&&k!=="page"&&k!=="limit")params.set(k,v.trim());}
 return "?"+params.toString();
}
export async function getAdminAnalytics(months:number,signal?:AbortSignal){return (await privateRequest("/analytics/admin?months="+z.number().int().min(1).max(12).parse(months),envelope(adminAnalyticsSchema),{signal})).data;}
export function getAdminUsers(page:number,filters:Filters,sellers=false,signal?:AbortSignal){return privateRequest(base+(sellers?"/sellers":"/users")+adminQuery(page,filters),list(userSummarySchema),{signal});}
export async function getAdminUser(id:string,signal?:AbortSignal){return (await privateRequest(base+"/users/"+actorId(id),envelope(adminProfileSchema),{signal})).data;}
export async function promoteSeller(id:string,reason:string){return (await privateRequest(base+"/users/"+actorId(id)+"/promote-seller",envelope(adminProfileSchema),json({reason:reasonSchema.parse(reason)}))).data;}
export async function setUserBan(id:string,isBanned:boolean,reason:string){return (await privateRequest(base+"/users/"+actorId(id)+"/ban",envelope(adminProfileSchema),json({isBanned,reason:reasonSchema.parse(reason)}))).data;}
export async function setSellerSuspension(id:string,sellerSuspended:boolean,reason:string){return (await privateRequest(base+"/sellers/"+actorId(id)+"/suspension",envelope(adminProfileSchema),json({sellerSuspended,reason:reasonSchema.parse(reason)}))).data;}
export function getApplications(page:number,filters:Filters,signal?:AbortSignal){return privateRequest(base+"/seller-applications"+adminQuery(page,filters),list(applicationAdminSchema),{signal});}
export async function getAdminApplication(id:string,signal?:AbortSignal){return (await privateRequest(base+"/seller-applications/"+objectId(id),envelope(applicationAdminSchema),{signal})).data;}
export async function getApplicationDocument(id:string){
 const data=(await privateRequest(base+"/seller-applications/"+objectId(id)+"/document",envelope(z.object({url:z.string().url(),expiresInSeconds:z.number().int().positive().max(120)})))).data;
 const u=new URL(data.url);if(u.protocol!=="https:"||u.username||u.password)throw Error("Unexpected verification document address");
 return data;
}
export async function decideApplication(id:string,decision:"approved"|"rejected",reason:string){return (await privateRequest(base+"/seller-applications/"+objectId(id)+"/review",envelope(applicationAdminSchema),json({decision:z.enum(["approved","rejected"]).parse(decision),reason:reasonSchema.parse(reason)}))).data;}
export function getAdminListings(page:number,filters:Filters,signal?:AbortSignal){return privateRequest(base+"/listings"+adminQuery(page,filters),list(adminListingSchema),{signal});}
export async function getAdminListing(id:string,signal?:AbortSignal){return (await privateRequest(base+"/listings/"+objectId(id),envelope(adminListingSchema),{signal})).data;}
export async function moderateListing(id:string,input:z.input<typeof moderationInput>){return (await privateRequest(base+"/listings/"+objectId(id)+"/moderation",envelope(adminListingSchema),json(moderationInput.parse(input)))).data;}
export async function featureListing(id:string,isFeatured:boolean,revision:number){return (await privateRequest(base+"/listings/"+objectId(id)+"/featured",envelope(adminListingSchema),json({isFeatured,revision:z.number().int().positive().parse(revision)}))).data;}
export function getAdminCategories(page:number,filters:Filters,signal?:AbortSignal){return privateRequest(base+"/categories"+adminQuery(page,filters),list(categorySchema),{signal});}
export async function saveCategory(input:z.input<typeof categoryInput>,id?:string){return (await privateRequest(base+"/categories"+(id?"/"+objectId(id):""),envelope(categorySchema),json(categoryInput.parse(input),id?"PATCH":"POST"))).data;}
export function removeCategory(id:string){return privateRequest(base+"/categories/"+objectId(id),envelope(z.object({id:idSchema,deleted:z.literal(true)})),{method:"DELETE"});}
export function getAdminOrders(page:number,filters:Filters,signal?:AbortSignal){return privateRequest(base+"/orders"+adminQuery(page,filters),list(adminOrderSchema),{signal});}
export async function getAdminOrder(id:string,signal?:AbortSignal){return (await privateRequest(base+"/orders/"+objectId(id),envelope(adminOrderSchema),{signal})).data;}
export async function expireReservation(id:string){return (await privateRequest(base+"/orders/"+objectId(id)+"/expire",envelope(adminOrderSchema),json({}))).data;}
export function getAdminTransactions(page:number,filters:Filters,signal?:AbortSignal){return privateRequest(base+"/transactions"+adminQuery(page,filters),list(adminPaymentSchema),{signal});}
export function expirePaymentAttempt(id:string){return privateRequest(base+"/transactions/"+objectId(id)+"/expire",paymentResultSchema,json({},"POST"));}
export async function refundStripe(id:string){return (await privateRequest(base+"/transactions/"+objectId(id)+"/refund",envelope(z.object({orderId:idSchema,transactionId:z.string(),provider:z.literal("stripe"),currency:z.literal("BDT"),amount:z.number().nonnegative(),paymentStatus:z.string(),refundStatus:z.enum(["requested","processing","review_required","succeeded"])})),json({},"POST"))).data;}
export function getAdminReviews(page:number,filters:Filters,signal?:AbortSignal){return privateRequest(base+"/reviews"+adminQuery(page,filters),list(adminReviewSchema),{signal});}
export async function removeReview(id:string,reason:string){return (await privateRequest(base+"/reviews/"+objectId(id),envelope(adminReviewSchema),json({reason:reviewReasonSchema.parse(reason)},"DELETE"))).data;}
