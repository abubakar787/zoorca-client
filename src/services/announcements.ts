import {z} from "zod";
import {privateRequest} from "@/services/account";
import {announcementInput,announcementRow,announcementId,type AnnouncementInput} from "@/lib/announcement-model";
import {pageMeta} from "@/lib/commerce-model";
import {adminQuery,type Filters} from "@/services/admin-dashboard";
const root="/admin/product-updates";
const envelope=z.object({success:z.literal(true),data:announcementRow});
const list=z.object({success:z.literal(true),data:z.array(announcementRow),meta:pageMeta});
export function getAnnouncements(page:number,filters:Filters,signal?:AbortSignal){return privateRequest(root+adminQuery(page,filters),list,{signal});}
export async function saveAnnouncement(input:AnnouncementInput,current?:{id:string;revision:number}){
 const value=announcementInput.parse(input);
 const body=current?{...value,revision:z.number().int().positive().parse(current.revision)}:value;
 return (await privateRequest(root+(current?"/"+announcementId.parse(current.id):""),envelope,{method:current?"PATCH":"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(body)})).data;
}
export async function hideAnnouncement(id:string,revision:number){
 return (await privateRequest(root+"/"+announcementId.parse(id),envelope,{method:"PATCH",headers:{"Content-Type":"application/json"},body:JSON.stringify({revision:z.number().int().positive().parse(revision),isActive:false})})).data;
}
