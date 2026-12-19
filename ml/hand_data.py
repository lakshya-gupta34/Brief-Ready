"""Hand-written by the author. VAL is used for tuning. TEST was written separately and is scored once, at the end.
Format: text | labels (comma separated) or 'none'."""
VAL_RAW = """
hey so basically my cafe wants an app where people can order ahead | deliverable,features
we can't spend more than 20k on this | budget
need the logo before the shop opens on the 14th | deliverable,deadline
mostly college kids will use it on their phones | audience,platform
no need for hosting, we run our own server | hosting
I'll drop the product pics in a drive folder | content
make the homepage pop and feel high end | vague
use our brand blue (#1A3C6E) everywhere | design
two rounds of edits after the first draft please | revisions
razorpay checkout needs to be wired in | integrations
just a landing page for now, forget the rest | pages,scope_out
it should be ready in 3 weeks | deadline
sasta bana do bhai | vague
we sign off once it works on Android and iOS | done,platform
hello sir | none
we have been selling sarees since 2009 | none
can you also take care of the copywriting | content
the site must let people book a table and cancel it | features
build it in react please | platform
no chatbot in this version | scope_out
looking for a clean, minimal look | vague
let me know your rates | none
the owner has to approve before anything goes live | done
about 500 people will visit daily | audience
5 pages: home, menu, gallery, reservations, contact | pages
we want a webshop for our handmade soaps | deliverable
payment in two parts, half now half at the end | budget
please host it on vercel | hosting
send the updated draft every friday for feedback | revisions
connect it with our whatsapp business account | integrations
we need it yesterday lol | vague
Thanks a lot | none
it needs to be accessible from a mobile browser | platform
use the figma file we shared | design
photos and text will come from our marketing lady | content
members should get a reminder before their class | features
deadline is 3rd of march | deadline
etc etc | vague
"""
TEST_RAW = """
my dentist clinic needs a website to show our services | deliverable
we want patients to be able to book appointments online | features,audience
launch is planned for 1 october | deadline
the budget is around 75000 rupees | budget
I can give you 30k and not a rupee more | budget
mobile app for delivering groceries, android only | deliverable,platform
there will be six pages in total | pages
only home and contact page needed | pages
we don't need a blog right now | scope_out
admin login for staff to update prices | features,audience
will you be hosting it or should we arrange it | hosting
domain is already bought on godaddy | hosting
our designer will send all the icons and images | content
you'll have to write the about us text | content
keep the colour theme orange and white | design
we have a style guide pdf, will mail it | design
needs to look professional | vague
should be super easy for old people | vague,audience
something fast and cheap | vague
it has to be modern but not too flashy | vague
maybe add a chat thingy later | vague,features
and other stuff like that | vague
get it done asap please | vague
stripe for payments please | integrations,features
connect google maps so people can find the shop | integrations,features
send an email through mailchimp when someone signs up | integrations,features
final payment only after our manager tests everything | done,budget
the job is finished when every form sends an email | done
once the client says ok we close the project | done
it should run fine on chrome and safari | platform
use python and django for the backend | platform
nothing fancy, plain html is okay | platform,vague
3 revisions included right | revisions
we will review in a week after each version | revisions
my customers are mostly women between 25 and 40 | audience
built for school teachers who aren't technical | audience
need an online store for my jewellery business | deliverable
looking for a freelancer to build a crm tool | deliverable
poster for the college fest | deliverable
please design a brochure, a4 size | deliverable
dashboard with weekly sales charts | deliverable,features
users should be able to filter products by price | features
add a wishlist and ratings | features
people need to pay with upi | features,integrations
I want order tracking for customers | features,audience
ship it before diwali | deadline
need delivery in 10 days | deadline
the event is on 22 nov so it must be done by 15 nov | deadline
timeline is flexible | vague
we are a small team in nagpur | none
thank you so much for your help | none
please call me after 6 pm | none
my last developer disappeared | none
hope you are having a great week | none
i got your number from rohit | none
hi there | none
bhai ek website banani hai | deliverable
payment upi se hona chahiye | integrations,features
budget 40 hazaar tak hai | budget
kal tak chahiye | deadline
photos main bhej dunga | content
mobile pe achha chalna chahiye | platform
design thoda stylish rakhna | vague,design
sirf ek page chahiye | pages
4 screens in the app, login, home, profile and settings | pages
no payment gateway in phase one | scope_out
skip the admin panel for the first release | scope_out
excluding seo work | scope_out
we will test it ourselves before paying | done,budget
success means 200 signups in a month | done
use the same layout as airbnb | vague,design
like swiggy but for tiffin services | vague,deliverable
the look should match our shop sign, deep green and gold | design
we want it to feel trustworthy | vague
users sign in with google | features,integrations
newsletter signup in the footer | features
multi language, hindi and english | features
needs to work offline too | features,platform
ui in figma is ready | design
two weeks tops | deadline
launch by end of month | deadline
my budget is flexible | vague,budget
i can pay 50 percent advance | budget
we want a quick turnaround | vague
reasonable price please | vague
the portal is for our employees only | audience
visitors will mostly be tourists | audience
who maintains it after launch | hosting
we need 6 months of support after go live | hosting
unlimited changes till we are satisfied | revisions
one person on our side will give all feedback | revisions
we'll provide the product catalogue as an excel sheet | content
I already have professional photos | content
build a chatbot for our faq | deliverable,features
create an explainer video of 60 seconds | deliverable
website for my yoga classes with a booking form | deliverable,features
Please make it responsive | platform
should load fast | vague
write clean code | vague
we want a premium feel | vague
Looking forward to your reply | none
Sorry for the long message | none
we sell organic honey | none
"""
def parse(raw):
    out = []
    for line in raw.strip().splitlines():
        line = line.strip()
        if not line: continue
        text, labs = line.rsplit("|", 1)
        labs = [l.strip() for l in labs.split(",") if l.strip() and l.strip() != "none"]
        out.append((text.strip(), labs))
    return out
VAL = parse(VAL_RAW)
TEST = parse(TEST_RAW)
