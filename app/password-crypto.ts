import {scrypt,randomBytes,timingSafeEqual,createHash} from 'node:crypto';
export const digest=(value:string)=>createHash('sha256').update(value).digest('hex');
export const randomToken=()=>randomBytes(32).toString('hex');
const derive=(password:string,salt:string)=>new Promise<Buffer>((resolve,reject)=>scrypt(password,salt,32,{N:16384,r:8,p:5,maxmem:32*1024*1024},(e,key)=>e?reject(e):resolve(key)));
export function validatePassword(value:any){if(typeof value!=='string'||value.length<12||value.length>128)throw Object.assign(new Error('Use a password of 12–128 characters.'),{status:400});}
export async function hashPassword(password:string){validatePassword(password);const salt=randomBytes(16).toString('hex');return `scrypt:16384:8:5:${salt}:${(await derive(password,salt)).toString('hex')}`;}
export async function verifyPassword(password:string,stored:string){const p=stored.split(':');if(p.length!==6||p.slice(0,4).join(':')!=='scrypt:16384:8:5')return false;const key=await derive(password,p[4]);const expected=Buffer.from(p[5],'hex');return key.length===expected.length&&timingSafeEqual(key,expected);}
