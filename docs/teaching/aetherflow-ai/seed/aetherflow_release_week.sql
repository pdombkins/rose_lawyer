-- =====================================================================
-- AetherFlow AI — WEEKLY RELEASE (generated)
-- Run at the START of each teaching week, BEFORE class, in the Supabase SQL
-- editor (project Rose.Lawyer). Change ONLY the number on the >>> line.
-- Weeks: 1 2 3 4 5 7 8 9 10 (week 6 = flexibility week).
--   1. links Library folders for weeks <= target to every Rose project mapped
--      to the AetherFlow matter;
--   2. creates unplanned (scope-creep) tasks that have "happened" by then;
--   3. releases K&S time entries dated BEFORE the target Monday;
--   4. sets each planned task's status as at that Monday.
-- Idempotent and forward-only (a lower week removes nothing).
-- Entry ids af000000-0000-4000-8000-0000007NNNNN; task ids ...-0000000000NN.
-- =====================================================================
begin;
create temp table af_target on commit drop as select
  1 as wk   -- >>> TARGET WEEK
, date '2027-02-15' as w1;
create temp table af_p on commit drop as select * from (values ('PI','550e8400-e29b-41d4-a716-446655440002'::uuid,850),('DO','550e8400-e29b-41d4-a716-446655440004'::uuid,600),('TN','550e8400-e29b-41d4-a716-446655440005'::uuid,300),('AR','72fad04a-fc8d-47ee-bd7c-af0307a9e596'::uuid,300),('MR','550e8400-e29b-41d4-a716-446655440006'::uuid,200),('JB','550e8400-e29b-41d4-a716-446655440001'::uuid,850)) p(c,id,rate);

insert into library_folder_project_links (folder_id, project_id, linked_by)
select f.id, mp.project_id, 'a3e483e5-0e15-4eec-9bac-a41e364a7e30'
from (values ('AetherFlow — Case file',1), ('AetherFlow — Week 1 — Scoping & estimating',1), ('AetherFlow — Week 2 — Teams, leadership & communication',2), ('AetherFlow — Week 3 — Process & design thinking',3), ('AetherFlow — Week 4 — Data, AI & legal technology',4), ('AetherFlow — Week 5 — Recap',5), ('AetherFlow — Week 7 — Demand management & right-sourcing',7), ('AetherFlow — Week 8 — Ethics, CX & EX',8), ('AetherFlow — Week 9 — Change management',9), ('AetherFlow — Week 10 — Group assessment',10)) v(name, wk)
join library_folders f on f.name = v.name and f.user_id = 'a3e483e5-0e15-4eec-9bac-a41e364a7e30'
join ks.matter_projects mp on mp.matter_id = 'af000000-0000-4000-8000-000000000001'
cross join af_target t
where v.wk <= t.wk
  and not exists (select 1 from library_folder_project_links l where l.folder_id = f.id and l.project_id = mp.project_id);

insert into ks.tasks (id, matter_id, title, status, priority, assigned_to, workstream, phase, commencement_date, due_date, estimated_total_hours, actual_hours, order_position)
select ('af000000-0000-4000-8000-'||lpad(v.n::text,12,'0'))::uuid, 'af000000-0000-4000-8000-000000000001', v.title, 'open', 'medium', p.id, v.ws, v.ph, v.st::date, (v.due||' 17:00:00+11')::timestamptz, 0, 0, v.pos
from (values
  (101,'US sections of disclosure schedules (Vanguard request)','AR','Corporate','Documentation & Negotiation','2027-03-29','2027-04-05',40,7),
  (102,'Comments on NVCA Investors’ Rights Agreement (at Elena’s request)','DO','Corporate','Documentation & Negotiation','2027-04-05','2027-04-06',41,8),
  (103,'Explanatory note to engineers on IP consents','TN','IP & Technology','Due Diligence','2027-03-29','2027-03-30',42,7),
  (104,'Founder call — Marcus personal acceleration and tax questions','PI','Closing','Closing','2027-04-05','2027-04-05',43,8),
  (105,'Out-of-hours calls with Austin (deal team)','TN','Closing','Closing','2027-03-29','2027-04-09',44,7)) v(n,title,who,ws,ph,st,due,pos,rel)
join af_p p on p.c = v.who cross join af_target t
where v.rel <= t.wk
on conflict (id) do nothing;

insert into ks.task_assignments (task_id, user_id, estimated_hours, actual_hours)
select ('af000000-0000-4000-8000-'||lpad(v.n::text,12,'0'))::uuid, p.id, 0, 0 from (values (101,'AR',7),(102,'DO',8),(103,'TN',7),(104,'PI',8),(105,'TN',7),(105,'DO',7)) v(n,c,rel)
join af_p p on p.c = v.c cross join af_target t
where v.rel <= t.wk and exists (select 1 from ks.tasks k where k.id = ('af000000-0000-4000-8000-'||lpad(v.n::text,12,'0'))::uuid)
  and not exists (select 1 from ks.task_assignments a where a.task_id = ('af000000-0000-4000-8000-'||lpad(v.n::text,12,'0'))::uuid and a.user_id = p.id);

-- time entries: (k, task n, person, mm-dd of 2027, hours, m=manual a=adjustment x=out-of-hours call)
insert into ks.time_entries (id, matter_id, task_id, user_id, date, hours, hourly_rate, billable, description, source)
select ('af000000-0000-4000-8000-0000007'||lpad(v.k::text,5,'0'))::uuid, 'af000000-0000-4000-8000-000000000001', k.id, p.id, ('2027-'||v.d)::date, v.h, p.rate, true,
  case v.s when 'x' then 'Call with Austin' when 'a' then 'Catch-up: time not recorded at the time — '||k.title else k.title end,
  case v.s when 'a' then 'adjustment' else 'manual' end
from (values (1,1,'MR','02-15',0.5,'m'),(2,1,'MR','02-15',0.5,'m'),(3,1,'MR','02-15',0.5,'m'),(4,2,'PI','02-16',1,'m'),(5,2,'PI','02-16',0.8,'m'),(6,2,'DO','02-15',2.4,'m'),(7,3,'DO','02-17',1.5,'m'),(8,3,'DO','02-15',2.5,'m'),(9,3,'DO','02-17',1.5,'m'),(10,3,'DO','02-17',0.5,'m'),(11,4,'DO','02-18',1.5,'m'),(12,4,'DO','02-17',0.6,'m'),(13,4,'PI','02-19',0.7,'m'),(14,5,'DO','02-17',1.5,'m'),(15,5,'DO','02-18',1,'m'),(16,5,'DO','02-18',2,'m'),(17,5,'DO','02-18',1,'m'),(18,5,'DO','02-17',0.5,'m'),(19,6,'DO','02-16',2.5,'m'),(20,6,'DO','02-16',1,'m'),(21,6,'DO','02-19',1.5,'m'),(22,6,'DO','02-22',1.4,'m'),(23,6,'PI','02-22',0.5,'m'),(24,6,'PI','02-22',2,'m'),(25,6,'PI','02-19',0.7,'m'),(26,7,'DO','02-19',1,'m'),(27,7,'DO','02-17',2.5,'m'),(28,7,'DO','02-23',0.5,'m'),(29,7,'DO','02-23',2.0,'m'),(30,8,'PI','02-22',1.5,'m'),(31,8,'DO','02-22',1.5,'m'),(32,9,'DO','02-22',1,'m'),(33,9,'DO','02-24',0.5,'m'),(34,9,'DO','02-22',2.5,'m'),(35,9,'DO','02-22',1.4,'m'),(36,9,'TN','02-22',2.5,'m'),(37,9,'TN','02-23',1.1,'m'),(38,10,'MR','02-25',0.5,'m'),(39,11,'DO','02-24',0.5,'m'),(40,11,'DO','02-22',0.5,'m'),(41,11,'DO','03-01',1.5,'m'),(42,11,'DO','02-26',2.5,'m'),(43,11,'DO','03-02',0.7,'m'),(44,11,'DO','03-12',5.7,'a'),(45,11,'AR','03-03',2,'m'),(46,11,'AR','03-03',1,'m'),(47,11,'AR','03-01',0.8,'m'),(48,11,'AR','03-12',3.8,'a'),(49,12,'PI','03-03',1.2,'m'),(50,12,'PI','03-12',1.3,'a'),(51,12,'DO','03-01',1,'m'),(52,12,'DO','03-03',1.5,'m'),(53,12,'DO','03-12',2.5,'a'),(54,13,'AR','03-03',1.5,'m'),(55,13,'AR','03-12',1.5,'a'),(56,14,'AR','03-04',1,'m'),(57,14,'AR','03-04',1.5,'m'),(58,14,'AR','03-02',0.5,'m'),(59,14,'AR','03-10',1.5,'m'),(60,14,'AR','03-03',1.1,'m'),(61,14,'AR','03-12',5.6,'a'),(62,14,'DO','03-11',1.5,'m'),(63,14,'DO','03-10',0.6,'m'),(64,14,'DO','03-12',2.1,'a'),(65,15,'AR','03-08',2.5,'m'),(66,15,'AR','03-05',1.5,'m'),(67,15,'AR','03-09',0.4,'m'),(68,15,'AR','03-12',4.4,'a'),(69,15,'MR','03-11',2.2,'m'),(70,15,'MR','03-12',2.2,'a'),(71,16,'AR','03-23',2.0,'m'),(72,16,'AR','04-02',8.0,'a'),(73,16,'DO','04-01',0.5,'m'),(74,16,'DO','04-02',2.0,'a'),(75,17,'AR','03-12',1,'m'),(76,17,'AR','03-10',1,'m'),(77,17,'AR','03-12',2,'m'),(78,17,'AR','03-12',0.8,'m'),(79,17,'AR','03-26',4.8,'a'),(80,18,'MR','03-19',1.5,'m'),(81,18,'MR','03-19',0.7,'m'),(82,18,'MR','03-26',2.3,'a'),(83,18,'AR','03-18',0.8,'m'),(84,18,'AR','03-26',0.7,'a'),(85,19,'MR','04-22',0.9,'m'),(86,19,'MR','04-23',0.1,'a'),(87,20,'MR','02-24',1,'m'),(88,20,'MR','02-26',0.5,'m'),(89,20,'MR','03-03',1.5,'m'),(90,20,'MR','02-23',0.5,'m'),(91,20,'MR','02-23',1.6,'m'),(92,20,'MR','03-12',5.1,'a'),(93,21,'TN','03-03',1,'m'),(94,21,'TN','03-10',2,'m'),(95,21,'TN','03-04',0.9,'m'),(96,21,'TN','03-12',3.9,'a'),(97,22,'TN','04-05',1.5,'m'),(98,22,'TN','04-05',0.1,'m'),(99,22,'TN','04-09',6.4,'a'),(100,23,'TN','03-22',2,'m'),(101,23,'TN','03-31',0.5,'m'),(102,23,'TN','03-25',0.1,'m'),(103,23,'TN','04-02',10.4,'a'),(104,23,'DO','03-30',0.5,'m'),(105,23,'DO','04-02',2.1,'a'),(106,24,'DO','03-31',1.8,'m'),(107,24,'DO','04-02',7.2,'a'),(108,24,'TN','03-30',1,'m'),(109,24,'TN','04-02',0.2,'m'),(110,24,'TN','04-02',4.8,'a'),(111,25,'TN','03-30',0.8,'m'),(112,25,'TN','04-02',3.4,'a'),(113,26,'AR','03-11',1.5,'m'),(114,26,'AR','03-09',1.0,'m'),(115,26,'AR','03-12',2.5,'a'),(116,27,'AR','03-25',0.5,'m'),(117,27,'AR','03-30',0.5,'m'),(118,27,'AR','03-30',0.2,'m'),(119,27,'AR','04-02',4.8,'a'),(120,28,'TN','03-30',1.3,'m'),(121,28,'TN','04-02',5.2,'a'),(122,28,'DO','04-01',0.3,'m'),(123,28,'DO','04-02',1.0,'a'),(124,29,'DO','03-30',0.5,'m'),(125,29,'DO','03-30',1.1,'m'),(126,29,'DO','04-09',6.4,'a'),(127,29,'AR','03-31',1,'m'),(128,29,'AR','04-01',0.3,'m'),(129,29,'AR','04-09',5.1,'a'),(130,30,'DO','04-01',0.5,'m'),(131,30,'DO','04-06',1.1,'m'),(132,30,'DO','04-09',6.2,'a'),(133,31,'AR','04-07',0.6,'m'),(134,31,'AR','04-09',2.4,'a'),(135,32,'MR','04-06',0.9,'m'),(136,32,'MR','04-09',3.6,'a'),(137,33,'DO','04-07',0.4,'m'),(138,33,'DO','04-09',1.6,'a'),(139,34,'PI','04-07',0.4,'m'),(140,34,'PI','04-09',1.6,'a'),(141,34,'DO','04-09',0.8,'m'),(142,34,'DO','04-09',3.2,'a'),(143,35,'AR','04-13',0.5,'m'),(144,35,'AR','04-12',1,'m'),(145,35,'AR','04-13',1.2,'m'),(146,35,'AR','04-16',0.3,'a'),(147,36,'DO','04-20',1,'m'),(148,36,'DO','04-22',1,'m'),(149,36,'DO','04-20',0.7,'m'),(150,36,'DO','04-23',0.3,'a'),(151,37,'MR','04-19',1,'m'),(152,37,'MR','04-21',0.8,'m'),(153,37,'MR','04-23',0.2,'a'),(154,37,'DO','04-19',0.9,'m'),(155,37,'DO','04-23',0.1,'a'),(156,101,'AR','04-02',1,'m'),(157,101,'AR','04-05',0.2,'m'),(158,101,'AR','04-09',4.8,'a'),(159,102,'DO','04-01',1.5,'m'),(160,102,'DO','04-05',0.1,'m'),(161,102,'DO','04-09',6.4,'a'),(162,103,'TN','03-30',0.4,'m'),(163,103,'TN','04-02',1.6,'a'),(164,104,'PI','04-05',0.2,'m'),(165,104,'PI','04-09',0.8,'a'),(166,105,'TN','04-03',0.1,'x'),(167,105,'TN','04-04',0.1,'x'),(168,105,'TN','04-10',0.1,'x'),(169,105,'TN','04-11',0.1,'x'),(170,105,'DO','04-03',0.1,'x'),(171,105,'DO','04-04',0.1,'x'),(172,105,'DO','04-10',0.1,'x'),(173,105,'DO','04-11',0.1,'x'),(174,105,'DO','04-03',0.1,'x'),(175,105,'DO','04-11',0.1,'x')) v(k,n,c,d,h,s)
join af_p p on p.c = v.c
join ks.tasks k on k.id = ('af000000-0000-4000-8000-'||lpad(v.n::text,12,'0'))::uuid
cross join af_target t
where ('2027-'||v.d)::date < t.w1 + (t.wk-1)*7
on conflict (id) do nothing;

update ks.tasks k set
  status = x.st,
  completed_at = case when x.st = 'completed' then (x.cd||' 17:00:00+11')::timestamptz end
from (select s.n, s.cd, case when s.cw < t.wk then 'completed' when s.dw <= t.wk then 'in_progress' else 'open' end st
      from (values (1,1,1,'2027-02-15'),(2,1,1,'2027-02-16'),(3,1,1,'2027-02-18'),(4,1,1,'2027-02-19'),(5,1,1,'2027-02-19'),(6,2,2,'2027-02-22'),(7,2,2,'2027-02-23'),(8,2,2,'2027-02-24'),(9,2,2,'2027-02-25'),(10,2,2,'2027-02-26'),(11,3,3,'2027-03-05'),(12,3,3,'2027-03-04'),(13,3,3,'2027-03-03'),(14,4,4,'2027-03-12'),(15,4,4,'2027-03-11'),(16,4,7,'2027-04-02'),(17,5,5,'2027-03-17'),(18,5,5,'2027-03-19'),(19,9,10,'2027-04-23'),(20,3,3,'2027-03-05'),(21,4,4,'2027-03-10'),(22,7,8,'2027-04-07'),(23,7,7,'2027-04-01'),(24,7,7,'2027-04-02'),(25,7,7,'2027-03-30'),(26,4,4,'2027-03-12'),(27,7,7,'2027-03-30'),(28,7,7,'2027-04-02'),(29,8,8,'2027-04-06'),(30,8,8,'2027-04-07'),(31,8,8,'2027-04-07'),(32,8,8,'2027-04-08'),(33,8,8,'2027-04-09'),(34,8,8,'2027-04-09'),(35,9,9,'2027-04-14'),(36,9,10,'2027-04-23'),(37,10,10,'2027-04-21'),(101,8,8,'2027-04-05'),(102,8,8,'2027-04-06'),(103,7,7,'2027-03-30'),(104,8,8,'2027-04-05'),(105,8,8,'2027-04-09')) s(n,dw,cw,cd) cross join af_target t) x
where k.id = ('af000000-0000-4000-8000-'||lpad(x.n::text,12,'0'))::uuid
  and k.status is distinct from x.st;
commit;

select count(*) filter (where status='completed') completed, count(*) filter (where status='in_progress') in_progress,
  count(*) filter (where status='open') open,
  (select round(sum(hours),1) from ks.time_entries where matter_id='af000000-0000-4000-8000-000000000001') hours_recorded,
  (select round(sum(hours*hourly_rate)) from ks.time_entries where matter_id='af000000-0000-4000-8000-000000000001') value_aud
from ks.tasks where matter_id='af000000-0000-4000-8000-000000000001';
