import { z } from "zod";
import { listingSchema } from "@/types/catalog";
import { collections } from "@/config/navigation";

export const publicSlug = z.string().min(2).max(100).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);
export const publicSellerId = z.string().min(1).max(128).regex(/^[a-zA-Z0-9_-]+$/);
export const publicListingId = z.string().regex(/^[a-f0-9]{24}$/i);
export const publicMeta = z.object({page:z.number().int().positive(),limit:z.number().int().positive(),total:z.number().int().nonnegative(),totalPages:z.number().int().nonnegative()});
export const publicCategory = z.object({id:publicListingId,name:z.string(),slug:publicSlug,description:z.string(),imageUrl:z.string().nullable(),isActive:z.literal(true)});
export const publicCategories = z.object({success:z.literal(true),data:z.array(publicCategory),meta:publicMeta});
export const publicCategoryDetail = z.object({success:z.literal(true),data:publicCategory});
export const publicStore = z.object({success:z.literal(true),seller:z.object({id:publicSellerId,name:z.string()}),data:z.array(listingSchema),meta:publicMeta});
export const publicReview = z.object({id:publicListingId,rating:z.number().int().min(1).max(5),comment:z.string(),reviewerName:z.literal("Verified buyer"),verifiedPurchase:z.literal(true),createdAt:z.string()});
export const publicReviews = z.object({success:z.literal(true),data:z.array(publicReview),meta:publicMeta,summary:z.object({totalReviews:z.number().int().nonnegative(),averageRating:z.number().min(1).max(5).nullable(),distribution:z.array(z.object({rating:z.number().int().min(1).max(5),count:z.number().int().nonnegative()}))})});
export type PublicCategory = z.infer<typeof publicCategory>;
export type PublicReview = z.infer<typeof publicReview>;

export const categoryPath = (slug:string) => "/categories/"+encodeURIComponent(publicSlug.parse(slug));
export const sellerPath = (id:string) => "/seller/"+encodeURIComponent(publicSellerId.parse(id));
export function categoryPicture(category:PublicCategory):string|null {
  if(category.imageUrl){try{const u=new URL(category.imageUrl);if(u.protocol==="https:"&&!u.username&&!u.password&&!/(^|\.)r2\.cloudflarestorage\.com$/i.test(u.hostname)&&![...u.searchParams.keys()].some(k=>/^x-amz-|^signature$|^token$|^access_token$/i.test(k)))return u.href;}catch{/* use brand photo */}}
  return collections.find(c=>c.slug===category.slug)?.image??null;
}
/** Keep brand category order without inventing inactive or nonexistent categories. */
export function orderedCategories(categories:PublicCategory[]) {
  const rank=new Map<string,number>(collections.map((c,index)=>[c.slug,index]));
  return [...categories].sort((a,b)=>(rank.get(a.slug)??100)-(rank.get(b.slug)??100)||a.name.localeCompare(b.name));
}
