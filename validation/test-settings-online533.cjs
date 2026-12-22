const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
let connected=false,requests=0,writes=0;const c={console,navigator:{onLine:true},liveProfile:{id:'admin'},ojmDb:{},localStorage:{setItem(){writes++}},APP_SETTINGS_KEY:'settings',APP_SETTINGS_DEFAULTS:{system:{}},ApplicationSettings:{system:{font:'old'}},showAppNotification(){},document:{querySelector:()=>null},refreshAllTables(){},startSessionTimeoutManager(){},offline14239:{async confirmConnection(force){assert.equal(force,true);requests++;if(!connected)throw Error('No connection');}}};c.window=c;vm.createContext(c);
vm.runInContext(fs.readFileSync('src/settings/application/settings-forms.js','utf8'),c);
(async()=>{const e={preventDefault(){},currentTarget:{dataset:{settingsGroup:'system'},elements:[{name:'font',type:'text',value:'new'}]}};
assert.equal(await c.saveSettingsGroup(e),false);assert.equal(writes,0);assert.equal(c.ApplicationSettings.system.font,'old');
c.navigator.onLine=false;assert.equal(await c.resetSettingsGroup('system'),false);assert.equal(requests,1);assert.equal(writes,0);
c.navigator.onLine=true;connected=true;assert.equal(await c.saveSettingsGroup(e),true);assert.equal(writes,1);assert.equal(c.ApplicationSettings.system.font,'new');
console.log('PASS settings save/reset requires a verified online connection; rejected changes are not committed');})().catch(e=>{console.error(e);process.exitCode=1});
