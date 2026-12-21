
/* =========================================================
   GURUKRUPA XEROX & SOHAM MULTISERVICES
   Complete Multilingual Website Script
   English | Marathi | Hindi
   ========================================================= */

document.addEventListener("DOMContentLoaded", () => {

  const homeTranslations = {
    en: {
      nav: ["Home", "Services", "About", "Gallery", "Contact"],
      heroEyebrow: "YOUR TRUSTED MULTISERVICE CENTRE",
      heroTitle: 'Every service.<br><span>One place.</span>',
      heroDescription: "From everyday Xerox and printing to online applications, government services and business support — everything you need, made simpler.",
      explore: "Explore Services ↗",
      contact: "Contact Us",
      trust: ["✓ Reliable service", "✓ Convenient solutions", "✓ Local support"],
      documentServices: "DOCUMENT SERVICES",
      onePlace: "ONE PLACE",
      simple: "SIMPLE. TRUSTED. CONVENIENT.",
      quick: ["Xerox & Printing", "Online Services", "Government Work", "Business Support"],
      printLabel: "PRINT WITHOUT THE WAIT",
      printTitle: 'Your documents.<br><span>Ready when you are.</span>',
      printDescription: "Upload your documents online, check your print settings and collect your prints conveniently from our shop.",
      printSteps: ["Upload your documents", "Review and confirm", "Pay securely and collect"],
      printButton: "Explore Print Online ↗",
      printNote: "Upload PDF, JPG or PNG files and track your order online.",
      whyLabel: "WHY GURUKRUPA",
      whyTitle: "One destination.<br>Many solutions.",
      whyDescription: "We bring essential services together to make your everyday work easier.",
      whyCards: [
        ["Convenience", "Multiple essential services in one place."],
        ["Accessibility", "Local assistance for everyday digital needs."],
        ["Versatility", "Solutions for students, individuals and businesses."],
        ["Support", "Personal assistance when you need it."]
      ],
      enquiryLabel: "SERVICE REQUEST",
      enquiryTitle: 'How can we <span>help you?</span>',
      enquiryDescription: "Tell us what you need. We'll help you with the next step.",
      name: "Your name *",
      mobile: "Mobile number *",
      selectService: "Select service *",
      chooseService: "Choose a service",
      services: ["Xerox & Printing", "Online Form Filling", "Income Tax Work", "Government Services", "Data Entry Services", "Business Support", "Other Enquiry"],
      visitDate: "Preferred visit date",
      requirements: "Your requirements *",
      messagePlaceholder: "Tell us what service you need...",
      submit: "Send Enquiry on WhatsApp ↗",
      disclaimer: "Your enquiry will open in WhatsApp for you to send. Do not include passwords, OTPs or sensitive financial information.",
      findUs: "FIND US",
      mapTitle: 'Visit our <span>centre.</span>',
      mapDescription: "Plot No. 48, Balaji Nagar, New Bhokardan, Maharashtra – 431114.",
      directions: "Open Directions in Google Maps ↗",
      quickLinks: "QUICK LINKS",
      ourServices: "OUR SERVICES",
      getInTouch: "GET IN TOUCH",
      footerDescription: "Every Service. One Place. Your trusted local multiservice centre.",
      footerAddress: "Plot No. 48, Balaji Nagar, New Bhokardan, Maharashtra – 431114",
      footerCopyright: "All rights reserved.",
      footerTagline: "Designed with care. Built for convenience.",
      chat: "Chat with us",
      document: "Document.pdf",
      ready: "Ready for printing",
      preview: "✓ Document preview concept",
      mobileMenu: "Open navigation menu",
      closeMenu: "Close navigation menu"
    },

    mr: {
      nav: ["मुख्यपृष्ठ", "सेवा", "आमच्याबद्दल", "गॅलरी", "संपर्क"],
      heroEyebrow: "तुमचे विश्वासार्ह मल्टीसर्व्हिस केंद्र",
      heroTitle: 'प्रत्येक सेवा.<br><span>एकाच ठिकाणी.</span>',
      heroDescription: "झेरॉक्स आणि प्रिंटिंगपासून ऑनलाइन अर्ज, सरकारी सेवा आणि व्यवसाय सहाय्यापर्यंत — तुमच्या सर्व गरजांसाठी सोयीस्कर सेवा.",
      explore: "सेवा पहा ↗",
      contact: "संपर्क साधा",
      trust: ["✓ विश्वासार्ह सेवा", "✓ सोयीस्कर सुविधा", "✓ स्थानिक सहाय्य"],
      documentServices: "कागदपत्र सेवा",
      onePlace: "एकाच ठिकाणी",
      simple: "सोपी. विश्वासार्ह. सोयीस्कर.",
      quick: ["झेरॉक्स आणि प्रिंटिंग", "ऑनलाइन सेवा", "सरकारी कामे", "व्यवसाय सहाय्य"],
      printLabel: "वाट न पाहता प्रिंटिंग",
      printTitle: 'तुमची कागदपत्रे.<br><span>तुमच्या सोयीच्या वेळी.</span>',
      printDescription: "तुमची कागदपत्रे ऑनलाइन अपलोड करा, प्रिंटिंगचे पर्याय तपासा आणि दुकानातून प्रिंट सहज घेऊन जा.",
      printSteps: ["कागदपत्रे अपलोड करा", "तपासून निश्चित करा", "सुरक्षित पेमेंट करून प्रिंट घ्या"],
      printButton: "ऑनलाइन प्रिंटिंग पहा ↗",
      printNote: "PDF, JPG किंवा PNG फाइल्स अपलोड करा आणि ऑनलाइन ऑर्डर ट्रॅक करा.",
      whyLabel: "गुरुकृपा का निवडावे?",
      whyTitle: "एक ठिकाण.<br>अनेक उपाय.",
      whyDescription: "तुमची दैनंदिन कामे सोपी करण्यासाठी आवश्यक सेवा एकाच ठिकाणी.",
      whyCards: [
        ["सोय", "अनेक आवश्यक सेवा एकाच ठिकाणी."],
        ["उपलब्धता", "दैनंदिन डिजिटल कामांसाठी स्थानिक सहाय्य."],
        ["विविधता", "विद्यार्थी, नागरिक आणि व्यवसायांसाठी उपाय."],
        ["सहाय्य", "गरजेनुसार वैयक्तिक मदत."]
      ],
      enquiryLabel: "सेवा विनंती",
      enquiryTitle: '<span>आम्ही कशी मदत करू?</span>',
      enquiryDescription: "तुमची गरज सांगा. पुढील प्रक्रियेत आम्ही मदत करू.",
      name: "तुमचे नाव *",
      mobile: "मोबाईल क्रमांक *",
      selectService: "सेवा निवडा *",
      chooseService: "सेवा निवडा",
      services: ["झेरॉक्स आणि प्रिंटिंग", "ऑनलाइन फॉर्म भरणे", "आयकर काम", "सरकारी सेवा", "डेटा एन्ट्री सेवा", "व्यवसाय सहाय्य", "इतर चौकशी"],
      visitDate: "भेट देण्याची पसंतीची तारीख",
      requirements: "तुमची आवश्यकता *",
      messagePlaceholder: "तुम्हाला कोणती सेवा हवी आहे ते सांगा...",
      submit: "WhatsApp वर चौकशी पाठवा ↗",
      disclaimer: "तुमची चौकशी WhatsApp मध्ये उघडेल. पासवर्ड, OTP किंवा संवेदनशील आर्थिक माहिती पाठवू नका.",
      findUs: "आम्हाला भेट द्या",
      mapTitle: '<span>आमच्या केंद्राला</span> भेट द्या.',
      mapDescription: "प्लॉट नं. ४८, बालाजी नगर, न्यू भोकरदन, महाराष्ट्र – ४३१११४.",
      directions: "Google Maps वर मार्ग पहा ↗",
      quickLinks: "महत्त्वाचे दुवे",
      ourServices: "आमच्या सेवा",
      getInTouch: "संपर्क माहिती",
      footerDescription: "प्रत्येक सेवा. एकाच ठिकाणी. तुमचे विश्वासार्ह स्थानिक सेवा केंद्र.",
      footerAddress: "प्लॉट नं. ४८, बालाजी नगर, न्यू भोकरदन, महाराष्ट्र – ४३१११४",
      footerCopyright: "सर्व हक्क राखीव.",
      footerTagline: "काळजीपूर्वक डिझाइन. सोयीसाठी निर्मित.",
      chat: "आमच्याशी बोला",
      document: "कागदपत्र.pdf",
      ready: "प्रिंटिंगसाठी तयार",
      preview: "✓ कागदपत्र पूर्वदृश्य संकल्पना",
      mobileMenu: "मेनू उघडा",
      closeMenu: "मेनू बंद करा"
    },

    hi: {
      nav: ["होम", "सेवाएँ", "हमारे बारे में", "गैलरी", "संपर्क"],
      heroEyebrow: "आपका विश्वसनीय मल्टीसर्विस सेंटर",
      heroTitle: 'हर सेवा।<br><span>एक ही जगह।</span>',
      heroDescription: "रोज़मर्रा की ज़ेरॉक्स और प्रिंटिंग से लेकर ऑनलाइन आवेदन, सरकारी सेवाओं और व्यावसायिक सहायता तक — आपकी सभी ज़रूरतों के लिए आसान समाधान।",
      explore: "सेवाएँ देखें ↗",
      contact: "संपर्क करें",
      trust: ["✓ विश्वसनीय सेवा", "✓ सुविधाजनक समाधान", "✓ स्थानीय सहायता"],
      documentServices: "दस्तावेज़ सेवाएँ",
      onePlace: "एक ही जगह",
      simple: "आसान। विश्वसनीय। सुविधाजनक।",
      quick: ["ज़ेरॉक्स और प्रिंटिंग", "ऑनलाइन सेवाएँ", "सरकारी कार्य", "व्यावसायिक सहायता"],
      printLabel: "बिना इंतज़ार प्रिंटिंग",
      printTitle: 'आपके दस्तावेज़।<br><span>आपकी सुविधा के अनुसार।</span>',
      printDescription: "अपने दस्तावेज़ ऑनलाइन अपलोड करें, प्रिंट सेटिंग्स जाँचें और दुकान से आसानी से प्रिंट प्राप्त करें।",
      printSteps: ["दस्तावेज़ अपलोड करें", "जाँचें और पुष्टि करें", "सुरक्षित भुगतान करके प्रिंट लें"],
      printButton: "ऑनलाइन प्रिंटिंग देखें ↗",
      printNote: "PDF, JPG या PNG फाइलें अपलोड करें और अपना ऑर्डर ऑनलाइन ट्रैक करें।",
      whyLabel: "गुरुकृपा क्यों चुनें?",
      whyTitle: "एक जगह।<br>अनेक समाधान।",
      whyDescription: "आपके रोज़मर्रा के काम आसान बनाने के लिए आवश्यक सेवाएँ एक ही जगह।",
      whyCards: [
        ["सुविधा", "कई आवश्यक सेवाएँ एक ही जगह।"],
        ["उपलब्धता", "रोज़मर्रा के डिजिटल कार्यों के लिए स्थानीय सहायता।"],
        ["विविधता", "विद्यार्थियों, व्यक्तियों और व्यवसायों के लिए समाधान।"],
        ["सहायता", "ज़रूरत पड़ने पर व्यक्तिगत मदद।"]
      ],
      enquiryLabel: "सेवा अनुरोध",
      enquiryTitle: 'हम आपकी <span>कैसे मदद करें?</span>',
      enquiryDescription: "अपनी ज़रूरत बताएँ। आगे की प्रक्रिया में हम आपकी मदद करेंगे।",
      name: "आपका नाम *",
      mobile: "मोबाइल नंबर *",
      selectService: "सेवा चुनें *",
      chooseService: "सेवा चुनें",
      services: ["ज़ेरॉक्स और प्रिंटिंग", "ऑनलाइन फॉर्म भरना", "आयकर कार्य", "सरकारी सेवाएँ", "डेटा एंट्री सेवाएँ", "व्यावसायिक सहायता", "अन्य पूछताछ"],
      visitDate: "आने की पसंदीदा तारीख",
      requirements: "आपकी आवश्यकता *",
      messagePlaceholder: "बताएँ कि आपको कौन सी सेवा चाहिए...",
      submit: "WhatsApp पर पूछताछ भेजें ↗",
      disclaimer: "आपकी पूछताछ WhatsApp में खुलेगी। पासवर्ड, OTP या संवेदनशील वित्तीय जानकारी न भेजें।",
      findUs: "हमसे मिलें",
      mapTitle: '<span>हमारे केंद्र पर</span> आएँ।',
      mapDescription: "प्लॉट नं. 48, बालाजी नगर, न्यू भोकरदन, महाराष्ट्र – 431114.",
      directions: "Google Maps पर रास्ता देखें ↗",
      quickLinks: "त्वरित लिंक",
      ourServices: "हमारी सेवाएँ",
      getInTouch: "संपर्क करें",
      footerDescription: "हर सेवा। एक ही जगह। आपका विश्वसनीय स्थानीय सेवा केंद्र।",
      footerAddress: "प्लॉट नं. 48, बालाजी नगर, न्यू भोकरदन, महाराष्ट्र – 431114",
      footerCopyright: "सर्वाधिकार सुरक्षित।",
      footerTagline: "ध्यान से डिज़ाइन किया गया। सुविधा के लिए बनाया गया।",
      chat: "हमसे चैट करें",
      document: "दस्तावेज़.pdf",
      ready: "प्रिंटिंग के लिए तैयार",
      preview: "✓ दस्तावेज़ पूर्वावलोकन अवधारणा",
      mobileMenu: "नेविगेशन मेनू खोलें",
      closeMenu: "नेविगेशन मेनू बंद करें"
    }
  };

  /* =====================================================
     INNER PAGE TRANSLATIONS
     ===================================================== */

  const inner = {
    en: {
      nav: ["Home", "Services", "About", "Gallery", "Contact"],
      navPrint: "Print Online",
      footerHead: ["QUICK LINKS", "OUR SERVICES", "GET IN TOUCH"],
      footerQuick: ["Home", "Services", "About Us", "Gallery", "Contact", "Print Online"],
      footerServices: ["Xerox & Printing", "Online Form Filling", "Income Tax Work", "Government Services", "Data Entry"],
      footerDesc: "Every Service. One Place. Your trusted local multiservice centre.",
      footerTag: "Every Service. One Place.",
      about: {
        label: "ABOUT OUR BUSINESS",
        title: "Making everyday services simpler.",
        p: [
          "Gurukrupa Xerox And Soham Multiservices is a local service centre based in New Bhokardan, Maharashtra. We bring together everyday printing, documentation, digital assistance and business support services in one convenient destination.",
          "Our aim is to make essential services easier to access for students, individuals, families, farmers and local businesses."
        ],
        points: ["Multiple services under one roof", "Support for individuals and businesses", "Convenient local service in Bhokardan", "Digital and documentation assistance"],
        link: "Explore our services ↗",
        approach: "OUR APPROACH",
        why: "Built around your everyday needs.",
        whyP: "We believe essential services should be convenient, accessible and easy to understand.",
        cards: [
          ["Convenience", "Many useful services in one destination."],
          ["Accessibility", "Local assistance for everyday requirements."],
          ["Versatility", "Support for different customers and needs."],
          ["Commitment", "A focus on helpful and practical service."]
        ]
      },
      gallery: {
        label: "OUR GALLERY",
        title: "A closer look at Gurukrupa.",
        desc: "A glimpse of our services, workspace and the solutions we offer.",
        cards: [
          ["Xerox & Printing", "Everyday document services"],
          ["Digital Services", "Online applications and assistance"],
          ["Documentation", "Document preparation and support"],
          ["Business Support", "Services for local businesses"],
          ["Customer Services", "Convenient local assistance"],
          ["Print Online", "Our upcoming online printing concept"]
        ],
        note: "These are illustrative gallery panels. Actual shop and service photographs can be added later."
      },
      services: {
        label: "OUR SERVICES",
        title: "Everything you need. All in one place.",
        desc: "Explore our range of documentation, digital, printing and business support services.",
        cards: [
          ["Xerox & Printing", "Photocopying, document printing and everyday printing requirements for students, individuals and businesses."],
          ["Online Form Filling", "Assistance with online applications, registrations, digital forms and document submission."],
          ["Income Tax Work", "Assistance with income-tax related work, information entry and required documentation."],
          ["Government Services", "Support with various government-related applications, online processes and digital services."],
          ["Data Entry Services", "Data entry, document preparation and digital information management support."],
          ["Business Support", "Practical digital, typing and documentation assistance for local businesses."]
        ],
        enquire: "Enquire now ↗",
        coming: "PRINT ONLINE",
        printTitle: "Printing made more convenient.",
        printDesc: "Upload your documents online, review your print settings and pricing, and collect the finished order from our shop.",
        discover: "Explore Print Online ↗",
        note: "Online printing and order tracking are now live."
      },
      contact: {
        label: "GET IN TOUCH",
        title: "We're here to help.",
        desc: "Have a question or need assistance? Reach out to us through any of the options below.",
        cards: [
          ["VISIT OUR CENTRE", "Our Address", "Plot No. 48, Balaji Nagar, New Bhokardan, Bhokardan, Jalna, Maharashtra – 431114.", "Get Directions ↗"],
          ["CALL OR WHATSAPP", "Phone", "Speak with us about Xerox, printing, online applications and other services.", "Call Now ↗", "WhatsApp ↗"],
          ["WRITE TO US", "Email", "Send your questions and service enquiries to our email address.", "Send Email ↗"]
        ],
        bottom: "Need a service?",
        bottomDesc: "Explore our services or contact us directly on WhatsApp.",
        whatsapp: "Chat on WhatsApp ↗"
      },
      print: {
        label: "A MORE CONVENIENT WAY TO PRINT",
        title: "Print smarter. Collect locally.",
        desc: "Upload your documents online, configure print preferences, check instant pricing, pay via UPI/PhonePe, and collect from our shop.",
        steps: ["Multiple files supported", "Instant price estimate", "Track & collect locally"],
        button: "Choose documents ↓",
        note: "Preview your files and estimated total before submitting.",
        file: "Local preview",
        ready: "✓ Ready",
        how: "HOW IT WORKS",
        howTitle: "Three simple steps.",
        howDesc: "Upload PDFs or images remotely, verify your estimate, and collect from Gurukrupa Xerox.",
        cards: [
          ["Upload", "Submit a PDF, JPG or PNG file (up to 15 MB each)."],
          ["Review", "Check the page preview, print options and server-verified pricing."],
          ["Pay & Confirm", "Pay via PhonePe / UPI and submit your UTR reference securely."],
          ["Track & Collect", "Track approval and printing status, then collect from our shop."]
        ]
      }
    },

    mr: {
      nav: ["मुख्यपृष्ठ", "सेवा", "आमच्याबद्दल", "गॅलरी", "संपर्क"],
      navPrint: "ऑनलाइन प्रिंटिंग",
      footerHead: ["महत्त्वाचे दुवे", "आमच्या सेवा", "संपर्क साधा"],
      footerQuick: ["मुख्यपृष्ठ", "सेवा", "आमच्याबद्दल", "गॅलरी", "संपर्क", "ऑनलाइन प्रिंटिंग"],
      footerServices: ["झेरॉक्स आणि प्रिंटिंग", "ऑनलाइन फॉर्म भरणे", "आयकरविषयक काम", "सरकारी सेवा", "डेटा एन्ट्री"],
      footerDesc: "प्रत्येक सेवा. एकाच ठिकाणी. तुमचे विश्वासार्ह स्थानिक मल्टीसर्व्हिस केंद्र.",
      footerTag: "प्रत्येक सेवा. एकाच ठिकाणी.",
      about: {
        label: "आमच्या व्यवसायाबद्दल",
        title: "दैनंदिन सेवा अधिक सोप्या बनवणे.",
        p: [
          "गुरुकृपा झेरॉक्स अँड सोहम मल्टीसर्व्हिसेस हे महाराष्ट्रातील न्यू भोकरदन येथे असलेले स्थानिक सेवा केंद्र आहे. दैनंदिन प्रिंटिंग, कागदपत्रे, डिजिटल सहाय्य आणि व्यवसायविषयक सेवा आम्ही एकाच सोयीस्कर ठिकाणी उपलब्ध करून देतो.",
          "विद्यार्थी, व्यक्ती, कुटुंबे, शेतकरी आणि स्थानिक व्यवसायांना आवश्यक सेवा सहज उपलब्ध करून देणे हे आमचे उद्दिष्ट आहे."
        ],
        points: ["अनेक सेवा एकाच छताखाली", "व्यक्ती आणि व्यवसायांसाठी सहाय्य", "भोकरदनमध्ये सोयीस्कर स्थानिक सेवा", "डिजिटल आणि कागदपत्रविषयक सहाय्य"],
        link: "आमच्या सेवा पहा ↗",
        approach: "आमची कार्यपद्धती",
        why: "तुमच्या दैनंदिन गरजांनुसार सेवा.",
        whyP: "आवश्यक सेवा सोयीस्कर, सहज उपलब्ध आणि समजण्यास सोप्या असाव्यात, असा आमचा विश्वास आहे.",
        cards: [
          ["सोय", "अनेक उपयुक्त सेवा एकाच ठिकाणी."],
          ["सुलभता", "दैनंदिन गरजांसाठी स्थानिक सहाय्य."],
          ["विविधता", "वेगवेगळ्या ग्राहकांच्या गरजांसाठी मदत."],
          ["बांधिलकी", "उपयुक्त आणि व्यावहारिक सेवेवर भर."]
        ]
      },
      gallery: {
        label: "आमची गॅलरी",
        title: "गुरुकृपा सेवांची एक झलक.",
        desc: "आमच्या सेवा, कार्यस्थळ आणि उपलब्ध उपायांची एक झलक.",
        cards: [
          ["झेरॉक्स आणि प्रिंटिंग", "दैनंदिन कागदपत्र सेवा"],
          ["डिजिटल सेवा", "ऑनलाइन अर्ज आणि सहाय्य"],
          ["कागदपत्रे", "कागदपत्रांची तयारी आणि मदत"],
          ["व्यवसाय सहाय्य", "स्थानिक व्यवसायांसाठी सेवा"],
          ["ग्राहक सेवा", "सोयीस्कर स्थानिक सहाय्य"],
          ["ऑनलाइन प्रिंटिंग", "आमची नियोजित ऑनलाइन प्रिंटिंग सेवा"]
        ],
        note: "गॅलरीतील ही चित्रे प्रातिनिधिक स्वरूपाची आहेत. दुकानाची आणि सेवांची प्रत्यक्ष छायाचित्रे नंतर जोडता येतील."
      },
      services: {
        label: "आमच्या सेवा",
        title: "तुमच्या सर्व गरजांसाठी. एकाच ठिकाणी.",
        desc: "कागदपत्रे, डिजिटल कामे, प्रिंटिंग आणि व्यवसायविषयक सहाय्याच्या सेवा पहा.",
        cards: [
          ["झेरॉक्स आणि प्रिंटिंग", "विद्यार्थी, व्यक्ती आणि व्यवसायांसाठी फोटोकॉपी, कागदपत्र प्रिंटिंग आणि दैनंदिन प्रिंटिंग सुविधा."],
          ["ऑनलाइन फॉर्म भरणे", "ऑनलाइन अर्ज, नोंदणी, डिजिटल फॉर्म आणि कागदपत्रे सादर करण्यासाठी सहाय्य."],
          ["आयकरविषयक काम", "आयकराशी संबंधित कामे, माहिती भरणे आणि आवश्यक कागदपत्रांसाठी सहाय्य."],
          ["सरकारी सेवा", "विविध सरकारी अर्ज, ऑनलाइन प्रक्रिया आणि डिजिटल सेवांसाठी मदत."],
          ["डेटा एन्ट्री सेवा", "डेटा एन्ट्री, कागदपत्रांची तयारी आणि डिजिटल माहिती व्यवस्थापनासाठी सहाय्य."],
          ["व्यवसाय सहाय्य", "स्थानिक व्यवसायांसाठी डिजिटल कामे, टायपिंग आणि कागदपत्रविषयक व्यावहारिक मदत."]
        ],
        enquire: "चौकशी करा ↗",
        coming: "ऑनलाइन प्रिंटिंग",
        printTitle: "प्रिंटिंग आता अधिक सोयीस्कर.",
        printDesc: "तुमची कागदपत्रे ऑनलाइन अपलोड करा, प्रिंटिंगचे पर्याय व किंमत तपासा आणि तयार ऑर्डर दुकानातून घेऊन जा.",
        discover: "ऑनलाइन प्रिंटिंग पहा ↗",
        note: "ऑनलाइन प्रिंटिंग आणि ऑर्डर ट्रॅकिंग सुविधा आता सुरू आहे."
      },
      contact: {
        label: "संपर्क साधा",
        title: "आम्ही मदतीसाठी येथे आहोत.",
        desc: "तुम्हाला काही प्रश्न आहेत किंवा मदत हवी आहे? खालील पर्यायांद्वारे आमच्याशी संपर्क साधा.",
        cards: [
          ["आमच्या केंद्राला भेट द्या", "आमचा पत्ता", "प्लॉट नं. ४८, बालाजी नगर, न्यू भोकरदन, भोकरदन, जालना, महाराष्ट्र – ४३१११४.", "मार्ग पहा ↗"],
          ["कॉल किंवा WhatsApp", "फोन", "झेरॉक्स, प्रिंटिंग, ऑनलाइन अर्ज आणि इतर सेवांबद्दल आमच्याशी बोला.", "कॉल करा ↗", "WhatsApp ↗"],
          ["आम्हाला ईमेल करा", "ईमेल", "तुमचे प्रश्न आणि सेवा चौकशी आमच्या ईमेलवर पाठवा.", "ईमेल पाठवा ↗"]
        ],
        bottom: "सेवा हवी आहे?",
        bottomDesc: "आमच्या सेवा पहा किंवा थेट WhatsApp वर संपर्क साधा.",
        whatsapp: "WhatsApp वर बोला ↗"
      },
      print: {
        label: "प्रिंटिंगची अधिक सोयीस्कर पद्धत",
        title: "स्मार्ट प्रिंटिंग. दुकानातून संकलन.",
        desc: "तुमची कागदपत्रे ऑनलाइन अपलोड करा, प्रिंटिंगचे पर्याय आणि किंमत तपासा, UPI द्वारे पेमेंट करा आणि दुकानातून ऑर्डर घ्या.",
        steps: ["कागदपत्र अपलोड करा", "फाईल आणि किंमत तपासा", "पेमेंट करून प्रिंट घ्या"],
        button: "कागदपत्रे निवडा ↓",
        note: "सबमिट करण्यापूर्वी तुमच्या फाइल्सचे पूर्वदृश्य आणि अंदाजे किंमत पाहा.",
        file: "स्थानिक पूर्वदृश्य",
        ready: "✓ तयार",
        how: "ही प्रक्रिया कशी चालते",
        howTitle: "तीन सोप्या पायऱ्या.",
        howDesc: "दुकानातून प्रिंट घेण्याची सुविधा कायम ठेवून ऑनलाइन प्रिंटिंग अधिक सोयीस्कर करण्यासाठी ही प्रणाली आहे.",
        cards: [
          ["अपलोड", "PDF, JPG किंवा PNG फाइल पाठवा (कमाल १५ MB)."],
          ["तपासणी", "प्रिंट-तयार पूर्वदृश्य आणि किंमत तपासा."],
          ["पेमेंट व पुष्टी", "PhonePe / UPI द्वारे पेमेंट पूर्ण करा आणि UTR संदर्भ नोंदवा."],
          ["ट्रॅकिंग", "ऑर्डर अपडेट आणि संकलनाची स्थिती तपासा."]
        ]
      }
    },

    hi: {
      nav: ["होम", "सेवाएँ", "हमारे बारे में", "गैलरी", "संपर्क"],
      navPrint: "ऑनलाइन प्रिंटिंग",
      footerHead: ["त्वरित लिंक", "हमारी सेवाएँ", "संपर्क करें"],
      footerQuick: ["होम", "सेवाएँ", "हमारे बारे में", "गैलरी", "संपर्क", "ऑनलाइन प्रिंटिंग"],
      footerServices: ["ज़ेरॉक्स और प्रिंटिंग", "ऑनलाइन फॉर्म भरना", "आयकर संबंधी कार्य", "सरकारी सेवाएँ", "डेटा एंट्री"],
      footerDesc: "हर सेवा। एक ही जगह। आपका विश्वसनीय स्थानीय मल्टीसर्विस केंद्र।",
      footerTag: "हर सेवा। एक ही जगह।",
      about: {
        label: "हमारे व्यवसाय के बारे में",
        title: "रोज़मर्रा की सेवाओं को आसान बनाना।",
        p: [
          "गुरुकृपा ज़ेरॉक्स एंड सोहम मल्टीसर्विसेज महाराष्ट्र के न्यू भोकरदन में स्थित एक स्थानीय सेवा केंद्र है। हम रोज़मर्रा की प्रिंटिंग, दस्तावेज़, डिजिटल सहायता और व्यावसायिक सेवाएँ एक ही सुविधाजनक स्थान पर उपलब्ध कराते हैं।",
          "विद्यार्थियों, व्यक्तियों, परिवारों, किसानों और स्थानीय व्यवसायों के लिए आवश्यक सेवाएँ आसानी से उपलब्ध कराना हमारा उद्देश्य है।"
        ],
        points: ["कई सेवाएँ एक ही छत के नीचे", "व्यक्तियों और व्यवसायों के लिए सहायता", "भोकरदन में सुविधाजनक स्थानीय सेवा", "डिजिटल और दस्तावेज़ संबंधी सहायता"],
        link: "हमारी सेवाएँ देखें ↗",
        approach: "हमारा दृष्टिकोण",
        why: "आपकी रोज़मर्रा की ज़रूरतों के अनुसार।",
        whyP: "हमारा मानना है कि आवश्यक सेवाएँ सुविधाजनक, सुलभ और समझने में आसान होनी चाहिए।",
        cards: [
          ["सुविधा", "कई उपयोगी सेवाएँ एक ही जगह।"],
          ["सुलभता", "रोज़मर्रा की ज़रूरतों के लिए स्थानीय सहायता।"],
          ["बहुमुखी सेवा", "अलग-अलग ग्राहकों और ज़रूरतों के लिए सहायता।"],
          ["प्रतिबद्धता", "उपयोगी और व्यावहारिक सेवा पर ध्यान।"]
        ]
      },
      gallery: {
        label: "हमारी गैलरी",
        title: "गुरुकृपा की सेवाओं की एक झलक।",
        desc: "हमारी सेवाओं, कार्यस्थल और उपलब्ध समाधानों की एक झलक।",
        cards: [
          ["ज़ेरॉक्स और प्रिंटिंग", "रोज़मर्रा की दस्तावेज़ सेवाएँ"],
          ["डिजिटल सेवाएँ", "ऑनलाइन आवेदन और सहायता"],
          ["दस्तावेज़", "दस्तावेज़ तैयार करना और सहायता"],
          ["व्यावसायिक सहायता", "स्थानीय व्यवसायों के लिए सेवाएँ"],
          ["ग्राहक सेवाएँ", "सुविधाजनक स्थानीय सहायता"],
          ["ऑनलाइन प्रिंटिंग", "हमारी आगामी ऑनलाइन प्रिंटिंग सुविधा"]
        ],
        note: "ये गैलरी पैनल उदाहरण के लिए हैं। दुकान और सेवाओं की वास्तविक तस्वीरें बाद में जोड़ी जा सकती हैं।"
      },
      services: {
        label: "हमारी सेवाएँ",
        title: "आपकी हर ज़रूरत। एक ही जगह।",
        desc: "दस्तावेज़, डिजिटल, प्रिंटिंग और व्यावसायिक सहायता सेवाओं की जानकारी देखें।",
        cards: [
          ["ज़ेरॉक्स और प्रिंटिंग", "विद्यार्थियों, व्यक्तियों और व्यवसायों के लिए फोटोकॉपी, दस्तावेज़ प्रिंटिंग और रोज़मर्रा की प्रिंटिंग सुविधा।"],
          ["ऑनलाइन फॉर्म भरना", "ऑनलाइन आवेदन, पंजीकरण, डिजिटल फॉर्म और दस्तावेज़ जमा करने में सहायता।"],
          ["आयकर संबंधी कार्य", "आयकर संबंधी कार्यों, जानकारी दर्ज करने और आवश्यक दस्तावेज़ों में सहायता।"],
          ["सरकारी सेवाएँ", "विभिन्न सरकारी आवेदनों, ऑनलाइन प्रक्रियाओं और डिजिटल सेवाओं में सहायता।"],
          ["डेटा एंट्री सेवाएँ", "डेटा एंट्री, दस्तावेज़ तैयार करने और डिजिटल जानकारी प्रबंधन में सहायता।"],
          ["व्यावसायिक सहायता", "स्थानीय व्यवसायों के लिए डिजिटल कार्य, टाइपिंग और दस्तावेज़ संबंधी व्यावहारिक सहायता।"]
        ],
        enquire: "पूछताछ करें ↗",
        coming: "ऑनलाइन प्रिंटिंग",
        printTitle: "प्रिंटिंग अब और सुविधाजनक।",
        printDesc: "अपने दस्तावेज़ ऑनलाइन अपलोड करें, प्रिंट सेटिंग्स और कीमत जाँचें, और तैयार ऑर्डर दुकान से प्राप्त करें।",
        discover: "ऑनलाइन प्रिंटिंग देखें ↗",
        note: "ऑनलाइन प्रिंटिंग और ऑर्डर ट्रॅकिंग सुविधा अब लाइव है।"
      },
      contact: {
        label: "संपर्क करें",
        title: "हम आपकी मदद के लिए यहाँ हैं।",
        desc: "कोई सवाल है या सहायता चाहिए? नीचे दिए गए किसी भी विकल्प से हमसे संपर्क करें।",
        cards: [
          ["हमारे केंद्र पर आएँ", "हमारा पता", "प्लॉट नं. 48, बालाजी नगर, न्यू भोकरदन, भोकरदन, जालना, महाराष्ट्र – 431114.", "रास्ता देखें ↗"],
          ["कॉल या WhatsApp", "फोन", "ज़ेरॉक्स, प्रिंटिंग, ऑनलाइन आवेदन और अन्य सेवाओं के बारे में हमसे बात करें।", "कॉल करें ↗", "WhatsApp ↗"],
          ["हमें ईमेल करें", "ईमेल", "अपने प्रश्न और सेवा संबंधी पूछताछ हमारे ईमेल पते पर भेजें।", "ईमेल भेजें ↗"]
        ],
        bottom: "कोई सेवा चाहिए?",
        bottomDesc: "हमारी सेवाएँ देखें या सीधे WhatsApp पर संपर्क करें।",
        whatsapp: "WhatsApp पर चैट करें ↗"
      },
      print: {
        label: "प्रिंट करने का अधिक सुविधाजनक तरीका",
        title: "स्मार्ट प्रिंटिंग। दुकान से प्राप्त करें।",
        desc: "अपने दस्तावेज़ ऑनलाइन अपलोड करें, प्रिंट विकल्प और कीमत जाँचें, UPI से भुगतान करें और दुकान से ऑर्डर प्राप्त करें।",
        steps: ["अपना दस्तावेज़ अपलोड करें", "फाइल और कीमत जाँचें", "भुगतान करें और प्रिंट लें"],
        button: "दस्तावेज़ चुनें ↓",
        note: "सबमिट करने से पहले अपनी फाइलों का पूर्वावलोकन और अनुमानित कीमत देखें।",
        file: "स्थानीय पूर्वावलोकन",
        ready: "✓ तैयार",
        how: "यह कैसे काम करता है",
        howTitle: "तीन आसान चरण।",
        howDesc: "दुकान से प्रिंट प्राप्त करने की सुविधा के साथ ऑनलाइन प्रिंटिंग को आसान और तेज़ बनाया गया है।",
        cards: [
          ["अपलोड", "PDF, JPG या PNG फाइल अपलोड करें (अधिकतम 15 MB)."],
          ["जाँचें", "दस्तावेज़ पूर्वावलोकन और अनुमानित कीमत की जाँच करें।"],
          ["भुगतान और पुष्टि", "PhonePe / UPI से भुगतान करें और UTR संदर्भ दर्ज करें।"],
          ["ट्रैक करें", "ऑर्डर की स्थिति ट्रैक करें और दुकान से प्राप्त करें।"]
        ]
      }
    }
  };

  /* =====================================================
     COMMON HELPERS
     ===================================================== */

  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];

  function safeText(value) {
    if (typeof value === "string" || typeof value === "number") return String(value);
    return "";
  }

  function put(selector, value, root = document) {
    const el = $(selector, root);
    if (el && value !== undefined) el.textContent = safeText(value);
  }

  function putHTML(selector, value, root = document) {
    const el = $(selector, root);
    if (el && value !== undefined) el.innerHTML = value;
  }

  function setList(selector, values, root = document) {
    if (!Array.isArray(values)) return;
    $$(selector, root).forEach((el, i) => {
      if (values[i] !== undefined) el.textContent = safeText(values[i]);
    });
  }

  function saveLanguage(language) {
    document.documentElement.lang = language;
    try {
      localStorage.setItem("gurukrupa-language", language);
    } catch (_) {}
  }

  function getSavedLanguage() {
    try {
      const saved = localStorage.getItem("gurukrupa-language");
      return ["en", "mr", "hi"].includes(saved) ? saved : "en";
    } catch (_) {
      return "en";
    }
  }

  /* =====================================================
     LANGUAGE SELECTOR
     ===================================================== */

  let languageSelect = $("#languageSelect");

  if (!languageSelect) {
    const actions = $(".nav-actions");

    if (actions) {
      const wrap = document.createElement("div");
      wrap.className = "language-switcher";
      wrap.innerHTML =
        '<label class="sr-only" for="languageSelect">Choose website language</label>' +
        '<select id="languageSelect" aria-label="Choose website language">' +
        '<option value="en">EN</option>' +
        '<option value="mr">मराठी</option>' +
        '<option value="hi">हिन्दी</option>' +
        '</select>';

      const printLink = $(".nav-print", actions);
      actions.insertBefore(wrap, printLink || actions.firstChild);
      languageSelect = $("#languageSelect");
    }
  }

  /* =====================================================
     SHARED AUTH STATE & NAVBAR TRANSLATION HELPERS
     ===================================================== */

  function hasStoredAuthSession() {
    try {
      return Object.keys(localStorage).some(k => {
        if (!k.startsWith("sb-") || !k.endsWith("-auth-token")) return false;
        const raw = localStorage.getItem(k);
        if (!raw) return false;
        const parsed = JSON.parse(raw);
        return Boolean(parsed && parsed.access_token && parsed.user);
      });
    } catch (_) {
      return false;
    }
  }

  function updateAccountNavLink(isAuthenticated, language) {
    const accLink = $("#navLinks [data-nav-account]");
    if (!accLink) return;
    const lang = ["en", "mr", "hi"].includes(language) ? language : getSavedLanguage();
    accLink.href = isAuthenticated ? "dashboard.html" : "login.html";
    accLink.classList.toggle("is-authenticated", Boolean(isAuthenticated));
    const labelEl = accLink.querySelector(".nav-account-label");
    const labelText = isAuthenticated
      ? (lang === "mr" ? "माझे खाते" : lang === "hi" ? "मेरा खाता" : "My Account")
      : (lang === "mr" ? "खाते" : lang === "hi" ? "खाता" : "Account");
    if (labelEl) {
      labelEl.textContent = labelText;
    } else {
      accLink.textContent = labelText;
    }
    const curPage = location.pathname.split("/").pop() || "index.html";
    if (["login.html", "register.html", "forgot-password.html", "dashboard.html"].includes(curPage)) {
      accLink.setAttribute("aria-current", "page");
    }
  }

  function translateNavbarLinks(language, navLabels) {
    const lang = ["en", "mr", "hi"].includes(language) ? language : "en";
    const navPrintLabel = lang === "mr" ? "ऑनलाइन प्रिंटिंग" : lang === "hi" ? "ऑनलाइन प्रिंटिंग" : "Print Online";
    const navLabelsByHref = {
      "index.html": navLabels[0],
      "services.html": navLabels[1],
      "about.html": navLabels[2],
      "gallery.html": navLabels[3],
      "contact.html": navLabels[4],
      "print-online.html": navPrintLabel,
      "track-order.html": lang === "mr" ? "ऑर्डरची स्थिती पाहा" : lang === "hi" ? "ऑर्डर ट्रैक करें" : "Track Order",
      "download-app.html": lang === "mr" ? "अॅप डाउनलोड करा" : lang === "hi" ? "ऐप डाउनलोड करें" : "Download App"
    };
    $$("#navLinks a").forEach(link => {
      if (link.hasAttribute("data-nav-account")) return;
      const href = link.getAttribute("href");
      if (href && navLabelsByHref[href]) link.textContent = navLabelsByHref[href];
    });
    updateAccountNavLink(Boolean(window._gkxIsAuthenticated), lang);
  }

  /* =====================================================
     HOMEPAGE TRANSLATION
     ===================================================== */

  function translateHome(language) {
    const t = homeTranslations[language] || homeTranslations.en;

    saveLanguage(language);

    translateNavbarLinks(language, t.nav);

    put(".eyebrow", t.heroEyebrow);
    putHTML(".hero h1", t.heroTitle);
    put(".hero-description", t.heroDescription);
    putHTML(".hero-buttons .btn-primary", t.explore);
    put(".hero-buttons .btn-secondary", t.contact);

    setList(".hero-trust span", t.trust);

    put(".card-back span:last-child", t.documentServices);
    put(".document-tag", t.onePlace);

    // Preserve decorative children inside the floating badge.
    const badge = $(".floating-badge");
    if (badge) {
      const textNode = [...badge.childNodes].find(
        node => node.nodeType === Node.TEXT_NODE
      );
      if (textNode) {
        textNode.textContent = t.simple;
      } else {
        badge.appendChild(document.createTextNode(t.simple));
      }
    }

    setList(".quick-info div span", t.quick);

    put(".print-content .section-label", t.printLabel);
    putHTML(".print-content h2", t.printTitle);
    put(".print-content > p:not(.print-note)", t.printDescription);
    setList(".print-features p", t.printSteps);
    putHTML(".print-content .btn-light", t.printButton);
    put(".print-note", t.printNote);

    put(".why-section .section-label", t.whyLabel);
    putHTML(".why-section .section-heading h2", t.whyTitle);
    put(".why-section .section-heading > p", t.whyDescription);

    $$(".why-card").forEach((card, i) => {
      if (!t.whyCards[i]) return;
      put("h3", t.whyCards[i][0], card);
      put("p", t.whyCards[i][1], card);
    });

    put(".enquiry-heading .section-label", t.enquiryLabel);
    putHTML(".enquiry-heading h2", t.enquiryTitle);
    put(".enquiry-heading p", t.enquiryDescription);

    const labels = $$(".enquiry-form label");
    const labelTexts = [t.name, t.mobile, t.selectService, t.visitDate, t.requirements];

    labels.forEach((label, i) => {
      if (labelTexts[i]) label.textContent = labelTexts[i];
    });

    const serviceSelect = $("#serviceType");
    if (serviceSelect) {
      if (serviceSelect.options[0]) {
        serviceSelect.options[0].textContent = t.chooseService;
      }
      t.services.forEach((service, i) => {
        if (serviceSelect.options[i + 1]) {
          serviceSelect.options[i + 1].textContent = service;
        }
      });
    }

    const messageField = $("#enquiryMessage");
    if (messageField) messageField.placeholder = t.messagePlaceholder;

    putHTML(".enquiry-submit", t.submit);
    put(".form-disclaimer", t.disclaimer);

    put(".map-heading .section-label", t.findUs);
    putHTML(".map-heading h2", t.mapTitle);
    put(".map-heading p", t.mapDescription);
    putHTML(".map-directions", t.directions);

    const footerHeadings = $$(".footer-links > strong, .footer-contact > strong");
    [t.quickLinks, t.ourServices, t.getInTouch].forEach((value, i) => {
      if (footerHeadings[i]) footerHeadings[i].textContent = value;
    });

    put(".footer-brand > p", t.footerDescription);
    put(".footer-contact p", t.footerAddress);

    const homeDlLink = document.querySelector('.footer-links a[href="download-app.html"]');
    if (homeDlLink) {
      homeDlLink.textContent = language === "mr" ? "अॅप डाउनलोड करा" : language === "hi" ? "ऐप डाउनलोड करें" : "Download App";
    }

    const dlSec = document.getElementById("download-app");
    if (dlSec) {
      const lbl = dlSec.querySelector(".section-label");
      const h2 = dlSec.querySelector("h2");
      const desc = dlSec.querySelector(".dl-qr-copy > p:not(.dl-qr-url)");
      const ctaMain = dlSec.querySelector(".dl-btn-gold");
      const ctaSub = dlSec.querySelector(".dl-btn-outline-dark");
      if (lbl) lbl.textContent = language === "mr" ? "अधिकृत अँड्रॉइड अ‍ॅप" : language === "hi" ? "आधिकारिक एंड्रॉइड ऐप" : "OFFICIAL ANDROID APP";
      if (h2) {
        h2.innerHTML = language === "mr"
          ? "गुरुकृपा झेरॉक्स<br><span>आणि सोहम मल्टीसर्व्हिसेस.</span>"
          : language === "hi"
            ? "गुरुकृपा ज़ेरॉक्स<br><span>एंड सोहम मल्टीसर्विसेज।</span>"
            : "GURUKRUPA XEROX<br><span>AND SOHAM MULTISERVICES.</span>";
      }
      if (desc) {
        desc.textContent = language === "mr"
          ? "ऑनलाइन प्रिंटिंग, थेट ऑर्डर ट्रॅकिंग, UPI पेमेंट पडताळणी, मराठी/हिंदी/इंग्रजी AI सहाय्य आणि व्यवसाय व्यवस्थापनासाठी अधिकृत अँड्रॉइड अ‍ॅप डाउनलोड करा (थेट APK · v1.0.0 · 101.6 MiB)."
          : language === "hi"
            ? "ऑनलाइन प्रिंटिंग, लाइव ऑर्डर ट्रैकिंग, UPI पेमेंट सत्यापन, बहुभाषी AI सहायता और बिज़नेस मैनेजमेंट के लिए आधिकारिक एंड्रॉइड ऐप डाउनलोड करें (डायरेक्ट APK · v1.0.0 · 101.6 MiB)।"
            : "Print Online, upload PDFs & camera scans, track orders live, verify PhonePe UTR status, ask Gurukrupa AI in EN/मराठी/हिन्दी, or manage all 18 shop operations from one native Android app. Direct APK (v1.0.0 · 101.6 MiB · not on Google Play Store).";
      }
      if (ctaMain) ctaMain.innerHTML = (language === "mr" ? "Android अ‍ॅप डाउनलोड करा (.apk)" : language === "hi" ? "Android ऐप डाउनलोड करें (.apk)" : "Download Android App (.apk)") + " <span>↓</span>";
      if (ctaSub) ctaSub.textContent = language === "mr" ? "स्थापना मार्गदर्शक पहा ↗" : language === "hi" ? "इंस्टॉल गाइड देखें ↗" : "Install Guide & Details ↗";
    }

    const bottom = $(".footer-bottom");
    if (bottom) {
      const spans = $$(":scope > span", bottom);
      if (spans[0]) {
        spans[0].innerHTML =
          `© <span id="currentYear">${new Date().getFullYear()}</span> ` +
          `Gurukrupa Xerox And Soham Multiservices. ${t.footerCopyright}`;
      }
      if (spans[1]) spans[1].textContent = t.footerTagline;
    }

    put(".print-main-card > strong", t.document);
    put(".file-size", t.ready);
    put(".print-ready", t.preview);
    put(".whatsapp-label", t.chat);

    if (languageSelect) languageSelect.value = language;
  }

  /* =====================================================
     INNER PAGE TRANSLATION
     ===================================================== */

  function translateInner(language) {
    const t = inner[language] || inner.en;
    const page = location.pathname.split("/").pop() || "index.html";

    saveLanguage(language);

    translateNavbarLinks(language, t.nav);

    // FIX 1: Use navPrint, NOT t.print.
    // t.print is an object containing Print Online page translations.
    const printLink = $(".nav-print");
    if (printLink) {
      const navPrintLabel = typeof t.navPrint === "string" && t.navPrint.trim()
        ? t.navPrint.trim()
        : (language === "mr" ? "ऑनलाइन प्रिंटिंग" : language === "hi" ? "ऑनलाइन प्रिंटिंग" : "Print Online");
      printLink.replaceChildren(document.createTextNode(navPrintLabel + " "));
      const arrow = document.createElement("span");
      arrow.textContent = "↗";
      printLink.appendChild(arrow);
    }

    const footerGroups = $$(".footer-links");

    if (footerGroups[0]) {
      put("strong", t.footerHead[0], footerGroups[0]);
      const footerQuickByHref = {
        "index.html": t.footerQuick[0],
        "services.html": t.footerQuick[1],
        "about.html": t.footerQuick[2],
        "gallery.html": t.footerQuick[3],
        "contact.html": t.footerQuick[4],
        "print-online.html": t.footerQuick[5],
        "track-order.html": language === "mr" ? "ऑर्डरची स्थिती पाहा" : language === "hi" ? "ऑर्डर ट्रैक करें" : "Track Order",
        "download-app.html": language === "mr" ? "अॅप डाउनलोड करा" : language === "hi" ? "ऐप डाउनलोड करें" : "Download App",
        "policies.html": language === "mr" ? "नेहमीचे प्रश्न आणि धोरणे" : language === "hi" ? "प्रश्न और नीतियाँ" : "FAQs & Policies"
      };
      $$("a", footerGroups[0]).forEach(link => {
        const href = link.getAttribute("href");
        if (href && footerQuickByHref[href]) link.textContent = footerQuickByHref[href];
      });
    }

    if (footerGroups[1]) {
      put("strong", t.footerHead[1], footerGroups[1]);
      setList("a", t.footerServices, footerGroups[1]);
    }

    put(".footer-contact > strong", t.footerHead[2]);
    put(".footer-brand > p", t.footerDesc);

    const footerBottom = $(".footer-bottom");
    if (footerBottom) {
      const spans = $$(":scope > span", footerBottom);
      if (spans[1]) spans[1].textContent = t.footerTag;
    }

    const year = $("#currentYear");
    if (year) year.textContent = new Date().getFullYear();

    /* ABOUT PAGE */

    if (page === "about.html") {
      const d = t.about;

      put(".about-content > .section-label", d.label);
      put(".about-content > h1, .about-content > h2", d.title);
      setList(".about-content > p", d.p);
      put(".about-content > .text-link", d.link);

      // FIX 2: Target the actual About points rows.
      // Supports rows containing an icon followed by a text element.
      const pointRows = $$(".about-points > *");

      pointRows.forEach((row, i) => {
        if (d.points[i] === undefined) return;

        const textElement = row.querySelector(
          ".about-point-text, .point-text, p, strong, span:last-child"
        );

        if (textElement) {
          textElement.textContent = d.points[i];
        } else {
          // If the row has an icon and a text wrapper, use its last child.
          const lastChild = row.lastElementChild;
          if (lastChild) {
            lastChild.textContent = d.points[i];
          } else {
            row.textContent = d.points[i];
          }
        }
      });

      put(".why-section .section-label", d.approach);
      put(".why-section .section-heading h2", d.why);
      put(".why-section .section-heading > p", d.whyP);

      // Limit this to the cards in the lower About section.
      $$(".why-section .why-card").forEach((card, i) => {
        if (!d.cards[i]) return;
        put("h3", d.cards[i][0], card);
        put("p", d.cards[i][1], card);
      });
    }

    /* GALLERY PAGE */

    if (page === "gallery.html") {
      const d = t.gallery;

      put(".section-heading .section-label", d.label);
      put(".section-heading h1, .section-heading h2", d.title);
      put(".section-heading > p", d.desc);

      if (!$(".gallery-real-grid")) {
        $$(".gallery-item").forEach((card, i) => {
          if (!d.cards[i]) return;
          put("strong", d.cards[i][0], card);
          put("small", d.cards[i][1], card);
        });
      }

      const note = $(".gallery-grid + p");
      if (note) note.textContent = d.note;
    }

    /* SERVICES PAGE */

    if (page === "services.html") {
      const d = t.services;

      put(".services-section .section-label", d.label);
      put(".services-section .section-heading h1, .services-section .section-heading h2", d.title);
      put(".services-section .section-heading > p", d.desc);

      $$(".service-card").forEach((card, i) => {
        if (!d.cards[i]) return;
        put("h3", d.cards[i][0], card);
        put("p", d.cards[i][1], card);
        put("a", d.enquire, card);
      });

      put(".print-content .section-label", d.coming);
      put(".print-content h2", d.printTitle);
      put(".print-content > p:not(.print-note)", d.printDesc);
      put(".print-content .btn-light", d.discover);
      put(".print-note", d.note);
    }

    /* CONTACT PAGE */

    if (page === "contact.html") {
      const d = t.contact;

      put(".contact-heading .section-label", d.label);
      put(".contact-heading h1, .contact-heading h2", d.title);
      put(".contact-heading > p", d.desc);

      $$(".contact-card").forEach((card, i) => {
        const item = d.cards[i];
        if (!item) return;

        put("small", item[0], card);
        put("h3", item[1], card);
        put("p", item[2], card);

        const links = $$("a", card);
        if (links[0]) links[0].textContent = item[3];
        if (links[1] && item[4]) links[1].textContent = item[4];
      });

      const bottom = $(".contact-bottom");
      if (bottom) {
        put("strong", d.bottom, bottom);
        put("span", d.bottomDesc, bottom);
        put(".whatsapp-button", d.whatsapp, bottom);
      }
    }

    /* PRINT ONLINE PAGE: handled by translateWorkflowPage() so live workflow copy is preserved. */

    if (languageSelect) languageSelect.value = language;
  }


  /* =====================================================
     LIVE LANGUAGE SUPPORT: PRINT ONLINE + TRACK ORDER
     These pages use the same EN / मराठी / हिन्दी switcher.
     All form values, IDs, API requests and pricing logic stay unchanged.
     ===================================================== */

  function translateWorkflowPage(language) {
    const page = location.pathname.split("/").pop() || "index.html";
    const lang = ["en", "mr", "hi"].includes(language) ? language : "en";

    const cacheAttr = (el, key, current) => {
      if (!(key in el.dataset)) el.dataset[key] = current;
      return el.dataset[key];
    };
    const text = (selector, value, root = document) => {
      const el = root.querySelector(selector);
      if (!el) return;
      const orig = cacheAttr(el, "enText", el.textContent);
      el.textContent = lang === "en" ? orig : (value != null ? value : orig);
    };
    const html = (selector, value) => {
      const el = document.querySelector(selector);
      if (!el) return;
      const orig = cacheAttr(el, "enHtml", el.innerHTML);
      el.innerHTML = lang === "en" ? orig : (value != null ? value : orig);
    };
    const list = (selector, values) => {
      document.querySelectorAll(selector).forEach((el, i) => {
        const orig = cacheAttr(el, "enText", el.textContent);
        el.textContent = lang === "en" ? orig : (values && values[i] != null ? values[i] : orig);
      });
    };
    const options = (selector, values) => {
      const el = document.querySelector(selector);
      if (!el) return;
      [...el.options].forEach((option, i) => {
        const orig = cacheAttr(option, "enText", option.textContent);
        option.textContent = lang === "en" ? orig : (values && values[i] != null ? values[i] : orig);
      });
    };
    const placeholder = (selector, value) => {
      const el = document.querySelector(selector);
      if (!el) return;
      const orig = cacheAttr(el, "enPlaceholder", el.placeholder || "");
      el.placeholder = lang === "en" ? orig : (value != null ? value : orig);
    };

    if (page === "print-online.html") {
      const dict = {
        mr: {
          heroLabel: "प्रिंटिंगची अधिक सोयीस्कर पद्धत",
          heroH2: "स्मार्ट पद्धतीने प्रिंट करा.<br><span>दुकानातून प्रिंट घ्या.</span>",
          heroP: "तुमची कागदपत्रे ऑनलाइन तयार करा आणि गुरुकृपा झेरॉक्स येथे प्रिंट करून घ्या. फाइल्स निवडा, तपासा आणि सोयीस्करपणे दुकानातून प्रिंट घ्या.",
          heroSteps: ["एकाहून अधिक फाइल्स", "फाइल्स निवडणे सोपे", "दुकानातून प्रिंट घ्या"],
          heroBtn: "कागदपत्रे निवडा ↓",
          heroNote: "सबमिट करण्यापूर्वी तुमच्या फाइल्सचे पूर्वदृश्य आणि अंदाजे किंमत पाहा.",
          sectionLabels: ["टप्पा ०१ — कागदपत्रांची निवड", "कागदपत्रांचे पूर्वदृश्य", "टप्पा ०२ — प्रिंटिंगचे पर्याय", "तुमची अंदाजे किंमत", "टप्पा ०३ — ऑर्डर तपासा", "ग्राहकाची माहिती", "पेमेंट — PHONEPE / UPI", "प्रक्रिया कशी असेल"],
          texts: [
            [".upload-heading h2", "तुमची कागदपत्रे निवडा."],
            [".upload-heading p", "तुमच्या डिव्हाइसवरून एक किंवा अधिक फाइल्स निवडा. प्रिंट करायची नसलेली फाइल काढून टाका."],
            ["#dropzone strong", "कागदपत्रे निवडा"],
            ["#dropzone span:not(.upload-icon)", "येथे क्लिक करा किंवा फाइल्स ड्रॅग करून सोडा"],
            ["#dropzone small", "PDF, JPG आणि PNG · प्रत्येक फाइल कमाल १५ MB"],
            ["#clearFiles", "सर्व फाइल्स काढून टाका"],
            ["#emptyState strong", "अद्याप कोणतीही कागदपत्रे जोडलेली नाहीत"],
            ["#emptyState p", "तुम्ही निवडलेल्या फाइल्स येथे दिसतील."],
            [".upload-list-header h3", "निवडलेली कागदपत्रे"],
            [".preview-indicator", "स्थानिक पूर्वदृश्य"],
            [".preview-placeholder strong", "पूर्वदृश्य येथे दिसेल"],
            [".preview-placeholder p", "पाहण्यासाठी PDF कागदपत्र निवडा."],
            [".preview-footer > strong", "कोणतेही कागदपत्र निवडलेले नाही"],
            [".preview-footer > span", "PDF फाइल्ससाठी पूर्वदृश्य उपलब्ध आहे."],
            [".upload-information strong", "कृपया नोंद घ्या"],
            [".upload-information p", "PDF मधील पानांची संख्या आपोआप मोजली जाते. प्रत्येक JPG किंवा PNG फाइल एक पान मानली जाते. अचूक पानसंख्या आणि किंमत मिळण्यासाठी Word फाइल अपलोड करण्यापूर्वी PDF स्वरूपात जतन करा."],
            [".print-settings-heading h2", "प्रिंटिंगचे पर्याय निवडा."],
            [".print-settings-heading > p", "तुमच्या प्रिंटसाठी योग्य पर्याय निवडा आणि अंदाजे किंमत पाहा."],
            [".setting-copy strong", "कागदाचा आकार"],
            [".setting-copy span", "फक्त A4"],
            ["label[for='printMode']", "प्रिंटचा प्रकार"],
            ["label[for='pagesPerSheet']", "एका शीटवर किती पाने"],
            ["label[for='duplexMode']", "प्रिंटिंगची बाजू"],
            ["label[for='pageRanges']", "निवडक पानांची मर्यादा (ऐच्छिक)"],
            ["#pageRangeHelp", "सर्व पाने प्रिंट करायची असल्यास रिकामे ठेवा. पानांची मर्यादा एकत्रित कागदपत्रांवर लागू होईल."],
            ["label[for='orientation']", "पानाची दिशा"],
            ["label[for='pageCount']", "अपलोड केलेली एकूण पाने"],
            ["label[for='copyCount']", "प्रतींची संख्या"],
            [".settings-hint", "शीटची संख्या = निवडलेली पाने ÷ (एका शीटवरील पाने × प्रिंटिंगच्या बाजू), आणि पुढील पूर्णांक घेतला जातो. लांब किंवा छोट्या बाजूने उलटल्याने शीटची संख्या बदलत नाही; फक्त उलटण्याची दिशा बदलते."],
            [".estimate-disclaimer", "अंदाजे किंमत दुकानाच्या A4 प्रत्यक्ष शीटच्या दरांनुसार आहे. प्रिंटिंगचे पर्याय तुमच्या विनंतीसोबत नोंदवले जातील. अंतिम प्रिंटिंग मांडणी दुकानात केली जाईल."],
            [".order-review-heading h2", "ऑर्डर तपासून पुढे जा."],
            [".order-review-heading p", "तुमची कागदपत्रे आणि प्रिंट पर्याय तपासा, नंतर ऑर्डर सबमिट करा."],
            [".order-review-section .review-block-heading h3", "निवडलेली कागदपत्रे"],
            [".order-review-section .review-block:nth-of-type(2) h3", "प्रिंटिंगचे पर्याय"],
            ["#reviewDocumentList .review-empty", "अद्याप कागदपत्रे निवडलेली नाहीत. पहिल्या टप्प्यात कागदपत्रे जोडा."],
            [".customer-details-card h3", "आम्ही कोणाशी संपर्क साधावा?"],
            ["label[for='customerName']", "तुमचे नाव"],
            ["label[for='customerPhone']", "मोबाईल क्रमांक"],
            [".collection-note strong", "दुकानातून प्रिंट घ्या"],
            [".phonepe-payment-card h4", "अचूक रक्कम भरा"],
            [".phonepe-payment-intro", "PhonePe किंवा इतर UPI अॅप वापरून गुरुकृपा झेरॉक्सचा QR कोड स्कॅन करा. खाली दाखवलेली अचूक रक्कम भरा."],
            [".phonepe-warning", "पेमेंट करण्यापूर्वी UPI अॅपमध्ये प्राप्तकर्त्याचे नाव गुरुकृपा झेरॉक्स आहे याची खात्री करा. इतर कोणालाही पैसे पाठवू नका."],
            ["label[for='utrReference']", "UPI व्यवहार संदर्भ क्रमांक / UTR"],
            [".phonepe-utr-group small", "यशस्वी पेमेंटच्या तपशीलात हा संदर्भ क्रमांक मिळेल. तुमचा UPI PIN किंवा OTP येथे टाकू नका."],
            [".phonepe-confirm-row span", "मी अचूक रक्कम भरली आहे आणि पेमेंट यशस्वी झाल्याची खात्री केली आहे."],
            ["#sendOrderButton", "पेमेंट पडताळणीसाठी पाठवा ↗"],
            [".order-submit-note", "तुमची कागदपत्रे आणि पेमेंट संदर्भ सुरक्षितपणे पाठवले जातील. दुकानाकडून पेमेंटची पडताळणी होईपर्यंत तुमची प्रिंट ऑर्डर स्वीकारली जाणार नाही."],
            [".upload-process .section-heading h2", "प्रिंटिंगची प्रक्रिया सोपी."],
            [".upload-process .section-heading > p", "कागदपत्रांची प्रिंटिंग सोपी आणि सोयीस्कर करण्यासाठी ही प्रक्रिया आहे."]
          ],
          printModeOpts: ["काळा-पांढरा", "रंगीत"],
          ppsOpts: ["एका शीटवर १ पान", "एका शीटवर २ पाने", "एका शीटवर ४ पाने", "एका शीटवर ६ पाने", "एका शीटवर ९ पाने", "एका शीटवर १६ पाने"],
          duplexOpts: ["एकाच बाजूने", "दोन्ही बाजूंनी — लांब बाजूने उलट", "दोन्ही बाजूंनी — छोट्या बाजूने उलट"],
          orientOpts: ["आपोआप (कागदपत्रानुसार)", "उभे", "आडवे"],
          placeholders: {
            range: "उदा. १-१०, १२, १४-१६",
            name: "तुमचे पूर्ण नाव लिहा",
            phone: "१० अंकी मोबाईल क्रमांक",
            utr: "UTR / व्यवहार संदर्भ क्रमांक लिहा"
          },
          labels: {
            "Paper size": "कागदाचा आकार", "Selected pages": "निवडलेली पाने", "Pages per sheet": "एका शीटवरील पाने",
            "Duplex": "प्रिंटिंगची बाजू", "Rate": "दर", "Sheets per copy": "प्रति प्रत शीट",
            "Copies": "प्रती", "Total sheets": "एकूण शीट", "Print mode": "प्रिंटचा प्रकार",
            "Page range": "पानांची मर्यादा", "All pages": "सर्व पाने", "Orientation": "पानाची दिशा",
            "Selected pages per copy": "प्रति प्रती निवडलेली पाने", "Number of copies": "प्रतींची संख्या",
            "Estimated total": "अंदाजे एकूण", "Amount to pay": "भरायची रक्कम"
          }
        },
        hi: {
          heroLabel: "प्रिंटिंग का अधिक सुविधाजनक तरीका",
          heroH2: "स्मार्ट तरीके से प्रिंट करें।<br><span>दुकान से प्राप्त करें।</span>",
          heroP: "अपने दस्तावेज़ ऑनलाइन तैयार करें और गुरुकृपा ज़ेरॉक्स पर प्रिंट करवाएँ। फाइलें चुनें, जाँचें और दुकान से आसानी से प्रिंट प्राप्त करें।",
          heroSteps: ["एक से अधिक फाइलें", "आसान फाइल चयन", "दुकान से प्राप्त करें"],
          heroBtn: "दस्तावेज़ चुनें ↓",
          heroNote: "सबमिट करने से पहले अपनी फाइलों का पूर्वावलोकन और अनुमानित कीमत देखें।",
          sectionLabels: ["चरण 01 — दस्तावेज़ चयन", "दस्तावेज़ पूर्वावलोकन", "चरण 02 — प्रिंट विकल्प", "आपकी अनुमानित कीमत", "चरण 03 — ऑर्डर जाँचें", "ग्राहक विवरण", "भुगतान — PHONEPE / UPI", "यह कैसे काम करता है"],
          texts: [
            [".upload-heading h2", "अपने दस्तावेज़ चुनें।"],
            [".upload-heading p", "अपने डिवाइस से एक या अधिक फाइलें चुनें। जो फाइल प्रिंट नहीं करनी है उसे हटा दें।"],
            ["#dropzone strong", "दस्तावेज़ चुनें"],
            ["#dropzone span:not(.upload-icon)", "यहाँ क्लिक करें या फाइलें ड्रैग करके छोड़ें"],
            ["#dropzone small", "PDF, JPG और PNG · प्रति फाइल अधिकतम 15 MB"],
            ["#clearFiles", "सभी फाइलें हटाएँ"],
            ["#emptyState strong", "अभी तक कोई दस्तावेज़ नहीं जोड़ा गया"],
            ["#emptyState p", "आपके द्वारा चुनी गई फाइलें यहाँ दिखेंगी।"],
            [".upload-list-header h3", "चुने गए दस्तावेज़"],
            [".preview-indicator", "स्थानीय पूर्वावलोकन"],
            [".preview-placeholder strong", "पूर्वावलोकन यहाँ दिखेगा"],
            [".preview-placeholder p", "देखने के लिए PDF दस्तावेज़ चुनें।"],
            [".preview-footer > strong", "कोई दस्तावेज़ नहीं चुना गया"],
            [".preview-footer > span", "PDF फाइलों के लिए पूर्वावलोकन उपलब्ध है।"],
            [".upload-information strong", "कृपया ध्यान दें"],
            [".upload-information p", "PDF में पृष्ठों की संख्या अपने आप गिनी जाती है। प्रत्येक JPG या PNG फाइल एक पृष्ठ मानी जाती है। सटीक पृष्ठ संख्या और कीमत के लिए Word फाइल अपलोड करने से पहले PDF के रूप में सहेजें।"],
            [".print-settings-heading h2", "प्रिंट विकल्प चुनें।"],
            [".print-settings-heading > p", "अपनी प्राथमिकताएँ चुनें और तुरंत अनुमानित कीमत देखें।"],
            [".setting-copy strong", "कागज़ का आकार"],
            [".setting-copy span", "केवल A4"],
            ["label[for='printMode']", "प्रिंट मोड"],
            ["label[for='pagesPerSheet']", "प्रति शीट पृष्ठ"],
            ["label[for='duplexMode']", "प्रिंटिंग साइड / डुप्लेक्स"],
            ["label[for='pageRanges']", "कस्टम पेज रेंज (वैकल्पिक)"],
            ["#pageRangeHelp", "सभी पृष्ठ प्रिंट करने के लिए खाली छोड़ दें। पेज रेंज संयुक्त दस्तावेज़ क्रम पर लागू होगी।"],
            ["label[for='orientation']", "ओरिएंटेशन"],
            ["label[for='pageCount']", "कुल अपलोड पृष्ठ"],
            ["label[for='copyCount']", "प्रतियों की संख्या"],
            [".settings-hint", "शीट की गणना = चुने गए पृष्ठ ÷ (प्रति शीट पृष्ठ × प्रति शीट साइड), ऊपर की ओर पूर्णांक। लॉन्ग-एज और शॉर्ट-एज डुप्लेक्स में शीट की संख्या समान रहती है।"],
            [".estimate-disclaimer", "अनुमान दुकान की A4 शीट दरों पर आधारित है। प्रिंट विकल्प आपके अनुरोध के साथ सहेजे जाएँगे।"],
            [".order-review-heading h2", "ऑर्डर की समीक्षा करें।"],
            [".order-review-heading p", "अपने दस्तावेज़ और प्रिंट विकल्प जाँचें, फिर ऑर्डर सबमिट करें।"],
            [".order-review-section .review-block-heading h3", "चुने गए दस्तावेज़"],
            [".order-review-section .review-block:nth-of-type(2) h3", "प्रिंट विकल्प"],
            ["#reviewDocumentList .review-empty", "अभी तक कोई दस्तावेज़ नहीं चुना गया। चरण 1 में दस्तावेज़ जोड़ें।"],
            [".customer-details-card h3", "हम किससे संपर्क करें?"],
            ["label[for='customerName']", "आपका नाम"],
            ["label[for='customerPhone']", "मोबाइल नंबर"],
            [".collection-note strong", "दुकान से प्राप्त करें"],
            [".phonepe-payment-card h4", "सटीक राशि का भुगतान करें"],
            [".phonepe-payment-intro", "PhonePe या किसी अन्य UPI ऐप से गुरुकृपा ज़ेरॉक्स का QR कोड स्कैन करें। नीचे दिखाई गई सटीक राशि भरें।"],
            [".phonepe-warning", "भुगतान करने से पहले सुनिश्चित करें कि UPI ऐप में प्राप्तकर्ता का नाम गुरुकृपा ज़ेरॉक्स है। किसी अन्य को भुगतान न करें।"],
            ["label[for='utrReference']", "UPI लेनदेन संदर्भ / UTR"],
            [".phonepe-utr-group small", "सफल भुगतान विवरण में यह संदर्भ संख्या मिलेगी। अपना UPI PIN या OTP यहाँ न डालें।"],
            [".phonepe-confirm-row span", "मैंने सटीक राशि का भुगतान कर दिया है और भुगतान सफल होने की पुष्टि कर ली है।"],
            ["#sendOrderButton", "भुगतान सत्यापन के लिए भेजें ↗"],
            [".order-submit-note", "आपके दस्तावेज़ और भुगतान संदर्भ सुरक्षित रूप से भेजे जाएँगे। दुकान द्वारा भुगतान सत्यापन तक प्रिंट ऑर्डर स्वीकार नहीं होगा।"],
            [".upload-process .section-heading h2", "प्रिंटिंग की सरल प्रक्रिया।"],
            [".upload-process .section-heading > p", "दस्तावेज़ प्रिंटिंग को आसान और सुविधाजनक बनाने के लिए एक सीधी प्रक्रिया।"]
          ],
          printModeOpts: ["ब्लैक एंड व्हाइट", "रंगीन"],
          ppsOpts: ["प्रति शीट 1 पृष्ठ", "प्रति शीट 2 पृष्ठ", "प्रति शीट 4 पृष्ठ", "प्रति शीट 6 पृष्ठ", "प्रति शीट 9 पृष्ठ", "प्रति शीट 16 पृष्ठ"],
          duplexOpts: ["एकतरफा (Single-sided)", "दोनों तरफ — लॉन्ग एज फ्लिप", "दोनों तरफ — शॉर्ट एज फ्लिप"],
          orientOpts: ["ऑटो (दस्तावेज़ अनुसार)", "पोर्ट्रेट (खड़ा)", "लैंडस्केप (आड़ा)"],
          placeholders: {
            range: "उदा. 1-10, 12, 14-16",
            name: "अपना पूरा नाम लिखें",
            phone: "10 अंकों का मोबाइल नंबर",
            utr: "UTR / लेनदेन संदर्भ लिखें"
          },
          labels: {
            "Paper size": "कागज़ का आकार", "Selected pages": "चुने गए पृष्ठ", "Pages per sheet": "प्रति शीट पृष्ठ",
            "Duplex": "प्रिंटिंग साइड", "Rate": "दर", "Sheets per copy": "प्रति प्रति शीट",
            "Copies": "प्रतियाँ", "Total sheets": "कुल शीट", "Print mode": "प्रिंट मोड",
            "Page range": "पेज रेंज", "All pages": "सभी पृष्ठ", "Orientation": "ओरिएंटेशन",
            "Selected pages per copy": "प्रति प्रति चुने गए पृष्ठ", "Number of copies": "प्रतियों की संख्या",
            "Estimated total": "अनुमानित कुल", "Amount to pay": "भुगतान राशि"
          }
        }
      };

      const d = dict[lang] || {};
      text(".print-section .print-content .section-label", d.heroLabel);
      html(".print-section .print-content h1, .print-section .print-content h2", d.heroH2);
      text(".print-section .print-content > p:not(.print-note)", d.heroP);
      list(".print-features p", d.heroSteps);
      text(".print-section .btn-light", d.heroBtn);
      text(".print-section .print-note", d.heroNote);

      const sectionLabels = [...document.querySelectorAll(".section-label")].slice(1);
      sectionLabels.forEach((el, i) => {
        const orig = cacheAttr(el, "enText", el.textContent);
        el.textContent = lang === "en" ? orig : ((d.sectionLabels && d.sectionLabels[i]) || orig);
      });

      const keys = (dict.mr.texts || []).map(([s]) => s);
      keys.forEach((sel, idx) => {
        if (sel === "#sendOrderButton" && document.querySelector("#sendOrderButton")?.dataset.authLocked === "true") return;
        const val = d.texts && d.texts[idx] ? d.texts[idx][1] : null;
        text(sel, val);
      });

      options("#printMode", d.printModeOpts);
      options("#pagesPerSheet", d.ppsOpts);
      options("#duplexMode", d.duplexOpts);
      options("#orientation", d.orientOpts);

      placeholder("#pageRanges", d.placeholders && d.placeholders.range);
      placeholder("#customerName", d.placeholders && d.placeholders.name);
      placeholder("#customerPhone", d.placeholders && d.placeholders.phone);
      placeholder("#utrReference", d.placeholders && d.placeholders.utr);

      document.querySelectorAll(".estimate-line span,.review-detail span,.estimate-total span,.phonepe-amount-row span,.upi-meta-cell span").forEach(el => {
        const orig = cacheAttr(el, "enText", el.textContent.trim());
        const extraUpiLabels = {
          mr: { "Merchant Name": "व्यापाऱ्याचे नाव", "Verified UPI ID": "पडताळलेला UPI ID", "Payment Reference": "पेमेंट संदर्भ क्रमांक" },
          hi: { "Merchant Name": "व्यापारी का नाम", "Verified UPI ID": "सत्यापित UPI ID", "Payment Reference": "भुगतान संदर्भ संख्या" },
        };
        el.textContent = lang === "en" ? orig : ((d.labels && d.labels[orig]) || (extraUpiLabels[lang] && extraUpiLabels[lang][orig]) || orig);
      });

      const upiActionCopy = {
        mr: {
          "#copyUpiIdBtn": "UPI ID कॉपी करा",
          "#downloadUpiQrBtn": "QR डाउनलोड करा",
          "#regenerateUpiQrBtn": "QR रिफ्रेश करा",
          "#cancelUpiQrBtn": "पेमेंट रद्द करा",
          "#upiMobileHint": "संगणकावर फोनने QR स्कॅन करा. मोबाईलवर 'Open UPI App' दाबा किंवा वरील UPI ID कॉपी करा.",
        },
        hi: {
          "#copyUpiIdBtn": "UPI ID कॉपी करें",
          "#downloadUpiQrBtn": "QR डाउनलोड करें",
          "#regenerateUpiQrBtn": "QR रिफ्रेश करें",
          "#cancelUpiQrBtn": "भुगतान रद्द करें",
          "#upiMobileHint": "कंप्यूटर पर फोन से QR स्कैन करें। मोबाइल पर 'Open UPI App' दबाएँ या ऊपर से UPI ID कॉपी करें।",
        },
      };
      ["#copyUpiIdBtn", "#downloadUpiQrBtn", "#regenerateUpiQrBtn", "#cancelUpiQrBtn", "#upiMobileHint"].forEach(sel => {
        const el = document.querySelector(sel);
        if (!el) return;
        const orig = cacheAttr(el, "enText", el.textContent);
        el.textContent = lang === "en" ? orig : ((upiActionCopy[lang] && upiActionCopy[lang][sel]) || orig);
      });

      const count = document.getElementById("fileCount");
      if (count && (count.textContent.trim() === "No files selected" || count.dataset.enText === "No files selected")) {
        cacheAttr(count, "enText", count.textContent);
        if (lang === "en") count.textContent = count.dataset.enText;
        else if (lang === "mr") count.textContent = "कोणतीही फाइल निवडलेली नाही";
        else if (lang === "hi") count.textContent = "कोई फाइल नहीं चुनी गई";
      }
      const reviewCount = document.getElementById("reviewDocumentCount");
      if (reviewCount && (reviewCount.textContent.trim() === "0 files" || reviewCount.dataset.enText === "0 files")) {
        cacheAttr(reviewCount, "enText", reviewCount.textContent);
        if (lang === "en") reviewCount.textContent = reviewCount.dataset.enText;
        else if (lang === "mr") reviewCount.textContent = "० फाइल्स";
        else if (lang === "hi") reviewCount.textContent = "0 फाइलें";
      }
    }

    if (page === "track-order.html") {
      const trackDict = {
        mr: {
          texts: [
            [".tracking-heading .section-label", "ग्राहक ऑर्डर ट्रॅकिंग"],
            [".tracking-heading h1", "तुमची ऑर्डर कुठपर्यंत आली आहे ते जाणून घ्या."],
            [".tracking-heading > p", "ऑर्डर क्रमांक किंवा पेमेंट विनंती क्रमांक आणि ऑर्डर देताना वापरलेला मोबाईल क्रमांक टाका. तुमची माहिती सुरक्षितपणे तपासली जाईल."],
            ["label[for='reference']", "ऑर्डर क्रमांक / पेमेंट विनंती क्रमांक"],
            [".tracking-help", "ऑर्डर मंजूर झाल्यानंतर GKX क्रमांक वापरा. पेमेंटची पडताळणी सुरू असल्यास PAY विनंती क्रमांक वापरा."],
            ["label[for='phone']", "नोंदणीकृत मोबाईल क्रमांक"],
            ["#trackingButton", "माझी ऑर्डर पाहा"],
            ["#resultTitle", "ऑर्डरची माहिती"],
            [".tracking-contact", "मदत हवी आहे? येथे फोन करा किंवा गुरुकृपा झेरॉक्स, प्लॉट क्र. ४८, बालाजी नगर, न्यू भोकरदन, भोकरदन येथे भेट द्या."]
          ],
          refPh: "उदा. GKX-20261110-000002 किंवा PAY-...",
          phonePh: "१० अंकी मोबाईल क्रमांक",
          timeline: ["ऑर्डर प्राप्त झाली", "प्रिंटिंग सुरू आहे", "प्रिंट तयार आहे — घेऊन जा", "ऑर्डर पूर्ण झाली"]
        },
        hi: {
          texts: [
            [".tracking-heading .section-label", "ग्राहक ऑर्डर ट्रैकिंग"],
            [".tracking-heading h1", "जानें आपका ऑर्डर कहाँ तक पहुँचा।"],
            [".tracking-heading > p", "ऑर्डर नंबर या भुगतान अनुरोध नंबर और ऑर्डर देते समय दिया गया मोबाइल नंबर दर्ज करें। आपकी जानकारी सुरक्षित रूप से जाँची जाएगी।"],
            ["label[for='reference']", "ऑर्डर नंबर / भुगतान अनुरोध नंबर"],
            [".tracking-help", "स्वीकृति के बाद GKX ऑर्डर नंबर का उपयोग करें, या भुगतान सत्यापन के दौरान PAY अनुरोध नंबर का उपयोग करें।"],
            ["label[for='phone']", "पंजीकृत मोबाइल नंबर"],
            ["#trackingButton", "मेरा ऑर्डर ट्रैक करें"],
            ["#resultTitle", "ऑर्डर अपडेट"],
            [".tracking-contact", "मदद चाहिए? कॉल करें या गुरुकृपा ज़ेरॉक्स, प्लॉट नं. 48, बालाजी नगर, न्यू भोकरदन, भोकरदन आएँ।"]
          ],
          refPh: "उदा. GKX-20261110-000002 या PAY-...",
          phonePh: "10 अंकों का मोबाइल नंबर",
          timeline: ["ऑर्डर प्राप्त हुआ", "प्रिंटिंग जारी है", "प्रिंट तैयार है", "ऑर्डर पूर्ण हुआ"]
        }
      };
      const td = trackDict[lang] || {};
      trackDict.mr.texts.forEach(([sel], idx) => {
        text(sel, td.texts && td.texts[idx] ? td.texts[idx][1] : null);
      });
      placeholder("#reference", td.refPh);
      placeholder("#phone", td.phonePh);
      list("#trackingTimeline [data-stage]", td.timeline);
    }
  }


  /* =====================================================
     INITIALISE LANGUAGE
     ===================================================== */

  const isHomePage =
    document.querySelector(".hero") !== null;

  function applyLanguage(language) {
    if (isHomePage) {
      translateHome(language);
    } else {
      translateInner(language);
    }

    // Workflow-page translations must run after the shared inner-page
    // translation so the shared navigation/footer cannot overwrite them.
    const page = location.pathname.split("/").pop() || "index.html";
    if (["print-online.html", "track-order.html"].includes(page)) {
      translateWorkflowPage(language);
    }
    if (typeof updateAuthGateCopy === "function") {
      updateAuthGateCopy(language);
    }
    try {
      document.dispatchEvent(new CustomEvent("gkx-language-changed", { bubbles: true, detail: { language } }));
    } catch (_) {}
  }

  const initialLanguage = getSavedLanguage();
  applyLanguage(initialLanguage);

  if (languageSelect) {
    languageSelect.addEventListener("change", event => {
      applyLanguage(event.target.value);
    });
  }

  /* =====================================================
     MOBILE NAVIGATION
     ===================================================== */

  const menuToggle = $("#menuToggle");
  const navLinks = $("#navLinks");

  if (menuToggle && navLinks) {
    const closeMenu = () => {
      navLinks.classList.remove("active");
      menuToggle.classList.remove("active");
      menuToggle.setAttribute("aria-expanded", "false");
    };

    menuToggle.addEventListener("click", () => {
      const isOpen = navLinks.classList.toggle("active");
      menuToggle.classList.toggle("active", isOpen);
      menuToggle.setAttribute("aria-expanded", String(isOpen));
    });

    navLinks.querySelectorAll("a").forEach(link => {
      link.addEventListener("click", closeMenu);
    });

    document.addEventListener("click", event => {
      if (
        !navLinks.contains(event.target) &&
        !menuToggle.contains(event.target)
      ) {
        closeMenu();
      }
    });

    document.addEventListener("keydown", event => {
      if (event.key === "Escape") {
        if (document.documentElement.classList.contains("gkx-gate-locked") || document.documentElement.classList.contains("gkx-gate-pending")) {
          return;
        }
        closeMenu();
        menuToggle.focus();
      }
    });
  }

  /* =====================================================
     CURRENT YEAR
     ===================================================== */

  const currentYear = $("#currentYear");
  if (currentYear) {
    currentYear.textContent = new Date().getFullYear();
  }

  /* =====================================================
     PREVENT PAST APPOINTMENT DATES
     ===================================================== */

  const preferredDate = $("#preferredDate");

  if (preferredDate) {
    const today = new Date();
    const localDate = new Date(
      today.getTime() - today.getTimezoneOffset() * 60000
    ).toISOString().split("T")[0];

    preferredDate.min = localDate;
  }

  /* =====================================================
     WHATSAPP ENQUIRY FORM
     ===================================================== */

  const enquiryForm = $("#enquiryForm");

  if (enquiryForm) {
    enquiryForm.addEventListener("submit", event => {
      event.preventDefault();

      if (!enquiryForm.reportValidity()) return;

      const name = $("#customerName")?.value.trim() || "";
      const phone = $("#customerPhone")?.value.trim() || "";
      const serviceSelect = $("#serviceType");
      const service = serviceSelect?.selectedOptions[0]?.text || "";
      const date = $("#preferredDate")?.value || "";
      const message = $("#enquiryMessage")?.value.trim() || "";

      const language = document.documentElement.lang;

      const messageHeading = {
        en: "New Service Enquiry",
        mr: "नवीन सेवा चौकशी",
        hi: "नई सेवा पूछताछ"
      };

      const whatsappMessage = [
        "Hello Gurukrupa Xerox & Soham Multiservices!",
        "",
        "*" + (messageHeading[language] || messageHeading.en) + "*",
        "",
        "*Name:* " + name,
        "*Mobile:* " + phone,
        "*Service:* " + service,
        "*Preferred Visit Date:* " + (date || "Not specified"),
        "*Requirements:* " + message,
        "",
        "Please contact me regarding this enquiry."
      ].join("\n");

      const whatsappURL =
        "https://wa.me/919890715138?text=" +
        encodeURIComponent(whatsappMessage);

      window.open(whatsappURL, "_blank", "noopener,noreferrer");
    });
  }

  /* =====================================================
     ACCOUNT NAVIGATION SYNC + MANDATORY AUTHENTICATION GATE
     ===================================================== */
  const PUBLIC_ALLOWLIST_PAGES = new Set([
    "login.html",
    "register.html",
    "forgot-password.html",
    "policies.html",
    "download-app.html",
  ]);
  const STAFF_ONLY_PAGES = new Set(["admin.html"]);

  const gateCopy = {
    en: {
      org: "GURUKRUPA XEROX AND SOHAM MULTISERVICES",
      tagline: "Every Service. One Place.",
      title: "Customer Sign In Required",
      desc: "Sign in or create your customer account to browse services, upload print documents, track orders, and access your dashboard.",
      benefits: [
        "Upload PDF, JPG or PNG files and submit Print Online orders with live estimates.",
        "Track GKX/PAY order progress, PhonePe verification, and receipts anytime.",
        "Private account isolation with 7-day document protection and Gurukrupa AI support.",
      ],
      createAccount: "Create Account",
      loginBtn: "Existing Customer? Login",
      privacyLink: "Privacy Policy & Terms",
      forgotLink: "Forgot Password",
      appLink: "Download Android App",
      loadingTitle: "Verifying Your Session",
      loadingDesc: "Checking your Gurukrupa customer authentication securely. Please wait…",
      unavailableTitle: "Unable to Verify Account",
      retryBtn: "Retry Verification",
      suspendedTitle: "Account Access Restricted",
      switchAccountBtn: "Sign in with another account",
    },
    mr: {
      org: "गुरुकृपा झेरॉक्स अँड सोहम मल्टीसर्व्हिसेस",
      tagline: "प्रत्येक सेवा. एकाच ठिकाणी.",
      title: "ग्राहक साइन इन आवश्यक आहे",
      desc: "सेवा पाहण्यासाठी, प्रिंट दस्तऐवज अपलोड करण्यासाठी, ऑर्डर ट्रॅक करण्यासाठी आणि डॅशबोर्ड वापरण्यासाठी लॉगिन करा किंवा नवीन खाते तयार करा.",
      benefits: [
        "PDF, JPG किंवा PNG फाइल्स अपलोड करून अचूक दरासह ऑनलाइन प्रिंट ऑर्डर द्या.",
        "तुमच्या GKX/PAY ऑर्डरची स्थिती, पेमेंट पडताळणी आणि पावती कधीही पाहा.",
        "७ दिवसांच्या सुरक्षित स्टोरेजसह वैयक्तिक ग्राहक खाते आणि गुरुकृपा AI मदत.",
      ],
      createAccount: "नवीन खाते तयार करा",
      loginBtn: "आधीच खाते आहे? लॉगिन करा",
      privacyLink: "गोपनीयता धोरण व अटी",
      forgotLink: "पासवर्ड विसरलात?",
      appLink: "Android अॅप डाउनलोड करा",
      loadingTitle: "तुमचे खाते तपासत आहे",
      loadingDesc: "तुमची सुरक्षित लॉगिन स्थिती तपासली जात आहे. कृपया प्रतीक्षा करा…",
      unavailableTitle: "खाते पडताळणी होऊ शकली नाही",
      retryBtn: "पुन्हा प्रयत्न करा",
      suspendedTitle: "खाते प्रवेश मर्यादित",
      switchAccountBtn: "दुसऱ्या खात्याने साइन इन करा",
    },
    hi: {
      org: "गुरुकृपा ज़ेरॉक्स एंड सोहम मल्टीसर्विसेस",
      tagline: "हर सेवा। एक स्थान।",
      title: "ग्राहक साइन इन आवश्यक है",
      desc: "सेवाएँ देखने, प्रिंट दस्तावेज़ अपलोड करने, ऑर्डर ट्रैक करने और ग्राहक डैशबोर्ड खोलने के लिए लॉगिन करें या नया खाता बनाएँ।",
      benefits: [
        "PDF, JPG या PNG फ़ाइलें अपलोड करें और लाइव अनुमान के साथ ऑनलाइन प्रिंट ऑर्डर दें।",
        "GKX/PAY ऑर्डर स्टेटस, PhonePe सत्यापन और रसीद कभी भी देखें।",
        "7-दिन की सुरक्षित फ़ाइल गोपनीयता और गुरुकृपा AI सहायता के साथ निजी खाता।",
      ],
      createAccount: "नया खाता बनाएँ",
      loginBtn: "पहले से खाता है? लॉगिन करें",
      privacyLink: "गोपनीयता नीति और शर्तें",
      forgotLink: "पासवर्ड भूल गए?",
      appLink: "Android ऐप डाउनलोड करें",
      loadingTitle: "आपका सत्र सत्यापित हो रहा है",
      loadingDesc: "आपकी सुरक्षित लॉगिन स्थिति जांची जा रही है। कृपया प्रतीक्षा करें…",
      unavailableTitle: "खाता सत्यापित नहीं हो सका",
      retryBtn: "पुनः प्रयास करें",
      suspendedTitle: "खाता पहुँच प्रतिबंधित",
      switchAccountBtn: "दूसरे खाते से लॉगिन करें",
    },
  };

  let currentGateState = null;

  function resolveCurrentPageName() {
    const raw = (location.pathname.split("/").pop() || "index.html").toLowerCase();
    return raw === "" ? "index.html" : raw;
  }

  function buildGateRedirectQuery() {
    const curPage = resolveCurrentPageName();
    const qs = location.search || "";
    const target = `${curPage}${qs}`;
    const fallback = "dashboard.html";
    if (window.GKXAuth && typeof window.GKXAuth.safeRedirectTarget === "function") {
      const safe = window.GKXAuth.safeRedirectTarget(target, fallback);
      return `?redirect=${encodeURIComponent(safe)}`;
    }
    return `?redirect=${encodeURIComponent(curPage)}`;
  }

  function setBackgroundInert(locked) {
    const targets = document.querySelectorAll("body > *:not(#gkxAuthGateOverlay)");
    targets.forEach((el) => {
      if (locked) {
        if ("inert" in el) el.inert = true;
        el.setAttribute("aria-hidden", "true");
      } else {
        if ("inert" in el) el.inert = false;
        el.removeAttribute("aria-hidden");
      }
    });
  }

  function unlockProtectedPage() {
    currentGateState = null;
    document.documentElement.classList.remove("gkx-gate-pending", "gkx-gate-locked", "gkx-gate-error");
    setBackgroundInert(false);
    const existing = document.getElementById("gkxAuthGateOverlay");
    if (existing) existing.remove();
  }

  function updateAuthGateCopy(language) {
    const overlay = document.getElementById("gkxAuthGateOverlay");
    if (!overlay || !currentGateState) return;
    renderAuthGateOverlay(currentGateState.mode, currentGateState.message, language);
  }

  function syncThemeControls() {
    const next = document.documentElement.getAttribute("data-theme") === "dark" ? "dark" : "light";
    document.querySelectorAll(".theme-toggle, .gkx-gate-theme-btn").forEach((btn) => {
      const icon = btn.querySelector(".theme-toggle-icon") || btn;
      if (icon) icon.textContent = next === "dark" ? "☀" : "☾";
      btn.setAttribute("aria-label", next === "dark" ? "Switch to light mode" : "Switch to dark mode");
      btn.setAttribute("title", next === "dark" ? "Switch to light mode" : "Switch to dark mode");
    });
  }

  function renderAuthGateOverlay(mode, detailMessage = "", explicitLang) {
    currentGateState = { mode, message: detailMessage };
    const lang = ["en", "mr", "hi"].includes(explicitLang) ? explicitLang : getSavedLanguage();
    const copy = gateCopy[lang] || gateCopy.en;
    const redirectSuffix = buildGateRedirectQuery();
    const esc = (v) =>
      window.GKXAuth && typeof window.GKXAuth.escapeHtml === "function"
        ? window.GKXAuth.escapeHtml(v)
        : String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

    const root = document.documentElement;
    root.classList.remove("gkx-gate-pending", "gkx-gate-locked", "gkx-gate-error");
    if (mode === "loading") {
      root.classList.add("gkx-gate-pending");
    } else if (mode === "unavailable") {
      root.classList.add("gkx-gate-error");
    } else {
      root.classList.add("gkx-gate-locked");
    }
    setBackgroundInert(true);

    let overlay = document.getElementById("gkxAuthGateOverlay");
    if (!overlay) {
      overlay = document.createElement("div");
      overlay.id = "gkxAuthGateOverlay";
      overlay.className = "gkx-auth-gate";
      overlay.setAttribute("role", "dialog");
      overlay.setAttribute("aria-modal", "true");
      overlay.setAttribute("aria-labelledby", "gkxGateTitle");
      overlay.setAttribute("aria-describedby", "gkxGateDesc");
      document.body.appendChild(overlay);
    }

    const themeMode = document.documentElement.getAttribute("data-theme") === "dark" ? "dark" : "light";
    let bodyHtml = "";

    if (mode === "loading") {
      bodyHtml = `
        <h1 id="gkxGateTitle" class="gkx-auth-gate-title">${esc(copy.loadingTitle)}</h1>
        <p id="gkxGateDesc" class="gkx-auth-gate-desc">${esc(copy.loadingDesc)}</p>
        <div class="gkx-auth-gate-status" role="status" aria-live="polite">
          <div class="gkx-auth-spinner" aria-hidden="true"></div>
          <span>${esc(copy.loadingDesc)}</span>
        </div>
      `;
    } else if (mode === "unavailable") {
      bodyHtml = `
        <h1 id="gkxGateTitle" class="gkx-auth-gate-title">${esc(copy.unavailableTitle)}</h1>
        <p id="gkxGateDesc" class="gkx-auth-gate-desc">${esc(copy.desc)}</p>
        <div class="gkx-auth-gate-status is-error" role="alert">${esc(detailMessage || copy.unavailableTitle)}</div>
        <div class="gkx-auth-gate-actions">
          <button type="button" class="gkx-auth-gate-btn-primary" id="gkxGateRetryBtn">${esc(copy.retryBtn)}</button>
          <a href="login.html${redirectSuffix}" class="gkx-auth-gate-btn-secondary">${esc(copy.loginBtn)}</a>
        </div>
      `;
    } else if (mode === "suspended") {
      bodyHtml = `
        <h1 id="gkxGateTitle" class="gkx-auth-gate-title">${esc(copy.suspendedTitle)}</h1>
        <p id="gkxGateDesc" class="gkx-auth-gate-desc">${esc(copy.desc)}</p>
        <div class="gkx-auth-gate-status is-error" role="alert">${esc(detailMessage)}</div>
        <div class="gkx-auth-gate-actions">
          <a href="login.html${redirectSuffix}" class="gkx-auth-gate-btn-primary">${esc(copy.switchAccountBtn)}</a>
          <a href="register.html${redirectSuffix}" class="gkx-auth-gate-btn-secondary">${esc(copy.createAccount)}</a>
        </div>
      `;
    } else {
      bodyHtml = `
        <h1 id="gkxGateTitle" class="gkx-auth-gate-title">${esc(copy.title)}</h1>
        <p id="gkxGateDesc" class="gkx-auth-gate-desc">${esc(copy.desc)}</p>
        <ul class="gkx-auth-gate-benefits">
          ${copy.benefits.map((b) => `<li>${esc(b)}</li>`).join("")}
        </ul>
        <div class="gkx-auth-gate-actions">
          <a href="register.html${redirectSuffix}" class="gkx-auth-gate-btn-primary" data-gate-register>${esc(copy.createAccount)}</a>
          <a href="login.html${redirectSuffix}" class="gkx-auth-gate-btn-secondary" data-gate-login>${esc(copy.loginBtn)}</a>
        </div>
      `;
    }

    overlay.innerHTML = `
      <div class="gkx-auth-gate-card">
        <div class="gkx-auth-gate-toolbar">
          <div class="gkx-gate-lang-group" role="group" aria-label="Choose language">
            <button type="button" class="gkx-gate-lang-btn${lang === "en" ? " is-active" : ""}" data-gate-lang="en">EN</button>
            <button type="button" class="gkx-gate-lang-btn${lang === "mr" ? " is-active" : ""}" data-gate-lang="mr">मराठी</button>
            <button type="button" class="gkx-gate-lang-btn${lang === "hi" ? " is-active" : ""}" data-gate-lang="hi">हिन्दी</button>
          </div>
          <button type="button" class="gkx-gate-theme-btn" id="gkxGateThemeBtn" aria-label="${themeMode === "dark" ? "Switch to light mode" : "Switch to dark mode"}" title="${themeMode === "dark" ? "Switch to light mode" : "Switch to dark mode"}">${themeMode === "dark" ? "☀" : "☾"}</button>
        </div>

        <div class="gkx-auth-gate-brand">
          <div class="gkx-auth-gate-logo-wrap">
            <img src="assets/gurukrupa-favicon.png" alt="Gurukrupa Xerox logo" width="52" height="52">
          </div>
          <p class="gkx-auth-gate-org">${esc(copy.org)}</p>
          <span class="gkx-auth-gate-tagline">${esc(copy.tagline)}</span>
        </div>

        ${bodyHtml}

        <nav class="gkx-auth-gate-links" aria-label="Public information and recovery links">
          <a href="policies.html">${esc(copy.privacyLink)}</a>
          <a href="forgot-password.html">${esc(copy.forgotLink)}</a>
          <a href="download-app.html">${esc(copy.appLink)}</a>
        </nav>
      </div>
    `;

    overlay.querySelectorAll("[data-gate-lang]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const nextLang = btn.getAttribute("data-gate-lang");
        if (nextLang) {
          applyLanguage(nextLang);
          document.querySelector(`#gkxAuthGateOverlay [data-gate-lang="${nextLang}"]`)?.focus();
        }
      });
    });

    const themeBtn = overlay.querySelector("#gkxGateThemeBtn");
    if (themeBtn) {
      themeBtn.addEventListener("click", () => {
        const next = document.documentElement.getAttribute("data-theme") === "dark" ? "light" : "dark";
        document.documentElement.setAttribute("data-theme", next);
        try { localStorage.setItem("gurukrupa-theme", next); } catch (_) {}
        syncThemeControls();
      });
    }

    const retryBtn = overlay.querySelector("#gkxGateRetryBtn");
    if (retryBtn) {
      retryBtn.addEventListener("click", () => {
        verifyAndEnforceGate();
      });
    }

    if (!overlay._gkxTrapBound) {
      overlay._gkxTrapBound = true;
      overlay.addEventListener("keydown", (event) => {
        if (event.key !== "Tab") return;
        const focusable = [...overlay.querySelectorAll('a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])')];
        if (!focusable.length) return;
        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first.focus();
        }
      });
    }

    const primaryFocus = overlay.querySelector("[data-gate-register], #gkxGateRetryBtn, .gkx-auth-gate-btn-primary");
    if (primaryFocus && document.activeElement && !overlay.contains(document.activeElement)) {
      primaryFocus.focus();
    }
  }

  function hasAnyStoredAuthToken() {
    try {
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (k && k.startsWith("sb-") && k.endsWith("-auth-token") && localStorage.getItem(k)) {
          return true;
        }
      }
    } catch (_) {}
    return false;
  }

  function hasValidSessionHint() {
    if (window.GKXAuth && typeof window.GKXAuth.hasValidLocalSessionHint === "function") {
      return window.GKXAuth.hasValidLocalSessionHint();
    }
    return hasStoredAuthSession();
  }

  function isAuthCallbackUrl() {
    return (
      location.hash.includes("access_token=") ||
      location.search.includes("code=") ||
      location.hash.includes("type=") ||
      location.search.includes("type=")
    );
  }

  async function verifyAndEnforceGate(options = {}) {
    const curPage = resolveCurrentPageName();

    if (STAFF_ONLY_PAGES.has(curPage)) return;

    // Handle password-recovery auth callbacks forwarded to homepage cleanly
    if (curPage === "index.html" && (location.hash.includes("type=recovery") || location.search.includes("type=recovery"))) {
      location.replace("forgot-password.html" + location.search + location.hash);
      return;
    }

    const isPublicPage = PUBLIC_ALLOWLIST_PAGES.has(curPage);
    const hasHint = hasValidSessionHint();
    const shouldShowLoadingModal = !isPublicPage && !options.background && !hasHint && (hasAnyStoredAuthToken() || isAuthCallbackUrl());

    if (isPublicPage) {
      unlockProtectedPage();
    } else if (shouldShowLoadingModal) {
      // Only show "Verifying Your Session" when actually refreshing an expired token or exchanging an auth callback
      renderAuthGateOverlay("loading");
    }

    if (!window.GKXAuth || typeof window.GKXAuth.verifyAuthorizedSession !== "function") {
      window._gkxIsAuthenticated = false;
      updateAccountNavLink(false, getSavedLanguage());
      if (!isPublicPage) {
        renderAuthGateOverlay("unavailable", gateCopy[getSavedLanguage()]?.unavailableTitle || "Authentication library failed to load.");
      }
      return;
    }

    const authState = await window.GKXAuth.verifyAuthorizedSession({ force: Boolean(options.force) });
    const isAuthenticated = authState.status === "authenticated";
    window._gkxIsAuthenticated = isAuthenticated;
    updateAccountNavLink(isAuthenticated, getSavedLanguage());

    try {
      const client = window.GKXAuth.getClient();
      if (!window._gkxNavAuthHooked) {
        window._gkxNavAuthHooked = true;
        client.auth.onAuthStateChange((event, session) => {
          const signedIn = Boolean(session?.user);
          if (event === "SIGNED_OUT") {
            window.GKXAuth.clearVerifiedCache?.();
          }
          window._gkxIsAuthenticated = signedIn;
          updateAccountNavLink(signedIn, getSavedLanguage());
          const pageNow = resolveCurrentPageName();
          const protectedNow = !PUBLIC_ALLOWLIST_PAGES.has(pageNow) && !STAFF_ONLY_PAGES.has(pageNow);
          if (event === "SIGNED_OUT" && protectedNow) {
            renderAuthGateOverlay("gate");
          } else if ((event === "SIGNED_IN" || event === "TOKEN_REFRESHED") && protectedNow && document.getElementById("gkxAuthGateOverlay")) {
            verifyAndEnforceGate({ force: true, background: true });
          }
        });
      }
      if (!window._gkxStorageSyncHooked) {
        window._gkxStorageSyncHooked = true;
        window.addEventListener("storage", (event) => {
          if (!event.key || !/^sb-.*-auth-token$/.test(event.key)) return;
          window.GKXAuth.clearVerifiedCache?.();
          const pageNow = resolveCurrentPageName();
          const protectedNow = !PUBLIC_ALLOWLIST_PAGES.has(pageNow) && !STAFF_ONLY_PAGES.has(pageNow);
          if (!event.newValue) {
            window._gkxIsAuthenticated = false;
            updateAccountNavLink(false, getSavedLanguage());
            if (protectedNow) renderAuthGateOverlay("gate");
          } else if (protectedNow) {
            verifyAndEnforceGate({ force: true, background: true });
          }
        });
        document.addEventListener("visibilitychange", () => {
          if (document.visibilityState !== "visible") return;
          const pageNow = resolveCurrentPageName();
          if (PUBLIC_ALLOWLIST_PAGES.has(pageNow) || STAFF_ONLY_PAGES.has(pageNow)) return;
          if (!document.getElementById("gkxAuthGateOverlay")) {
            verifyAndEnforceGate({ background: true });
          }
        });
      }
    } catch (_) {}

    if (isPublicPage) return;

    if (authState.status === "authenticated") {
      unlockProtectedPage();
      return;
    }
    if (authState.status === "unavailable") {
      renderAuthGateOverlay("unavailable", authState.reason);
      return;
    }
    if (authState.status === "suspended") {
      renderAuthGateOverlay("suspended", authState.reason);
      return;
    }
    renderAuthGateOverlay("gate");
  }

  window._gkxIsAuthenticated = hasValidSessionHint();
  updateAccountNavLink(window._gkxIsAuthenticated, getSavedLanguage());
  verifyAndEnforceGate({ background: hasValidSessionHint() });

  // Shared numeric digit guard for public mobile inputs
  document.querySelectorAll('input[name="mobile"], input#mobile, input#phone, input#customerPhone').forEach(input => {
    input.addEventListener("input", () => {
      input.value = input.value.replace(/\D/g, "").slice(0, 10);
    });
  });

});



/* FINAL SITE-WIDE THEME CONTROL */
(function () {
  var root = document.documentElement;
  function setTheme(mode) {
    var next = mode === "dark" ? "dark" : "light";
    root.setAttribute("data-theme", next);
    document.querySelectorAll(".theme-toggle").forEach(function (btn) {
      var icon = btn.querySelector(".theme-toggle-icon");
      if (icon) icon.textContent = next === "dark" ? "☀" : "☾";
      btn.setAttribute("aria-label", next === "dark" ? "Switch to light mode" : "Switch to dark mode");
      btn.setAttribute("title", next === "dark" ? "Switch to light mode" : "Switch to dark mode");
    });
  }
  var initial = "light";
  try { initial = localStorage.getItem("gurukrupa-theme") || "light"; } catch (e) {}
  setTheme(initial);
  function attach() {
    document.querySelectorAll(".theme-toggle").forEach(function (btn) {
      if (btn.getAttribute("data-theme-listener") === "yes") return;
      btn.setAttribute("data-theme-listener", "yes");
      btn.addEventListener("click", function (event) {
        event.preventDefault();
        var next = root.getAttribute("data-theme") === "dark" ? "light" : "dark";
        setTheme(next);
        try { localStorage.setItem("gurukrupa-theme", next); } catch (e) {}
      });
    });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", attach);
  else attach();
})();
