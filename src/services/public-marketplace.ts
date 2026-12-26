import {z} from "zod";
import {siteConfig} from "@/config/site";
import {publicCategories,publicCategoryDetail,publicStore,publicReviews,publicSlug,publicSellerId,publicListingId,publicReview} from "@/lib/public-marketplace-model";
const integer=z.number().int().min(1).max(10000);
async function read<T>(path:string,schema:z.ZodType<T>,signal?:AbortSignal){
 const res=await fetch(siteConfig.apiOrigin+"/api/v1"+path,{cache:"no-store",credentials:"omit",headers:{Accept:"application/json"},signal:signal&&typeof AbortSignal.any==="function"?AbortSignal.any([signal,AbortSignal.timeout(20000)]):signal??AbortSignal.timeout(20000)});
 if(!res.ok)throw new Error(res.status===404?"This record is no longer publicly available.":"Could not load marketplace data.");
 return schema.parse(await res.json());
}
export const getPublicCategories=(page=1,signal?:AbortSignal)=>read("/categories?page="+integer.parse(page)+"&limit=50",publicCategories,signal);
export const getPublicCategory=(slug:string,signal?:AbortSignal)=>read("/categories/"+publicSlug.parse(slug),publicCategoryDetail,signal);
export const getPublicStore=(id:string,page=1,signal?:AbortSignal)=>read("/sellers/"+publicSellerId.parse(id)+"/store?page="+integer.parse(page)+"&limit=12&sort=newest",publicStore,signal);
export const getPublicReviews=(kind:"listing"|"seller",id:string,page=1,signal?:AbortSignal)=>read((kind==="listing"?"/reviews/listings/"+publicListingId.parse(id):"/sellers/"+publicSellerId.parse(id)+"/reviews")+"?page="+integer.parse(page)+"&limit=6",publicReviews,signal);
export const getCommunityReviews=(signal?:AbortSignal)=>read("/reviews/community?limit=3",z.object({success:z.literal(true),data:z.array(publicReview).max(6)}),signal);
export async function recordPublicView(id:string){
 const res=await fetch(siteConfig.apiOrigin+"/api/v1/listings/"+publicListingId.parse(id)+"/view",{method:"POST",cache:"no-store",credentials:"omit",signal:AbortSignal.timeout(10000)});
 if(!res.ok)throw new Error("View not recorded");
}
