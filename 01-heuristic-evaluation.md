# Heuristic Evaluation: arngren.net
*Personal study notes for the HCI CAT redesign project*

| | |
|---|---|
| **Site evaluated** | https://www.arngren.net/ (Norwegian online shop for electric vehicles, RC toys, gadgets) |
| **Pages inspected** | Homepage · Category page "Elbil til barn" (`elbil-barn-flest-1.html`) · Buy page (`kjop.html`) |
| **Date of evidence** | 4 December 2026 (all three pages returned HTTP 200) |
| **Method** | Expert review against **Nielsen's 10 Usability Heuristics** (1994), with Nielsen's 0–4 severity scale; plus key **WCAG 2.2** accessibility checks |
| **Evaluator** | You (single evaluator). See *Limitations* at the end |

> **Before you submit:** take your own dated screenshots of the homepage, the "el-Bil-barn" category, and the "Kjøp" page. The examiner will want visual evidence for every finding below. Screenshot numbers are left as `[Fig. X]` placeholders for you to fill in.

---

## 1. What is a heuristic evaluation? (study recap)

A **heuristic evaluation** is a *discount usability* method. One or more experts inspect an interface and judge it against a set of recognised principles (heuristics). It is cheap and fast, and it finds many problems without recruiting users. Nielsen found that **3–5 evaluators find about 75% of problems**, while a single evaluator finds about 35%.

**Steps:**
1. Define the scope (pages and tasks).
2. Walk through the interface at least twice: first for the overall flow, then element by element.
3. Record every violation: *where*, *which heuristic*, *evidence*.
4. Rate each finding's severity.
5. Recommend a fix.

### Nielsen's 10 heuristics

| # | Heuristic | In one line |
|---|-----------|-------------|
| H1 | Visibility of system status | Always tell users what's going on |
| H2 | Match between system and the real world | Speak the user's language and follow real-world conventions |
| H3 | User control and freedom | Provide clearly marked exits, undo and back |
| H4 | Consistency and standards | The same thing should look and behave the same everywhere, and follow platform conventions |
| H5 | Error prevention | Design so errors can't happen in the first place |
| H6 | Recognition rather than recall | Make options visible, and don't make users remember things |
| H7 | Flexibility and efficiency of use | Provide shortcuts for experts (search, filters) |
| H8 | Aesthetic and minimalist design | Every extra element competes with the relevant ones |
| H9 | Help users recognise, diagnose and recover from errors | Plain-language errors with a solution |
| H10 | Help and documentation | Easy-to-find, task-focused help |

### Severity scale (Nielsen)

| Rating | Meaning |
|--------|---------|
| **0** | Not a usability problem |
| **1** | Cosmetic. Fix only if there is spare time |
| **2** | Minor. Low priority |
| **3** | Major. Important to fix, high priority |
| **4** | Catastrophe. Must fix before release |

Severity combines **frequency** (how often it happens), **impact** (how hard it is to overcome) and **persistence** (whether it is a one-time or recurring obstacle).

---

## 2. Scope and representative user tasks

**Primary persona:** *Kari, 38, a parent in Bergen.* She wants to buy an electric ride-on car for her 5-year-old. She shops on her phone in the evening, compares 2–3 models, and wants to know the total price including delivery.

**Secondary persona:** *Erik, 52, a hobbyist.* He knows exactly which RC product or telescope he wants and wants to find it fast.

| Task | Description |
|------|-------------|
| T1 | Find electric cars suitable for a 5-year-old |
| T2 | Compare two models by price, age range and battery |
| T3 | Find the total price including delivery |
| T4 | Buy one product |
| T5 | Find the returns and warranty policy |

---

## 3. Findings

### Summary by heuristic

| Heuristic | Findings | Highest severity |
|-----------|----------|------------------|
| H1 Visibility of system status | 2 | 3 |
| H2 Match with real world | 2 | 2 |
| H3 User control and freedom | 2 | 3 |
| H4 Consistency and standards | 4 | 3 |
| H5 Error prevention | 2 | 4 |
| H6 Recognition rather than recall | 2 | 3 |
| H7 Flexibility and efficiency | 2 | 4 |
| H8 Aesthetic and minimalist design | 3 | 4 |
| H9 Error recovery | 1 | 2 |
| H10 Help and documentation | 1 | 2 |
| Accessibility (WCAG) | 3 | 3 |

---

### H1: Visibility of system status

**F1.1. No feedback that an order exists until the user emails the owner.** Severity **3**
- **Evidence:** "Kjøp" (Buy) does not add anything to a cart. It opens `kjop.html`, which tells the user to pay into a bank account or Vipps *first* and then email their address, phone, item numbers, quantity and the amount paid. There is no confirmation screen, order number, or status page.
- **Impact:** The user pays money with no system acknowledgement. This is high anxiety and erodes trust.
- **Fix:** A real cart → checkout → confirmation page with an order number, plus a confirmation email.

**F1.2. No indication of where the user is.** Severity **2**
- **Evidence:** No page heading on the category page (the first text is a keyword string). No breadcrumbs, and no highlighted "current category" anywhere.
- **Fix:** A clear page H1 ("Electric cars for kids"), breadcrumbs (*Home › Kids' Ride-Ons › Electric cars*), and an active state in the navigation.

---

### H2: Match between system and the real world

**F2.1. Internal jargon and inconsistent labels.** Severity **2**
- **Evidence:** Category labels such as "Kjøretøy-el-y", "el-Sykkel-1, 2", "Sykkel-el, 1, 2", "Bilbane", "HP-Måler (Bil)". Numbers and suffixes reflect how the owner split *pages*, not how customers think about *products*.
- **Fix:** Customer-language labels from a card-sorting exercise (see Section 5).

**F2.2. Purchase model doesn't match online-shopping conventions.** Severity **2**
- **Evidence:** "Be om Fraktpris" (ask for shipping price), "Be om dags-pris" (ask for today's price), and ordering by email, fax or post.
- **Fix:** Show prices and delivery cost up front, as customers expect from any web shop.

---

### H3: User control and freedom

**F3.1. No cart, so no way to review, change or remove items.** Severity **3**
- **Evidence:** No cart, basket, quantity field or account anywhere.
- **Fix:** Persistent cart with editable quantities and remove/undo.

**F3.2. Weak way back.** Severity **2**
- **Evidence:** The repeated "www.ARNGREN.net" text link is the only route back to the start. There is no navigation bar and no breadcrumb.
- **Fix:** A persistent header with a logo linking home, global navigation and breadcrumbs.

---

### H4: Consistency and standards

**F4.1. The same product shows different prices.** Severity **3**
- **Evidence:** A Comarth electric car is "kr. 99.998,-" in one place and "fra kr. 89.998" in another. The Audi Q7 card says "kr. 2.998,-" while its description says "Veiledende kr. 3.998,-".
- **Impact:** The user can't trust any price.
- **Fix:** A single source of truth per product. Show any discount explicitly: ~~3 998~~ **2 998 kr**.

**F4.2. Inconsistent price formatting.** Severity **1**
- **Evidence:** "kr. 2.998,-", "kr. 2998,-", "kr. 139,-", "Tilbud !" vs "Tilbud!".
- **Fix:** One format, for example "2 998 kr" (Norwegian standard spacing).

**F4.3. Duplicate item numbers.** Severity **3**
- **Evidence:** Best.nr. 0650 is used for both an el-ATV and a Bentley Continental GT. Best.nr. 0651 is used for both an el-ATV and a Porsche Carrera RS.
- **Impact:** The email ordering *depends* on item numbers, so a duplicate can cause a wrong order (also H5).
- **Fix:** Unique SKUs, and a cart so customers never type SKUs themselves.

**F4.4. Breaks web conventions.** Severity **2**
- **Evidence:** No top navigation, no logo, no search icon, no cart icon, and the price is a link rather than a buy button.
- **Fix:** Standard e-commerce layout (Jakob's Law: users spend most of their time on *other* sites).

---

### H5: Error prevention

**F5.1. Manual email ordering invites errors.** Severity **4** (catastrophe)
- **Evidence:** The customer must pay first, then type item numbers, quantity and the amount paid into an email. With duplicate SKUs (F4.3) and conflicting prices (F4.1), mistakes are likely and have to be sorted out by hand.
- **Fix:** A structured checkout with validated fields, an automatically calculated total, and the right SKU attached to every line.

**F5.2. Shipping cost is ambiguous.** Severity **3**
- **Evidence:** The buy page says "Frakt & pakking kr. 199,-", while products say "Be om Fraktpris". The user cannot know the total before paying (task T3 fails).
- **Fix:** Show the delivery cost on the product page and in the cart, before payment.

---

### H6: Recognition rather than recall

**F6.1. 46 flat category links with no grouping.** Severity **3**
- **Evidence:** Akvarium, Alarm, Alkotester, ATV (el.), Bildefliser, Bil el-bil … Walkie Talk, run together in one alphabetical block. Electric bikes appear twice ("el-Sykkel-1, 2" and "Sykkel-el, 1, 2"). Electric cars are split across "Bil, el-bil", "el-Bil-barn", "el-Bil-3-hjul", "el-Scooter & Bil" and "Kjøretøy-el-y".
- **Impact:** Users must scan and remember labels instead of recognising one obvious group (Hick's Law: decision time grows with the number of choices).
- **Fix:** About 7 top-level groups, each with sub-categories (Section 5).

**F6.2. Specs buried in a paragraph.** Severity **2**
- **Evidence:** Motors, battery, dimensions, wheels, seats and remote control all sit in one run-on line per product. Comparing two cars (T2) means memorising one block and re-reading the other.
- **Fix:** A spec table with the same fields in the same order on every product. Optionally add a "Compare" feature.

---

### H7: Flexibility and efficiency of use

**F7.1. No search.** Severity **4**
- **Evidence:** There is no search box anywhere. Erik, who knows exactly what he wants, has to scan hundreds of images.
- **Fix:** A prominent search bar in the header, with autocomplete.

**F7.2. No filters or sorting.** Severity **3**
- **Evidence:** The kids' electric car page lists about 40–80 products with no filtering by age, seats, price or brand, and no sorting.
- **Fix:** Filters (age, price, seats, battery, 2.4 GHz remote) and sorting (price, popularity, newest).

---

### H8: Aesthetic and minimalist design

**F8.1. Extreme visual overload.** Severity **4**
- **Evidence:** The homepage has hundreds of images and links on a very wide fixed canvas. Product images repeat (one image linked 4 times in a row), with decorative separator GIFs throughout.
- **Impact:** No visual hierarchy, and nothing tells the eye where to start. It violates Gestalt grouping (proximity, similarity).
- **Fix:** A grid layout with lots of whitespace, one hero area, a handful of featured categories, and a few featured products.

**F8.2. Irrelevant content competes for attention.** Severity **2**
- **Evidence:** Off-topic ad links, a visit counter, the line "( Fra 07.11.2004)", and the SEO keyword string rendered as visible text at the top of pages.
- **Fix:** Remove them. Keep SEO keywords in metadata, not visible text.

**F8.3. Copy quality damages credibility.** Severity **2**
- **Evidence:** "John Deer" (Deere), "Tafikk-skole" (Trafikk), "Rang Rover", "Hastiget", "Uavhenngige", "instrumetpanelet", and a garbled character "Ã¥r" for "år".
- **Fix:** Proofread, fix the UTF-8 encoding, and use structured product names.

---

### H9: Help users recognise, diagnose and recover from errors

**F9.1. Broken links with no recovery.** Severity **2**
- **Evidence:** The "Snøfreser" category link is malformed (`http://https://…`). The page says "Flere av produktene kan ha gått ut eller gått opp i pris" (several products may be discontinued or have gone up in price). It warns the user but gives no way to check.
- **Fix:** Fix the links, add a friendly 404 page with search, and show an "In stock / Sold out" status per product.

---

### H10: Help and documentation

**F10.1. Policies exist but are hard to find.** Severity **2**
- **Evidence:** The 1-year warranty, 14-day returns, delivery in 2–5 days via Posten/Bring, and CE marking are all stated, but only on the "Kjøp" page. Task T5 requires knowing to click "Buy" first.
- **Fix:** A footer with links to Delivery, Returns, Warranty, Contact and FAQ, plus short trust badges ("1-year warranty · 14-day returns · Delivery 2–5 days") on product pages.

---

### Accessibility (WCAG 2.2)

| ID | Issue | WCAG criterion | Severity |
|----|-------|----------------|----------|
| A1 | Many product images have no text alternative, and some tiles are image-only | 1.1.1 Non-text content (A) | 3 |
| A2 | Fixed, very wide canvas that doesn't reflow on phones (requires horizontal scrolling) | 1.4.10 Reflow (AA) | 3 |
| A3 | No headings structure (no H1/H2), so screen-reader users can't navigate by heading | 1.3.1 Info and relationships (A), 2.4.6 Headings and labels (AA) | 2 |

---

## 4. Task walkthrough results (cognitive walkthrough-style)

| Task | Can the user complete it? | Main blockers |
|------|---------------------------|---------------|
| T1 Find kids' cars for a 5-year-old | ⚠️ With difficulty | F6.1 (which of 5 car categories?), F7.2 (no age filter) |
| T2 Compare two models | ⚠️ With difficulty | F6.2 (specs in prose), F4.1 (which price is right?) |
| T3 Know the total price incl. delivery | ❌ No | F5.2 ("ask for shipping price") |
| T4 Buy one product | ⚠️ Only outside the site | F5.1, F1.1, F3.1 (bank transfer + email) |
| T5 Find returns/warranty | ⚠️ Hidden | F10.1 (only on the "Buy" page) |

---

## 5. Proposed information architecture (input for the redesign)

The 46 original labels are regrouped into **7 customer-facing categories**. Validate this with a quick **open card sort** (5 classmates, 15 minutes) for extra marks.

| New category | Original labels it absorbs |
|--------------|---------------------------|
| **Electric Vehicles** | Bil/el-bil, el-Scooter & Bil, el-Bil-3-hjul, ATV (el.), Moped-el, Motorsykkel-Mini, Golf-biler, Kjøretøy-el-y, Hoverpod |
| **E-Bikes** | el-Sykkel-1/2, Sykkel-el 1/2, Fatbike-el |
| **Kids' Ride-Ons** | el-Bil-barn, GoKart-Pedal, Bilbane |
| **RC & Hobby** | Hobby & RC, RC Produkter, Rakett-Fly, Roboter, Togbane, Figurer, Akvarium |
| **Electronics** | Elektronikk & DAB, DVD-Spiller, TV-Ur & Armb. Ur, Oversetter, Walkie Talk, Alarm, Alkotester, Disko-Lys |
| **Home & Garden** | Robot-Støvsuger, Gressklipper, Snøfreser, Biljardbord, Bildefliser, Stjerne-himmel |
| **Outdoor, Power & Tools** | Kikkert, Digital-Kikkert, Lykt, Kompass, Solceller, Omformer, Lader-230Vac, Luft-Jekk, HP-Måler |

---

## 6. Prioritised redesign goals

| Priority | Goal | Fixes | Screen |
|----------|------|-------|--------|
| 1 | Clear global header: logo, search, 7-category nav, cart icon | F7.1, F6.1, F3.2, F4.4 | All |
| 2 | Calm grid layout with visual hierarchy | F8.1, F8.2, A2 | Homepage |
| 3 | Filters, sorting, consistent product cards | F7.2, F4.2, F1.2 | Category |
| 4 | One clear price, spec table, delivery cost, Add to cart | F4.1, F6.2, F5.2, F3.1 | Product detail |
| 5 | Trust info visible (warranty, returns, delivery) | F10.1, F1.1 | Product detail + footer |
| 6 | Accessible structure (alt text, headings, responsive) | A1–A3 | All |

> Checkout is **out of scope** for the UI deliverable. The redesign shows the *Add to cart* entry point, and you can mention checkout as future work.

---

## 7. Limitations (worth stating in your report)

- **Single evaluator.** Nielsen recommends 3–5. You could ask 2 classmates to evaluate independently and merge the findings.
- **Expert review only.** No real users were tested. A short **think-aloud test** with 3–5 users on tasks T1–T5 would confirm the findings.
- **Snapshot in time.** The evidence was gathered on 4 Dec 2026, and the site may change.
- **Language.** The site is in Norwegian. The redesign uses English labels for the course audience. State this as a deliberate choice.

---

## 8. Quick revision questions

1. What is the difference between a heuristic evaluation and a usability test?
2. Why does Nielsen recommend 3–5 evaluators rather than one?
3. Which three factors determine a severity rating?
4. F4.3 (duplicate SKUs) is filed under H4. Which other heuristic does it violate, and why?
5. How do Hick's Law and Jakob's Law justify the new navigation?
6. Give one finding where fixing an aesthetic problem (H8) also fixes an accessibility problem.

## References
- Nielsen, J. (1994). *10 Usability Heuristics for User Interface Design*. Nielsen Norman Group. https://www.nngroup.com/articles/ten-usability-heuristics/
- Nielsen, J. *Severity Ratings for Usability Problems*. https://www.nngroup.com/articles/how-to-rate-the-severity-of-usability-problems/
- Nielsen, J. *How to Conduct a Heuristic Evaluation*. https://www.nngroup.com/articles/how-to-conduct-a-heuristic-evaluation/
- W3C. *Web Content Accessibility Guidelines (WCAG) 2.2*. https://www.w3.org/TR/WCAG22/
- Yablonski, J. *Laws of UX* (Hick's Law, Jakob's Law). https://lawsofux.com/
