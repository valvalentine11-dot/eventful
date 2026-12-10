import * as path from 'path';
import express from 'express';import cors from 'cors';import helmet from 'helmet';import morgan from 'morgan';import rateLimit from 'express-rate-limit';import swaggerUi from 'swagger-ui-express';import routes from './routes';import {webhook} from './controllers/payments';
export const app=express();app.use(helmet({
  hsts: false,
  contentSecurityPolicy: {
    directives: {
      upgradeInsecureRequests: null, scriptSrc: ["'self'", "'unsafe-eval'"]
    }
  }
}));app.use(cors({origin:process.env.CORS_ORIGIN?.split(',')||true}));app.use(morgan('combined'));app.use('/api/payments/paystack/webhook',express.raw({type:'application/json'}),(req:any,res,next)=>{try{req.rawBody=req.body;req.body=JSON.parse(req.body.toString())}catch{}next()},webhook);
app.use(express.json({limit:'2mb'}));app.use(rateLimit({windowMs:15*60*1000,limit:300,standardHeaders:true,legacyHeaders:false}));
const swagger={openapi:'3.0.0',info:{title:'Eventful API',version:'1.0.0'},servers:[{url:'/api'}],paths:{'/auth/register':{post:{summary:'Register an eventee or creator'}},'/auth/login':{post:{summary:'Login'}},'/events':{get:{summary:'List upcoming events'},post:{summary:'Create event',security:[{bearerAuth:[]}] }},'/payments/initialize/{eventId}':{post:{summary:'Initialize Paystack payment',security:[{bearerAuth:[]}] }},'/tickets/scan':{post:{summary:'Validate and consume a ticket',security:[{bearerAuth:[]}]}}},components:{securitySchemes:{bearerAuth:{type:'http',scheme:'bearer',bearerFormat:'JWT'}}}};
app.use('/api/docs',swaggerUi.serve,swaggerUi.setup(swagger));app.get('/api/health',(_req,res)=>res.json({status:'ok',service:'Eventful API'}));app.use('/api',routes);
const frontendDist = path.resolve(__dirname, '../../frontend/dist');
app.use(express.static(frontendDist));
app.get('*', (req, res, next) => {
  if (req.path.startsWith('/api/')) return next();
  res.sendFile(path.join(frontendDist, 'index.html'));
});
app.use((err:any,_req:any,res:any,_next:any)=>{console.error(err);if(err?.name==='ZodError')return res.status(400).json({message:'Validation failed',errors:err.errors});res.status(500).json({message:process.env.NODE_ENV==='production'?'Internal server error':err.message})});
