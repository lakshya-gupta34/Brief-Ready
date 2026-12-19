"""Extra English phrasings added in Round 3 (more ways to say the same thing), reusing the slot banks of gen_train.py."""
import random
import gen_train as g
from gen_train import LABELS, OTHER, pick, f, noise

X = {
"deliverable": ["We want to get a {D} made for our {biz}.","Looking to build a {D}, who can help?","Our {biz} requires a {D}.","I need someone to develop a {D}.","The project is a {D} for a {biz}.","Could you build us a {D}?","We are looking for a {D} for our {biz} business.","Interested in getting a {D} designed.","My {biz} needs a {D} to show what we do."],
"features": ["People should be able to {act} from the site.","We want customers to {act}.","I would like {feat} on the website.","There has to be {feat}.","Add an option to {act}.","{feat} is a must.","Can it also have {feat}?","The app needs to let users {act} and {act}.","We need a way for patients to {act}.","Visitors must be able to {act}."],
"budget": ["I can give you {money} and not more.","Our limit is {money}.","We are ready to pay {money}.","The amount we can afford is {money}.","Payment will be half now and half later.","Please quote under {money}.","Roughly {money} is what we have.","{money} is the maximum."],
"platform": ["It must work well on {plat}.","{plat} only is fine.","We want it built using {tech}.","Please make sure it opens properly on phones.","Compatible with {plat} and {plat}."],
"deadline": ["The launch is planned for {date}.","We want to go live on {date}.","Needs to be finished within {dur}.","Can you deliver by {date}?","It has to be ready before {date}.","Time limit is {dur}."],
"pages": ["The website needs {n} pages in all.","Just {n} pages are enough.","We want a one pager.","The app will have {n} different screens."],
"hosting": ["Will you host it or should we arrange hosting?","Who will look after it once it is live?","We want a year of support after launch.","We already pay for hosting somewhere."],
"content": ["We will provide the descriptions ourselves.","Please write the about us section.","All the logos and icons will come from us.","Someone from our side will deliver the pictures."],
"audience": ["Our {aud} will be the main users.","It is meant for {aud}.","About {n}00 {aud} visit every day.","Mostly {aud} will open it on their phones."],
"design": ["Keep the colour theme {col} and white.","We have a style guide we will email.","The brand uses {col} and {col}.","Please follow the Figma file.","Use our logo colours throughout."],
"done": ["The owner has to sign off before launch.","It is complete when every form sends an email.","We close the project after final testing by our team.","Acceptance will be by our manager."],
"vague": ["Should feel trustworthy.","Make it user friendly.","We want something eye catching.","It has to be impressive."],
"scope_out": ["We do not need {feat} right now.","Leave {feat} for later.","{feat} is not part of this phase."],
"revisions": ["Changes after the first draft are fine.","We will send feedback after every version."],
"integrations": ["Please wire in {prov}.","Payments should go through {prov}."],
}

def make_extra(n=3000, seed=23):
    random.seed(seed); out = []
    for _ in range(n):
        if random.random() < 0.1:
            out.append((noise(f(pick(OTHER))), [])); continue
        k = 2 if random.random() > 0.75 else 1
        labs = list(dict.fromkeys(random.sample(LABELS[:-1] + ["vague"] * 2, k)))
        parts = [f(pick(X.get(l) or g.T[l])) for l in labs]
        s = pick([" ", ". ", " and ", ", "]).join(p.rstrip(".") if i < len(parts) - 1 else p for i, p in enumerate(parts))
        out.append((noise(s), labs))
    return out
