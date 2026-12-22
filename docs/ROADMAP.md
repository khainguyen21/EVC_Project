# Roadmap

What comes after the tutor availability form ([PR #2](https://github.com/khainguyen21/EVC_Project/pull/2)).

There are four features. Each one gets its own branch and pull request, built in this order:

1. [Shift planner](#1-shift-planner)
2. [Confirmation email](#2-confirmation-email)
3. [Print / Save as PDF](#3-print--save-as-pdf)
4. [Publish to the public schedule](#4-publish-to-the-public-schedule)

The planner comes first because the Spring form link doesn't go out until around December. The email has to be live before that link goes out, so by the start of December. Print can move up if the EVC website team needs a PDF sooner.

Each section lists what is **decided**, what is **waiting on William**, and anything **later**.

## Where we are (November 26, 2026)

| | Status |
|---|---|
| 1. Shift planner | Live ([PR #4](https://github.com/khainguyen21/EVC_Project/pull/4)) |
| 2. Confirmation email | William's alert ([PR #16](https://github.com/khainguyen21/EVC_Project/pull/16)) and the tutor receipt ([PR #36](https://github.com/khainguyen21/EVC_Project/pull/36), [#38](https://github.com/khainguyen21/EVC_Project/pull/38)) are live. School Outlook quarantines them; see [Questions for William](#questions-for-william-december-2026). |
| 3. Print / Save as PDF | Live ([PR #15](https://github.com/khainguyen21/EVC_Project/pull/15)) |
| 4. Publish | Live ([PR #7](https://github.com/khainguyen21/EVC_Project/pull/7), with follow-ups [#8](https://github.com/khainguyen21/EVC_Project/pull/8) and [#9](https://github.com/khainguyen21/EVC_Project/pull/9)) |
| Every EVC department | Live ([PR #12](https://github.com/khainguyen21/EVC_Project/pull/12); see feature 4, Also planned) |
| "Who can tutor ___?" search | Live ([PR #20](https://github.com/khainguyen21/EVC_Project/pull/20); see feature 4, Also planned) |

The public schedule's campus signs design is live too ([PR #17](https://github.com/khainguyen21/EVC_Project/pull/17)). So are:
- the online tutoring steps at the top of the printed schedule ([PR #19](https://github.com/khainguyen21/EVC_Project/pull/19)), restyled to match the EVC website team's schedule ([PR #22](https://github.com/khainguyen21/EVC_Project/pull/22))
- the shift planner's "current term" label ([PR #18](https://github.com/khainguyen21/EVC_Project/pull/18))
- RLS turned on for the last two database tables, SiteSettings and Prisma's migrations table ([PR #21](https://github.com/khainguyen21/EVC_Project/pull/21))

Live ([PR #26](https://github.com/khainguyen21/EVC_Project/pull/26), November 26, 2026): the tutor availability form, Become a tutor and Tutoring rules pages now use the schedule's campus signs look (green sign at the top, green section signs, the same font and buttons). William's admin copy of the form is unchanged. Our idea, not William's: every public page's footer links to "Tutoring rules & hours" and "Become a tutor", since nothing else on the site led to them.

Next: the Spring form link goes out around December. Before it does, check the live admin: the Spring term, its building hours, and the form link. Everything else planned is waiting on William.

Fixed ([PR #28](https://github.com/khainguyen21/EVC_Project/pull/28), found by us in November 2026, not asked for by William): if the tutor list fails to load, Admin → Manage Staff now says "The staff list didn't load" with a Try again button, instead of an empty list that looked as if every tutor was gone. Delete All won't run until the list loads. It uses the same check as the public schedule.

Live ([PR #27](https://github.com/khainguyen21/EVC_Project/pull/27), November 26, 2026, Khai's idea, not William's): on phones the schedule's filter bar still tucks away when scrolling down, but scrolling up no longer brings it back. A small green arrow tab at the top does. Dragging the list with a finger closes the keyboard, so a search box left selected can't keep the bar pinned. Also fixed: after picking a subject, the bar never tucked away, because the dropdown kept focus and counted as typing.

Merged ([PR #31](https://github.com/khainguyen21/EVC_Project/pull/31), Khai's idea, not William's): the admin sidebar in the order of the work, and the Dashboard as a checklist for the term (see [Admin cleanup](#admin-cleanup-idea)). Step 3 says to publish a new term only after the running term ends, so the old schedule stays up through finals.

Merged ([PR #33](https://github.com/khainguyen21/EVC_Project/pull/33), December 2026, Khai's idea, not William's): the Dashboard and the admin sidebar now use the schedule's campus signs look. Same words, buttons and steps. See [Dashboard restyle](#dashboard-restyle-december-2026).

> This repo is public. Keep private details out of it, such as the weekly hours William aims to give each tutor. Those belong in admin settings stored in the database.

## Questions for William (December 2026)

One list to take to the next meeting, most important first. Each says whether William asked for the thing or it's our idea. Details are in the sections linked.

**Email (do these together in person)**
- **Safe sender test.** School Outlook sends our emails to quarantine, and students can't release them. Adding `evc.tutor.schedule@gmail.com` to Outlook's Safe senders fixed it for Khai's school address (December 10). Add it in William's Outlook, then send him one test alert. If it still doesn't arrive, the staff mail filter (Mimecast) is holding it, and the fix is a helpdesk ticket asking IT to allow the sender.
- ~~Has any alert ever reached him?~~ Answered December 10: **no**, none of the alerts sent since December 8 reached him. Until this is fixed, he should check Tutor Availability for new replies instead of waiting for an email.
- **Tell tutors to use a personal email** in the email that sends them the form link. The form already suggests it.
- **Sending from our own address** (our idea): move from the Gmail account to `noreply@evctutoring.com`, which school filters trust more. Does he mind the sender changing?

**Professors in the form** (Khai's idea, December 10)
- How does he get the professors' hours each term now, and is typing them into Manage Staff a hassle?
- Professors shouldn't use the student form: it needs a student ID, and the planner would count them as student tutors (20-hour warning, usual hours, budget totals), which he said not to do (see [feature 1](#1-shift-planner)). If entering them is a hassle, a separate professor link that goes to Manage Staff for him to approve is the safer version. Build it only if he says yes.

**During the winter pilot** (both our ideas)
- Does the "Who can tutor ___?" search help? (see [feature 4, Also planned](#also-planned))
- Do the Dashboard checklist's steps match how he works? (see [Admin cleanup](#admin-cleanup-idea))
- Copying one day to another ("Wednesday same as Monday") is the first planner addition on the list. Does he still want it after using the planner for a real term?

**After Khai leaves** (spring 2027, our idea)
- Who should own the site's accounts (Vercel, Supabase, the Gmail account) and the `evctutoring.com` domain, and who fixes problems?
- Front desk check-in: what program runs on that computer, who manages it, and can it export visit numbers? Who reads those numbers?
- Who could approve a small yearly support fee, and who owns the code?

**Small leftovers (none blocking)**
- Website text: are pay, the hiring list (it still lists Math 63), the contact names and the II-210 Reg IDs current? (see [feature 1](#waiting-on-william))
- 15-minute or 5-minute times on the form and planner?
- COMSC 021: a typo or an old course? Should "Criminology" count as Administration of Justice? Which subjects should Publish list? (see [feature 4](#4-publish-to-the-public-schedule))
- Print: are the titles right? Is there a separate LE/VPA schedule? Full names for the LE-237 and VPA rooms? (see [feature 3](#3-print--save-as-pdf))
- Did the EVC webmaster say whether the official page can link to the live site?

---

## 1. Shift planner

Branch: `feature/shift-planner`

**Shipped** in October 2026 as [PR #4](https://github.com/khainguyen21/EVC_Project/pull/4).

William places approved tutors' shifts into buildings, one day at a time. It is based on layout B of the prototype ("Room board"), which William preferred.

### Decided

**Layout**
- A "Shift Planner" page in the admin sidebar, under Tutor Availability. It opens on the same term the inbox would.
- William plans one repeating Monday-to-Friday week per term, like the public schedule. Holidays stay on the Terms page.
- One column per building, time running down the page, one day at a time.
- Tutors free that day are listed on the left as cards. William drags a card into a building at the time the shift should start.
- Shifts start, end, and move in 15-minute steps (9:00, 9:15, 9:30, 9:45). The tutor form uses the same 15-minute steps, since real shifts start at times like 9:15 and 1:45.
- A few shifts end at times like 12:10 or 1:40, between classes. Those tutors round inward on the form (until 12:00) and write the exact time in Notes, which William sees on their card. William can still type the exact time on Manage Staff. (Khai's call while William was unavailable. Mention it to him; 5-minute steps are a small change if he wants them.)
- A dropped shift is 3 hours by default (William's usual shifts are 9–12 or 1–4), shortened to fit the tutor's free time but never below 1 hour. Drag its top or bottom edge to change when it starts or ends, with a 1-hour minimum. (William asked for the top edge after trying it.)
- There is no daily limit. The 3 hours is only where a new shift starts; a tutor's week is kept in check by the usual hours and the 20-hour limit (see Hours).
- A tutor can have more than one shift in a day (split shifts), but can't be in two places at the same time. Shifts in different buildings can touch; no walking time is needed between them.
- Each card shows the tutor's notes from the form.
- Each card lists the tutor's courses shortened the way William types them: `MATH 20-25, 62, 66-67, 71-72, 79` instead of every course spelled out.
- Computer only. On a phone, the planner page says to open it on a computer.

**Who shows up**
- Approved submissions for the selected term.
- If a tutor resubmits after William has placed them, their status goes back to pending, but they stay on the board with an "availability changed" badge. William can still move and add their shifts. Any shift that no longer fits their new hours turns red. Nothing is deleted automatically. The badge clears once William approves them again.
- If William declines or deletes a tutor who has shifts, the inbox asks first ("Maria has 3 planned shifts. Declining removes them."), then removes the shifts.
- A tutor whose subjects couldn't be read ("Subjects need review" in the inbox) shows a note to fix their subjects in the inbox. Until then, no building lights up for them and they add no coverage.

**Buildings follow subjects**

| Building | Subjects |
| --- | --- |
| MS-112 | Astronomy, Chemistry, Computer Science, Engineering, Math (including Stat), Physics |
| SQ-231 | Biology only |
| VPA-109/111 | Music |
| LE-237 | Everything else: Accounting, Business, English, ESL, Open Computer Lab, Psychology, Spanish, Vietnamese, … |

- "Open Computer Lab" is not a course code, so the planner recognizes it by name and puts it in LE.
- While William drags a tutor, the buildings that match their subjects light up.
- Dropping a tutor into another building is allowed, with a warning. William has the final say.

**Coverage, per building, every 15 minutes**
- MS and LE: the goal is 2 tutors during the day; 1 is acceptable. After 5 pm the goal is 1, because it's slower and MSRC staff are there with the tutor.
- MS must always have a Calc tutor (MATH 66, 67, 71, 72, 73, 78 or 79) and a Stats tutor (STAT C1000). A missing one is the strongest warning. After 5 pm, one tutor who covers Calc or Stats is enough. "Any Math" and the old MATH 63 don't count as Stats. Chemistry and Physics are nice to have through the day, so a gap there is a lighter warning.
- SQ: the goal is 1 tutor. Usually one Biology tutor at a time, sometimes two overlapping.
- VPA: William runs it too. 1 tutor, since Music isn't in high demand.
- Coverage only counts while a building is open.
- Coverage counts the fewest tutors who between them cover every course offered there at that time. Calc with Stat counts as 2. Two tutors who both only do MATH-071 count as 1.
- The second tutor is there to cover more subjects, not to shorten the wait. Two tutors with the same courses count as 1.
- A tutor gets a "same subjects" warning when everything they cover, someone else there already covers. A tutor for "any Chemistry" covers every numbered Chemistry course.
- A tutor counts only for their courses that belong to that building. A Chemistry and English tutor placed in MS counts for Chemistry only. A tutor with no courses for that building gets the warning and doesn't count toward it.
- Tutors with subjects in more than one building usually work in only one place, and William picks which. The form doesn't ask them to choose. For example, a Stats and English tutor may work only in LE when MS already has enough Stats tutors. Helping a student with Stats there is fine, but it doesn't count toward coverage.
- Each building has its own hours, and they change from term to term, so they are stored per term in the database, not in the code. A new term starts from the last term's hours. Fall 2026:

  | Building | Mon | Tue | Wed | Thu | Fri |
  | --- | --- | --- | --- | --- | --- |
  | MS-112 | 8 am–6 pm | 8 am–8 pm | 8 am–8 pm | 8 am–8 pm | 8 am–5 pm |
  | LE-237 | 9 am–5 pm | 9 am–5 pm | 9 am–5 pm | 9 am–5 pm | 9 am–1 pm |
  | SQ-231 | 9 am–4 pm | 9 am–3 pm | 9 am–3 pm | 9 am–3 pm | 9 am–1 pm |
  | VPA-109/111 | 11 am–3 pm | 11 am–3 pm | 11 am–3 pm | 11 am–3 pm | 11 am–3 pm |

  William confirmed MS, LE (Tue–Thu from the EVC site) and SQ. VPA is Khai's guess, kept for now.
- William edits the hours on the Terms page. The rules page shows MS-112's hours, since it is the MSRC's page.
- The form offers the same times every weekday: from the week's earliest opening to its latest closing (8 am–8 pm in Fall 2026), even on a day when every building closes earlier. William wants each tutor's full availability, not only the hours that fit a building that day (he asked for this after trying it). "All day" means that whole span. The planner still counts coverage only while a building is open.
- Tutor shifts can start when a building opens, so MS shifts can start at 8 am.
- Hovering the coverage strip lists the courses covered at that time.
- Shifts that overlap in a building stack like a calendar app: a later shift sits on top of an earlier one, indented, so the earlier one's name still shows. Clicking a shift brings it to the front so a covered one can be read. Clicking anywhere else, switching days, or any change to the shifts (including Undo) puts the stack back in order. It used to come to the front on hover, but then a long shift covered the shorter ones on top of it as soon as the mouse crossed it, and they could no longer be reached (Khai, 2026-10-10).
- Only the student tutors William places count. Staff and professor hours don't count toward coverage (William confirmed), and they are not shown in the first version.
- These are warnings. The planner never blocks William.

**Hours**
- Each card shows the tutor's total hours this week, across all days.
- William aims to give each tutor a fair share of hours each week, his "usual hours". It is a range, a minimum and a maximum per week, because he thinks of fair hours as a range. It is a planner setting, stored in the database rather than the code.
- The usual hours have no starting value in the code. William types his range once on the planner page.
- Cards show where each tutor's week stands: gray below the range, green inside it (both ends included), amber above it. Until William sets the range, cards only change color at 20 hours.
- Only student tutors fill out the availability form, so everyone in the planner is a student tutor. They turn red at 20 hours a week; exactly 20 is already red.
- When William opens a day, the tutor list sorts the fewest hours to the top, so nobody gets forgotten. The cards then keep their places while he works on that day, and sort again when he switches days. (Before this, a card jumped down the list after a drop, which looked to William as if the tutor had left it.)
- The top of each building's column shows its total planned hours for the week. William keeps track of the budget himself; the planner doesn't enforce one.
- A "Week" tab, after Monday to Friday, lists every tutor with their hours each day and their weekly total, colored like the cards. The bottom row totals each day and the whole week, for the budget. Clicking a day's hours opens that day. (William asked for this after trying it.)

**Outside availability**
- William can place a shift outside the hours a tutor sent. It gets a clear "outside their availability" warning.

**Saving**
- Every change saves as William goes, in its own table, separate from the public schedule.
- Undo (button, or Ctrl+Z / Cmd+Z) for the last 20 changes while the page is open.
- Nothing on the public site changes until Publish (feature 4).

**Not in the first version**
- Copying one day to another ("Wednesday same as Monday"). This is the first thing to add afterward.
- Approving tutors from inside the planner. William keeps using the inbox.
- A separate login for the Biology supervisor. William hires every tutor, Biology included. The Biology supervisor schedules the Biology tutors and sends William the schedule, and William enters it on the master schedule. So William is the only one using the planner.
- Showing staff and professor hours.
- Online or Zoom shifts. Everyone works in a building for now (William, October 2026).
- Must-have courses outside MS. LE has none (William confirmed).

**How it's built**
- One branch with small commits, and one pull request after William has tried it.
- Tests for the rules (coverage, "adds a new course", hour totals, fitting a shift into free time, shortening course lists) are written before the code. Dragging is checked in the browser.
- The course reader must accept subject lists the way they appear in William's Fall 2026 schedule, including `MATH020` with no space and his spelling `PHYSIC`. Both are flagged "subjects need review" today, which leaves those tutors out of coverage.
- William asked for unusual subjects to be read or double-checked. "Math Any" already reads as any Math course. The reader also accepts "Stats" as STAT. A part with words it can't use ("Math 20 and up", "any math up to Calc") gets the double-check warning instead of being quietly read as something else. "Calc" and "Precalc" aren't matched to course numbers, since that would be a guess; they get the warning too, and William fixes them in the inbox.
- Sample tutors for the test database: `npm run db:sample`. It only runs when `.env` has `ALLOW_SAMPLE_DATA=true`, which only the test database's `.env` should have.

### Waiting on William

Answered (October 2026):
- **Biology:** William hires all tutors. The Biology supervisor schedules the Biology tutors and sends William the schedule, which he enters on the master schedule.
- **Coverage:** 1–2 tutors per hour in MS and LE, 1 in the evening, and at least one Calc and one Stats tutor at all times. See Coverage.
- **Tutors with subjects in more than one building:** usually one place, William's choice. See Coverage.
- **Shift length:** usually 2–4 hours, for example 9–12, 1–4 or 6–8 pm. Only 1 hour when the tutor says that's all they can do between classes. The 1-hour minimum stays.
- **VPA:** 1 tutor.
- **Deadline:** the Spring form link goes out and the schedule is built around December.
- **Building hours:** each building keeps its own hours, and they change every term. See Coverage.
- **Calc and Stats:** Calc is MATH 66, 67, 71, 72, 73, 78 and 79. Stats is only STAT C1000. "Any Math" and the old MATH 63 don't count.
- **Hours:** see the table in Coverage. MS tutor shifts start at 8 am.
- **Evening:** MS needs 1 tutor after 5 pm, and one who covers Calc or Stats is enough.
- **LE must-haves:** none.
- **20-hour limit:** a student tutor must stay under 20 hours, so exactly 20 stays red.
- **Online shifts:** none for now. Everyone works in a building.
- **Biology form:** Biology tutors fill out the form like everyone else, and William forwards their availability to the Biology supervisor.

Still to ask:
- **Odd times (to mention, not blocking):** the form and planner use 15-minute steps (see Layout). Are times like 12:10 and 1:40 common enough for 5-minute steps?
- **Website text:** are these still current? Pay ($18/hour), the hiring list on Become a Tutor (it still lists Math 63), the contact names and emails, and the II-210 Reg IDs on the rules page.

### Next up

Built in October 2026, each with tests first: the course reader accepts `MATH020` and `PHYSIC`; the form uses 15-minute times; dropped shifts start at 3 hours; building hours are stored per term (Terms page editor, form, planner, rules page); MS warns without a Calc or Stats tutor and expects 1 tutor after 5 pm.

The `20261006000000_add_building_hours` migration is on the test database, and the Terms page editor, form and planner were checked in the browser.

William tried the planner on the test database in October 2026 and liked it. His changes, each decided above:
- The form offers 8 am–8 pm every weekday (see Coverage).
- Shifts stretch from the top edge as well as the bottom (see Layout).
- Cards keep their places while William works on a day (see Hours).
- The usual hours become a range (see Hours).
- A Week tab with every tutor's hours (see Hours).
- The course reader closes its gaps (see How it's built).

Two of his other requests are elsewhere: an email to William for each new submission (see feature 2), and the public schedule jumping to the bottom when a subject is picked, a bug on the live site fixed on its own branch off `main`.

All six are built, each with tests first. The `20261009000000_usual_hours_range` migration is on the test database, and all six were checked in the browser.

Shipped in October 2026 as [PR #4](https://github.com/khainguyen21/EVC_Project/pull/4), after all four planner migrations were applied to the live database. Fixes found along the way went out on their own pull requests: admin fixes from an outside review ([PR #3](https://github.com/khainguyen21/EVC_Project/pull/3)) and missing spaces in two admin messages ([PR #5](https://github.com/khainguyen21/EVC_Project/pull/5)).

---

## 2. Confirmation email

Branch: `feature/confirmation-email`

### Decided

- **When:** sent on every submission. A resubmission says the availability was updated.
- **What it says:**
  - Thanks, and William has their information.
  - The schedule will be created based on the availability they sent (William's wording). William will follow up.
  - A copy of what they sent.
  - How to fix a mistake: open the same link and resubmit with the same student ID, which replaces the old entry. The link is included.
  - William's email for anything else.
- **Never mentions** William's usual hours per tutor.
- **Sender:** a new Gmail account just for the site, sending through Gmail with an app password. Replies go to William's evc.edu address. William approved this and says replies reaching evc.edu are very important. So the Gmail account also forwards everything it receives to his evc.edu address, and a test reply is checked before launch.
- **If sending fails,** the submission is still saved.
- **William gets an email too,** one for each submission or resubmission, sent to his evc.edu address from the same Gmail account. It names the tutor, says whether it is new or updated, and links to the inbox. He doesn't check the dashboard out of habit, so he asked for this after trying the planner (October 2026). It replaces the earlier "no email notifications" decision for the availability form. It never includes his usual hours.
- **William's alert comes first** (decided November 2026). It is the must-have: William wants it in his Outlook inbox with a link to the dashboard. The tutor receipt is optional, because the form's thank-you screen already shows a copy of what they sent and how to fix a mistake. Forwarding the Gmail account to evc.edu is now optional too.

### Built: William's alert

**Shipped** in November 2026 as [PR #16](https://github.com/khainguyen21/EVC_Project/pull/16). On `feature/confirmation-email` (`src/lib/mailer.ts`, `src/utils/submissionAlert.ts`).

- **Subject:** "New availability: *name* (*term*)", or "Updated availability: ..." for a resubmission.
- **Body,** plain text: who sent it and for which term, their subjects and units, any flags in the inbox's own words (such as "Under 6 units"), and a link to Tutor Availability on the live site. A resubmission from a tutor who already has planner shifts says to check those shifts.
- **Reply-To** is the tutor, so William can answer them straight from Outlook.
- **Never includes** the student ID or William's usual hours.
- **Sent after** the tutor sees their thank-you screen, so Gmail being slow or down never delays or fails a submission. A failure is logged.
- **Only the live site sends.** Running locally, the email is printed in the terminal instead, so test submissions never reach William.
- **Settings:** `GMAIL_USER`, `GMAIL_APP_PASSWORD` and `ALERT_EMAIL` (who gets the alert), in `.env` and in Vercel. See `.env.example`.
- **Accepted risk:** someone could type another person's email, who would then get a receipt. The 50-per-hour limit per network keeps this small.

### Waiting on William

Answered (December 2026): tutors get a receipt email ([PR #36](https://github.com/khainguyen21/EVC_Project/pull/36)), in the designed version William liked ([PR #38](https://github.com/khainguyen21/EVC_Project/pull/38)).

Still open: whether the emails reach school Outlook at all. See [Questions for William](#questions-for-william-december-2026).

### Setup (Khai)

Done (October 2026): the Gmail account `evc.tutor.schedule@gmail.com` exists, with the name "EVC Tutoring".

Done (November 2026): 2-step verification, an app password, and the three settings above in `.env` and in Vercel.

Optional: forward the account's mail to William's evc.edu address, so a reply sent to it isn't missed.

### Later

A second email, "your shifts are posted", sent with Publish (feature 4).

---

## 3. Print / Save as PDF

Branch: `feature/print`

**Shipped** in November 2026 as [PR #15](https://github.com/khainguyen21/EVC_Project/pull/15). The online tutoring steps at the top came later, in [PR #19](https://github.com/khainguyen21/EVC_Project/pull/19) and [PR #22](https://github.com/khainguyen21/EVC_Project/pull/22) (see Decided).

William prints the schedule to put on the wall and sends a PDF to the EVC website team.

### Decided

- The button is admin only, on the dashboard and in the admin sidebar.
- It opens the browser's print dialog, which has "Save as PDF" built in. Nothing extra to install.
- The design copies William's Fall 2026 document (Khai has the Word file and the PDF; they have tutor names, so they stay out of this public repo):
  - Title: "<Term> Math and Science (STEM) Faculty/Staff/Tutor Tutoring Schedule".
  - Listed by subject, not as a grid: Astronomy, Biology, Chemistry, Computer Science, Engineering, Math, Physics. Each heading names the room, for example "Chemistry (Math and Science Resource Center-MSRC, MS-112 of MS3)".
  - In each subject: professors first ("Professor Lee (Chemistry) – Tuesdays 1:00-3:00pm"), then staff with their role, then student tutors.
  - A student tutor is their name and courses, then one bullet per time ("Mon/Wed 12:00-6:00pm (in MS-112)"). Days with the same times are joined. A tutor with several subjects appears under each one.
  - Ends with the MSRC coordinator's contact line.
- William picks the buildings to print with checkboxes. MS and SQ are ticked when the page opens, which matches his document, but any mix works (LE only, VPA only, SQ only, all four). With nothing ticked, the Print button is disabled. The page remembers his last choice on his computer.
- The layout is the same for every building. The title follows the selection:

  | Ticked | Title |
  | --- | --- |
  | MS + SQ | "<Term> Math and Science (STEM) Faculty/Staff/Tutor Tutoring Schedule" |
  | SQ only | "<Term> Biology Tutoring Schedule" |
  | LE only | "<Term> Campus Tutoring Center Schedule" |
  | VPA only | "<Term> Music Tutoring Schedule" |
  | Any other mix | "<Term> Tutoring Schedule" |

- A tutor in two buildings shows only their shifts in the ticked buildings.
- Professors and staff come from Manage Staff, so the print reads the public schedule, not the planner. That means it works today, before the planner or Publish.
- **Where it follows the site, not the Word file** (Khai, October 10, 2026):
  - Statistics is its own section, as on the public schedule. William's document puts Stats tutors under Math.
  - The math section is "Mathematics". Each professor is listed only under their own subjects. William's document calls it "Math and Science" and lists every MS-112 professor there.
  - Professors, staff and student tutors are each in alphabetical order. William's document has no fixed order.
  - The contact line at the end is typed on the print page and remembered on William's computer, so no name or email is in the code.
  - Headings name the room the way William's document does: "Math and Science Resource Center-MSRC, MS-112 of MS3" and "Biology Skills Lab – BSL, SQ-231 of Sequoia". LE-237 and VPA-109/111 show just the room until William names them.
  - A shift isn't tied to one course, so a tutor appears once in each subject, with all of that subject's courses and all their shifts. William's document splits one Biology tutor into two entries with different hours.
- **Online tutoring comes first** (William, November 25, 2026): the top of the sheet copies the EVC website team's schedule (Khai, November 26, 2026): a green italic title ("EVC Campus Tutoring Drop-In schedule, Fall 2026 –" for a mix of buildings; William's own titles for MS + SQ or one building), the green drop-in note with the term's start and end dates, then in blue "1. On Campus tutors are located in …" naming only the ticked buildings, and "2. NetTutor Online Tutoring (all subjects)" with the website team's seven steps in small black bullets. The video address is written out, since a printed link can't be clicked. These words are the website team's, so they can differ from the public schedule's online tutoring box. The subject sections keep William's style for now. Shipped in November 2026 as [PR #19](https://github.com/khainguyen21/EVC_Project/pull/19), and restyled to match the website team's schedule in [PR #22](https://github.com/khainguyen21/EVC_Project/pull/22).
- **An "Updated December 16, 2026" line** under the green title (our idea, December 21, 2026), so two printed copies can be told apart. It is the day the public schedule last changed, in California time, the same date the public site shows. If that date can't be read, the line is left out.
- **Wording copied from William's document:** students "Mon/Wed 12:00-6:00pm (in MS-112)", professors "Mondays/Wednesdays 11:00am-1:00pm", staff "MTWTh 9am-6pm, Fri 9am-5pm". Days with the same hours are joined, and two shifts on one day share a line.

### Waiting on William

- Do LE and VPA tutors go on a separate schedule for the website team, and does William make it? (Not blocking: the building checkboxes cover either answer.)
- Are the titles above right?
- Full names for the LE-237 and VPA-109/111 rooms, like "Math and Science Resource Center-MSRC, MS-112 of MS3". (Not blocking: the room number shows until then.)

---

## 4. Publish to the public schedule

Branch: `feature/publish`

**Shipped** in October 2026 as [PR #7](https://github.com/khainguyen21/EVC_Project/pull/7). Two follow-ups: Publish makes the term active ([PR #8](https://github.com/khainguyen21/EVC_Project/pull/8)), and the planner and Tutor Availability page open on the term William last picked ([PR #9](https://github.com/khainguyen21/EVC_Project/pull/9)).

A Publish button on the shift planner copies William's planned shifts for the selected term onto the public schedule. Until then, nothing he plans reaches the public site, and he would have to type every shift again on Manage Staff.

### Decided

- **When:** the public schedule changes the moment William clicks Publish. He publishes the new term over winter break, so the old term stays up through finals.
- **Publish makes the term active** (Khai's call, October 2026). The public schedule has no term of its own, so publishing Spring while Fall was active showed Spring's tutors under Fall's banner, dates and closed days. William never publishes a term early, so publishing also sets the term active. Set Active on Terms & Holidays stays, for terms not published from the planner, and warns when another term's tutors are the ones on the public schedule.
- **Rebuild, don't match:** Publish removes every student tutor from the public schedule and creates them again from the planner, one for each approved tutor with at least one shift. William already confirmed that a new term removes all of last term's student tutors at once. Rebuilding means no public tutor has to be matched to a submission, which settles the old matching question. Professors and staff are never touched. They don't come from the form, and William keeps entering them on Manage Staff.
- **All or nothing:** Publish runs as one database transaction, so students never see half a schedule.
- **Review first:** the button opens a review screen before anything changes. It shows:
  - how many tutors and shifts will go live
  - the student tutors it will remove from the public site, by name
  - tutors left out: approved with no shifts, or subjects that couldn't be read (they would have no subject section to appear under)
  - tutors whose availability changed since William placed them. They are published, with a warning.
  - a note when publishing will make the term active in place of another
- **A copy to undo with:** Publish saves the student tutors it replaces, so a mistaken publish can be put back.
- **Manage Staff still edits student tutors.** After publishing, William can change a student tutor's shifts and subjects on Manage Staff or in the planner (Khai's call, October 2026). Publishing again rebuilds student tutors from the planner and would replace those Manage Staff changes. So the review screen names every student tutor changed on Manage Staff since the last publish, and William decides before anything is replaced.
- **How shifts and subjects carry over:** times become text like "09:15". Building names already match the public schedule. Subjects are grouped by subject area, one line each, written the way William types them ("MATH 20-25, 62"), under the subject-area names the public site already uses ("Mathematics", not "Math"). Otherwise the homepage would show two Math sections.
- The planner shows when the term was last published, and whether anything changed since: shifts, subjects or names, since publishing again would change all three.

### Waiting on William

- **Which subjects to list** (not blocking): there are three options.
  - every subject a tutor gave on the form
  - only the subjects taught in the room they work in
  - every subject, with a note on the card naming the room ("Works in the Math & Science Resource Center (MS-112). Ask for Ethnic Studies help there.")

  It only matters for a tutor whose subjects are taught in more than one room. That is rare, since most tutors choose one. Publish starts with every subject, so a student looking for a rare subject can find the tutor on the site (see Also planned). The choice lives in one small step and is quick to change. A prototype of all three is on the `prototype/publish-subjects` branch: run the site and open `/?variant=A`, `B` or `C`.
- **COMSC 021** (not blocking): William's Fall 2026 schedule lists it for one tutor, but EVC's catalog has no COMSC 021. A typo, or an old course?
- **Criminology** (not blocking): EVC's catalog has no Criminology course. The nearest department is Administration of Justice (AJ). Should a tutor who writes "Criminology" count as an AJ tutor? Until then, William fixes that subject in the inbox.

### Also planned

From William's original workflow: when a student asks for a rare subject, such as Ethnic Studies or Criminology, William searches old emails for a tutor who can teach it, emails the student that tutor's hours, and adds a section to the schedule by hand.

- **"Who can tutor ___?"** (live November 2026, [PR #20](https://github.com/khainguyen21/EVC_Project/pull/20)): a search box on Tutor Availability, above the status buttons. It searches the chosen term's submissions, including tutors with no shifts, and the status buttons count only the matches.
  - **A course or department** ("math 71", "Ethnic Studies", "stats") is matched like the public schedule's search: "MATH071" finds Math 71, "ETH 1" doesn't find ETH 10, and a tutor who wrote "Any math" counts for every math course.
  - **Anything else** ("Criminology", "calc", a tutor's name) is matched against the words the tutor wrote and their name.
  - **The search stays** when William changes the term, so he can ask the same question of an earlier term. Escape clears it.
  - **Where it came from:** Khai's idea, from William's original workflow above. William hasn't asked for it, so show it to him during the winter pilot and ask whether it helps.
- **Every EVC department** (live October 2026, [PR #12](https://github.com/khainguyen21/EVC_Project/pull/12)): the course reader knows every department and course in EVC's catalog, from the list Khai recorded (`src/utils/departments.ts`). The one department left out is II (Individualized Instruction): II-210 is the tutoring course itself, and the "II" in "Physics II" is a numeral.
  - **Codes follow the catalog** (MUSIC, ASTRO, ETH, SOC, PSYCH, ACCTG). The short forms tutors wrote before still read. COMS is now Communication Studies, so "COMS 75" no longer reads as a typo for COMSC.
  - **Course numbers keep the catalog's zeros** wherever people read them: "COMSC 075", "MATH 020-025", "CHEM 001A". Matching still ignores zeros, so a student who searches "math 71" finds "MATH 071".
  - **A course number not in the catalog gets a softer warning** (a typo like "COMSC 9999", or an old number like "English 1A" or "Math 63"). The form asks the tutor to check the number, and the inbox shows an amber "Course not in catalog" with the courses named. Unlike "Subjects need review", the tutor still counts on the planner and is still published. A range like "MATH 20-25" is fine as long as some of it is real. "PHYS 7" is fine because the catalog has 7A, 7B and 7C.
  - **A new department** is published under its catalog name, and goes to LE-237 on the planner, per the building table.
  - **Statistics gets its own section** on the public schedule (Khai, October 10, 2026). The live site had Stats under Mathematics. Now Publish puts STAT courses under "Statistics", so a tutor who does both shows in both sections. Professors and staff keep whatever William set on Manage Staff; to move one, he adds a subject line there with the Field "Statistics". The planner is unchanged: Stats still counts for MS-112's must-have.
  - **Manage Staff's Field box** lists the sections on the public schedule now first, then every other section Publish can use, so a new section gets the same name Publish would give it. William can still type any name.
  - **Fixed along the way:** a slash standing alone ("Chem 1A / 1B") crashed the public search and the form; it now reads as "and". The reader no longer takes "Calc2", "72and" or "71/Calc" for course numbers, and asks William to check them instead. A number after a word it can't read no longer goes to the department before it: "English 1A, Mth 20" used to read the 20 as ENGL 20.
  - **Upkeep:** EVC adds courses every year. A new course gets the softer warning until the list is updated, by pasting the new catalog list the same way. Steps: [How to update the catalog](#how-to-update-the-catalog-once-a-year).
  - **Updated December 10, 2026** to the 2026-2027 catalog (Khai's list, kept with course names in [docs/evc-catalog-2026-2027.md](evc-catalog-2026-2027.md)). New: Art History (ARTH C1100, C1200), ECON C2001 and C2002 (they replace ECON 10A and 10B), ENGL C1002, HIST C1001 and C1002, COMSC 10 and 50, and more. Gone: Service Learning, MATH 14 and 52, HIST 17A and 17B, ENGL 1B, PHYS 4A and others, so a tutor who writes one of those now gets the softer warning.
  - "Criminology" still shows "subjects need review", since EVC has no Criminology course (see Waiting on William).
- Send the "your shifts are posted" email (see feature 2).

---

## Small UX fixes (December 2026)

Khai's idea, December 16, 2026, from a list of UI tips. William hasn't asked for it. Built on `feature/ux-small-fixes`. Wording and placement only, no new features before the winter pilot.

- **Delete All moved away from Add Staff.** It sat right beside Add Staff in the Manage Staff header. It now has its own box below the staff list, which says what it deletes. It still asks before deleting, and it is hidden when there is nobody to delete.
- **A tutor with no shifts says what to do next:** use Add Shift, or the Shift Planner (a link).
- **The Planner's usual-hours Save button says why it is greyed out** ("Fill in both numbers, or clear both") on the page, not only in a hover tooltip, which phones never show. It also looks greyed out now.
- **Left for later:** Manage Staff's "No staff members found" could say "Click Add Staff". `feature/staff-role-filter` rewrites that message, so it goes there.

---

## How to update the catalog (once a year)

EVC publishes a new catalog every year, usually for the fall term. The course reader only knows the courses in `src/utils/departments.ts`, so a new course gets the softer "check the course number" warning until that list is updated. Nothing breaks if it waits: the tutor still counts on the planner and is still published. There is no database change, so no migration.

1. **Get the list.** Copy every course from the catalog's Course Descriptions pages into a new file, `docs/evc-catalog-YYYY-YYYY.md`, in the same format as [the 2026-2027 file](evc-catalog-2026-2027.md): a heading per field, like `## Accounting (ACCTG)`, then one line per course, like `- ACCTG-001A (Principles of Financial Accounting)`. Note the total the catalog gives (613 courses in 63 fields in 2026-2027).
2. **Compare.** On a new `feature/catalog-update-YYYY` branch, run:
   `npx ts-node --project prisma/tsconfig.json scripts/compare-catalog.ts docs/evc-catalog-YYYY-YYYY.md`
   It only reads. It prints the course count (check it against the catalog's total), courses listed twice, new and gone departments, the courses to add and remove per department, and any planner problem.
3. **Update `src/utils/departments.ts`** as the report says. A new department gets a block with its code, its catalog name and its courses. II stays out (it is the tutoring course itself).
4. **Fix the planner if the report says so** (`src/utils/planner.ts`). `CALC` and `STATS` are the courses MS-112 must always have: if Math renumbers Calculus, put the new numbers there, or the planner never sees a Calculus tutor. A new department goes to LE-237 unless it is added to `DEPARTMENT_BUILDINGS`: ask William which room.
5. **Run the script again** until it says "Nothing to change". Then update the course count in `src/utils/departments.test.ts` (every course in the list, minus II's).
6. **Test:** `npm test`, then type a few new and removed courses in the form on the local app and check the warning.
7. **Note it** under "Every EVC department" above, and open a pull request.

---

## Closed days (EVC holidays)

Khai's idea (December 2026), not William's: nobody checks the school calendar each term, so a new term starts with EVC's closed days already listed. William can still remove any of them or add others.

- **Where they come from:** `src/utils/evcClosedDays.ts` works them out by rule, so nobody has to update a list each year. The rules follow the district's yearly holiday schedule (San José-Evergreen CCD, Human Resources, "Holiday Schedule"), and the tests check that they match the 2024–25, 2025–26 and 2026–27 schedules day for day: Fourth of July, Labor Day, Veterans Day (a Tuesday or Wednesday Nov 11 moves back to that Monday), Thanksgiving and the Friday after, seven weekdays of winter break ending on New Year's Day, MLK Day, Presidents' Day (the Friday before and the Monday), Native American Day and Cesar Chavez Day (the Thursday and Friday before Easter), Memorial Day, and Juneteenth. A holiday on a weekend moves to Friday or Monday.
- **Weekdays only.** Tutoring runs Monday to Friday, so a closed Saturday changes nothing.
- **Not added, William adds them:** Spring Break, Professional Development Day and other no-class days. They're on the class calendar, not the district's holiday list, and they move every year (Khai's call, December 2026: only days that repeat by rule).
- **One pill per run:** on Terms & Holidays, days in a row with the same name show as one pill with a date range ("Winter break, December 24th, 2026 – January 1st, 2027 · 7 days"). A weekend in between doesn't break the run. Its × removes every day in it, after a confirm. Each day is still its own row in the database.
- **Terms made before this:** each term's Closed Days has an "Add EVC Closed Days" button. It adds the missing days and leaves the rest alone, so pressing it twice adds nothing. A day William removed comes back if he presses it.
- **Each year:** nothing to update. If the district changes a pattern, compare its new holiday schedule with `ruleClosedDays` and add that year to the tests.

---

## Motion, batch 1 (December 2026)

Khai's idea, December 17, 2026, from a list of UI tips. William hasn't asked for it. Tried first on a practice page (`/admin/lab`, branch `feature/motion-lab`, never merged); Khai liked all nine, so they come in three batches. Built on `feature/motion-batch-1`.

- **Checkmark draw:** after a tutor sends the availability form, the check in "Thanks!" draws itself: the circle closes, then the tick. It looks the same as the old icon once done.
- **Tab pill glide: tried and dropped.** A highlight that slid to the chosen day (home page filter and Planner tabs). Khai tried it and didn't like it, so both stay as before: the chosen day just lights up.
- **Number odometer:** the Planner's hours (on each day tab and "h planned this week") roll to the new number when a shift changes. Moved here from the Dashboard idea: the Dashboard's numbers don't change while you look at them.
- **Shared speeds:** `--motion-*` and `--ease-*` in `globals.css`; shared pieces in `src/components/motion`. Everything stops moving for people who turn on "Reduce motion".
- **Next batches:** (2) leaf collapse, skeleton handoff, origin-aware menu (the Planner's term picker is the browser's own dropdown, so this needs a custom menu); (3) Publish progress, hold to confirm on Delete All, drag lift in the Planner.

---

## Admin cleanup (idea)

Khai's idea, November 26, 2026. William hasn't asked for it. Built the same night on `feature/admin-checklist`, at Khai's request: the sidebar in work order and the Dashboard checklist described below. Show it to William and ask whether the steps match how he works.

### The problem

Each page explains itself, but the admin as a whole doesn't show the order of the work. Each term William goes: set up the term → send the form link → read the replies → plan shifts and Publish → print.

- **The Dashboard doesn't help.** Its "System Status" card always says the system is running normally, and its big "Quick Action" button goes to Manage Staff, which is no longer where the work starts.
- **The sidebar isn't in the order of the work.** Terms & Holidays is last, but setting up the term is the first step.
- **The form link is hidden.** Its Copy Link button is inside Terms & Holidays, and nothing points there.
- **Manage Staff is no longer a main step.** Since Publish, shifts come from the planner. Manage Staff is now for fixing one tutor's details.

### Suggested fix

Don't redesign every page. Change two things:

- **Sidebar in the order of the work.** An "Each term" group with numbered steps (1 Terms & Holidays, 2 Tutor Availability, 3 Shift Planner, 4 Print Schedule), then Manage Staff on its own under "Anytime". Page names stay the same, so William isn't lost.
- **Dashboard as a checklist for the current term.** Each step shows real numbers and links to its page, for example:
  1. Set up the term: are the dates and building hours set? → Terms & Holidays
  2. Send the form link: a Copy link button right there, and how many tutors have replied → Tutor Availability
  3. Plan shifts: how many tutors have shifts, and whether it is published → Shift Planner
  4. Print or save the PDF → Print Schedule

  The term alert (term ended or not started) stays at the top.

### When

Best before the Spring form link goes out (around December), since the checklist helps most then. A throwaway prototype first is an option, so Khai can click around before deciding.

### Dashboard restyle (December 2026)

Khai's idea, December 5, 2026. William hasn't asked for it. Built on `feature/admin-dashboard-restyle`.

- **The Dashboard is a green sign,** like the public schedule's: the term's name, how many steps are done, and "Your terms" with each term's status. The four steps below are drawn as a route. The next one to do says "You are here" and has the only solid button. Steps that must wait have a quiet link.
- **A term starting within 30 days says "Starts in N days",** so the term that needs work first stands out. A term whose work is done doesn't get it.
- **Printing can't be ticked off,** since the app can't know whether William printed. Once steps 1 to 3 are done, the sign says "Done. On the website now." and step 4 says "Ready" instead of "To do".
- **The sidebar** uses the same font and numbered plates. It stays in place while scrolling. On phones it becomes a strip across the top instead of squeezing the page.
- The other admin pages keep their own look for now.

### Tutor Availability: Sent column and sort (December 2026)

Khai's idea, December 11, 2026. William hasn't asked for it. Built on `feature/availability-sent-sort`.

- **A Sent column** shows when each tutor first sent the form, and "updated …" under it if they sent it again. Before, the date was only inside each tutor's details.
- **Sort: A–Z, First sent, Newest.** First sent goes by the first time a tutor sent the form, so a tutor who asked first and later fixed their hours still counts as first. That helps when two tutors want the same slot. Newest counts sending it again, so what came in since William last looked is at the top. The page remembers the choice for the browser tab.
- Ask William whether "who asked first" is how he decides between two tutors, or whether he goes by something else (hours so far, subjects).
### Manage Staff: role order and role buttons (December 2026)

Khai's idea, December 11, 2026. William hasn't asked for it. Built on `feature/staff-role-filter`.

- **Professors first, then staff, then tutors,** each group A to Z. Before, the newest-added person was at the top, so a name could be anywhere.
- **Role buttons above the list:** Everyone, Professors, Staff, Tutors, each with a count. A group with nobody in it can't be picked. The page remembers the last button for the browser tab, so opening Edit on someone and coming back keeps the same list.
- **The search box also searches subjects,** so "bio" with Tutors picked lists the Biology tutors.
- **Someone just added** is scrolled to and lit green for a few seconds, since A to Z can put them mid-list. If the picked button or the search would hide them, the page switches back to Everyone or clears the search.
- Ask William whether he wants this order, or Tutors first since there are more of them.
