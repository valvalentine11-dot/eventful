import {Request,Response,NextFunction} from 'express';
import jwt from 'jsonwebtoken';
export interface AuthRequest extends Request { user?: {id:number; role:string} }
export function authenticate(req:AuthRequest,res:Response,next:NextFunction){
 const token=req.headers.authorization?.replace(/^Bearer\s+/i,'');
 if(!token) return res.status(401).json({message:'Authentication required'});
 try { req.user=jwt.verify(token,process.env.JWT_SECRET!) as {id:number;role:string}; next(); }
 catch { return res.status(401).json({message:'Invalid or expired token'}); }
}
export const allow=(...roles:string[])=>(req:AuthRequest,res:Response,next:NextFunction)=>{ if(!req.user || !roles.includes(req.user.role)) return res.status(403).json({message:'Forbidden'}); next(); };
