'use strict';
// Wrap the unchanged official PNG artwork in the platform's icon containers.
const fs=require('node:fs');const path=require('node:path');
const png=fs.readFileSync(path.join(__dirname,'icon-192.png'));
const header=Buffer.alloc(22);header.writeUInt16LE(1,2);header.writeUInt16LE(1,4);
header[6]=192;header[7]=192;header.writeUInt16LE(1,10);header.writeUInt16LE(32,12);
header.writeUInt32LE(png.length,14);header.writeUInt32LE(22,18);
fs.writeFileSync(path.join(__dirname,'LiLuc.ico'),Buffer.concat([header,png]));
const bigPath=path.join(__dirname,'icon-512.png');
if(fs.existsSync(bigPath)){
 const big=fs.readFileSync(bigPath), icns=Buffer.alloc(16);
 icns.write('icns',0,'ascii');icns.writeUInt32BE(big.length+16,4);
 icns.write('ic09',8,'ascii');icns.writeUInt32BE(big.length+8,12);
 fs.writeFileSync(path.join(__dirname,'LiLuc.icns'),Buffer.concat([icns,big]));
}
