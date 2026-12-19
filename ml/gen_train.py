"""Synthetic training data: templates x slot banks x noise. Labels are known by construction."""
import random
LABELS = ["deliverable","pages","features","content","deadline","budget","done","platform","design","audience","revisions","hosting","integrations","scope_out","vague"]

D = ["website","web app","mobile app","landing page","online store","dashboard","portfolio site","booking system","chatbot","logo","poster","brochure","explainer video","newsletter template","REST API","browser extension","e-commerce site","blog","admin portal","android app","CRM tool","presentation deck","ordering app","school website","restaurant menu site"]
BIZ = ["bakery","gym","clinic","coaching institute","startup","salon","law firm","NGO","hotel","travel agency","boutique","college","farm","print shop","yoga studio","cafe","pet shop","NGO","real estate firm","photography studio"]
FEAT = ["login","online payments","a blog","search","an admin panel","class booking","notifications","a photo gallery","a contact form","customer reviews","live chat","order tracking","a newsletter signup","multi-language support","dark mode","user profiles","invoice download","email alerts","a discount code system","a wishlist","file upload","a dashboard with reports","appointment reminders"]
ACT = ["book classes","pay online","track their orders","upload documents","search products","leave reviews","download invoices","chat with support","log in with email","reset their password","save favourites","share the page on WhatsApp","see their schedule","compare prices","cancel a booking"]
DATE = ["20 January","5th March","15 February 2027","1 April","30 June","12/03/2027","end of next month","next Friday","tomorrow","31st December","10 May","the 3rd of August","Diwali","the end of this week","Q2","2 Feb","the board meeting on 8 July","our product launch","the wedding season"]
DUR = ["2 weeks","10 days","3 weeks","one month","6 weeks","15 days","two months","48 hours","a week","30 days"]
MONEY = ["₹25,000","Rs 40k","$500","15k rupees","INR 1.5 lakh","₹80,000","$1,200","Rs. 60000","₹12k","about 30 thousand rupees","50k","€800","£300","₹2 lakh","10,000 rupees"]
TECH = ["WordPress","React","Flutter","Shopify","Python","Figma","Node.js","Laravel","Wix","Webflow","Django","Firebase","Next.js","PHP","Kotlin","MongoDB","Vue"]
PLAT = ["Android","iOS","mobile","desktop","Chrome","tablets","old phones","Safari","Windows","all browsers"]
AUD = ["customers","students","gym members","patients","staff","parents","shoppers","teachers","farmers","visitors","job seekers","small shop owners","readers","drivers","members"]
PROV = ["Razorpay","Stripe","PayPal","UPI","Google Maps","Mailchimp","WhatsApp","Zapier","Google Analytics","Twilio","PhonePe","Paytm","HubSpot","Zoho","Firebase"]
COL = ["blue","green","black and gold","orange","teal","maroon","navy","white and red","pastel pink","grey"]
FONT = ["Poppins","Inter","Roboto","Montserrat","a serif font","Lato"]
SITE = ["Airbnb","Zomato","Amazon","Notion","Swiggy","Apple's website","Canva","Uber","Netflix","Etsy"]
ADJ = ["modern","sleek","clean","professional","attractive","premium","user friendly","easy to use","powerful","fast","beautiful","trendy","stylish","awesome","minimal","eye-catching","simple","high quality","robust","scalable","cool","fancy"]
TADJ = ["ASAP","quickly","soon","urgently","as soon as possible","in no time","fast","immediately","shortly","right away"]
WHO = ["our team","the marketing team","my brother","the owner","our designer","the client","my assistant","the HR team"]
N = ["3","4","5","6","7","8","10","12","15","20","five","six","eight","ten"]

def pick(x): return random.choice(x)
def f(t):
    return (t.replace("{D}",pick(D)).replace("{biz}",pick(BIZ)).replace("{feat}",pick(FEAT)).replace("{act}",pick(ACT))
        .replace("{date}",pick(DATE)).replace("{dur}",pick(DUR)).replace("{money}",pick(MONEY)).replace("{tech}",pick(TECH))
        .replace("{plat}",pick(PLAT)).replace("{aud}",pick(AUD)).replace("{prov}",pick(PROV)).replace("{col}",pick(COL))
        .replace("{font}",pick(FONT)).replace("{site}",pick(SITE)).replace("{adj}",pick(ADJ)).replace("{tadj}",pick(TADJ))
        .replace("{who}",pick(WHO)).replace("{n}",pick(N)))

T = {
"deliverable": ["We need a {D}.","Looking for someone to build a {D} for our {biz}.","Can you make a {D}?","I want a {D} for my {biz}.","Project: {D} for a {biz}.","We would like a new {D} designed.","Please create a {D}.","Need a {D} developed.","Hiring a developer for a {D}.","Our {biz} needs a {D}.","I am looking to get a {D} made.","Want to launch a {D} for the {biz}.","Can someone design a {D} for us?","We are planning a {D}.","Revamp our old {D}.",
  "Mujhe ek {D} chahiye.","Hamare {biz} ke liye {D} banana hai.","{D} banwana hai bhai."],
"pages": ["It should have {n} pages.","Pages: home, about, services and contact.","Around {n} pages in total.","Just a single page.","Home page, about page and a contact page.","{n} screens including login and dashboard.","One page site with sections for services and pricing.","We need {n} pages for now.","The site will have home, products, gallery and contact pages.","Roughly {n} screens in the app.","A simple 5 page layout.","Only a landing page, nothing else.","{n} pages chahiye.","Pages ki list: home, about, contact."],
"features": ["Users should be able to {act}.","It must include {feat}.","Needs {feat} and {feat}.","With {feat}, {feat} and {feat}.","Customers can {act}.","Please add {feat}.","Key features: {feat}, {feat}.","I want people to {act}.","The system has to support {feat}.","Include {feat} too.","It should let members {act}.","Main functions are {feat} and {feat}.","Ek {feat} bhi chahiye.","Customers ko {act} karna aana chahiye."],
"content": ["We will send the photos and logo.","I'll write all the text myself.","You will need to write the content.","Content will be provided by {who}.","We already have the logo and brand colours.","Product images will be shared by {who}.","Copywriting is on you.","Can you also write the copy?","I have all the images ready.","{who} will supply the text and pictures.","We will give you the product descriptions.","Please source stock photos yourself.","Photos main bhej dunga.","Content hum denge.","Text aap likh dena."],
"deadline": ["Need it by {date}.","Deadline is {date}.","Should be ready by {date}.","Launch on {date}.","It must be live before {date}.","Delivery within {dur}.","Looking at {dur} turnaround.","We need this done in {dur}.","Final delivery by {date}, no later.","Please finish before {date}.","Timeline: {dur} from the start.","{date} tak chahiye.","{dur} mein ho jana chahiye.","Due date is {date}."],
"budget": ["Budget is {money}.","We can pay {money}.","Around {money} for the whole project.","Our budget is {money} max.","Payment: 50% advance, rest on delivery.","Can pay {money} in two instalments.","Please quote within a budget of {money}.","We have set aside {money} for this.","Price should not go above {money}.","I can spend up to {money}.","Pay milestone wise after each phase.","Budget {money} hai.","{money} tak ka kaam hai.","Advance {money}, baaki baad mein."],
"done": ["Final approval will be given by our director.","It is done when all pages load without errors on mobile.","We will sign off after testing.","Success means {n} signups in the first month.","Acceptance criteria: forms must send emails.","Go live only after our manager approves.","The project is complete once {who} accepts it.","We will test it ourselves before the final payment.","It should pass our checklist before launch.","Definition of done: works on all listed devices.","Approval from {who} is needed to close the project."],
"platform": ["Please use {tech}.","It should work on {plat}.","Built with {tech} preferably.","Needs to run on {plat} and {plat}.","Must be mobile friendly.","Should open fast on {plat}.","Tech stack: {tech} and {tech}.","We prefer {tech} for the backend.","Has to be responsive.","No {tech}, we do not use it.","{tech} mein banana hai.","Mobile pe chalna chahiye."],
"design": ["Colours should be {col} and {col}.","We have brand guidelines, will share.","The look should be like {site} but with our colours.","Use the Figma designs we already have.","Fonts: {font}.","Logo is blue and we want the same shade.","Follow our existing style guide.","The layout should copy {site}.","Use {col} as the main colour.","We have mockups ready.","Rang {col} rakhna."],
"audience": ["It is for our {aud}.","Target audience is {aud} aged 18 to 30.","Mostly used by {aud}.","About {n} {aud} will use it daily.","Our users are {aud} in small towns.","Built for {aud} who are not tech savvy.","The main visitors will be {aud}.","This is aimed at {aud}.","Hamare {aud} ke liye hai."],
"revisions": ["Two rounds of revisions are fine.","We will give feedback within {n} days of each draft.","How many revisions are included?","Changes after launch should be allowed for a month.","Feedback will come from one person only.","I expect up to {n} rounds of changes.","Unlimited edits until we are happy.","Send drafts weekly for review.","Revision {n} baar tak free."],
"hosting": ["We already have a domain and hosting.","Please host it for us.","Deploy on {tech} hosting.","Who will handle maintenance after launch?","Need support for 3 months after going live.","The domain is on GoDaddy.","Hosting is on AWS already.","We need ongoing maintenance.","Please set up the domain and SSL.","Hosting aap dekh lena."],
"integrations": ["Connect payments through {prov}.","Integrate with {prov}.","Should send messages using {prov}.","Google Analytics must be added.","Use {prov} for emails.","Sync orders with our CRM.","Payment {prov} se hona chahiye.","It has to talk to {prov} and {prov}.","We use {prov} already, hook into it.","Add {prov} tracking."],
"scope_out": ["No need for a blog in this phase.","Mobile app is out of scope for now.","We do not want user accounts.","Excluding hosting and domain.","Payment gateway will come in phase 2.","Not including SEO.","Skip the admin panel for now.","Do not build {feat} yet.","Leave out {feat} in version one.","Is not required: {feat}."],
"vague": ["Make it look {adj}.","It should be {adj} and {adj}.","We want something {adj}.","Needs to be done {tadj}.","Cheap but good quality.","Something like {site}.","And so on.","etc.","Maybe some extra features.","Just keep it simple.","Make it pop.","Give it a wow factor.","Should feel {adj}.","Looks {adj} is important to us.","Want a {adj} design.","Need it {tadj}.","Something {adj}, you know what I mean.","Affordable and {adj}.","Jaldi chahiye.","Sasta aur accha chahiye.","Kuch {adj} sa banao.","Thoda modern sa dikhna chahiye."],
}
VAGUE_COMBO = {"Needs to be done {tadj}.","Need it {tadj}.","Jaldi chahiye."}
OTHER = ["Hi, hope you're doing well.","We run a small {biz} in Pune.","Thanks in advance!","Let me know if you have any questions.","I saw your portfolio and liked it.","Our company started in 2015.","We sell handmade candles.","Please reply when you can.","Regards, Rahul","Good morning!","I found you on Instagram.","We had a bad experience with our last developer.","Hello sir,","Can we talk on a call?","This is for my cousin's {biz}.","We have been in business for ten years.","Hope to hear from you soon.","Dear freelancer,","I am the owner of a {biz}.","My friend recommended you.","Are you available this month?","Sorry for the late reply.","We are a family run {biz}.","Namaste, kaise ho?","Thank you for your time.","We are based in Jaipur.","Looking forward to working with you.","Sent from my iPhone","Please see below.","Business is growing and we want to go online."]

def noise(s):
    r = random.random()
    if r < 0.18: s = s.lower().rstrip(".")
    elif r < 0.26: s = s.upper() if random.random() < .2 else s.lower()
    if random.random() < 0.12: s = pick(["pls ","bro ","btw ","also ","so ","hey, ","ok so ","and "]) + s[0].lower() + s[1:]
    if random.random() < 0.08 and len(s) > 8:
        i = random.randrange(1, len(s) - 2); s = s[:i] + s[i + 1] + s[i] + s[i + 2:]
    if random.random() < 0.05: s += pick([" 🙂"," 🙏"," !!"," ok?"])
    return s

def make(n=9000, seed=7):
    random.seed(seed); out = []
    for _ in range(n):
        r = random.random()
        if r < 0.14:
            out.append((noise(f(pick(OTHER))), [])); continue
        k = 2 if r > 0.72 else 1
        labs = random.sample(LABELS[:-1] + ["vague"] * 2, k)
        labs = list(dict.fromkeys(labs))
        parts = []
        for l in labs:
            t = pick(T[l])
            parts.append(f(t))
            if l == "vague" and t in VAGUE_COMBO: pass
        s = pick([" ", " ", ". ", " and ", ", "]).join(p.rstrip(".") if i < len(parts) - 1 else p for i, p in enumerate(parts))
        out.append((noise(s), labs))
    return out
