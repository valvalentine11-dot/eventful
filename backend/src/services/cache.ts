import {redis} from '../config/redis';
export async function cacheGet<T>(key:string):Promise<T|null>{if(!redis)return null;try{const v=await redis.get(key);return v?JSON.parse(v) as T:null;}catch{return null;}}
export async function cacheSet(key:string,value:unknown,seconds=60){if(!redis)return;try{await redis.set(key,JSON.stringify(value),'EX',seconds);}catch{}}
export async function cacheDel(pattern:string){if(!redis)return;try{const keys=await redis.keys(pattern);if(keys.length)await redis.del(...keys);}catch{}}
