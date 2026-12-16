-- AetherFlow AI — K&S matter install (generated, compact). Idempotent.
-- Client, matter, 37 planned tasks + assignments, 14 calendar events. No time entries
-- (those are released weekly by aetherflow_release_week.sql). Inserting the matter fires
-- ks.sync_matter_project(), which creates the Rose project for it.
begin;
insert into ks.clients (id, name, email, address) values ('af000000-0000-4000-8000-000000000002', 'AetherFlow AI Pty Ltd', 'elena@aetherflow.example', 'Sydney NSW') on conflict (id) do nothing;
insert into ks.matters (id, client_id, title, description, status, matter_type, lead_partner_id, hourly_rate, fee_type, fixed_fee, start_date, end_date, shared_teaching)
values ('af000000-0000-4000-8000-000000000001', 'af000000-0000-4000-8000-000000000002', 'AetherFlow AI — Delaware Flip & Series A',
 'KS-2027-0112. Australian counsel to AetherFlow AI Pty Ltd on its flip into a Delaware parent (AetherFlow AI, Inc.) and the US$12M Series A led by Horizon Peak Ventures. Capped fee A$95,000 + GST, 50% deferred to Series A closing. US counsel: Vanguard Emerging Growth LLP. Investor counsel: Sterling & Vance LLP.',
 'active','Venture Capital','550e8400-e29b-41d4-a716-446655440002',null,'fixed_fee',95000,'2027-02-15','2027-04-23',true) on conflict (id) do nothing;
insert into ks.tasks (id, matter_id, title, status, priority, assigned_to, workstream, phase, commencement_date, due_date, estimated_total_hours, actual_hours, order_position)
select ('af000000-0000-4000-8000-'||lpad(v.n::text,12,'0'))::uuid, 'af000000-0000-4000-8000-000000000001', v.title, 'open', v.pri, p.id, v.ws, v.ph, v.st::date, (v.due||' 17:00:00+11')::timestamptz, v.est, 0, v.n
from (values
(1,'Conflict check — AetherFlow, Horizon Peak, Lone Star, founders','medium','MR','Scoping','Engagement & Scoping','2027-02-15','2027-02-15',1.5),
(2,'Founder intake call and file note','medium','DO','Scoping','Engagement & Scoping','2027-02-15','2027-02-16',3.5),
(3,'Engagement letter, scope and exclusions','medium','DO','Scoping','Engagement & Scoping','2027-02-17','2027-02-18',4),
(4,'Fee estimate behind the A$95k cap','medium','DO','Scoping','Engagement & Scoping','2027-02-18','2027-02-19',4),
(5,'Matter plan and division of labour with Vanguard','medium','DO','Scoping','Engagement & Scoping','2027-02-18','2027-02-19',3),
(6,'Review Horizon Peak term sheet — Australian perspective','high','DO','Corporate','Term Sheet','2027-02-18','2027-02-22',6),
(7,'One-page founder briefing on the term sheet','medium','DO','Corporate','Term Sheet','2027-02-20','2027-02-23',3),
(8,'Founder call — term sheet decisions (Wed 9am)','medium','PI','Corporate','Term Sheet','2027-02-21','2027-02-24',3.0),
(9,'Comments to Vanguard: Reorganisation, IP and founder terms','medium','DO','Corporate','Term Sheet','2027-02-22','2027-02-25',5),
(10,'Diary term sheet expiry and exclusivity in Sydney time','high','MR','Corporate','Term Sheet','2027-02-23','2027-02-26',0.5),
(11,'Flip step plan — Australian law (v1.0)','medium','DO','Corporate','Flip Structuring','2027-03-01','2027-03-05',10),
(12,'Coordinate tax advice — rollover, ESS, R&D, IP location','medium','DO','Corporate','Flip Structuring','2027-03-01','2027-03-04',3),
(13,'FIRB and national security business check','medium','AR','Regulatory','Flip Structuring','2027-02-28','2027-03-03',3),
(14,'Share exchange agreement — Pty Ltd holders to Inc.','high','AR','Corporate','Flip Structuring','2027-03-07','2027-03-12',11),
(15,'Pty Ltd board and shareholder approvals; pre-emption waivers','medium','AR','Corporate','Flip Structuring','2027-03-07','2027-03-11',6),
(16,'SAFE termination deed — Pty Ltd SAFEs replaced by Inc. SAFEs','medium','AR','Corporate','Flip Structuring','2027-03-09','2027-03-12',5),
(17,'ESS replacement option offer documents','medium','AR','Employment','Flip Structuring','2027-03-13','2027-03-17',6),
(18,'Flip completion — registers, certificates, signature pages','high','MR','Corporate','Flip Structuring','2027-03-16','2027-03-19',4),
(19,'ASIC change to members of Pty Ltd (28 days from flip)','medium','MR','Corporate','Post Closing','2027-04-13','2027-04-16',1),
(20,'Australian data room index — Pty Ltd records','medium','MR','Data Room','Due Diligence','2027-03-01','2027-03-05',6),
(21,'IP audit — founders, employees, contractors (Sydney)','high','TN','IP & Technology','Due Diligence','2027-03-06','2027-03-10',6),
(22,'Moral rights consents — Australian contributors','medium','TN','IP & Technology','Due Diligence','2027-03-28','2027-03-31',4),
(23,'Confirmatory assignments — Junwei Park and 2 contractors','high','TN','IP & Technology','Due Diligence','2027-03-28','2027-04-01',6),
(24,'Intra-group exclusive IP licence and R&D services agreement','medium','DO','IP & Technology','Due Diligence','2027-03-29','2027-04-02',10),
(25,'Open-source (AGPL) remediation — legal input','high','TN','IP & Technology','Due Diligence','2027-03-27','2027-03-30',3),
(26,'Sydney employment contracts — IP and confidentiality','medium','AR','Employment','Due Diligence','2027-03-09','2027-03-12',5),
(27,'Option plan over-grant — ratification','medium','AR','Employment','Due Diligence','2027-03-27','2027-03-30',4),
(28,'APP 8 cross-border disclosure memo; customer consents','medium','TN','Privacy & Data','Due Diligence','2027-03-29','2027-04-02',6),
(29,'Australian sections of disclosure schedules','medium','DO','Corporate','Documentation & Negotiation','2027-04-02','2027-04-06',9),
(30,'Review NVCA suite for Australian-subsidiary effects only','medium','DO','Corporate','Documentation & Negotiation','2027-04-03','2027-04-07',6),
(31,'Pty Ltd constitution — s 187 wholly-owned subsidiary amendment','medium','AR','Corporate','Documentation & Negotiation','2027-04-04','2027-04-07',3),
(32,'Closing checklist — Australian deliverables','medium','MR','Closing','Closing','2027-04-05','2027-04-08',3),
(33,'Officer certificate and Australian bring-down','medium','DO','Closing','Closing','2027-04-06','2027-04-09',2),
(34,'Closing call (Thu 8 Apr Pacific / Fri 9 Apr Sydney)','high','DO','Closing','Closing','2027-04-06','2027-04-09',3),
(35,'ESS replacement grants register','medium','AR','Employment','Post Closing','2027-04-11','2027-04-14',3),
(36,'Post-closing report to founders','medium','DO','Corporate','Post Closing','2027-04-13','2027-04-16',3),
(37,'Matter close-out and file review','medium','MR','Scoping','Post Closing','2027-04-18','2027-04-21',3)) v(n,title,pri,who,ws,ph,st,due,est)
join (values ('PI','550e8400-e29b-41d4-a716-446655440002'::uuid,850),('DO','550e8400-e29b-41d4-a716-446655440004'::uuid,600),('TN','550e8400-e29b-41d4-a716-446655440005'::uuid,300),('AR','72fad04a-fc8d-47ee-bd7c-af0307a9e596'::uuid,300),('MR','550e8400-e29b-41d4-a716-446655440006'::uuid,200),('JB','550e8400-e29b-41d4-a716-446655440001'::uuid,850)) p(c,id,rate) on p.c=v.who
on conflict (id) do nothing;
insert into ks.task_assignments (task_id, user_id, estimated_hours, actual_hours)
select ('af000000-0000-4000-8000-'||lpad(v.n::text,12,'0'))::uuid, p.id, v.h, 0 from (values (1,'MR',1.5),(2,'PI',1.5),(2,'DO',2),(3,'DO',4),(4,'DO',3),(4,'PI',1),(5,'DO',3),(6,'DO',4),(6,'PI',2),(7,'DO',3),(8,'PI',1.5),(8,'DO',1.5),(9,'DO',3),(9,'TN',2),(10,'MR',0.5),(11,'DO',6),(11,'AR',4),(12,'PI',1),(12,'DO',2),(13,'AR',3),(14,'AR',8),(14,'DO',3),(15,'AR',4),(15,'MR',2),(16,'AR',4),(16,'DO',1),(17,'AR',6),(18,'MR',3),(18,'AR',1),(19,'MR',1),(20,'MR',6),(21,'TN',6),(22,'TN',4),(23,'TN',5),(23,'DO',1),(24,'DO',6),(24,'TN',4),(25,'TN',3),(26,'AR',5),(27,'AR',4),(28,'TN',5),(28,'DO',1),(29,'DO',5),(29,'AR',4),(30,'DO',6),(31,'AR',3),(32,'MR',3),(33,'DO',2),(34,'PI',1),(34,'DO',2),(35,'AR',3),(36,'DO',3),(37,'MR',2),(37,'DO',1)) v(n,c,h)
join (values ('PI','550e8400-e29b-41d4-a716-446655440002'::uuid,850),('DO','550e8400-e29b-41d4-a716-446655440004'::uuid,600),('TN','550e8400-e29b-41d4-a716-446655440005'::uuid,300),('AR','72fad04a-fc8d-47ee-bd7c-af0307a9e596'::uuid,300),('MR','550e8400-e29b-41d4-a716-446655440006'::uuid,200),('JB','550e8400-e29b-41d4-a716-446655440001'::uuid,850)) p(c,id,rate) on p.c=v.c
where not exists (select 1 from ks.task_assignments a where a.task_id=('af000000-0000-4000-8000-'||lpad(v.n::text,12,'0'))::uuid and a.user_id=p.id);
insert into ks.calendar_events (id, title, start_time, end_time, attendees, matter_id)
select ('af000000-0000-4000-8000-0000000e'||lpad(v.i::text,4,'0'))::uuid, v.t, v.s::timestamptz, v.e::timestamptz,
 (select array_agg(p.id) from (values ('PI','550e8400-e29b-41d4-a716-446655440002'::uuid,850),('DO','550e8400-e29b-41d4-a716-446655440004'::uuid,600),('TN','550e8400-e29b-41d4-a716-446655440005'::uuid,300),('AR','72fad04a-fc8d-47ee-bd7c-af0307a9e596'::uuid,300),('MR','550e8400-e29b-41d4-a716-446655440006'::uuid,200),('JB','550e8400-e29b-41d4-a716-446655440001'::uuid,850)) p(c,id,rate) where p.c = any(string_to_array(v.a,','))), 'af000000-0000-4000-8000-000000000001'
from (values (0,'Founder intake call (Elena Sydney / Marcus Austin)','2027-02-16 08:00+11','2027-02-16 09:30+11','PI,DO'),
(1,'Horizon Peak term sheet received','2027-02-22 07:40+11','2027-02-22 08:00+11','DO'),
(2,'Founder call — term sheet decisions','2027-02-24 09:00+11','2027-02-24 10:00+11','PI,DO'),
(3,'DEADLINE: term sheet expires 5:00 pm Pacific Mon 1 Mar','2027-03-01 17:00-08','2027-03-01 17:00-08','DO,MR'),
(4,'Tax structuring advice due (Barlow Kemp)','2027-03-05 17:00+11','2027-03-05 17:30+11','DO'),
(5,'US clocks change (Austin UTC-5, California UTC-7)','2027-03-14 02:00-06','2027-03-14 03:00-06','MR'),
(6,'Flip completion — target','2027-03-19 12:00+11','2027-03-19 13:00+11','AR,MR'),
(7,'Sterling & Vance diligence findings expected','2027-03-24 12:00-07','2027-03-24 13:00-07','DO,TN'),
(8,'Remediation plan due to Sterling & Vance (COB Pacific)','2027-03-26 17:00-07','2027-03-26 17:30-07','DO'),
(9,'DEADLINE: exclusivity ends 5:00 pm Pacific (30th day)','2027-03-31 17:00-07','2027-03-31 17:00-07','PI,DO'),
(10,'Sydney clocks change (AEST UTC+10)','2027-04-04 03:00+11','2027-04-04 03:00+10','MR'),
(11,'Closing call','2027-04-08 10:00-07','2027-04-08 12:00-07','PI,DO'),
(12,'ASIC change to members — 28 days from flip','2027-04-16 17:00+10','2027-04-16 17:30+10','MR'),
(13,'Marcus Vance US election window ends (30 days from 19 Mar) — not K&S advice','2027-04-18 17:00-05','2027-04-18 17:30-05','DO')) v(i,t,s,e,a)
on conflict (id) do nothing;
commit;
