import {Router} from 'express';import {register,login} from '../controllers/auth';import {listEvents,getEvent,createEvent,myEvents,updateEvent} from '../controllers/events';import {myTickets,scanTicket} from '../controllers/tickets';import {initialize,verify,creatorPayments} from '../controllers/payments';import {setReminder,myReminders} from '../controllers/reminders';import {authenticate,allow} from '../middleware/auth';
const router=Router();
router.post('/auth/register',register);router.post('/auth/login',login);
router.get('/events',listEvents);router.get('/events/:id',getEvent);router.post('/events',authenticate,allow('CREATOR','ADMIN'),createEvent);router.get('/creator/events',authenticate,allow('CREATOR','ADMIN'),myEvents);router.patch('/events/:id',authenticate,allow('CREATOR','ADMIN'),updateEvent);
router.post('/payments/initialize/:eventId',authenticate,initialize);router.get('/payments/verify/:reference',authenticate,verify);router.get('/creator/payments',authenticate,allow('CREATOR','ADMIN'),creatorPayments);
router.get('/tickets/mine',authenticate,myTickets);router.post('/tickets/scan',authenticate,allow('CREATOR','ADMIN'),scanTicket);
router.post('/reminders/:eventId',authenticate,setReminder);router.get('/reminders/mine',authenticate,myReminders);
export default router;
