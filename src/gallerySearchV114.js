// R33: search real, already-actionable catalog rows; never invent model aliases or geometry.
const normalize=value=>String(value??'').normalize('NFKC').toLocaleLowerCase('en-US').replace(/\bfefco(?=\d)/g,'fefco ').replace(/[^\p{L}\p{N}]+/gu,' ').trim().replace(/\s+/gu,' ');
export function gallerySearchQueryV114(value){
 const raw=String(value??'').trim(),query=normalize(raw);
 return {raw,query,tokens:query?query.split(' '):[]};
}
export function gallerySearchRankV114(row,parsed){
 if(!parsed.raw)return 0;
 if(!parsed.tokens.length)return -1;
 const exact=[row.id,row.code,[row.standard,row.code].join(' '),row.name,row.nameZh].map(normalize);
 const material=row.materialFamily==='corrugated'?'瓦楞纸 瓦楞 corrugated':row.materialFamily==='paperboard'?'卡纸 paperboard':'';
 const searchable=normalize([row.id,row.name,row.nameZh,row.code,row.standard,row.category,row.materialLabel,row.materialFamily,material,...(row.tags||[])].join(' '));
 if(!parsed.tokens.every(t=>searchable.includes(t)))return -1;
 return exact.includes(parsed.query)?2:1;
}
