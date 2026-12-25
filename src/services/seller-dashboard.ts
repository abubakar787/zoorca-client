import {z} from "zod";
import {privateRequest,uploadImage} from "@/services/account";
import {siteConfig} from "@/config/site";
import {idSchema,pageMeta} from "@/lib/commerce-model";
import {businessSchema,categoryOptionSchema,listingInputSchema,listingPatchSchema,sellerAnalyticsSchema,sellerListingSchema,sellerStatusSchema,type ListingInput} from "@/lib/seller-dashboard-model";
const wrap=<T extends z.ZodType>(data:T)=>z.object({success:z.literal(true),data});
const json=(body:object,method="POST"):RequestInit=>({method,headers:{"Content-Type":"application/json"},body:JSON.stringify(body)});
const root="/seller/listings";
export async function getSellerAnalytics(months:number, signal?:AbortSignal){
 return (await privateRequest("/analytics/seller?months="+z.number().int().min(1).max(12).parse(months),wrap(sellerAnalyticsSchema),{signal})).data;
}
export function getSellerListings(filters:{page:number;q:string;status?:z.infer<typeof sellerStatusSchema>;archived:boolean},signal?:AbortSignal){
 const params=new URLSearchParams({page:String(z.number().int().positive().parse(filters.page)),limit:"12",q:z.string().trim().max(100).parse(filters.q),archived:String(filters.archived)});
 if(filters.status)params.set("status",sellerStatusSchema.parse(filters.status));
 return privateRequest(root+"?"+params,wrap(z.array(sellerListingSchema)).extend({meta:pageMeta}),{signal});
}
export async function getSellerListing(id:string,signal?:AbortSignal){return (await privateRequest(root+"/"+idSchema.parse(id),wrap(sellerListingSchema),{signal})).data;}
export async function createSellerListing(data:ListingInput){return (await privateRequest(root,wrap(sellerListingSchema),json(listingInputSchema.parse(data)))).data;}
export async function updateSellerListing(id:string,data:Partial<ListingInput>){return privateRequest(root+"/"+idSchema.parse(id),wrap(sellerListingSchema).extend({changed:z.boolean()}),json(listingPatchSchema.parse(data),"PATCH"));}
export function archiveSellerListing(id:string){return privateRequest(root+"/"+idSchema.parse(id),wrap(sellerListingSchema).extend({changed:z.boolean()}),{method:"DELETE"});}
export async function uploadProductImage(file:File){const result=await uploadImage(file,"product");if(!result.url||!/^https:\/\//i.test(result.url))throw Error("The upload has no public HTTPS URL.");return {id:result.id,url:result.url};}
export async function getActiveCategories(signal?:AbortSignal){
 const schema=wrap(z.array(categoryOptionSchema)).extend({meta:pageMeta});
 const results:z.infer<typeof categoryOptionSchema>[]=[];
 for(let page=1;page<=10;page++){
  const response=await fetch(siteConfig.apiOrigin+"/api/v1/categories?page="+page+"&limit=50",{signal,cache:"no-store",credentials:"omit"});
  if(!response.ok)throw Error("Could not load categories.");
  const parsed=schema.parse(await response.json());results.push(...parsed.data);
  if(page>=parsed.meta.totalPages)return [...new Map(results.map(v=>[v.id,v])).values()];
 }
 throw Error("Category catalogue exceeds the supported selection size.");
}
const businessResponse=wrap(z.object({businessName:z.string(),businessDescription:z.string()}));
export async function getSellerBusiness(signal?:AbortSignal){return (await privateRequest("/users/me/business",businessResponse,{signal})).data;}
export async function updateSellerBusiness(data:z.input<typeof businessSchema>){return (await privateRequest("/users/me/business",businessResponse,json(businessSchema.parse(data),"PATCH"))).data;}
