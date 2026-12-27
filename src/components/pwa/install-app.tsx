"use client";
import {useEffect,useRef,useState} from "react";
import {Download} from "lucide-react";
type InstallEvent=Event&{prompt:()=>Promise<void>;userChoice:Promise<{outcome:"accepted"|"dismissed"}>};
export function InstallApp(){
 const [prompt,setPrompt]=useState<InstallEvent|null>(null),[installed,setInstalled]=useState(false),[showHelp,setShowHelp]=useState(false);
 const installing=useRef(false);
 const [busy,setBusy]=useState(false);
 useEffect(()=>{
  if(process.env.NODE_ENV!=="production"||!window.isSecureContext||!("serviceWorker" in navigator))return;
  const onPrompt=(event:Event)=>{event.preventDefault();setPrompt(event as InstallEvent);};
  const onInstalled=()=>{setInstalled(true);setPrompt(null);setShowHelp(false);};
  const standalone=window.matchMedia("(display-mode: standalone)");
  setInstalled(standalone.matches);
  window.addEventListener("beforeinstallprompt",onPrompt);
  window.addEventListener("appinstalled",onInstalled);
  // Fetch the current worker script rather than retaining a stale offline policy.
  void navigator.serviceWorker.register("/sw.js",{scope:"/",updateViaCache:"none"})
   .then(registration=>registration.update())
   .catch(()=>{/* Website still works normally without install support. */});
  return()=>{window.removeEventListener("beforeinstallprompt",onPrompt);window.removeEventListener("appinstalled",onInstalled);};
 },[]);
 async function install(){
  if(installing.current)return;
  if(!prompt){setShowHelp(v=>!v);return;}
  installing.current=true;setBusy(true);
  try{await prompt.prompt();const result=await prompt.userChoice;if(result.outcome==="accepted")setInstalled(true);}
  catch{setShowHelp(true);}
  finally{setPrompt(null);installing.current=false;setBusy(false);}
 }
 if(installed||process.env.NODE_ENV!=="production")return null;
 return <div className="space-y-2"><button type="button" onClick={()=>void install()} disabled={busy} aria-busy={busy} className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-white/30 px-3 py-2 text-sm font-semibold text-white hover:bg-white/10"><Download className="size-4"/> {busy?"Installing…":"Install Zoorca"}</button>{showHelp&&<p role="status" className="max-w-xs text-xs leading-relaxed text-white/80">If your browser supports it, open its menu and choose Install app or Add to Home Screen. On iPhone use Safari’s Share menu. Availability depends on your device and browser.</p>}</div>;
}
