'use strict';
// Run with Node 24 and dependencies installed; official Electron binaries are downloaded by Packager.
const fs=require('node:fs');const path=require('node:path');
(async()=>{
 const {packager}=await import('@electron/packager');
 const platform=process.platform;
 if(!['darwin','win32'].includes(platform))throw Error('Empaqueta en un Mac o un equipo Windows.');
 const arch=process.argv[2]||process.arch;
 if(!['x64','arm64','universal'].includes(arch)||(platform==='win32'&&arch==='universal'))throw Error('Arquitectura no válida.');
 const icon=path.join(__dirname,platform==='darwin'?'LiLuc.icns':'LiLuc.ico');
 const output=await packager({
   dir:__dirname, name:'LiLuc Avisos', platform,arch,
   electronVersion:require('./package.json').devDependencies.electron,
   appBundleId:'com.liluc.avisos.pruebas', appVersion:'0.1.0',
   icon:fs.existsSync(icon)?icon:undefined,
   out:path.resolve(__dirname,'..','desktop-build'), overwrite:true,prune:true,
   asar:true,ignore:[/^\/tests(?:\/|$)/,/^\/package-desktop\.cjs$/,/^\/README\.md$/],
   ...(platform==='win32'?{win32metadata:{CompanyName:'LiLuc',FileDescription:'LiLuc Avisos',ProductName:'LiLuc Avisos'}}:{})
 });
 console.log(output.join('\n'));
})().catch(error=>{console.error(error);process.exit(1)});
