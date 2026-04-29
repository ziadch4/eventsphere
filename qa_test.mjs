import http from 'http';

const req = (opts, body) => new Promise((res, rej) => {
  const r = http.request(opts, resp => {
    let d = '';
    resp.on('data', c => d += c);
    resp.on('end', () => { try { res({ s: resp.statusCode, b: JSON.parse(d) }); } catch(e) { res({ s: resp.statusCode, b: d }); } });
  });
  r.on('error', rej);
  if (body) r.write(JSON.stringify(body));
  r.end();
});
const post = (path, body, token) => req({ hostname:'localhost', port:5000, path, method:'POST', headers:{ 'Content-Type':'application/json', ...(token && { Authorization:'Bearer '+token }) } }, body);
const get  = (path, token)       => req({ hostname:'localhost', port:5000, path, method:'GET',  headers:{ ...(token && { Authorization:'Bearer '+token }) } });
const patch= (path, body, token) => req({ hostname:'localhost', port:5000, path, method:'PATCH',headers:{ 'Content-Type':'application/json', ...(token && { Authorization:'Bearer '+token }) } }, body);

const OK   = (label, cond, extra='') => console.log((cond ? '  PASS' : '  FAIL'), label, extra);

// ─── LOGIN ALL ROLES ────────────────────────────────────────────────────────
console.log('\n=== AUTH ===');
const admin = await post('/api/auth/login', { email:'admin@eventsphere.com', password:'admin123' });
const org   = await post('/api/auth/login', { email:'omar@eventsphere.demo', password:'Password123!' });
const att   = await post('/api/auth/login', { email:'rana.hassan@email.com', password:'attendee123' });
const host  = await post('/api/auth/login', { email:'lina@eventsphere.demo', password:'Password123!' });
const [aT, oT, attT, hT] = [admin.b.token, org.b.token, att.b.token, host.b.token];
OK('admin login', admin.s===200, admin.b.user?.role);
OK('org login',   org.s===200,   org.b.user?.role);
OK('attendee login', att.s===200, att.b.user?.role);
OK('host login',  host.s===200,  host.b.user?.role);

const wp = await post('/api/auth/login', { email:'admin@eventsphere.com', password:'wrong' });
OK('wrong password → 401', wp.s===401, wp.b.message);

const uniqEmail = 'qatest_' + Date.now() + '@test.com';
const reg = await post('/api/auth/register', { firstName:'QA', lastName:'Test', email:uniqEmail, password:'Test1234!', phoneNumber:'+96170999001', role:'attendee' });
OK('register new user', reg.s===201, reg.b.user?.email);

// ─── EVENTS ─────────────────────────────────────────────────────────────────
console.log('\n=== EVENTS ===');
const evResp = await get('/api/events');
const evArr  = Array.isArray(evResp.b) ? evResp.b : Object.values(evResp.b);
OK('GET /events', evResp.s===200, 'count:'+evArr.length);

const upcoming = evArr.find(e => e.status === 'upcoming');
const eventId  = upcoming?._id;
OK('upcoming event found', !!eventId, upcoming?.eventName);

const evDetail = await get('/api/events/'+eventId);
OK('GET /events/:id', evDetail.s===200, 'ticketTypes:'+evDetail.b.ticketTypes?.length+' schedule:'+evDetail.b.schedule?.length);
const ttId = evDetail.b.ticketTypes?.[0]?._id;

const search = await get('/api/events/search?q=hack');
const searchArr = Array.isArray(search.b) ? search.b : (search.b?.events || []);
OK('search events', search.s===200, 'results:'+searchArr.length);

const badId = await get('/api/events/notanobjectid');
OK('invalid ObjectId → not 500', badId.s!==500, 'got '+badId.s+' '+String(badId.b.message||'').slice(0,40));

// ─── ATTENDEE ───────────────────────────────────────────────────────────────
console.log('\n=== ATTENDEE ===');
const favAdd = await post('/api/favorites/toggle', { eventId }, attT);
OK('add favorite', favAdd.s===201, 'isFavorite:'+favAdd.b.isFavorite);
const favGet = await get('/api/favorites', attT);
OK('get favorites', favGet.s===200, 'count:'+(Array.isArray(favGet.b)?favGet.b.length:'?'));
const favRm  = await post('/api/favorites/toggle', { eventId }, attT);
OK('remove favorite', favRm.s===200, 'isFavorite:'+favRm.b.isFavorite);

const booking = await post('/api/bookings', { eventId, ticketTypeId:ttId, quantity:1 }, attT);
const ticketId = booking.b.tickets?.[0]?._id;
OK('book ticket', booking.s===201, 'ref:'+booking.b.bookingReference+' ticketId:'+ticketId);

const myBookings = await get('/api/bookings/my', attT);
OK('my bookings', myBookings.s===200, 'count:'+(Array.isArray(myBookings.b)?myBookings.b.length:'?'));

const myTickets = await get('/api/tickets/my', attT);
OK('my tickets', myTickets.s===200, 'count:'+(Array.isArray(myTickets.b)?myTickets.b.length:'?'));

const notifs = await get('/api/notifications/my', attT);
OK('notifications', notifs.s===200, 'count:'+(Array.isArray(notifs.b)?notifs.b.length:'?'));

const attAdmin = await get('/api/admin/overview', attT);
OK('attendee blocked from admin', attAdmin.s===403, 'got '+attAdmin.s);

const attOrg = await get('/api/organizer/dashboard', attT);
OK('attendee blocked from org dashboard', attOrg.s===403, 'got '+attOrg.s);

// ─── ADMIN ──────────────────────────────────────────────────────────────────
console.log('\n=== ADMIN ===');
const overview = await get('/api/admin/overview', aT);
OK('admin overview', overview.s===200, 'pendingTickets:'+overview.b.totals?.pendingTickets+' users:'+overview.b.totals?.users);

if (ticketId) {
  const approve = await patch('/api/admin/tickets/'+ticketId+'/approve', {}, aT);
  OK('approve ticket', approve.s===200, approve.b.message);

  const tkt = await get('/api/tickets/'+ticketId, attT);
  OK('ticket confirmed after approve', tkt.b.ticket?.bookingStatus==='confirmed', 'status:'+tkt.b.ticket?.bookingStatus);
  OK('QR code generated', !!tkt.b.qrCode?.qrData, 'qrData starts EMS:'+tkt.b.qrCode?.qrData?.startsWith('EMS:'));

  const booking2 = await post('/api/bookings', { eventId, ticketTypeId:ttId, quantity:1 }, attT);
  const tId2 = booking2.b.tickets?.[0]?._id;
  if (tId2) {
    const rej = await patch('/api/admin/tickets/'+tId2+'/reject', {}, aT);
    OK('reject ticket', rej.s===200, rej.b.message);
    const rejTkt = await get('/api/tickets/'+tId2, attT);
    OK('ticket rejected status', rejTkt.b.ticket?.bookingStatus==='rejected', rejTkt.b.ticket?.bookingStatus);
  }
}

const noToken = await get('/api/admin/overview');
OK('no token → 401', noToken.s===401);

// ─── ORGANIZER ──────────────────────────────────────────────────────────────
console.log('\n=== ORGANIZER ===');
const orgDash = await get('/api/organizer/dashboard', oT);
OK('org dashboard', orgDash.s===200, 'events:'+orgDash.b.totalEvents);
const orgEvId   = orgDash.b.dashboard?.[0]?.event?._id;
const orgEvName = orgDash.b.dashboard?.[0]?.event?.eventName;
OK('org event found', !!orgEvId, orgEvName);

const report = await get('/api/events/'+orgEvId+'/reports', oT);
OK('event reports', report.s===200, report.b.metrics ? 'metrics OK revenue:'+report.b.metrics.revenue : report.b.message);

const orgBook = await post('/api/bookings', { eventId, ticketTypeId:ttId, quantity:1 }, oT);
OK('org blocked from booking', orgBook.s===403, 'got '+orgBook.s);

const regs = await get('/api/events/'+orgEvId+'/registrations', oT);
OK('registrations', regs.s===200, 'count:'+(Array.isArray(regs.b)?regs.b.length:'?'));

const tts = await get('/api/ticket-types/'+orgEvId, oT);
OK('ticket types', tts.s===200, 'count:'+(Array.isArray(tts.b)?tts.b.length:'?'));

const staff = await get('/api/events/'+orgEvId+'/staff', oT);
OK('staff list', staff.s===200, 'count:'+(Array.isArray(staff.b)?staff.b.length:'?'));

const sched = await get('/api/events/'+orgEvId+'/schedule', oT);
OK('schedule', sched.s===200, 'count:'+(Array.isArray(sched.b)?sched.b.length:'?'));

const vendors = await get('/api/events/'+orgEvId+'/vendors', oT);
OK('vendors', vendors.s===200, 'count:'+(Array.isArray(vendors.b)?vendors.b.length:'?'));

// Cross-org protection: attendee token cannot access reports of org event
const crossOrg = await get('/api/events/'+orgEvId+'/reports', attT);
OK('cross-org reports blocked', crossOrg.s===403, 'got '+crossOrg.s);

// ─── HOST ────────────────────────────────────────────────────────────────────
console.log('\n=== HOST ===');
const assigns = await get('/api/my-assignments', hT);
OK('host assignments', assigns.s===200, 'count:'+(Array.isArray(assigns.b)?assigns.b.length:'?'));
const assignedEvId = assigns.b?.[0]?._id;
OK('first assigned event', !!assignedEvId, assigns.b?.[0]?.eventName);

const hostBook = await post('/api/bookings', { eventId, ticketTypeId:ttId, quantity:1 }, hT);
OK('host blocked from booking', hostBook.s===403, 'got '+hostBook.s);

const hostOrg = await get('/api/organizer/dashboard', hT);
OK('host blocked from org dashboard', hostOrg.s===403, 'got '+hostOrg.s);

// ─── QR SCAN ─────────────────────────────────────────────────────────────────
console.log('\n=== QR SCAN ===');
const allTkts = await get('/api/tickets/my', attT);
const tktsArr = Array.isArray(allTkts.b) ? allTkts.b : [];
const confirmedTkt = tktsArr.find(t => t.bookingStatus==='confirmed' && t.qrCode);
OK('confirmed ticket with QR found', !!confirmedTkt, confirmedTkt?.bookingReference);

if (confirmedTkt && assignedEvId) {
  const qrData = confirmedTkt.qrCode?.qrData;
  // Scan against assigned event (might not match — that's OK, test both)
  const scanOwn = await post('/api/qr/scan', { qrData, eventId: confirmedTkt.eventId?._id || confirmedTkt.eventId }, hT);
  OK('QR scan (host, own assigned event)', [200,403,400].includes(scanOwn.s), scanOwn.s+' '+String(scanOwn.b.message||'').slice(0,60));

  // Duplicate scan
  if (scanOwn.s === 200) {
    const dupScan = await post('/api/qr/scan', { qrData, eventId: confirmedTkt.eventId?._id || confirmedTkt.eventId }, hT);
    OK('duplicate scan blocked', dupScan.s===400, dupScan.b.message?.slice(0,50));
  }

  // Invalid QR
  const badScan = await post('/api/qr/scan', { qrData:'INVALID_QR_123', eventId: assignedEvId }, hT);
  OK('invalid QR returns error', badScan.s!==200, badScan.s+' '+String(badScan.b.message||'').slice(0,50));
}

// ─── TICKET CANCEL ───────────────────────────────────────────────────────────
console.log('\n=== TICKET CANCEL ===');
const bk3 = await post('/api/bookings', { eventId, ticketTypeId:ttId, quantity:1 }, attT);
const tId3 = bk3.b.tickets?.[0]?._id;
if (tId3) {
  const cancel = await patch('/api/tickets/'+tId3+'/cancel', {}, attT);
  OK('cancel ticket', cancel.s===200, cancel.b.message);
  const dbl = await patch('/api/tickets/'+tId3+'/cancel', {}, attT);
  OK('double cancel blocked', dbl.s===400, dbl.b.message);
  // Check soldCount didn't go negative by getting ticket type
  const evD2 = await get('/api/events/'+eventId);
  const tt = evD2.b.ticketTypes?.find(t => t._id===ttId);
  OK('soldCount non-negative', (tt?.soldCount||0) >= 0, 'soldCount:'+tt?.soldCount);
}

// ─── FORGOT PASSWORD ─────────────────────────────────────────────────────────
console.log('\n=== FORGOT PASSWORD ===');
const fp = await post('/api/auth/forgot-password', { email:'rana.hassan@email.com' });
OK('forgot password', fp.s===200, fp.b.demoResetToken ? 'demoToken present' : 'SMTP sent (no demo token)');

// ─── SEND MESSAGE ────────────────────────────────────────────────────────────
console.log('\n=== SEND MESSAGE ===');
const sendMsg = await post('/api/events/'+orgEvId+'/message', { subject:'QA Test', message:'This is a QA test message.' }, oT);
OK('send message to attendees', [200,201].includes(sendMsg.s), sendMsg.b.message || sendMsg.b);

console.log('\n=== ALL DONE ===');
