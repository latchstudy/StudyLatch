import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const directory=mkdtempSync(join(tmpdir(),'student-ai-data-'));process.env.NODE_ENV='test';process.env.RESEND_API_KEY='';process.env.EMAIL_FROM='';process.env.DATABASE_PATH=join(directory,'data.sqlite');process.env.ADMIN_EMAIL='admin@example.test';process.env.ADMIN_PASSWORD='AdminPassword123456';
const{api,db}=await import('./server.mjs');await new Promise(resolve=>api.listen(0,'127.0.0.1',resolve));const base=`http://127.0.0.1:${api.address().port}`;
const send=(path,{method='GET',cookie,payload}={})=>fetch(`${base}/api/${path}`,{method,headers:{...(cookie?{cookie}:{}),...(payload?{'content-type':'application/json'}:{})},...(payload?{body:JSON.stringify(payload)}:{})});
const session=async(email,password)=>{const response=await send('auth/login',{method:'POST',payload:{email,password}});assert.equal(response.status,200);return{cookie:response.headers.get('set-cookie').split(';')[0],user:(await response.json()).user};};
const verifiedSignup=async(payload)=>{let code='';const prior=console.info;console.info=(...args)=>{const match = args.join(' ').match(/Development email verification code:\s+\S+\s+(\d{6})/); if (match) code = match[1];};try{const pending=await send('auth/register',{method:'POST',payload});assert.equal(pending.status,200);const verified=await send('auth/verify-email',{method:'POST',payload:{email:payload.email,code}});assert.equal(verified.status,201);return{...(await verified.json()),cookie:verified.headers.get('set-cookie').split(';')[0]};}finally{console.info=prior;}};
try{
  const signup=await verifiedSignup({name:'Test Student',email:'student@example.test',password:'StudentPass1234'});const student=signup.user;const studentSession=signup.cookie;
  const profile=await send('profile',{cookie:studentSession});assert.equal((await profile.json()).profile.student_number.startsWith('STU-'),true);
  const profileUpdate=await send('profile',{method:'PATCH',cookie:studentSession,payload:{program:'Computer Science',semester:2}});assert.equal((await profileUpdate.json()).profile.semester,2);
  assert.equal((await send('dashboard/summary',{cookie:studentSession})).status,200);
  const admin=await session(process.env.ADMIN_EMAIL,process.env.ADMIN_PASSWORD);
  const newCourse=await send('courses',{method:'POST',cookie:admin.cookie,payload:{code:'WEB101',name:'Web Development',semester:1,credits:3}});assert.equal(newCourse.status,201);const course=(await newCourse.json()).item;
  assert.equal((await send('enrollments',{method:'POST',cookie:admin.cookie,payload:{studentId:student.id,courseId:course.id}})).status,201);
  const newAssignment=await send('assignments',{method:'POST',cookie:admin.cookie,payload:{courseId:course.id,title:'First project',dueAt:'2026-12-01T10:00:00Z'}});assert.equal(newAssignment.status,201);const assignment=(await newAssignment.json()).item;
  assert.equal((await (await send('assignments',{cookie:studentSession})).json()).items.length,1);
  const submitted=await send('submissions',{method:'POST',cookie:studentSession,payload:{assignmentId:assignment.id,fileName:'work.pdf',fileUrl:'https://example.test/work.pdf'}});assert.equal(submitted.status,201);const submission=(await submitted.json()).item;
  const forbiddenGrade=await send(`submissions/${submission.id}`,{method:'PATCH',cookie:studentSession,payload:{grade:100,feedback:'Great'}});assert.equal(forbiddenGrade.status,403);assert.equal(forbiddenGrade.headers.get('content-type').includes('json'),true);assert.match((await forbiddenGrade.json()).error,/cannot manage/i);
  assert.equal((await send('notices',{method:'POST',cookie:admin.cookie,payload:{title:'Term update',content:'The new term begins soon.'}})).status,201);
  const createProfessor=await send('users',{method:'POST',cookie:admin.cookie,payload:{name:'Test Professor',email:'professor@example.test',password:'ProfessorPass123',role:'professor',status:'active'}});assert.equal(createProfessor.status,201);const professor=(await createProfessor.json()).user;
  assert.equal((await send(`courses/${course.id}`,{method:'PATCH',cookie:admin.cookie,payload:{professorId:professor.id}})).status,200);
  const professorSession=await session('professor@example.test','ProfessorPass123');
  const professorRoster=await send(`courses/${course.id}/students`,{cookie:professorSession.cookie});assert.equal(professorRoster.status,200);assert.equal((await professorRoster.json()).students.length,1);
  const graded=await send(`submissions/${submission.id}`,{method:'PATCH',cookie:professorSession.cookie,payload:{grade:81,feedback:'Good work.'}});assert.equal(graded.status,200);assert.equal((await graded.json()).item.grade,81);
  const gradedSubmissions=await send('submissions',{cookie:professorSession.cookie});assert.equal((await gradedSubmissions.json()).items.find((item)=>item.id===submission.id).grade,81);
  assert.equal((await send(`submissions/${submission.id}`,{method:'PATCH',cookie:professorSession.cookie,payload:{grade:101,feedback:'Too high.'}})).status,400);
  const professorNotice=await send('notices',{method:'POST',cookie:professorSession.cookie,payload:{title:'Professor notice',content:'An update for my students.'}});assert.equal(professorNotice.status,201);const noticeId=(await professorNotice.json()).item.id;
  assert.equal((await send(`notices/${noticeId}`,{method:'PATCH',cookie:professorSession.cookie,payload:{title:'Updated professor notice'}})).status,200);
  const material=await send('study-materials',{method:'POST',cookie:professorSession.cookie,payload:{courseId:course.id,title:'Lecture notes',description:'First lesson',fileType:'pdf',fileUrl:'https://example.test/notes'}});assert.equal(material.status,201);const materialId=(await material.json()).item.id;
  assert.equal((await send(`study-materials/${materialId}`,{method:'PATCH',cookie:professorSession.cookie,payload:{title:'Updated notes'}})).status,200);
  const event=await send('events',{method:'POST',cookie:professorSession.cookie,payload:{title:'Campus run',description:'Join the campus running event.',eventType:'sports',date:'2027-12-01',time:'10:00',venue:'Campus'}});assert.equal(event.status,201);const eventId=(await event.json()).item.id;
  const registration=await send(`events/register?eventId=${eventId}`,{method:'POST',cookie:studentSession});assert.equal(registration.status,200);assert.equal((await registration.json()).registered,true);
  const registeredEvents=await (await send('events',{cookie:studentSession})).json();assert.equal(registeredEvents.items.find((item)=>item.id===eventId).registered,true);assert.equal(registeredEvents.items.find((item)=>item.id===eventId).registeredCount,1);
  const eventUpdate=await send(`events/${eventId}`,{method:'PATCH',cookie:professorSession.cookie,payload:{title:'Campus fun run'}});assert.equal(eventUpdate.status,200);assert.equal((await eventUpdate.json()).item.title,'Campus fun run');
  assert.equal((await send('events',{cookie:studentSession})).status,200);
  const projectCreated=await send('projects',{method:'POST',cookie:professorSession.cookie,payload:{title:'Campus prototype studio',description:'Create a small prototype that improves one campus experience.',requirements:'Share a working link and explain your design choices.',dueAt:new Date(Date.now()+86400000).toISOString(),maxTeamSize:2}});assert.equal(projectCreated.status,201);const project=(await projectCreated.json()).item;
  const studentProjects=await (await send('projects',{cookie:studentSession})).json();assert.equal(studentProjects.items.find((item)=>item.id===project.id).joined,false);
  const joined=await send(`projects/join?projectId=${project.id}`,{method:'POST',cookie:studentSession,payload:{teamName:'Prototype team'}});assert.equal(joined.status,201);const team=(await joined.json()).team;assert.ok(team.inviteCode);
  const secondSignup=await verifiedSignup({name:'Second Student',email:'second@example.test',password:'StudentPass1234'});const secondCookie=secondSignup.cookie;
  assert.equal((await send(`projects/join?projectId=${project.id}`,{method:'POST',cookie:secondCookie,payload:{inviteCode:team.inviteCode}})).status,201);
  assert.equal((await send(`projects/${project.id}/submit`,{method:'POST',cookie:studentSession,payload:{submissionUrl:'https://example.test/prototype',notes:'First submission'}})).status,201);
  assert.equal((await send(`projects/${project.id}/reviews/${(await (await send(`projects/${project.id}`,{cookie:professorSession.cookie})).json()).item.submissions[0].id}`,{method:'PATCH',cookie:professorSession.cookie,payload:{score:88,feedback:'Clear approach and a useful prototype.'}})).status,200);
  const reviewed=(await (await send(`projects/${project.id}`,{cookie:studentSession})).json()).item;assert.equal(reviewed.submission.score,88);assert.equal(reviewed.submission.feedback,'Clear approach and a useful prototype.');
  const closed=await send(`projects/${project.id}`,{method:'PATCH',cookie:professorSession.cookie,payload:{status:'closed'}});assert.equal(closed.status,200);assert.equal((await send(`projects/${project.id}/submit`,{method:'POST',cookie:studentSession,payload:{submissionUrl:'https://example.test/final'}})).status,400);
  assert.equal((await send('assignments',{method:'POST',cookie:professorSession.cookie,payload:{courseId:course.id,title:'Professor task',dueAt:'2026-12-03T10:00:00Z'}})).status,201);
  const denied=await send('users',{cookie:studentSession});assert.equal(denied.status,403);
  assert.equal((await send('dashboard/summary',{cookie:admin.cookie})).status,200);
  console.log('Data API check passed: course and assignment access, project creation, team joins, deadline enforcement, project submissions, professor reviews, user provisioning, notices, and role permissions.');
}finally{await new Promise(resolve=>api.close(resolve));db.close();rmSync(directory,{recursive:true,force:true});}


