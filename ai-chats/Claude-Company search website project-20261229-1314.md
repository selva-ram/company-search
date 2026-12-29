# Company search website project

**Created:** 12/29/2026 11:48:51  
**Updated:** 12/29/2026 11:57:13  
**Exported:** 12/29/2026 13:14:13  
**Link:** [https://claude.ai/chat/d32c5914-f3bb-3add-9e08-480765e20cef](https://claude.ai/chat/d32c5914-f3bb-3add-9e08-480765e20cef)  

## User:

> 12/29/2026 11:48:51

```text
[reers](https://careers.filesure.in/)
[About FileSure](https://www.filesure.in/about)
[filesure.in](https://www.filesure.in/)
Take-home project

Company search

Send it by
Tuesday, 29 December at 11:59 pm India time
1 day left
What to send

1
Live page
2
GitHub repository
3
AI chats
4
Video
[Send my project](https://careers.filesure.in/project/send)
Questions? Reply to the project email and our team will help.

[1](https://careers.filesure.in/project)
The project
[2](https://careers.filesure.in/project/send)
Send your work
Company search
Thank you for applying to FileSure. This is your take-home project: one task, about 3 hours.

FileSure (filesure.in) holds the official records of every Indian company and LLP: master data, directors, financials, filings and the original MCA documents. A small team builds it with the best AI tools available.

Use AI. We expect it. Claude, ChatGPT, Cursor, Copilot, anything you like. We are not testing whether you can work without AI. We are testing how well you work with it: how you prompt it, how you check it, and what you make with it.

There is one task. It takes about 3 hours. Send everything from the [Send your work](https://careers.filesure.in/project/send) tab by Tuesday, 29 December at 11:59 pm India time.

The task: build a company search
People rarely type a company’s name the way it’s registered. Build a search page over our list of 600 made-up companies that finds the right one anyway. It should:

Find companies by name, old name or company number, even with a spelling mistake
Show enough to tell two similar companies apart
Filter by state and status
Make it clear when nothing matches, and what to try next
[Download the company list (CSV)](https://careers.filesure.in/public/data/companies.csv)

Then put the page online on any free host (GitHub Pages, Vercel, Netlify, …).

How we assess the project. AI steering 35 points, system architecture 20, functionality 20, presentation 15 and design 10. We use automated checks and AI to assess submissions and rank qualified projects for interview slots. Design it as if it were going live on filesure.in tomorrow, for CAs, lawyers and business owners. We will judge:

How clear and pleasant it is to use, the first time, with no instructions
Layout, typography, spacing and colour
How it looks and works on a phone as well as on a laptop
What it shows when the input is empty, wrong, or very long
What to send
Live link to the page. It must open for anyone, without signing in.
Code repository. A public GitHub link, with all your code pushed.
Your full AI chats. Every conversation you had with AI for this task, unedited. We read them to see how you prompt. For Claude.ai or ChatGPT, share links to the chats, and also save each chat as a Markdown file (.md) in a folder named ai-chats in your repository. Use a chat-export browser extension: it saves the whole chat as Markdown in one click. We need Markdown, not PDF or screenshots. Open the file and check it shows your own messages in full. Don’t ask the AI to write out the chat for you: that is a rewrite, not the chat. We can’t always open share links, and a chat we can’t read counts as not sent. For Claude Code, Cursor or another editor, export the chat history into that same folder.
A video where you show us your project, as you would in a live interview. About 5 minutes, 10 at most. How to make it is just below.
Without the AI chats and the video, the project is not reviewed.

The video: show us your project, as you would in a live interview
Imagine we are sitting across from you and we say, “Show us what you built.” Share your screen, turn your camera on, and talk us through it. About 5 minutes is enough, 10 at most.

We’d like to hear the story of your project:

What you built. Open the page and use it, the way a customer would.
How the parts connect. Trace one example from input to result. What could go wrong and how would you check it? You can use AI throughout. You don’t need to write or explain individual lines of code.
The decisions you made. What did you choose, and why? What did you decide against?
How you steered the AI. What did you ask for, and where did you have to change its direction?
What the AI got wrong. Show us a real example.
How you fixed it. How did you notice, and what did you do?
Talk to us, don’t read to us. In an interview you wouldn’t read your answers from a page, so please don’t do it here, and don’t ask AI to write a script. A few points on paper are fine. So are pauses, small mistakes and simple English. You built this, so nobody can explain it better than you.

If you read from a script, we can’t take your project forward, because we can’t tell what you understand.

The next round: live, with your AI tools
If we shortlist you, we meet for 30 minutes on a video call. You share your screen, and we ask you to change something in your own page, live, using whatever AI tools you like, while you talk us through it.

What we look at
Does it work? We’ll search for misspelt names, old names and near-twins.
Is it well designed? Would a first-time visitor understand it and enjoy it?
How do you prompt? Clear asks, good context, steering the AI when it goes wrong, not just accepting its first answer.
Do you understand what you built? Can you explain it simply?
```

this a job am gonna apply i need to do this project abt the company search website

## Assistant:

> 12/29/2026 11:49:01

> Planning the build around the CSV link.
>
> - Planning the build around the CSV link.
> - **Done**

Today is Tuesday 29 December, so your deadline is **tonight at 11:59 pm IST**. I'll start building now, beginning with the company list.

> Writing the HTML page to load the local CSV.
>
> - Read design guidance
> - [careers.filesure.in/public/data/companies.csv (filesure.in)](https://careers.filesure.in/public/data/companies.csv)
> - Writing the HTML page to load the local CSV.
> - **Done**

## User:

> 12/29/2026 11:49:11

don't build it help me to build it

## Assistant:

> 12/29/2026 11:49:18

> Reviewing the CSV's duplicate and trap rows.
>
> - Reviewing the CSV's duplicate and trap rows.
> - **Done**

Sure, you build and I'll guide. It's due **tonight, 11:59 pm IST**, so aim to submit by 10 pm.

**Rough plan (about 4 hours)**

1. Setup, 15 min: create a public GitHub repo, add `companies.csv` and an `ai-chats` folder.
2. Search, 1 hour: one `index.html` with plain JavaScript is enough. Get name, old name and number search working first.
3. Design, 1 hour: result cards, state and status filters, empty and no-match screens, phone layout.
4. Testing and hosting, 45 min: try to break it, then turn on GitHub Pages.
5. Video and submission, 1 hour: don't leave this for the end of the night.

**Look at the data first.** It has traps:

- Some companies have identical names (several "Manthan Logistics Private Limited"), so each result needs state, status, number and incorporation date.
- Old names mix "Pvt Ltd" and "Private Limited".
- "(India)" appears with and without brackets.

**Your first step:** write your own first prompt, since they're judging how you ask. Cover these:

- who will use it (CAs, lawyers, business owners)
- the CSV columns
- the four requirements from the brief
- how to treat spelling mistakes and "Pvt Ltd"
- what you *don't* want yet, such as fancy design before search works

Paste your draft here and I'll point out what's vague before you use it.

**About this chat:** they ask for every AI conversation unedited, so include this one, including where I started to build before you stopped me. No page code was written.

## User:

> 12/29/2026 11:49:59

guide me iam gonna use antigraavity for the work and am gonna review the work manually

## Assistant:

> 12/29/2026 11:50:08

> Looking up how to export chat history in Antigravity.
>
> - Looking up how to export chat history in Antigravity.
> - **Done**

Let me check how Antigravity saves chats, since you have to submit them.

> Checking test queries against the company data.
>
> - Google Antigravity export conversation history to Markdown 2026
> - Checking test queries against the company data.
> - **Done**

Build in small steps and check each one before the next. **The deadline is tonight at 11:59 pm IST.**

**Do this first: test the chat export.** Antigravity stores conversations in protobuf files that normal tools can't open. I found community tools such as [antigravity-conversation-exporter](https://github.com/mehdawimohamed/antigravity-conversation-exporter) that convert chats to Markdown. I haven't tested it and it's unofficial, so skim the code before running it. Send one test message, export it, and check your message appears in full.

**Steps in Antigravity** (write each prompt in your own words)

| Step | Ask for | Check by hand before moving on |
|---|---|---|
| 1. Plan | A short plan, no code yet. Give it the full brief and the CSV. | Is it simple enough for you to explain? |
| 2. Search | Name, old name and number search, with spelling tolerance | The test searches below |
| 3. Filters | State and status, working together with search | Counts change correctly, filters can be cleared |
| 4. States | Empty, no match, very long input | Does each say what to try next? |
| 5. Design | Clear result cards and a phone layout | Open it on your own phone |
| 6. Hosting | GitHub Pages or Vercel | Open the link in a private window |

**Test searches**

- `Everline Foods` should find Quillon Agro India (an old name).
- `Sahyadri Helthcare` should find the Sahyadriya Healthcare companies.
- `U63241UP2023PTC100000` should find Chandika Textiles.
- `Manthan Logistics` should show several companies you can tell apart.
- `xyzqwe` should show no results, not random weak matches.
- `Pvt Ltd` alone shouldn't rank results as if those words mattered.

**For your video:** each time something fails, note what you typed, what appeared and how you fixed it. That gives you a real "what the AI got wrong" example. Also ask Antigravity to explain how the ranking works until you can say it without notes.

Start with step 1, then paste its plan here and we'll check it together.

---

**Sources:**

- [GitHub - winters27/google-antigravity-export: Export Google Antigravity conversations, Brain knowledge, and cascade artifacts to clean markdown. Web UI + CLI + desktop GUI. · GitHub](https://github.com/winters27/google-antigravity-export)
- [GitHub - deveduar/antigravity-session-export: Python CLI to export Google Antigravity chat sessions (standard, IDE, CLI) to Markdown, memory.jsonl, and corpus.jsonl. Read-only, cross-surface dedup, selectable content, cryptography optional for offline .pb. · GitHub](https://github.com/deveduar/antigravity-session-export)
- [GitHub - neo1027144-creator/antigravity-history: Export, recover, and analyze your Google Antigravity conversations with full fidelity. · GitHub](https://github.com/neo1027144-creator/antigravity-history)
- [GitHub - WilliamFromTW/antigravity-chat-exporter: 將 antigravity cli 對話內容匯出來，需搭配 openspec · GitHub](https://github.com/WilliamFromTW/antigravity-chat-exporter)
- [> ## Documentation Index](https://docs.agno.com/models/providers/native/google/gemini-interactions.md)
- [GitHub - mehdawimohamed/antigravity-conversation-exporter: Export and manage your Antigravity IDE sessions. Converts internal transcript logs to clean, numbered Markdown files — bypassing the binary Protobuf/SQLite format. Includes a profile manager for creating isolated IDE instances with per-user desktop shortcuts. · GitHub](https://github.com/mehdawimohamed/antigravity-conversation-exporter)
- [Managed Agents Quickstart](https://ai.google.dev/gemini-api/docs/managed-agents-quickstart)
- [Managed Agents Quickstart](https://ai.google.dev/gemini-api/docs/managed-agents-quickstart?authuser=77&hl=en)
- [agy mem](https://pypi.org/project/agy-mem/)
- [Managed Agents Quickstart](https://ai.google.dev/gemini-api/docs/managed-agents-quickstart?authuser=01&hl=en)

## User:

> 12/29/2026 11:50:56

okay let's start from step 1 and don't just dump the prompt on me i wanna learn something through this

## Assistant:

> 12/29/2026 11:51:00

Good, that'll also help you in the live round.

A planning prompt answers four things. The AI can't guess them well:

1. **Who it's for, and what they're trying to do.** This drives the design choices.
2. **What it must do.** The brief already gives you this.
3. **What's tricky.** This is where your own thinking shows.
4. **What you want back right now.** Here it's a plan, with no code.

Number 3 is the one most people skip. "Handle spelling mistakes" is vague. "Someone types *Helthcare* and should still find *Healthcare*" is something you can test.

So let's practise that first. Here are four real rows from your list:

| Name | Old name | State |
|---|---|---|
| Quillon Agro India Private Limited | Everline Foods Pvt Ltd | West Bengal |
| Manthan Logistics Private Limited | | Karnataka |
| Manthan Logistics Private Limited | | Maharashtra |
| Sahyadriya Healthcare Private Limited | | Rajasthan |

Imagine you're a CA in a hurry, searching for any of these. **What are three ways your typing could differ from what's in the list, or leave you unsure which company is the right one?**

Answer in your own words, rough English is fine. We'll turn your answers into the "what's tricky" part of your prompt.

## User:

> 12/29/2026 11:52:03

okay now explain the project in detail so it will be easy for me to do the work and i want u to help me to split the work into seperate phases

## Assistant:

> 12/29/2026 11:52:09

**The idea:** someone half-remembers a company name, types it imperfectly, and your page helps them pick the right one out of 600. There are two jobs, **finding** it and **telling it apart** from lookalikes.

**How it works**

1. The page loads the CSV (number, name, old name, state, incorporation date, status, paid-up capital).
2. It **cleans** the text: lowercase, no punctuation, "Pvt Ltd" treated like "Private Limited".
3. It **compares** what was typed with each name, old name and number, allowing small mistakes.
4. It **ranks** the matches, exact ones first.
5. It applies the **state and status filters**.
6. It **shows** the results, saying why each matched (for example, "matched old name").

No server or database is needed for 600 rows. That's a decision you can defend in your video.

**Phases** (times are estimates for you working with Antigravity)

| Phase | What you do | Done when | Time |
|---|---|---|---|
| 0. Setup | GitHub repo, CSV, test chat export | One test chat saved as Markdown | 20 min |
| 1. Plan | Write your planning prompt, question the plan | You can explain the plan aloud | 20 min |
| 2. Search | Load data, clean, match, rank | Old name, number and typo searches work | 60 min |
| 3. Filters and states | State, status, empty, no match, long input | No screen leaves you stuck | 30 min |
| 4. Design | Result cards, spacing, colour, phone layout | A friend can use it without help | 45 min |
| 5. Test and host | Try to break it, put it online | Link works on your phone | 25 min |
| 6. Submit | README, export all chats, video | Project sent | 60 min |

That's a bit over 4 hours. If you run short, simplify the design, but don't skip the chats or the video, because the project isn't reviewed without them.

Commit to GitHub after each phase, so you can go back if the AI breaks something.

**Start phase 0 now.** When the test export works, come back to my question for phase 1: how might your typing differ from the company's listed name? One example is enough to begin.

## User:

> 12/29/2026 11:53:26

i did the setup now let's move to plan

## Assistant:

> 12/29/2026 11:53:30

Good. (If you haven't opened the exported chat file and seen your own message in full, check that first.)

Now write your planning prompt. Fill these five lines **in your own words**:

1. **Users:** who searches, and what do they need at the end?
2. **Data:** which columns are in the CSV?
3. **Must do:** the four requirements from the brief.
4. **Tricky cases:** at least three. Look for these in the file:
   - two companies with the same name
   - an old name written with "Pvt Ltd"
   - a name with "(India)" or "India" in it
5. **What I want now:** a plan only. Ask it to explain how it will rank results, and why.

Then add one limit that will shape its answer, such as your time left or that you must be able to explain it in a video.

**Paste your draft here before sending it to Antigravity.** It can be rough. I'll tell you what the AI would have to guess, and you fix it yourself.

When the plan comes back, don't accept it straight away. Ask yourself:

- Is there anything I don't need, like a database or backend?
- How does it stop weak matches showing up for nonsense like `xyzqwe`?
- How does it order companies with identical names?

## User:

> 12/29/2026 11:54:31

now let's start prompting to amtigravity just explain the project in a way that guy can understand

## Assistant:

> 12/29/2026 11:54:36

> Explaining the project in plain terms.
>
> - Explaining the project in plain terms.
> - **Done**

Here's a plain explanation you can use. I've left one part blank, because it shows your own thinking.

> I'm doing a take-home project for a job at FileSure, due tonight. It's a company search web page over 600 made-up Indian companies in `companies.csv` (company number, name, old name, state, incorporation date, status, paid-up capital).
>
> The users are CAs, lawyers and business owners. They rarely type the registered name exactly, and need to pick the right company.
>
> The page must:
> - find companies by name, old name or number, even with spelling mistakes
> - show enough to tell similar companies apart
> - filter by state and status
> - say clearly when nothing matches, and what to try next
>
> It must be easy to use without instructions and work on phone and laptop. It will be hosted free, and I have to explain how it works in a video.
>
> Tricky cases I've noticed: **[your examples]**
>
> Don't write code yet. Read the CSV, then give me a short, simple plan, including how you'll rank results and why.

**Before sending**, fill the blank with two or three cases from the file, and reword anything that doesn't sound like you. They read your chats to see how *you* prompt.

Stuck on the blank? Search the CSV for `Manthan Logistics` and see how many rows come up, and what differs between them.

Once Antigravity replies, paste its plan here and we'll question it together.

## User:

> 12/29/2026 11:55:26

i pasted the explanation and did some prompt to antigravity it startd to do the work

## Assistant:

> 12/29/2026 11:55:30

Check one thing first: **is it writing a plan or code?** If it's already writing code and you haven't approved a plan, stop it and send something like this, in your words:

> Stop. I asked for a plan first. Tell me what you've created so far, then explain the plan before changing anything else.

That's also a good "where I had to change its direction" moment for your video, so note it down.

**If it's only planning,** let it finish, then check:

- Can you explain each part in one sentence?
- Is there a backend, database or framework you don't need?
- How does it rank an exact match against an old-name or misspelt match?
- What stops `xyzqwe` from returning weak matches?
- How are identical names told apart?

**If it has already built something and you're happy to keep it,** run these before asking for design changes:

- `Everline Foods`
- `Sahyadri Helthcare`
- `U63241UP2023PTC100000`
- `Manthan Logistics`
- `xyzqwe`

Paste its plan here, or tell me what happened with those searches, including what prompt you sent. We'll work out the next step from that.

## User:

> 12/29/2026 11:55:46

it started to write the plan

## Assistant:

> 12/29/2026 11:55:47

Good, let it finish. Don't click approve or proceed yet.

While you wait, write down how *you* would order results if someone typed a name. Then compare that with its plan. Where they differ, ask it why.

When it's done, paste the whole plan here and we'll review it together.

## User:

> 12/29/2026 11:56:27

it finished working on planning i told it to build the project

## Assistant:

> 12/29/2026 11:56:31

Okay, let it build. Save its plan into your repo too, and read it while you wait, because you'll need to explain it in the video. If anything in it is unclear, note it and ask afterwards.

When it finishes, **test before asking for any changes**:

| Type this | You should see |
|---|---|
| `Everline Foods` | Quillon Agro India, marked as an old-name match |
| `Sahyadri Helthcare` | Sahyadriya Healthcare companies |
| `U63241UP2023PTC100000` | Chandika Textiles first |
| `Manthan Logistics` | Several companies, easy to tell apart |
| `xyzqwe` | No match, with advice on what to try |
| A very long sentence | The layout stays intact |

Then try the state and status filters during a search, clear the box, and open it at phone width (browser developer tools will do for now).

**Report failures to it one at a time**, in this shape: what I typed, what I saw, what I expected. For example: "I typed X. It showed Y. I expected Z. Find the cause and explain it before fixing."

Commit to GitHub as soon as the first version runs. Then tell me which tests failed, and paste its explanation of the ranking so we can check you understand it.

## User:

> 12/29/2026 11:57:09

it finished building i do testing all the cases and errors adn debugging mannually

## Assistant:

> 12/29/2026 11:57:13

Good, testing by hand is where you'll learn the most. **Commit to GitHub before you change anything**, so you have a working version to return to.

Keep a small log as you go. It becomes your video notes:

| Typed | Expected | Got | Cause | Fix |
|---|---|---|---|---|

Beyond the earlier tests, try these:

- `quilon` (one letter missing)
- `manthan logistic pvt ltd`
- `textiles chandika` (words swapped)
- A company number in lowercase, then only its last 6 digits
- Only spaces, or symbols like `@@@`
- A name plus a state filter that excludes it (does it tell you to clear the filter?)
- Refresh, keyboard only (Tab and Enter), and a phone screen

When debugging, find where it goes wrong before fixing: was the text **cleaned** wrongly, **matched** wrongly, **ranked** wrongly or **filtered** out? Then rerun your earlier tests, because one fix can break another search.

**Watch the clock.** Try to stop changing features by 9:30 pm, then host, export the chats, record and submit. If you get stuck on a bug for more than 15 minutes, send me what you typed, what you saw and the relevant code.

Powered by Claude Exporter (https://www.ai-chat-exporter.net)
