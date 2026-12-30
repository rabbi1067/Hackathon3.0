const states:Record<string,string>={
  PRIMARY:"মূল",BACKUP:"বিকল্প",PENDING:"অপেক্ষমাণ",SUBMITTED:"জমা হয়েছে",MATCHING:"বাছাই চলছে",
  NOMINATED:"আমন্ত্রণ পাঠানো হয়েছে",ACCEPTED:"গৃহীত",APPROVED:"অনুমোদিত",REJECTED:"প্রত্যাখ্যাত",
  AUTHORITY_REVIEW:"পর্যালোচনায়",WITHDRAWN:"প্রত্যাহৃত",OVERDUE:"সময় পেরিয়েছে",AT_RISK:"জরুরি",
  COMPLETED:"সম্পন্ন",VERIFIED:"যাচাইকৃত", OPEN:"খোলা",RESOLVED:"সমাধান হয়েছে"
};
export function statusLabel(value:string,bn:boolean){
  return (bn && states[value]) || value?.replaceAll("_"," ").toLowerCase();
}
export function examDate(value:string,bn:boolean){
  return new Intl.DateTimeFormat(bn?"bn-BD":"en-GB",{dateStyle:"medium",timeStyle:"short",timeZone:"Asia/Dhaka"}).format(new Date(value));
}
