/* Static application files only. Each release has an isolated cache.
   Never overwrite old version caches: open tabs may still require those bytes. */
const VERSION='143.542',CACHE='ojm-desktop-shell-'+VERSION;
const FILES=[
 "scripts/desktop-status-dock.js?v=143.542",
 "docs/protocols/index.html?v=143.413",
 "docs/protocols/Oon-Jai-Accounting-Protocols.pdf?v=143.387",
 "docs/protocols/topics/C01.pdf?v=143.316",
 "docs/protocols/topics/C02.pdf?v=143.316",
 "docs/protocols/topics/C03.pdf?v=143.316",
 "docs/protocols/topics/C04.pdf?v=143.387",
 "docs/protocols/topics/C05.pdf?v=143.316",
 "docs/protocols/topics/F01.pdf?v=143.316",
 "docs/protocols/topics/F02.pdf?v=143.387",
 "docs/protocols/topics/J01.pdf?v=143.316",
 "docs/protocols/topics/J02.pdf?v=143.387",
 "docs/protocols/topics/J03.pdf?v=143.316",
 "docs/protocols/topics/J04.pdf?v=143.316",
 "docs/protocols/topics/O01.pdf?v=143.316",
 "docs/protocols/topics/O02.pdf?v=143.316",
 "docs/protocols/topics/O03.pdf?v=143.387",
 "docs/protocols/topics/O04.pdf?v=143.316",
 "docs/protocols/topics/O05.pdf?v=143.316",
 "docs/protocols/topics/O06.pdf?v=143.316",
 "docs/protocols/topics/O07.pdf?v=143.316",
 "docs/protocols/topics/P01.pdf?v=143.316",
 "docs/protocols/topics/P02.pdf?v=143.316",
 "docs/protocols/topics/P03.pdf?v=143.316",
 "docs/protocols/topics/P04.pdf?v=143.316",
 "docs/protocols/topics/P05.pdf?v=143.387",
 "docs/protocols/topics/P06.pdf?v=143.316",
 "docs/protocols/topics/P07.pdf?v=143.316",
 "docs/protocols/topics/P08.pdf?v=143.387",
 "docs/protocols/topics/P09.pdf?v=143.316",
 "docs/protocols/topics/P10.pdf?v=143.316",
 "docs/protocols/topics/P11.pdf?v=143.316",
 "docs/protocols/topics/S01.pdf?v=143.387",
 "docs/protocols/topics/S02.pdf?v=143.316",
 "scripts/journal-generator257.js?v=143.527",
 "scripts/upcoming-plans280.js?v=143.531",
 "styles/upcoming-plans280.css?v=143.377",
 "scripts/receipt-workflow245.js?v=143.426",
 "scripts/receipt-phone245.js?v=143.426",
 "scripts/journal-receipts224.js?v=143.494",
 "styles/journal-receipts224.css?v=143.498",
 "scripts/receipt-detector-worker213.js?v=143.213",
 "scripts/receipt-links208.js?v=143.497",
 "scripts/scan-viewer208.js?v=143.499",
 "styles/scan-viewer208.css?v=143.500",
 "manifest.webmanifest",
 "scripts/app-install205.js?v=143.208",
 "styles/app-install205.css?v=143.208",
 "assets/app-icons/accounting-192-v1.png",
 "assets/app-icons/accounting-180-v1.png",
 "assets/app-icons/accounting-512-v1.png",
 "assets/app-icons/accounting-maskable-v1.png",
 "assets/app-icons/accounting-48-v1.png",
 "scripts/receipt-camera209.js?v=143.213",
 "scan.html",
 "scripts/receipt-core202.js?v=143.479",
 "scripts/receipt-pdf202.js?v=143.366",
 "scripts/receipt-scanner202.js?v=143.479",
 "styles/receipt-scanner202.css?v=143.479",
 "assets/vendor/document14285/html2canvas.min.js",
 "assets/vendor/document14285/jspdf.umd.min.js?v=4.2.1",
 "assets/vendor/document14285/jspdf.umd.min.js",
 "scripts/word-of-hope183.js?v=143.479",
 "styles/account-groups143180.css?v=143.491",
 "scripts/organization-zoom143180.js?v=143.180",
 "scripts/account-groups143180.js?v=143.531",
 "scripts/settings-stack143176.js?v=143.479",
 "styles/settings-stack143176.css?v=143.364",
 "scripts/offline-audit143174.js?v=143.527",
 "scripts/receipt-settings.js?v=143.499",
 "scripts/notification-focus143139.js?v=143.375",
 "scripts/operational-reset143108.js?v=143.184",
 "scripts/undo143103.js?v=143.261",
 "scripts/editor-protection14380.js?v=143.494",
 "scripts/font-size14380.js?v=143.364",
 "styles/font-size14380.css?v=143.80",
 "docs/UPDATE-v143.21.md",
 "scripts/hr-calendar14306.js?v=143.527",
 "scripts/desktop14245-1.js?v=143.443",
 "deployment-config.js?v=143.109",
 "scripts/supabase-config.js?v=143.109",
 "scripts/desktop-scale14320.js?v=143.23",
 "styles/desktop-scale14320.css?v=143.20",
 "scripts/installation14320.js?v=143.364",
 "styles/installation14320.css?v=143.119",
 "scripts/feedback-viewport14295.js?v=143.20",
 "scripts/module-dock14269.js?v=143.20",
 "scripts/desktop14245-2.js?v=143.492",
 "scripts/desktop14245-3.js?v=143.538",
 "scripts/desktop14245-4.js?v=143.538",
 "scripts/desktop14245-5.js?v=143.538",
 "scripts/desktop14245-6.js?v=143.538",
 "scripts/local-events14310.js?v=143.375",
 "scripts/offline14239.js?v=143.542",
 "docs/UPDATE-v143.18.md",
 "docs/UPDATE-v143.19.md",
 "scripts/company-accounts14319.js?v=143.327",
 "scripts/hr-calendar-news14309.js?v=143.509",
 "styles/local-events14310.css?v=143.189",
 "scripts/controls14317.js?v=143.325-review2",
 "styles/controls14317.css?v=143.62",
 "scripts/period-closing14317.js?v=143.70",
 "setup/INSTALL-DEFERRED-SUBMISSIONS-v143.17.sql",
 "docs/UPDATE-v143.17.md",
 "scripts/reconciliation14345.js?v=143.376",
 "styles/final-review14345.css?v=143.301",
 "scripts/closing-eligibility14346.js?v=143.321",
 "scripts/budget-workflow14316.js?v=143.532",
 "scripts/navigation-workflow14316.js?v=143.392",
 "styles/workflow14316.css?v=143.492",
 "setup/INSTALL-BUDGET-LIFECYCLE-v143.16.sql",
 "docs/WORKFLOW-v143.16.md",
 "scripts/budget14313.js?v=143.375",
 "scripts/budget-messages14314.js?v=143.331",
 "scripts/action-feedback14296.js?v=143.323",
 "scripts/vouchers14299.js?v=143.538",
 "scripts/navigation-badges14311.js?v=143.189",
 "scripts/layout14256.js?v=143.113",
 "scripts/backup-validation1441.js?v=143.109",
 "styles/budget-messages14314.css?v=143.413",
 "docs/GMAIL-SETUP-v143.14.md",
 "scripts/login-notifications14293.js?v=142.94",
 "styles/login-notifications14293.css?v=142.94",
 "scripts/report-library14285.js?v=143.531",
 "scripts/search-autofill14285.js?v=143.69",
 "styles/report-library14285.css?v=142.86",
 "assets/vendor/document14285/pdf.worker.min.mjs",
 "assets/vendor/document14285/cfb.min.js?v=142.94",
 "assets/vendor/document14285/marked.umd.js?v=142.94",
 "assets/vendor/document14285/pdf.min.mjs",
 "styles/phone-shell14285.css?v=142.86",
 "styles/phone-navigation14285.css?v=142.94",
 "scripts/password-service14264.js?v=142.84",
 "styles/design14284.css?v=143.375",
 "scripts/design14284.js?v=143.70",
 "styles/phone-design14284.css?v=142.94",
 "scripts/report-formats14282.js?v=143.441",
 "scripts/entry-actions14271.js?v=143.261",
 "styles/entry-layout14271.css?v=143.261",
 "styles/module-dock14269.css?v=143.475",
 "scripts/audit-explanation14260.js?v=142.60",
 "scripts/phone-reset-gate14257.js?v=142.57",
 "scripts/account-currency14257.js?v=143.447",
 "recovery.html",
 "scripts/password-policy14257.js?v=143.67",
 "scripts/recovery14257.js?v=143.70",
 "scripts/account-security14257.js?v=143.70",
 "scripts/startup14257.js?v=143.542",
 "scripts/numeric-caret14257.js?v=142.57",
 "scripts/entry-number14257.js?v=143.531",
 "styles/layout14256.css?v=142.76",
 "scripts/auto-sync14256.js?v=143.51-sync1",
 "scripts/workflow14253.js?v=143.488",
 "scripts/account-groups14253.js?v=142.53",
 "scripts/field-focus14253.js?v=143.41",
 "styles/workflow14253.css?v=142.53",
 "scripts/admin-access14251.js?v=143.325",
 "index.html",
 "phone.html",
 "scripts/editor-numbers1428.js?v=143.52-review2",
 "scripts/desktop-layout1438.js?v=143.70",
 "styles/editor-numbers1428.css?v=142.47",
 "styles/phone-approved14225.css?v=142.47",
 "styles/phone-finalization1440.css?v=142.47",
 "assets/payroll-voucher-footer1424.png",
 "assets/logo.png",
 "assets/payroll-voucher-header1424.png",
 "assets/brush-stroke136.svg",
 "assets/vendor/jszip.min.js?v=142.47",
 "assets/vendor/supabase.js?v=142.47",
 "assets/vendor/docx.js?v=142.47",
 "assets/brand/oonjai-logo.png",
 "styles/phone-approved14247.css?v=142.47",
 "phone-accounting.html",
 "assets/banners/transactions.webp",
 "assets/dashboard/vientiane-terrace.webp",
 "styles/password-help14278.css?v=142.94",
 "styles/desktop14245.css?v=143.538",
 "scripts/tablet-journal14266.js?v=143.443",
 "scripts/tablet-refresh143244.js?v=143.443",
 "scripts/workspace-header14266.js?v=142.83",
 "styles/tablet-journal14266.css?v=143.297",
 "styles/workspace-header14266.css?v=143.48",
 "styles/phone-design14248.css?v=142.50",
 "scripts/reports14254.js?v=143.513",
 "styles/account-parent14287.css?v=142.96",
 "desktop.html",
 "scripts/report-templates14262.js?v=143.531",
 "scripts/report-routes14262.js?v=143.375",
 "scripts/loading1444.js?v=143.241",
 "styles/functional-corrections14292.css?v=143.128",
 "scripts/assigned-ledger14281.js?v=143.436",
 "scripts/journal-description14281.js?v=143.364",
 "styles/settings-polish14281.css?v=143.231",
 "styles/phone-polish14281.css?v=142.94",
 "scripts/account-picker1428.js?v=143.449",
 "styles/account-picker1428.css?v=143.109",
 "scripts/maintenance-engine14324.js?v=143.70",
 "scripts/maintenance14324.js?v=143.538",
 "scripts/system-diagnostics14324.js?v=143.26",
 "styles/maintenance14324.css?v=143.24",
 "assets/maintenance/release14324.json",
 "assets/maintenance/Oon-Jai-Maintenance-Comparison.xlsx",
 "setup/INSTALL-MAINTENANCE-v143.24.sql",
 "docs/MAINTENANCE-v143.24.md",
 "scripts/polish14325.js?v=143.25",
 "styles/polish14325.css?v=143.419",
 "scripts/maintenance-selection14325.js?v=143.283",
 "scripts/maintenance-reports14326.js?v=143.70",
 "assets/maintenance/report-template14326.xlsx",
 "docs/UPDATE-v143.26.md",
 "styles/compact14327.css?v=143.419-polish",
 "docs/UPDATE-v143.27.md",
 "docs/UPDATE-v143.28.md",
 "docs/UPDATE-v143.29.md",
 "scripts/document-downloads14311.js?v=143.406",
 "scripts/hr-workspace14306.js?v=143.527",
 "docs/UPDATE-v143.30.md",
 "scripts/summary-period14331.js?v=143.491",
 "scripts/period-filters14331.js?v=143.531",
 "scripts/workspace14331.js?v=143.439",
 "styles/workspace14331.css?v=143.439",
 "docs/UPDATE-v143.31.md",
 "scripts/sync-assessment14332.js?v=143.542",
 "styles/sync-assessment14332.css?v=143.376",
 "scripts/settings-groups14332.js?v=143.375",
 "styles/settings-groups14332.css?v=143.375",
 "styles/statutory14332.css?v=143.154",
 "scripts/phone-runtime14242.js?v=143.542",
 "scripts/local-first14333.js?v=143.538",
 "scripts/session-cache14333.js?v=143.542",
 "scripts/year-window14333.js?v=143.542",
 "docs/UPDATE-v143.34.md",
 "setup/INSTALL-PAYROLL-YEAR-WINDOW-v143.34.sql",
 "assets/vendor/noble-gcm14334.LICENSE.txt",
 "scripts/payroll-window14334.js?v=143.531",
 "assets/vendor/noble-gcm14334.js?v=143.34",
 "scripts/device-vault14334.js?v=143.490",
 "setup/INSTALL-EDITABLE-TODOS-v143.35.sql",
 "scripts/optional-tools14335.js?v=143.275",
 "scripts/document-import-v1422.js?v=143.75",
 "scripts/document-export-v108.js?v=143.275",
 "docs/UPDATE-v143.35.md",
 "docs/UPDATE-v143.36.md",
 "scripts/export-center14337.js?v=143.364",
 "scripts/workspace14337.js?v=143.407",
 "styles/workspace14337.css?v=143.377",
 "docs/UPDATE-v143.37.md",
 "docs/UPDATE-v143.38.md",
 "docs/UPDATE-v143.39.md",
 "scripts/view-render14340.js?v=143.507",
 "docs/UPDATE-v143.40.md",
 "docs/UPDATE-v143.41.md",
 "scripts/history-month14341.js?v=143.531",
 "scripts/idle-sync14341.js?v=143.534",
 "styles/responsive-work14341.css?v=143.62",
 "docs/UPDATE-v143.42.md",
 "scripts/phone-tools14242.js?v=143.339",
 "styles/feedback-viewport14295.css?v=143.361",
 "scripts/desktop-corrections-v80.js?v=143.407",
 "scripts/payroll-polish-v97.js?v=143.527",
 "scripts/script.js?v=143.538",
 "scripts/transactions-v67.js?v=143.531",
 "scripts/workflows-v136.js?v=143.538",
 "scripts/workspace-consistency14343.js?v=143.475",
 "styles/workspace-consistency14343.css?v=143.542",
 "docs/UPDATE-v143.43.md",
 "phone-sw.js?v=143.542",
 "scripts/personal-journal1437.js?v=143.440",
 "docs/UPDATE-v143.44.md",
 "docs/UPDATE-v143.45.md",
 "scripts/access-v113.js?v=143.375",
 "scripts/organization14229.js?v=143.180",
 "scripts/review-mobile-v78.js?v=143.315",
 "scripts/subusers-final-v56.js?v=143.436",
 "scripts/team-home14227.js?v=143.476",
 "scripts/workspace-settings.js?v=143.376",
 "docs/UPDATE-v143.47.md",
 "setup/INSTALL-RETURNED-SUBMISSIONS-v143.47.sql",
 "docs/UPDATE-v143.46.md",
 "scripts/report-history1443.js?v=143.436",
 "docs/UPDATE-v143.48.md",
 "scripts/final-v117.js?v=143.353",
 "scripts/review-v69.js?v=143.321",
 "docs/UPDATE-v143.49.md",
 "setup/INSTALL-REPORT-POSTING-v143.49.sql",
 "scripts/corrections14231.js?v=143.330",
 "scripts/document-editor-v105.js?v=143.527",
 "scripts/hr-calendar-model14306.js?v=143.527",
 "scripts/opening-balances14234.js?v=143.364",
 "scripts/dashboard-warm-v112.js?v=143.538",
 "scripts/payroll-groups-v96.js?v=143.531",
 "scripts/payroll-reports-v82.js?v=143.531",
 "scripts/reports-system-v71.js?v=143.375",
 "scripts/reports-v118.js?v=143.423",
 "scripts/scheduled-journals-v91.js?v=143.321",
 "scripts/settings-payroll-v94.js?v=143.489",
 "scripts/tax-reports-v102.js?v=143.531",
 "scripts/prepared-workspace14364.js?v=143.542",
 "scripts/transaction-consistency14300.js?v=143.377",
 "scripts/universal-date-v104.js?v=143.236",
 "scripts/layout-consistency-v87.js?v=143.67",
 "scripts/financial-numbers14231.js?v=143.470",
 "scripts/interface-v69.js?v=143.538",
 "scripts/layout-voucher-polish14301.js?v=143.490",
 "scripts/subusers-final-v55.js?v=143.69",
 "styles/voucher-layout14299.css?v=143.538",
 "styles/hr-workspace14306.css?v=143.527",
 "scripts/heading-case14297.js?v=142.97",
 "styles/transaction-consistency14300.css?v=143.04",
 "styles/layout-voucher-polish14301.css?v=143.400",
 "styles/controls14305.css?v=143.265",
 "styles/navigation-badges14311.css?v=143.60",
 "styles/phone-login210.css?v=143.210",
 "styles/phone14242.css?v=143.456",
 "styles/loading1444.css?v=143.241",
 "scripts/staff-entry14225.js?v=143.479",
 "assets/brand/oonjai-logo.png?v=118",
 "scripts/audit-engine14232.js?v=143.109",
 "scripts/audit-storage14232.js?v=143.70",
 "scripts/cell-navigation14233.js?v=143.492",
 "archive.html",
 "styles/setup14320.css?v=143.20",
 "scripts/setup14320.js?v=143.109",
 "setup.html",
 "styles/polish1444.css?v=143.391",
 "styles/team-home14227.css?v=143.297",
 "styles/offline14239.css?v=143.381",
 "styles/corrections14231.css?v=143.109",
 "scripts/currency-colors14231.js?v=142.47"
];

const scopeURL=new URL(self.registration.scope);
// Optional scanner model files are cached on use, never block the app update.
const SCANNER_ASSETS=["assets/vendor/document-detector213/ort-api.js", "assets/vendor/document-detector213/ort-wasm-simd-threaded.mjs", "assets/vendor/document-detector213/ort-wasm-simd-threaded.wasm", "assets/vendor/document-detector213/doccornernet_lean.ort"];
const paths=new Map([...FILES,...SCANNER_ASSETS].map(file=>[file.split('?')[0],file]));
async function completeResponse(response){
 if(!response.ok||response.type==='opaque')throw Error('Offline file did not finish downloading');
 const bytes=await response.arrayBuffer();
 return new Response(bytes,{status:response.status,statusText:response.statusText,headers:response.headers});
}
let downloadState={type:'ojm-shell-progress',version:VERSION,completed:0,total:FILES.length,phase:'checking'};
let installing=false,lastProgressNotice=-Infinity;
let progressDelivery=null;
async function reportDownload(detail={}){
 downloadState={...downloadState,...detail};
 const now=Date.now();
 if(downloadState.type==='ojm-shell-progress'&&downloadState.completed<downloadState.total&&(now-lastProgressNotice<200||progressDelivery))return;
 lastProgressNotice=now;
 // Navigation can delay discovery of the update page. The file queue must keep
 // running. Its latest snapshot is also available through ojm-shell-status.
 if(!progressDelivery)progressDelivery=self.clients.matchAll({includeUncontrolled:true}).then(clients=>{
  for(const client of clients)if(new URL(client.url).pathname===new URL('update.html',scopeURL).pathname)client.postMessage(downloadState);
 }).catch(()=>{}).finally(()=>{progressDelivery=null;});
 return progressDelivery;
}
async function storageStep(operation,limit=12000){
 let timer;
 try{return await Promise.race([operation,new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error('Browser storage is not responding')),limit)})]);}
 finally{clearTimeout(timer);}
}
// The release check requires a different URL whenever an asset changes.
// Keep one complete copy of each versioned asset for offline use across releases.
const STATIC_DIGESTS={
 "assets/app-icons/accounting-180-v1.png": "0315a72eab5c85735919551a5c6b483b89e7609f4f224305ec95e8b4c407dc89",
 "assets/app-icons/accounting-192-v1.png": "475aab73e4647689712966f456e172d57149707260946a5e0510ea867297e27d",
 "assets/app-icons/accounting-512-v1.png": "fd75dea18fee1c7cec176373ecad3fd5c31004aa7d27a5db216cb211c9261a43",
 "assets/app-icons/accounting-maskable-v1.png": "22bc73c7bc95f0fa95150c5ee8e9bd73489faa94f0affd4d5977a51eb3df05ab",
 "assets/banners/transactions.webp": "25ca7baf28203267f86d71a0b0d3f68084664188cf6d4a1c52880db9ef69324f",
 "assets/brand/oonjai-logo.png": "b6dac3da99b8afd642653735b72e6ce5ecb29c85183129c5ba81de48a7c0cf11",
 "assets/dashboard/vientiane-terrace.webp": "7b7b51e5ba0d76c7a78fb626dbcc9c476f1f9c1c0e494ea9df63c661e7881633",
 "assets/logo.png": "b6dac3da99b8afd642653735b72e6ce5ecb29c85183129c5ba81de48a7c0cf11",
 "assets/maintenance/Oon-Jai-Maintenance-Comparison.xlsx": "d984fb11627d9c53f984a08b5942af911b10774e38a29d4b5dc59b2855f30a6f",
 "assets/payroll-voucher-footer1424.png": "2022038238c93286ab983821d617a8085e4fc4aabed7df0f80082c716e43d3ac",
 "assets/payroll-voucher-header1424.png": "e23f4abad1966a7ce439a9fb560752058cc70c404b15ebfda4053471f91bda1b",
 "assets/vendor/document14285/html2canvas.min.js": "e87e550794322e574a1fda0c1549a3c70dae5a93d9113417a429016838eab8cb",
 "assets/vendor/document14285/jspdf.umd.min.js": "e6551fcdc32f09d6853b2c5126d18d01d9447e0da618a41a11ebeee0f6c20d54",
 "assets/vendor/document14285/pdf.min.mjs": "bccc24ea711db8e44503629519904a5292d73b9daaa214bbe7cdcc282b0f4259",
 "assets/vendor/document14285/pdf.worker.min.mjs": "145d2dd3ab0c86151011dba95acfa2d5336e2accd59388ea43dbee0efddaaec6"
};
async function sameStaticBytes(response,expected){
 const digest=await crypto.subtle.digest('SHA-256',await response.clone().arrayBuffer());
 return Array.from(new Uint8Array(digest),n=>n.toString(16).padStart(2,'0')).join('')===expected;
}
// Versioned desktop caches retain their complete files. Index request URLs only,
// so a cache miss need not read a response from every installed release.
const priorCacheIndexes=new Map(),priorLocations=new Map();
let reusePauseUntil=0;
let priorCacheNames;
function desktopCacheNames(){
 if(!priorCacheNames)priorCacheNames=storageStep(caches.keys()).then(names=>names.filter(name=>name!==CACHE&&name.startsWith('ojm-desktop-shell-')).reverse()).catch(error=>{priorCacheNames=null;throw error;});
 return priorCacheNames;
}
function desktopCacheIndex(name){
 if(!priorCacheIndexes.has(name)){
  const index=storageStep(caches.open(name).then(cache=>cache.keys())).then(keys=>{const urls=new Set(keys.map(request=>request.url));for(const url of urls){if(!priorLocations.has(url))priorLocations.set(url,new Set());priorLocations.get(url).add(name);}return urls;}).catch(()=>null);
  priorCacheIndexes.set(name,index);
 }
 return priorCacheIndexes.get(name);
}
// A new version-key cannot be in a previous successful release. Avoid
// checking hundreds of historical caches for every newly published bundle.
// Cache reuse is an optimization; a slow historical lookup must not block
// downloading a changed file. Old caches stay available to active tabs.
async function sharedDesktopFile(url,forInstall=false){
 const expected=STATIC_DIGESTS[url.pathname.slice(scopeURL.pathname.length)];
 if(!url.searchParams.has('v')&&!expected)return;
 if(forInstall&&url.searchParams.get('v')===VERSION&&!expected)return;
 let expired=false;
 const lookup=async()=>{
  const names=await desktopCacheNames();
  const known=priorLocations.get(url.href)||new Set();
  const ordered=[...known,...(forInstall&&Date.now()<reusePauseUntil?[]:names.filter(name=>!known.has(name)))];
  for(const name of ordered){
   if(expired)return;
   const index=await desktopCacheIndex(name);
   if(expired)return;
   if(index&&!index.has(url.href))continue;
   try{
    const saved=await storageStep(caches.match(url.href,{cacheName:name}));
    if(saved?.ok&&saved.type!=='opaque'&&(!expected||await storageStep(sameStaticBytes(saved,expected))))return saved;
   }catch{} // An inaccessible historical cache does not invalidate other copies.
  }
 };
 if(!forInstall)return lookup();
 // Bound the whole search, not each historical cache separately.
 // In particular, a retained cache that cannot enumerate must not hold a queue slot.
 try{return await storageStep(lookup(),6000);}catch{expired=true;reusePauseUntil=Date.now()+10000;return undefined;}
}
async function downloadFile(cache,file){
 const url=new URL(file,scopeURL);
 for(let retry=0;retry<3;retry++){
  void reportDownload({phase:'checking',file:file.split('?')[0],bytes:0,retry});
  const controller=new AbortController();let timer,deadline,lastReport=0;
  const arm=()=>{clearTimeout(timer);timer=setTimeout(()=>controller.abort(),20000)};
  try{
   const existing=await storageStep(cache.match(url.href));
   if(existing?.ok){
    // Keep a completed file in its own release; avoid deleting or recopying
    // it when a retry resumes. Retained older release files stay untouched.
    if(!STATIC_DIGESTS[file])return;
    if(await storageStep(sameStaticBytes(existing,STATIC_DIGESTS[file]))){if(await sharedDesktopFile(url,true))await storageStep(cache.delete(url.href));return;}
   }
   if(await sharedDesktopFile(url,true))return;
   void reportDownload({phase:'downloading',file:file.split('?')[0],bytes:0,retry});
   arm();deadline=setTimeout(()=>controller.abort(),90000);
   let response=await fetch(url.href,{cache:'no-cache',signal:controller.signal});
   if(!response.ok||response.type==='opaque')throw Error('Download returned '+response.status);
   if(response.body){
    const reader=response.body.getReader(),chunks=[];let bytes=0;
    try{while(true){const part=await reader.read();if(part.done)break;chunks.push(part.value);bytes+=part.value.byteLength;arm();if(Date.now()-lastReport>500){lastReport=Date.now();void reportDownload({phase:'downloading',file:file.split('?')[0],bytes,retry});}}}
    finally{reader.releaseLock();}
    response=new Response(new Blob(chunks),{status:response.status,statusText:response.statusText,headers:response.headers});
   }else response=await completeResponse(response);
   clearTimeout(timer);clearTimeout(deadline);
   void reportDownload({phase:'saving',file:file.split('?')[0],bytes:0,retry});
   await storageStep(cache.put(url.href,response));return;
  }catch(error){
   if(error.name==='QuotaExceededError'||retry===2){error.downloadFile=file.split('?')[0];throw error;}
   void reportDownload({phase:'retrying',file:file.split('?')[0],bytes:0,retry:retry+1});
   await new Promise(resolve=>setTimeout(resolve,500*(retry+1)));
  }finally{clearTimeout(timer);clearTimeout(deadline);}
 }
}
self.addEventListener('install',event=>event.waitUntil((async()=>{
 installing=true;
 try{
  const cache=await storageStep(caches.open(CACHE));
  let next=0,failure;
  async function prepareFiles(){
   while(!failure&&next<FILES.length){
    const file=FILES[next++];
    try{
     await downloadFile(cache,file);
     void reportDownload({completed:downloadState.completed+1});
    }catch(error){failure??=error;}
   }
  }
  await Promise.all(Array.from({length:3},prepareFiles));
  if(failure)throw failure;
  await self.skipWaiting();
 }catch(error){
  void reportDownload({type:'ojm-shell-error',file:error.downloadFile||'',message:error.name==='QuotaExceededError'?'This device has insufficient browser storage for the update.':'A file could not finish downloading. Completed files are saved for retry.'});
  throw error;
 }
})()));
self.addEventListener('activate',event=>event.waitUntil((async()=>{
 installing=false;
 await self.clients.claim();
 for(const client of await self.clients.matchAll())client.postMessage({type:'ojm-shell-ready',version:VERSION});
})()));
self.addEventListener('message',event=>{if(event.data?.type==='ojm-shell-status')event.ports[0]?.postMessage({version:VERSION,ready:!installing,progress:installing?downloadState:null});});
self.addEventListener('fetch',event=>{
 const request=event.request,url=new URL(request.url);
 if(request.method!=='GET'||url.origin!==scopeURL.origin||!url.pathname.startsWith(scopeURL.pathname))return;
 const path=url.pathname.slice(scopeURL.pathname.length)||'index.html',file=paths.get(path);if(!file)return;
 const versioned=/\.(js|css)$/.test(path),requestedFile=path+(url.searchParams.has('v')?'?v='+url.searchParams.get('v'):'');
 const canonical=new URL(versioned&&FILES.includes(requestedFile)?requestedFile:file,scopeURL);
 event.respondWith((async()=>{
  const cache=await caches.open(CACHE);
  if(versioned&&url.searchParams.get('v')!==canonical.searchParams.get('v')){
   // Earlier releases used path-only keys in per-version accounting caches.
   // Read those caches without rewriting them or creating empty legacy caches.
   const requested=url.searchParams.get('v');
   if(requested){
    const names=await caches.keys(),legacy='ojm-accounting-shell-'+requested;
    for(const name of names.filter(name=>name===legacy||name.startsWith('ojm-desktop-shell-')&&name!==CACHE)){
     const prior=await(await caches.open(name)).match(name===legacy?new URL(path,scopeURL).href:url.href);if(prior)return prior;
    }
   }
   return fetch(request);
  }
  const saved=await cache.match(canonical.href);
  // A navigation uses its complete cached release immediately. Updates install
  // separately; ordinary tab changes never depend on this network path.
  if(saved)return saved;
  const shared=await sharedDesktopFile(canonical);if(shared)return shared;
  if(SCANNER_ASSETS.includes(file)){const previous=await caches.match(canonical.href);if(previous?.ok)return previous;}
  const response=await completeResponse(await fetch(request));
  await cache.put(canonical.href,response.clone());return response;
 })());
});
