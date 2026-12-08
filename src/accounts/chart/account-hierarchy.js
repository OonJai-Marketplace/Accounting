/* Depth and posting permission are independent. Existing chart IDs remain authoritative. */
window.AccountHierarchy=(()=>{
 function path(account,accounts=AccountingStore.accounts){
  const byCode=new Map(accounts.map(a=>[a.code,a])),seen=new Set(),result=[];
  while(account){
   if(seen.has(account.code))throw Error('An account cannot be its own ancestor.');
   seen.add(account.code);result.unshift(account);
   if(!account.parentCode)break;
   account=byCode.get(account.parentCode);
   if(!account)throw Error('The parent account is unavailable. Refresh the accounts.');
  }
  if(result.length>3)throw Error('Accounts support a maximum of three levels.');
  return result;
 }
 function validate(parent,level,existing,accounts=AccountingStore.accounts,currency){
  if(![2,3].includes(level)||!parent||parent.active===false||parent.is_active===false)throw Error('Choose an active parent account.');
  const ancestors=path(parent,accounts);
  if(ancestors.length!==level-1)throw Error('Choose a parent from the preceding account level.');
  if(existing&&ancestors.some(a=>a.code===existing.code))throw Error('An account cannot be its own ancestor.');
  if(existing&&existing.parentCode!==parent.code)throw Error('Keep the existing parent. Create a new account for a different location.');
  if(parent.isPosting!==false&&(level!==3||!parent.subAccountId14285))throw Error('Choose a main grouping account or an existing Level 2 sub-account.');
  if(parent.isPosting!==false&&currency&&currency!==parent.currency)throw Error('A subdivision must use the same currency as its posting parent.');
  return ancestors;
 }
 function parents(level,existing,accounts=AccountingStore.accounts){return accounts.filter(a=>{try{validate(a,level,existing,accounts);return true}catch{return false}})}
 return {path,validate,parents};
})();
