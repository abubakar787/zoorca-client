import {z} from "zod";
export const announcementHref=z.enum(["/listings","/categories","/become-seller","/about","/contact"]);
export const announcementId=z.string().regex(/^[a-f0-9]{24}$/i);
const instant=z.string().datetime({offset:true}).nullable();
const fields={
 message:z.string().trim().min(3).max(180).refine(v=>!/[<>\u0000-\u001f\u007f]/u.test(v),"Enter one line of plain text"),
 href:announcementHref.nullable(),priority:z.number().int().min(0).max(1000),durationSeconds:z.number().int().min(3).max(20),
 isActive:z.boolean(), startsAt:instant,endsAt:instant,
};
export const announcementInput=z.strictObject(fields).refine(x=>!x.startsAt||!x.endsAt||Date.parse(x.startsAt)<Date.parse(x.endsAt),{path:["endsAt"],message:"End must be after start"});
export const announcementRow=z.object({...fields,id:announcementId,revision:z.number().int().positive(),state:z.enum(["live","scheduled","expired","hidden"]),createdAt:z.string(),updatedAt:z.string()});
export type Announcement=z.infer<typeof announcementRow>;
export type AnnouncementInput=z.input<typeof announcementInput>;
export const toLocalDateTime=(value:string|null|undefined)=>{
 if(!value)return "";
 const d=new Date(value);if(!Number.isFinite(d.getTime()))return "";
 const pad=(v:number)=>String(v).padStart(2,"0");
 return d.getFullYear()+"-"+pad(d.getMonth()+1)+"-"+pad(d.getDate())+"T"+pad(d.getHours())+":"+pad(d.getMinutes())+":"+pad(d.getSeconds());
};
export function dateTimeToIso(value:string){
 if(!value)return null;
 const d=new Date(value);if(!Number.isFinite(d.getTime()))throw Error("Invalid schedule date");
 if(toLocalDateTime(d.toISOString())!== (value.length===16?value+":00":value))throw Error("Invalid local date/time");
 return d.toISOString();
}
