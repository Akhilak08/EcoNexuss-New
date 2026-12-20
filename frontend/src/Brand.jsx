import React, { useId } from 'react';

export function BrandMark({size=40}) {
  const id=useId().replace(/[^a-zA-Z0-9_-]/g,'');
  return <svg className="nexus-mark" width={size} height={size} viewBox="0 0 48 48" aria-hidden="true">
    <defs><linearGradient id={id} x1="0" y1="0" x2="1" y2="1"><stop stopColor="#d6edaa"/><stop offset="1" stopColor="#75c998"/></linearGradient></defs>
    <rect x="1" y="1" width="46" height="46" rx="15" fill="#174532"/>
    <path d="M9 31c5 7 14 9 22 5 5-2 8-6 10-11" fill="none" stroke="#579a70" strokeWidth="1.5" strokeLinecap="round"/>
    <path d="M24 29C15 25 13 16 17 8c8 2 13 9 11 16l-4 5Z" fill={'url(#'+id+')'}/>
    <path d="M24 29c1-10 8-17 17-18 1 9-4 16-13 19l-4-1Z" fill="#79c893"/>
    <path d="M24 29c-6-1-12-5-16-12 0 9 4 15 13 17l3-5Z" fill="#a6db91"/>
    <path d="M19 13c2 7 4 12 8 17m10-15c-5 5-9 10-13 17" stroke="#245f42" strokeWidth="1.4" strokeLinecap="round" fill="none"/>
    <circle cx="24" cy="32" r="2.7" fill="#e3f5bc" stroke="#174532" strokeWidth="1.2"/>
  </svg>;
}
