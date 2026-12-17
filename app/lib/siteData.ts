export const services = [
  ["bx-layout","Business websites","A clean, modern site with your services, photos, hours, reviews and contact details — easy to read on any phone."],
  ["bx-calendar-check","Booking & quote forms","Let customers request appointments or quotes right from your site, so enquiries land in your inbox ready to answer."],
  ["bx-map","Google-ready setup","Help with your Google Business Profile and the basics that help nearby customers find you in search and maps."],
  ["bx-credit-card","Payments & e-commerce","Take deposits, sell products, or accept card payments online — set up properly and securely."],
  ["bx-refresh","Updates & support","Price changes, new photos, seasonal offers — on a monthly plan we keep your site current for you."],
  ["bx-palette","Logo & content help","No logo or photos yet? We'll help you pull together a clean look and words that sound like you."],
] as const;
export const plans = [
  {name:"Starter",price:49,icon:"bx-rocket",blurb:"For getting found online",features:["5-page website","Mobile-friendly design","Contact form + tap-to-call","Hosting & SSL included","Basic updates"]},
  {name:"Growth",price:99,icon:"bx-trending-up",blurb:"For businesses that book work",popular:true,features:["Everything in Starter","Online booking / quote form","Google Business Profile help","Monthly content updates","Reviews & photo galleries"]},
  {name:"Pro",price:149,icon:"bx-badge-check",blurb:"For selling & scaling",features:["Everything in Growth","E-commerce / online payments","Unlimited small updates","Monthly performance report","Priority support"]},
] as const;
export const work = [
  {cat:"Trades",icon:"bx-home-heart",name:"780 Property Cleaners",sub:"Cleaning Services",photo:"/assets/img/photos/work-780.jpg",alt:"780 Property Cleaners cleaning services website homepage",color:"#0f766e",initials:"780",tagline:"Reliable cleaning for homes, rentals and businesses in your area.",points:["Regular & deep cleaning","Move-in / move-out cleans","Clear quotes before work begins"],url:"https://780propertycleaners.ca",live:true},
  {cat:"Trades",icon:"bx-wrench",name:"Handyman Plus Services",sub:"Handyman Services",photo:"/assets/img/photos/work-handyman.jpg",alt:"Handyman Plus Services handyman website homepage",color:"#b45309",initials:"HP",tagline:"Handyman services for local homes and properties.",points:["Repairs & maintenance","Home improvements","Fast, reliable service"],url:"https://handymanplusservices.com",live:true},
  {cat:"Trades",icon:"bx-wrench",name:"Smith Plumbing",sub:"Plumbing & Heating",photo:"/assets/img/photos/trades.webp",alt:"Plumber repairing pipes — plumbing website concept",color:"#b45309",initials:"SP",tagline:"Fast, honest plumbing repairs — same-week appointments in your area.",points:["Emergency repairs","Drain cleaning","Hot water tanks"]},
  {cat:"Salon",icon:"bx-cut",name:"Glow Studio",sub:"Hair & Beauty",photo:"/assets/img/photos/salon.jpg",alt:"Hair stylist with a client in a salon — salon website concept",color:"#7570f5",initials:"GS",tagline:"Cuts, colour and styling with easy online booking.",points:["Haircuts & styling","Colour & balayage","Online booking"]},
  {cat:"Clinic",icon:"bx-plus-medical",name:"Riverbend Physio",sub:"Physiotherapy Clinic",photo:"/assets/img/photos/clinic.jpg",alt:"Physiotherapist guiding a patient in a clinic — clinic website concept",color:"#4741d6",initials:"RP",tagline:"Book an assessment online and get back to moving comfortably.",points:["Initial assessments","Sports injury rehab","Direct billing help"]},
  {cat:"Café",icon:"bx-coffee",name:"Juniper Café",sub:"Coffee & Bakery",photo:"/assets/img/photos/studio.jpg",alt:"Bright café interior — café website concept",color:"#0f766e",initials:"JC",tagline:"Fresh bakes, great coffee, and a menu that's easy to check on the go.",points:["Daily menu & specials","Order-ahead pickup","Catering enquiries"]},
] as const;
export const faqs = [
  {q:"How much does a website cost?",a:"Monthly plans start at $49/month (Starter), with Growth at $99/month and Pro at $149/month. If you prefer to pay once, a starter website is a $499 flat fee. Your written quote confirms the exact scope and terms before work begins."},
  {q:"I already have Instagram / Facebook. Do I still need a website?",a:"Social pages are great for regulars, but new customers usually search Google first. A website gives you a home base with your services, hours, reviews and tap-to-call buttons that you control."},
  {q:"What do you need from me to start?",a:"Just the basics: your business name, services, contact details, hours, and any logo or photos you have. If you don't have photos yet, we'll help you plan what to use."},
  {q:"Can you update my site after it launches?",a:"Yes. Monthly plans include updates, so price changes, new photos and seasonal offers can be added without you touching any code."},
  {q:"Is there a setup fee?",a:"No setup fee on monthly plans — hosting and SSL are included. You see a free homepage mockup before you commit, and your written quote confirms the exact scope and terms."},
  {q:"How long does it take to build my website?",a:"It depends on the size of the site and how quickly we get your logo, photos and details. Your written quote confirms the timeline before work begins, and you see a homepage mockup first so there are no surprises."},
  {q:"Do I own my website and domain?",a:"Your domain and business content are yours. Ownership, hosting and what happens if you cancel are confirmed in writing in your quote before any work begins — ask us and we'll walk through it plainly."},
  {q:"Do you only work with businesses in Edmonton?",a:"No. We are based in Edmonton and serve local businesses across Canada — trades, salons, clinics, cafés and more. Everything is handled online and by phone, wherever you are."}, {q:"Can I cancel my monthly plan?",a:"Cancellation terms are confirmed in your written quote before you start, so you know exactly where you stand. If your situation changes, talk to us — we'd rather help you adjust than lock you in."},
];
