"""Hindi / Hinglish data for the Round 3 model.
- make_multi(): synthetic training sentences (romanised Hinglish + Devanagari), labels known by construction.
- VAL_HI / TEST_HI: hand-written separately from the templates. TEST_HI is scored once, at the end.
Format of the raw blocks: text | labels (comma separated) or 'none'."""
import random

LABELS = ["deliverable","pages","features","content","deadline","budget","done","platform","design","audience","revisions","hosting","integrations","scope_out","vague"]

def parse(raw):
    out = []
    for line in raw.strip().splitlines():
        t, l = line.rsplit("|", 1)
        l = l.strip()
        out.append((t.strip(), [] if l == "none" else [x.strip() for x in l.split(",")]))
    return out

VAL_HI_RAW = """
mujhe ek app chahiye apne gym ke liye | deliverable
website pe booking ka option hona chahiye | features
paanch pages kaafi hain | pages
20 tareekh tak kaam ho jana chahiye | deadline
budget 35 hazaar rakha hai | budget
photos main whatsapp pe bhej dunga | content
mobile pe sahi dikhna chahiye | platform
logo ke colors neela aur peela hain | design
hamare customers zyadatar gaon ke hain | audience
teen baar changes free rahenge | revisions
hosting aap dekh lena | hosting
upi se payment lena hai | integrations,features
chat abhi nahi chahiye | scope_out
client approve kare tab done | done
kuch mast sa bana do | vague
jaldi chahiye bhai | vague
sasta rakhna | vague
namaste, kaise ho | none
shukriya | none
main jaipur se hoon | none
kitna time lagega | none
blog bhi chahiye aur gallery bhi | features
do hafte mein chahiye | deadline
50 hazaar tak de sakta hoon | budget
apna logo design kar do | deliverable
sirf ek landing page chahiye | pages,deliverable
text hum denge | content
iphone aur android dono pe | platform
domain humare paas hai | hosting
design thoda classy ho | vague
नमस्ते | none
मुझे एक वेबसाइट चाहिए | deliverable
बजट 20 हज़ार है | budget
जनवरी तक चाहिए | deadline
सुंदर डिज़ाइन चाहिए | vague
फोटो हम देंगे | content
"""

TEST_HI_RAW = """
mujhe apni dukaan ke liye ek website banwani hai | deliverable
hume ek mobile app chahiye jisme customers order kar sakein | deliverable,features,audience
15 tareekh tak kaam khatam ho jana chahiye | deadline
budget lagbhag 30 hazaar ka hai | budget
isme login aur payment dono hona chahiye | features
kul 6 pages honge | pages
sirf home aur contact page chahiye | pages
photos aur logo hum bhejenge | content
text aapko hi likhna padega | content
design thoda premium lage | vague
jaldi se jaldi chahiye | vague
sasta rakhna bhai | vague
blog abhi nahi chahiye | scope_out
admin panel pehle version mein nahi chahiye | scope_out
hosting aap sambhal lena | hosting
domain humne pehle se le rakha hai | hosting
humare students isse use karenge | audience
android aur iphone dono pe chalna chahiye | platform
react mein banana please | platform
hamara brand color neela aur safed hai | design
figma ka design ready hai | design
do baar changes free honge na | revisions
har draft ke baad hum feedback denge | revisions
razorpay se payment lena hai | integrations,features
whatsapp pe notification jana chahiye | integrations,features
jab hamare manager approve kar denge tab kaam complete maana jayega | done
testing ke baad hi final payment hoga | done,budget
kuch accha sa bana do | vague
namaste sir, kaise hain aap | none
dhanyavaad | none
main pune se hoon | none
aapka number mujhe rohit ne diya | none
kal call kar sakte hain kya | none
is hafte ke end tak live karna hai | deadline
50 hazaar se zyada nahi de sakta | budget
advance aadha, baaki delivery pe | budget
website mein gallery aur contact form chahiye | features
online store banana hai kapdon ka | deliverable
ek hi page ka landing page chahiye | pages,deliverable
logo bhi design kar dena | deliverable
sab kuch simple rakhna | vague
wordpress use kar sakte ho | platform
mobile pe smooth chalna chahiye | platform
customers apna order track kar sakein | features,audience
invoice download ka option bhi dena | features
launch diwali se pehle karna hai | deadline
do hafte mein chahiye | deadline
website thodi fast bhi honi chahiye | vague
seo ka kaam include nahi hai | scope_out
maintenance ke liye 3 mahine ka support chahiye | hosting
sab kuch mere kehne ke baad hi live hoga | done
unlimited changes chahiye jab tak khush na ho jaye | revisions
google maps lagana hai shop ka | integrations,features
hamare staff ke liye admin login | features,audience
hum apne products ki list excel mein denge | content
jaisa zomato hai waisa hi bana do | vague
ok bhai thik hai | none
kitne din lagenge | none
koi problem nahi, main wait karunga | none
hamare 200 customers rozana aate hain | audience
मुझे अपनी दुकान के लिए एक वेबसाइट चाहिए | deliverable
बजट 40 हज़ार है | budget
20 जनवरी तक चाहिए | deadline
डिज़ाइन आधुनिक और सुंदर होना चाहिए | vague
फोटो और लोगो हम भेजेंगे | content
सिर्फ पाँच पेज चाहिए | pages
ऐप एंड्रॉइड पर चलना चाहिए | platform
ब्लॉग अभी नहीं चाहिए | scope_out
पेमेंट रेज़रपे से होना चाहिए | integrations,features
जल्दी चाहिए | vague
नमस्ते सर | none
धन्यवाद | none
ग्राहक ऑनलाइन ऑर्डर कर सकें | features,audience
होस्टिंग आप देख लेना | hosting
दो बार बदलाव मुफ्त होंगे | revisions
हमारे ब्रांड का रंग नीला है | design
मैनेजर की मंजूरी के बाद ही काम पूरा माना जाएगा | done
वेबसाइट सस्ती और अच्छी चाहिए | vague,deliverable
विद्यार्थी इसे इस्तेमाल करेंगे | audience
लॉगिन और सर्च होना चाहिए | features
"""
VAL_HI = parse(VAL_HI_RAW)
TEST_HI = parse(TEST_HI_RAW)

def pick(x): return random.choice(x)

S = dict(
 D=["website","app","mobile app","landing page","online store","logo","poster","dashboard","portfolio site","booking system","chatbot","blog","web app","e-commerce site"],
 biz=["dukaan","restaurant","gym","clinic","coaching","salon","hotel","school","shop","cafe","NGO","boutique","medical store","travel agency"],
 feat=["login","payment","search","gallery","contact form","notifications","order tracking","reviews","chat","admin panel","wishlist","invoice","booking","blog","newsletter"],
 date=["20 January","5 March","15 tareekh","agle hafte","is mahine ke end","Diwali se pehle","kal","parso","somvar","shaadi se pehle","is Friday","1 April","month end","31 December"],
 dur=["2 hafte","10 din","ek mahine","3 hafte","15 din","48 ghante","do mahine","ek hafte"],
 money=["25 hazaar","40k","₹30,000","50 hazaar","ek lakh","Rs 20000","15k","60 hazaar","₹80,000","2 lakh"],
 tech=["WordPress","React","Flutter","Shopify","Python","Django","PHP","Node","Wix","Laravel"],
 plat=["android","iphone","mobile","desktop","chrome","tablet"],
 aud=["customers","students","members","patients","staff","grahak","log","bachche","teachers","visitors"],
 prov=["Razorpay","UPI","Paytm","WhatsApp","Google Maps","Stripe","PhonePe","Mailchimp"],
 col=["neela","hara","laal","kaala","safed","peela","orange","gulabi"],
 font=["Poppins","Roboto","Inter","Lato"],
 adj=["modern","premium","stylish","sundar","badhiya","mast","simple","professional","zabardast","fancy","classy","attractive"],
 tadj=["jaldi","turant","ASAP","fatafat","jald se jald","abhi ke abhi","urgent"],
 act=["order kar sakein","payment kar sakein","booking kar sakein","apna order track kar sakein","review de sakein","login kar sakein"],
 who=["hamari team","marketing wale","mera bhai","owner sahab","hamare designer"],
 n=["3","4","5","6","7","8","10","teen","paanch","chhe","aath","das"],
)
SH = dict(
 D=["वेबसाइट","ऐप","मोबाइल ऐप","लोगो","ऑनलाइन स्टोर","लैंडिंग पेज","पोस्टर","डैशबोर्ड"],
 n=["दो","तीन","चार","पाँच","छह","दस","5","8"],
 date=["20 जनवरी","5 मार्च","15 तारीख","अगले हफ्ते","महीने के अंत","दिवाली से पहले","कल","परसों","1 अप्रैल"],
 dur=["दो हफ्ते","10 दिन","एक महीने","15 दिन","तीन हफ्ते"],
 money=["25 हज़ार","40 हज़ार","₹30,000","50 हज़ार","एक लाख","60 हज़ार"],
 col=["नीला","हरा","लाल","काला","पीला","सफेद"],
 adj=["आधुनिक","सुंदर","प्रीमियम","शानदार","सरल","अच्छा","स्टाइलिश","आकर्षक"],
 prov=["रेज़रपे","यूपीआई","पेटीएम","व्हाट्सऐप","गूगल मैप्स","स्ट्राइप"],
 feat=["ब्लॉग","लॉगिन","चैट","एडमिन पैनल","गैलरी","सर्च"],
 tech=["वर्डप्रेस","रिएक्ट","फ्लटर","पाइथन"],
)

HIN = {
"deliverable": ["Mujhe ek {D} chahiye.","Hamare {biz} ke liye {D} banana hai.","{D} banwana hai bhai.","Ek {D} design kar do please.","Hum apna {D} launch karna chahte hain.","{biz} ke liye {D} banane wala koi chahiye.","Kya aap {D} bana sakte ho?","Mera {biz} hai, uske liye {D} chahiye.","Hume {D} develop karwana hai.","Ek naya {D} banwana hai apne {biz} ka."],
"pages": ["{n} pages honge.","Kul {n} pages chahiye.","Sirf ek page chahiye.","Home, about aur contact page chahiye.","Sirf landing page chahiye, baaki kuch nahi.","Isme {n} screens honge.","Page ki list: home, services, gallery, contact.","Bas {n} page ka site banana hai.","Total {n} pages rakhna."],
"features": ["Isme {feat} hona chahiye.","{feat} aur {feat} bhi chahiye.","Customers {act}.","Users ko {act} aana chahiye.","Please {feat} add kar dena.","Main features: {feat}, {feat}.","{feat} ka option bhi dena.","Log {act} aisa system chahiye.","{feat} aur {feat} dono chahiye isme."],
"content": ["Photos aur logo hum bhejenge.","Text aapko likhna padega.","Content {who} denge.","Saari images mere paas ready hain.","Product ki details hum excel mein denge.","Copywriting aap dekh lena.","Logo aur photos main share kar dunga.","Stock photos aap hi dhoondh lena.","Saara text {who} likhenge."],
"deadline": ["{date} tak chahiye.","{dur} mein ho jana chahiye.","Deadline {date} hai.","{date} se pehle live karna hai.","Kaam {dur} mein khatam karna hai.","Launch {date} ko hai.","{dur} ka time hai aapke paas.","Final delivery {date} tak.","{date} tak ready ho jaye."],
"budget": ["Budget {money} hai.","{money} tak ka kaam hai.","Hum {money} de sakte hain.","{money} se zyada nahi de sakte.","Advance aadha, baaki delivery pe.","Payment do hisson mein hoga.","Milestone ke hisaab se payment dunga.","Lagbhag {money} ka budget socha hai.","Poore project ke {money} denge."],
"done": ["Manager ke approve karne ke baad hi kaam complete maana jayega.","Testing ke baad hi sign off denge.","Sab pages mobile pe sahi chalein tab done.","Final payment tab hogi jab sab kuch chal jaye.","Humare director final approval denge.","Jab {who} ok bol denge tab project close.","Jab form se email aane lage tab kaam poora."],
"platform": ["{tech} mein banana hai.","{plat} pe achha chalna chahiye.","Mobile pe smooth chalna chahiye.","{tech} use karna please.","{plat} aur {plat} dono pe chale.","Responsive hona chahiye.","Backend {tech} mein ho to better."],
"design": ["Rang {col} aur {col} rakhna.","Hamare brand ka color {col} hai.","Figma ka design ready hai.","Brand guidelines hum bhej denge.","Font {font} use karna.","Logo jaisa hi {col} shade chahiye.","Hamare paas mockups hain.","Theme {col} aur safed rakhna."],
"audience": ["Hamare {aud} isse use karenge.","{aud} ke liye hai ye.","Roz lagbhag {n}0 {aud} aate hain.","Zyadatar {aud} gaon se honge.","Ye {aud} ke liye banana hai.","Isse mostly {aud} use karenge."],
"revisions": ["{n} baar changes free honge.","Har draft ke baad hum feedback denge.","Unlimited changes chahiye jab tak khush na ho jayein.","Launch ke baad ek mahine changes allowed ho.","Ek hi banda feedback dega.","Revision kitne milenge?","Draft dekhkar hum changes batayenge."],
"hosting": ["Hosting aap dekh lena.","Domain pehle se hai, GoDaddy pe.","Launch ke baad maintenance kaun karega?","{n} mahine ka support chahiye go live ke baad.","Domain aur SSL aap set kar dena.","Server hamara apna hai.","Hosting hum kharidenge."],
"integrations": ["{prov} se payment lena hai.","{prov} integrate kar dena.","{prov} pe notification jana chahiye.","Google Analytics laga dena.","Hum {prov} use karte hain, usse connect karna.","Orders CRM mein sync hone chahiye."],
"scope_out": ["{feat} abhi nahi chahiye.","Pehle version mein {feat} nahi chahiye.","{feat} phase 2 mein dekhenge.","SEO ka kaam include nahi hai.","Mobile app abhi scope mein nahi hai.","{feat} mat banana abhi.","{feat} ki zaroorat nahi hai."],
"vague": ["Design {adj} hona chahiye.","Kuch {adj} sa bana do.","{tadj} chahiye.","Sasta aur accha chahiye.","Thoda {adj} dikhna chahiye.","Kaam {tadj} ho jana chahiye.","Zomato jaisa kuch bana do.","Aur bhi kuch features, waise hi.","Sab kuch {adj} rakhna.","Budget kam hai, kuch sasta karo.","Look {adj} ho bas.","Bas {adj} lagna chahiye."],
}
NONE_H = ["Namaste sir, kaise hain aap?","Dhanyavaad.","Aapka number mujhe {who} ne diya.","Main pune se hoon.","Kal call kar sakte hain kya?","Ok bhai theek hai.","Kitne din lagenge?","Aap kab free ho?","Hum 2015 se business kar rahe hain.","Mera pichla developer gayab ho gaya.","Shukriya aapki madad ke liye.","Sir ek baar baat karni hai.","Hamari dukaan kaafi purani hai.","Haan bilkul.","Theek hai, dekhte hain.","Good morning sir.","Aapka portfolio dekha, accha laga.","Hum Lucknow mein hain."]

DEV = {
"deliverable": ["मुझे एक {D} चाहिए।","हमारी दुकान के लिए {D} बनवाना है।","{D} बनाना है।","हमें एक {D} बनवाना है।"],
"pages": ["कुल {n} पेज चाहिए।","सिर्फ एक पेज चाहिए।","होम, अबाउट और कॉन्टैक्ट पेज चाहिए।","{n} पेज की साइट बनानी है।"],
"features": ["{feat} होना चाहिए।","ग्राहक ऑनलाइन ऑर्डर कर सकें।","पेमेंट का ऑप्शन भी चाहिए।","{feat} और {feat} चाहिए।"],
"content": ["फोटो और लोगो हम भेजेंगे।","टेक्स्ट आप लिखना।","सारा कंटेंट हम देंगे।","तस्वीरें मेरे पास तैयार हैं।"],
"deadline": ["{date} तक चाहिए।","{dur} में हो जाना चाहिए।","डेडलाइन {date} है।","{date} से पहले लाइव करना है।"],
"budget": ["बजट {money} है।","{money} तक का काम है।","हम {money} दे सकते हैं।","{money} से ज्यादा नहीं दे सकते।"],
"done": ["मैनेजर की मंजूरी के बाद ही काम पूरा माना जाएगा।","टेस्टिंग के बाद साइन ऑफ देंगे।","सब कुछ चलने पर ही फाइनल पेमेंट होगी।"],
"platform": ["ऐप एंड्रॉइड पर चलना चाहिए।","मोबाइल पर अच्छे से चले।","{tech} में बनाना है।","आईफोन और एंड्रॉइड दोनों पर चले।"],
"design": ["हमारे ब्रांड का रंग {col} है।","रंग {col} और सफेद रखना।","फिगमा डिज़ाइन तैयार है।","लोगो जैसा ही {col} रंग चाहिए।"],
"audience": ["हमारे ग्राहक इसे इस्तेमाल करेंगे।","विद्यार्थियों के लिए है।","ज्यादातर लोग गाँव से होंगे।","इसे हमारे कर्मचारी इस्तेमाल करेंगे।"],
"revisions": ["दो बार बदलाव मुफ्त होंगे।","हर ड्राफ्ट के बाद हम फीडबैक देंगे।","जब तक खुश न हों बदलाव चाहिए।"],
"hosting": ["होस्टिंग आप देख लेना।","डोमेन पहले से है।","लॉन्च के बाद मेंटेनेंस कौन करेगा?","तीन महीने का सपोर्ट चाहिए।"],
"integrations": ["पेमेंट {prov} से होना चाहिए।","{prov} जोड़ देना।","{prov} पर नोटिफिकेशन जाना चाहिए।"],
"scope_out": ["{feat} अभी नहीं चाहिए।","पहले वर्शन में {feat} नहीं चाहिए।","{feat} बाद में देखेंगे।"],
"vague": ["डिज़ाइन {adj} होना चाहिए।","जल्दी चाहिए।","कुछ अच्छा सा बना दो।","सस्ता और अच्छा चाहिए।","लुक {adj} होना चाहिए।","जल्द से जल्द चाहिए।"],
}
NONE_D = ["नमस्ते सर।","धन्यवाद।","मैं पुणे से हूँ।","आपका नंबर रोहित ने दिया।","ठीक है।","आप कब खाली हैं?","शुक्रिया।","हम लखनऊ में हैं।"]

def fill(t, bank):
    for k, v in bank.items():
        t = t.replace("{" + k + "}", pick(v))
    return t

def make_multi(n=4500, seed=19):
    random.seed(seed); out = []
    for _ in range(n):
        dev = random.random() < 0.3
        bank, T, NONE = (SH, DEV, NONE_D) if dev else (S, HIN, NONE_H)
        if random.random() < 0.13:
            out.append((fill(pick(NONE), bank), [])); continue
        k = 2 if random.random() > 0.72 else 1
        labs = list(dict.fromkeys(random.sample(LABELS[:-1] + ["vague"] * 2, k)))
        parts = [fill(pick(T[l]), bank) for l in labs]
        sep = " " if dev else pick([" ", " ", ". ", " aur ", ", "])
        s = sep.join(p.rstrip(".।") if i < len(parts) - 1 else p for i, p in enumerate(parts))
        if not dev:
            r = random.random()
            if r < 0.2: s = s.lower().rstrip(".")
            elif r < 0.27: s = pick(["bhai ", "boss ", "sir ", "arre ", "toh ", "pls "]) + s[0].lower() + s[1:]
            if random.random() < 0.06 and len(s) > 8:
                i = random.randrange(1, len(s) - 2); s = s[:i] + s[i + 1] + s[i] + s[i + 2:]
        out.append((s, labs))
    return out
