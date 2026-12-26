"use client";
import {ProfileEditor,PasswordEditor} from "@/components/account/account-page";
import {NotificationsContent} from "../buyer-pages";
import {useAdminProfile} from "./admin-shell";
export function AdminProfile(){const p=useAdminProfile();return <div className="space-y-5"><ProfileEditor profile={p} key={p.id}/><PasswordEditor/></div>;}
export function AdminNotifications(){const p=useAdminProfile();return <NotificationsContent adminView userId={p.id} key={p.id}/>;}
