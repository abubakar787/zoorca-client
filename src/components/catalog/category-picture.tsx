"use client";
import Image from "next/image";
import {useState} from "react";
import {ImageOff} from "lucide-react";
import {categoryPicture,type PublicCategory} from "@/lib/public-marketplace-model";
export function CategoryPicture({category,sizes="(max-width:640px) 50vw, 20vw"}:{category:PublicCategory;sizes?:string}){
 const src=categoryPicture(category);
 const [failed,setFailed]=useState<string|null>(null);
 return src&&failed!==src?<Image src={src} alt={category.name+" collection"} fill sizes={sizes} unoptimized={src.startsWith("https:")} onError={()=>setFailed(src)} className="object-cover transition-transform duration-500 group-hover:scale-105 motion-reduce:transform-none"/>:<div className="grid h-full place-items-center text-muted-foreground"><ImageOff className="size-7" aria-hidden="true"/></div>;
}
