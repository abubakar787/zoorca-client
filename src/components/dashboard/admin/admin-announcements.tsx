"use client";
import {useEffect,useRef,useState,type FormEvent} from "react";
import {useQueryClient} from "@tanstack/react-query";
import {Plus} from "lucide-react";
import {toast} from "sonner";
import {Button} from "@/components/ui/button";
import {Input} from "@/components/ui/input";
import {FormError} from "@/components/account/fields";
import {AdminList,Status,selectClass,useConfirmation} from "./admin-ui";
import {useAdminProfile} from "./admin-shell";
import {getAnnouncements,saveAnnouncement,hideAnnouncement} from "@/services/announcements";
import {announcementHref,announcementInput,dateTimeToIso,toLocalDateTime,type Announcement} from "@/lib/announcement-model";
const field="block space-y-1.5 text-sm font-semibold";
export function AdminAnnouncements(){
 const [editor,setEditor]=useState<Announcement|true|null>(null);
 const admin=useAdminProfile(),client=useQueryClient();
 const {dialog,setConfirm}=useConfirmation();
 return <><AdminList name="Announcements" description="Publish and schedule messages in the global latest-arrivals marquee. Product arrivals remain automatic." fields={[{key:"q",label:"Message"},{key:"visibility",label:"Visibility",options:["active","hidden"]}]} fetcher={getAnnouncements} extra={<Button onClick={()=>setEditor(true)}><Plus size={16}/> New announcement</Button>} columns={[
 {label:"Message",render:a=><div className="space-y-1"><p className="whitespace-normal break-words font-semibold">{a.message}</p><p className="text-xs text-muted-foreground">{a.href??"No destination"}</p></div>},
 {label:"State",render:a=><Status value={a.state}/>},
 {label:"Priority",render:a=>a.priority},
 {label:"Schedule (UTC)",render:a=><div className="space-y-1 text-xs"><p>From: {a.startsAt?.replace("T"," ").slice(0,16)??"Immediately"}</p><p>Until: {a.endsAt?.replace("T"," ").slice(0,16)??"No expiry"}</p></div>},
 {label:"Actions",render:a=><div className="flex gap-2"><Button variant="outline" size="sm" onClick={()=>setEditor(a)}>Edit</Button>{a.isActive&&<Button variant="outline" size="sm" onClick={()=>setConfirm({title:"Hide announcement?",description:"This removes the message from the public feed without deleting its history.",label:"Hide",perform:()=>hideAnnouncement(a.id,a.revision)})}>Hide</Button>}</div>}
 ]}/>{editor&&<AnnouncementEditor item={editor===true?undefined:editor} onClose={()=>setEditor(null)} onSaved={()=>{setEditor(null);void client.invalidateQueries({queryKey:["private","admin",admin.id]});void client.invalidateQueries({queryKey:["public","product-updates"]});}}/>}{dialog()}</>;
}
function AnnouncementEditor({item,onClose,onSaved}:{item?:Announcement;onClose:()=>void;onSaved:()=>void}){
 const ref=useRef<HTMLDialogElement>(null),lock=useRef(false);
 const [message,setMessage]=useState(item?.message??""),[href,setHref]=useState<string>(item?.href??""),[priority,setPriority]=useState(String(item?.priority??0)),[active,setActive]=useState(item?.isActive??false),[start,setStart]=useState(toLocalDateTime(item?.startsAt)),[end,setEnd]=useState(toLocalDateTime(item?.endsAt)),[busy,setBusy]=useState(false),[error,setError]=useState("");
 useEffect(()=>{const el=ref.current;if(el&&!el.open)el.showModal();return()=>{if(el?.open)el.close();};},[]);
 async function save(e:FormEvent){
  e.preventDefault();if(lock.current)return;setError("");
  try{
   const raw={message,href:href||null,priority:priority===""?NaN:Number(priority),durationSeconds:item?.durationSeconds??5,isActive:active,startsAt:dateTimeToIso(start),endsAt:dateTimeToIso(end)};
   const parsed=announcementInput.safeParse(raw);if(!parsed.success){setError(parsed.error.issues.map(i=>i.path.join(".")+": "+i.message).join("; "));return;}
   lock.current=true;setBusy(true);const result=await saveAnnouncement(parsed.data,item?{id:item.id,revision:item.revision}:undefined);toast.success("Announcement "+result.state);onSaved();
  }catch(e){setError(e instanceof Error?e.message:"Could not save announcement. Refresh and try again.");}finally{lock.current=false;setBusy(false);}
 }
 return <dialog ref={ref} aria-label={item?"Edit announcement":"Create announcement"} onCancel={e=>{e.preventDefault();if(!busy)onClose();}} className="fixed inset-0 m-auto max-h-[90dvh] w-[calc(100%-2rem)] max-w-xl overflow-y-auto rounded-2xl border bg-card p-6 text-card-foreground backdrop:bg-black/60">
 <h2 className="font-heading text-2xl font-bold">{item?"Edit announcement":"New announcement"}</h2>
 <form onSubmit={save} className="mt-5 space-y-4">
 <label className={field}>Public message<Input value={message} onChange={e=>setMessage(e.target.value)} required maxLength={180} disabled={busy} placeholder="Explore our new arrivals"/><span className="text-xs text-muted-foreground">{message.length}/180. Do not include personal information.</span></label>
 <label className={field}>Link destination<select value={href} onChange={e=>setHref(e.target.value)} disabled={busy} className={selectClass}><option value="">Default browse page</option>{announcementHref.options.map(path=><option key={path} value={path}>{path}</option>)}</select></label>
 <label className={field}>Display priority<Input type="number" min="0" max="1000" step="1" required value={priority} onChange={e=>setPriority(e.target.value)} disabled={busy}/><span className="text-xs text-muted-foreground">Higher priority messages appear first.</span></label>
 <p className="text-xs text-muted-foreground">Schedule uses your device's local time and is stored in UTC. Leave either date empty for no boundary.</p>
 <label className={field}>Start time<Input type="datetime-local" step="1" value={start} onChange={e=>setStart(e.target.value)} disabled={busy}/></label>
 <label className={field}>End time<Input type="datetime-local" step="1" value={end} onChange={e=>setEnd(e.target.value)} disabled={busy}/></label>
 <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={active} onChange={e=>setActive(e.target.checked)} disabled={busy}/> Allow public display during schedule</label>
 <FormError message={error}/><div className="flex flex-wrap justify-end gap-2"><Button variant="outline" type="button" disabled={busy} onClick={onClose}>Cancel</Button><Button type="submit" disabled={busy}>{busy?"Saving…":"Save announcement"}</Button></div></form></dialog>;
}
