-- Seed data (services, countries, scholarships, tour packages). Converted from the original Supabase seed migrations.
-- Fees are PROPOSED and services start inactive until the owner approves them in Admin.

-- 0002_seed.sql
insert into services (slug,title,summary,description,scope,inclusions,exclusions,duration_minutes,fee_pkr,fee_is_starting_price,fee_needs_review,is_active,refund_terms,sort_order) values
('visa-guidance-session', 'Visa Guidance Session', 'A 30-minute online consultation to understand your options and the general process.', 'A focused conversation about your travel, study or work goal. We explain the general visa categories that may apply, the usual document requirements and sensible next steps, using official sources as the reference.', 'Initial guidance and orientation only.', json_array('30-minute one-to-one online session', 'Overview of general visa options for your goal', 'Indicative document checklist based on official sources', 'Suggested next steps and official links'), json_array('Submission of any application', 'Legal advice', 'Government, embassy or biometric fees', 'Any guarantee of a visa or immigration outcome'), 30, 1500, false, true, true, 'Refund and cancellation conditions are set out in the Refund and Cancellation Policy (draft — pending owner approval).', 1),
('document-review', 'Document Review', 'A careful check of the documents you have prepared against the official checklist.', 'You prepare your documents; we review them against the published official requirements and tell you what looks complete, what may be missing and what to clarify before you apply.', 'Review and written feedback on documents prepared by you.', json_array('Review against the official checklist for your visa category', 'Written summary of gaps and suggestions', 'One follow-up clarification message'), json_array('Preparing or translating documents on your behalf', 'Submitting the application', 'Government, embassy or biometric fees', 'Any guarantee of a visa or immigration outcome'), null, 3500, false, true, true, 'Refund and cancellation conditions are set out in the Refund and Cancellation Policy (draft — pending owner approval).', 2),
('application-assistance', 'Application Assistance', 'Step-by-step help organising and completing your application. Availability pending regulatory review.', 'Practical help understanding the application form, organising supporting documents and preparing for submission. You remain the applicant and are responsible for the accuracy of everything you submit.', 'Guided assistance. Scope depends on destination and visa category.', json_array('Walk-through of the official application steps', 'Help organising supporting documents', 'Pre-submission checklist'), json_array('Representing you before an embassy or authority', 'Government, embassy or biometric fees', 'Legal advice', 'Any guarantee of a visa or immigration outcome'), null, 7500, true, true, false, 'Refund and cancellation conditions are set out in the Refund and Cancellation Policy (draft — pending owner approval).', 3)
on conflict (slug) do nothing;
insert into countries (slug,name,iso_code,is_active,sort_order) values
('united-states', 'United States', 'US', true, 1),
('united-kingdom', 'United Kingdom', 'GB', true, 2),
('australia', 'Australia', 'AU', true, 3),
('canada', 'Canada', 'CA', true, 4),
('serbia', 'Serbia', 'RS', true, 5),
('mexico', 'Mexico', 'MX', true, 6),
('china', 'China', 'CN', true, 7),
('other', 'Other / not sure yet', '—', true, 99)
on conflict (slug) do nothing;

-- 0004_seed_scholarships.sql
insert into scholarships (slug,name,country_slug,provider,degree_levels,funding_type,funding_details,deadline,deadline_note,eligibility_summary,official_url,last_verified,is_published) values
('world-in-serbia', 'World in Serbia', 'serbia', 'Government of the Republic of Serbia (Ministry of Education; Ministry of Foreign Affairs)', json_array('bachelor', 'master', 'doctoral'), 'full', 'The official page lists: free tuition, dormitory housing and meals, a monthly allowance, health insurance and an intensive Serbian-language course before enrolment.', null, 'The Ministry of Education announces a competition each year; no dates were stated on the page. Check the official page for the current call.', 'Per the official page: candidates from African, Asian, and Central and South American countries that are members or observer states of the Non-Aligned Movement, studying at state-founded universities. Confirm on the official page whether your country qualifies.', 'https://welcometoserbia.gov.rs/scholarships', '2026-10-22', true),
('mexican-government-scholarships-international-students', 'Mexican Government Scholarships for International Students (Becas de Excelencia)', 'mexico', 'AMEXCID, on behalf of Mexico''s Ministry of Foreign Affairs (SRE)', json_array('specialization', 'master', 'doctoral', 'research', 'academic mobility'), 'not_stated', 'The official page we read does not state what the scholarships cover. Check the current call.', null, 'The page we read was last updated on 27 August 2020 and refers to a 2020 call. Confirm the current call and dates on the official site.', 'Per the official page: foreign citizens from more than 180 countries under bilateral, multilateral or special agreements, studying at participating Mexican institutions in programmes registered with CONACYT as National Quality Graduate Programmes.', 'https://consulmex.sre.gob.mx/hongkong/index.php/for-foreigners/studyinmexico/becas', '2026-10-22', true)
on conflict (slug) do nothing;

-- 0009_more_services.sql
insert into services (slug,title,summary,description,scope,inclusions,exclusions,duration_minutes,fee_pkr,fee_is_starting_price,fee_needs_review,is_active,refund_terms,sort_order) values
('application-documents-review','CV, SOP & Application Review','Feedback on your CV, statement of purpose or personal statement before you apply.','You write your own CV and statements; we read them closely and give clear written feedback on structure, clarity and what to strengthen, so your application reads well. We do not write them for you.','Review and written feedback on documents prepared by you. Fee to be confirmed before this service opens.',json_array('Review of your CV and/or SOP or personal statement','Written feedback on structure, clarity and gaps','One round of follow-up questions'),json_array('Writing the documents on your behalf','Submitting any application','Any guarantee of admission, scholarship or visa outcome'),null,0,false,true,false,'Refund and cancellation conditions are set out in the Refund and Cancellation Policy (draft — pending owner approval).',4),
('business-setup-consultation','Business Setup Consultation','An introductory consultation on company-formation options and the documents involved.','A paid, clearly scoped conversation about the general options and documents for setting up a business. This is general information only; legal, tax and regulated advice is given by the relevant authorised professionals.','General orientation only. Fee and partners to be confirmed before this service opens.',json_array('Overview of common business-structure options','Indicative list of documents usually required','Suggested next steps and official links'),json_array('Legal, tax or accounting advice','Company registration or filing on your behalf','Government or regulator fees','Any guarantee of approval or business outcome'),30,0,false,true,false,'Refund and cancellation conditions are set out in the Refund and Cancellation Policy (draft — pending owner approval).',5)
on conflict (slug) do nothing;

-- 0013_more_destinations.sql
insert into countries (slug,name,iso_code,is_active,sort_order) values
('turkey','Türkiye','TR',true,20),
('united-arab-emirates','United Arab Emirates','AE',true,21),
('malaysia','Malaysia','MY',true,22),
('thailand','Thailand','TH',true,23),
('azerbaijan','Azerbaijan','AZ',true,24),
('vietnam','Vietnam','VN',true,25),
('indonesia','Indonesia','ID',true,26),
('georgia','Georgia','GE',true,27),
('oman','Oman','OM',true,28),
('maldives','Maldives','MV',true,29),
('nepal','Nepal','NP',true,30),
('sri-lanka','Sri Lanka','LK',true,31),
('kenya','Kenya','KE',true,32),
('seychelles','Seychelles','SC',true,33)
on conflict (slug) do nothing;
insert into services (slug,title,summary,description,scope,inclusions,exclusions,duration_minutes,fee_pkr,fee_is_starting_price,fee_needs_review,is_active,refund_terms,sort_order) values
('umrah-guidance','Umrah Planning & Guidance','Help planning your Umrah: documents, timing and arranging an approved package.','Guidance on the steps and documents for Umrah and on choosing an approved, licensed package. Fee and package partners to be confirmed before this service opens.','Planning guidance only. Fee, licensed operator partners and package details to be confirmed before this service opens.',json_array('Overview of the usual Umrah steps and documents','Help comparing licensed package options','Official links and checklists'),json_array('Hotel, flight or transport bookings unless a package is separately confirmed','Any guarantee of visa approval or travel dates'),30,0,false,true,false,'Refund and cancellation conditions are set out in the Refund and Cancellation Policy (draft - pending owner approval).',6),
('spiritual-tour-guidance','Holy & Spiritual Tour Planning','Planning support for religious and spiritual journeys.','Guidance on documents, timing and official requirements for religious and spiritual travel. Fee and partners to be confirmed before this service opens.','Planning guidance only. Fee and partners to be confirmed before this service opens.',json_array('Overview of documents and official requirements','Help comparing tour options from licensed operators','Official links and checklists'),json_array('Tickets, hotels or tour operation unless separately confirmed','Any guarantee of visa approval'),30,0,false,true,false,'Refund and cancellation conditions are set out in the Refund and Cancellation Policy (draft - pending owner approval).',7)
on conflict (slug) do nothing;

-- 0014_more_services.sql
insert into services (slug,title,summary,description,scope,inclusions,exclusions,duration_minutes,fee_pkr,fee_is_starting_price,fee_needs_review,is_active,refund_terms,sort_order) values
('student-visa-guidance','Student Visa & Study Abroad Guidance','Clear guidance on choosing a country and the steps and documents for a student visa.','We explain the study-abroad path for your chosen destination, the usual documents and the official steps. Fee to be confirmed before this service opens.','Guidance only. Fee to be confirmed before this service opens.',json_array('Overview of the study route and official steps','Indicative document checklist','Official links'),json_array('Admission or visa guarantee','Government or university fees'),30,0,false,true,false,'Refund and cancellation conditions are set out in the Refund and Cancellation Policy (draft - pending owner approval).',8),
('visit-visa-guidance','Visit & Tourist Visa Guidance','Guidance for visit, tourist, family and business-visit applications.','We explain the usual documents and official steps for a visit application to your destination. Fee to be confirmed before this service opens.','Guidance only. Fee to be confirmed before this service opens.',json_array('Overview of the visit route and official steps','Indicative document checklist','Official links'),json_array('Visa guarantee','Government or embassy fees'),30,0,false,true,false,'Refund and cancellation conditions are set out in the Refund and Cancellation Policy (draft - pending owner approval).',9),
('university-admissions','University Admissions Support','Support with choosing programmes and preparing your admission applications.','Help shortlisting universities and programmes and preparing your own application materials. We do not guarantee admission. Fee to be confirmed before this service opens.','Support for applications you make yourself. Fee to be confirmed before this service opens.',json_array('Programme shortlisting guidance','Application checklist and timeline','Feedback on your own application materials'),json_array('Admission guarantee','University application fees'),null,0,false,true,false,'Refund and cancellation conditions are set out in the Refund and Cancellation Policy (draft - pending owner approval).',10),
('scholarship-application-assistance','Scholarship Application Assistance','Help finding scholarships and preparing your own applications.','Guidance on finding suitable scholarships and preparing your applications. We do not guarantee any award. Fee to be confirmed before this service opens.','Guidance for applications you make yourself. Fee to be confirmed before this service opens.',json_array('Help finding suitable scholarships from verified sources','Application checklist and timeline','Feedback on your own application materials'),json_array('Scholarship or funding guarantee'),null,0,false,true,false,'Refund and cancellation conditions are set out in the Refund and Cancellation Policy (draft - pending owner approval).',11),
('interview-preparation','Interview Preparation','Practice and guidance for a visa or admission interview.','A practice session and written feedback to help you prepare for an interview. We do not guarantee any outcome. Fee to be confirmed before this service opens.','Preparation only. Fee to be confirmed before this service opens.',json_array('Mock interview session','Written feedback and tips','Common-question guidance'),json_array('Any guarantee of the interview outcome'),45,0,false,true,false,'Refund and cancellation conditions are set out in the Refund and Cancellation Policy (draft - pending owner approval).',12)
on conflict (slug) do nothing;

-- 0017_remove_umrah_service.sql
delete from services where slug = 'umrah-guidance' and is_active = false;

-- 0018_more_core_countries.sql
insert into countries (slug,name,iso_code,is_active,sort_order) values
('germany','Germany','DE',true,8),
('france','France','FR',true,9),
('italy','Italy','IT',true,10),
('spain','Spain','ES',true,11),
('ireland','Ireland','IE',true,12),
('netherlands','Netherlands','NL',true,13),
('sweden','Sweden','SE',true,14),
('norway','Norway','NO',true,15),
('denmark','Denmark','DK',true,16),
('finland','Finland','FI',true,17),
('poland','Poland','PL',true,18),
('new-zealand','New Zealand','NZ',true,19),
('japan','Japan','JP',true,20),
('south-korea','South Korea','KR',true,21)
on conflict (slug) do nothing;

-- 0019_gulf_and_mbbs_countries.sql
insert into countries (slug,name,iso_code,is_active,sort_order) values
('saudi-arabia','Saudi Arabia','SA',true,34),
('russia','Russia','RU',true,35),
('kyrgyzstan','Kyrgyzstan','KG',true,36),
('uzbekistan','Uzbekistan','UZ',true,37)
on conflict (slug) do nothing;

-- 0022_consultancy_package.sql
insert into services (slug,title,summary,description,scope,inclusions,exclusions,duration_minutes,fee_pkr,fee_is_starting_price,fee_needs_review,is_active,refund_terms,sort_order) values
('visa-consultancy', 'Visa Consultancy (Complete Package)', 'We suggest the right country for you, review your documents and get your visa file ready, for one fixed fee.', 'A complete guided service. We understand your profile and goal, suggest suitable countries, review the documents you upload against the official checklist and help you prepare a complete visa file. You remain the applicant and the final decision is always made by the relevant authority.', 'Country suggestion, document review and visa file preparation.', json_array('Country suggestion based on your profile, budget and goal', 'Review of your documents against the official checklist', 'Written list of gaps and corrections', 'Visa file prepared and organised for submission', 'Consultant support through WhatsApp or call during the process'), json_array('Government, embassy, biometric or university fees', 'Legal advice or representation before an authority', 'Any guarantee of a visa or immigration outcome'), null, 15000, false, false, true, 'Refund and cancellation conditions are set out in the Refund and Cancellation Policy.', 1)
on conflict (slug) do update set fee_pkr = 15000, fee_is_starting_price = false, fee_needs_review = false, is_active = true, sort_order = 1;
update services set title = 'Call Consultancy', summary = 'A one-to-one online call to understand your options and the general process.', sort_order = 2 where slug = 'visa-guidance-session';
update services set sort_order = 3 where slug = 'document-review';
update services set sort_order = 4 where slug = 'application-assistance';
insert into services (slug,title,summary,description,scope,inclusions,exclusions,duration_minutes,fee_pkr,fee_is_starting_price,fee_needs_review,is_active,refund_terms,sort_order) values
('resume-cv-writing', 'Resume / CV Writing', 'A clear, professional resume or CV prepared from your real experience.', 'We prepare or rewrite your resume/CV in a format suited to study, work or visa applications. Everything is based on the facts you give us; we never add false experience.', 'Resume / CV preparation.', json_array('Professional layout', 'Content based only on your real background', 'One round of revisions'), json_array('Any guarantee of a job, admission or visa', 'Fabricated qualifications or experience'), null, 0, false, true, false, 'Refund and cancellation conditions are set out in the Refund and Cancellation Policy.', 13),
('cover-letter-writing', 'Cover Letter Writing', 'A cover letter tailored to your application.', 'A personal, honest cover letter for a job, university or visa application, written from the details you provide.', 'Cover letter preparation.', json_array('Tailored to your target', 'One round of revisions'), json_array('Any guarantee of a job, admission or visa'), null, 0, false, true, false, 'Refund and cancellation conditions are set out in the Refund and Cancellation Policy.', 14),
('portfolio-design', 'Portfolio', 'A neat portfolio that presents your work and projects.', 'We organise and present your work (design, writing, projects, research) as a clean portfolio for applications.', 'Portfolio preparation.', json_array('Layout and organisation of your own work', 'One round of revisions'), json_array('Creating work on your behalf that you present as your own'), null, 0, false, true, false, 'Refund and cancellation conditions are set out in the Refund and Cancellation Policy.', 15),
('social-media-profiles', 'Social Media & Professional Profiles', 'Review and improve your LinkedIn and other professional profiles.', 'We review your professional and social profiles and suggest clear, honest improvements so they are consistent with your application.', 'Profile review and improvement suggestions.', json_array('Review of your professional profiles', 'Written suggestions', 'Consistency check with your application details'), json_array('Managing your accounts', 'Any guarantee of an outcome'), null, 0, false, true, false, 'Refund and cancellation conditions are set out in the Refund and Cancellation Policy.', 16),
('sop-motivation-letter', 'SOP / Motivation Letter', 'Help writing a clear statement of purpose or motivation letter.', 'We help you structure and write your own statement of purpose or motivation letter, based on your real goals and background.', 'SOP / motivation letter preparation.', json_array('Outline and drafting support', 'Feedback on your draft', 'One round of revisions'), json_array('Writing false or copied content', 'Any guarantee of admission or visa'), null, 0, false, true, false, 'Refund and cancellation conditions are set out in the Refund and Cancellation Policy.', 17)
on conflict (slug) do nothing;

-- 0023_more_countries.sql
insert into countries (slug,name,iso_code,is_active,sort_order) values
('austria','Austria','AT',true,38),
('belgium','Belgium','BE',true,39),
('switzerland','Switzerland','CH',true,40),
('portugal','Portugal','PT',true,41),
('czech-republic','Czech Republic','CZ',true,42),
('hungary','Hungary','HU',true,43),
('greece','Greece','GR',true,44),
('malta','Malta','MT',true,45),
('barbados','Barbados','BB',true,46),
('trinidad-and-tobago','Trinidad and Tobago','TT',true,47),
('gambia','The Gambia','GM',true,48),
('dominica','Dominica','DM',true,49),
('cook-islands','Cook Islands','CK',true,50),
('rwanda','Rwanda','RW',true,51),
('vanuatu','Vanuatu','VU',true,52),
('cambodia','Cambodia','KH',true,53),
('samoa','Samoa','WS',true,54),
('bahrain','Bahrain','BH',true,55),
('singapore','Singapore','SG',true,56),
('ethiopia','Ethiopia','ET',true,57),
('uganda','Uganda','UG',true,58),
('tanzania','Tanzania','TZ',true,59),
('tajikistan','Tajikistan','TJ',true,60),
('albania','Albania','AL',true,61),
('moldova','Moldova','MD',true,62),
('zimbabwe','Zimbabwe','ZW',true,63),
('qatar','Qatar','QA',true,64)
on conflict (slug) do nothing;

-- 0025_tour_packages.sql
insert into tour_packages (slug,category,section,title,flag,country_slug,summary,highlights,inclusions,duration_days,price_pkr,price_note,show_price,is_published,sort_order) values
('dubai-and-uae-tour','tour',null,'Dubai & UAE','ae','united-arab-emirates','City breaks, family holidays and shopping',json_array('Burj Khalifa and Dubai Mall','Desert safari','Abu Dhabi: Sheikh Zayed Grand Mosque'),json_array(),null,null,'per person',false,true,1),
('turkiye-tour','tour',null,'Türkiye','tr','turkey','History, culture and scenery',json_array('Istanbul: Hagia Sophia and the Bosphorus','Cappadocia','Pamukkale'),json_array(),null,null,'per person',false,true,2),
('malaysia-tour','tour',null,'Malaysia','my','malaysia','Families, honeymoons and first international trip',json_array('Kuala Lumpur: Petronas Towers','Langkawi','Genting Highlands'),json_array(),null,null,'per person',false,true,3),
('thailand-tour','tour',null,'Thailand','th','thailand','Beaches, islands and city life',json_array('Bangkok','Phuket and Krabi','Pattaya'),json_array(),null,null,'per person',false,true,4),
('azerbaijan-tour','tour',null,'Azerbaijan','az','azerbaijan','Short, affordable-feeling city and mountain trips',json_array('Baku Old City and Flame Towers','Gabala','Gobustan'),json_array(),null,null,'per person',false,true,5),
('georgia-tour','tour',null,'Georgia','ge','georgia','Mountains, old towns and wine country',json_array('Tbilisi','Kazbegi','Batumi on the Black Sea'),json_array(),null,null,'per person',false,true,6),
('maldives-tour','tour',null,'Maldives','mv','maldives','Honeymoons and island resorts',json_array('Resort islands','Snorkelling and diving','Sunset cruises'),json_array(),null,null,'per person',false,true,7),
('sri-lanka-tour','tour',null,'Sri Lanka','lk','sri-lanka','Nature, tea country and beaches',json_array('Kandy and Nuwara Eliya','Sigiriya','Southern beaches'),json_array(),null,null,'per person',false,true,8),
('nepal-tour','tour',null,'Nepal','np','nepal','Mountains, culture and adventure',json_array('Kathmandu valley','Pokhara','Himalayan views'),json_array(),null,null,'per person',false,true,9)
on conflict (slug) do nothing;
update services set title = 'Religious & Spiritual Tour Planning' where slug = 'spiritual-tour-guidance';

-- 0027_orders_safepay.sql
update services
   set refund_terms = 'Full refund if cancelled before work begins or if we do not deliver the service. See our Refund & Cancellation Policy for details.'
 where refund_terms like '%draft%' or refund_terms like '%pending owner approval%' or refund_terms = '';
