# MoneyNoted को Play Store पर डालने से पहले बाकी काम

स्थिति: 21 नवम्बर 2026, version 0.3.2 / build 24.

अपडेट: नीचे बताई गई background-location समस्या अब code में हल कर दी गई है। Popup
और transaction details में Add current location है। नई capture approximate
foreground permission से user के tap पर होती है। Background और precise-location
permissions हट गई हैं। बाकी sections में उस बदलाव की वजह और शेष publishing काम हैं।

Privacy policy बनाई जा चुकी है। इसमें support email
`satyamlearnings@gmail.com` और फोन `+91 9548149557` है। पूरा text app के
Settings → Privacy policy में offline पढ़ा जा सकता है। HTML copy
`public/privacy.html` और पढ़ने योग्य Markdown copy `docs/PRIVACY_POLICY.md` में है।

Settings → Payment detection → Show payment popups का अलग switch जोड़ दिया गया
है। यह automatic popup रोकता है। SMS detection चालू होने और Android से message
मिलने पर transaction फिर भी save होता है। Notifications Android की अलग setting
पर निर्भर हैं। Notification पर जानबूझकर tap करने और manual preview से review
खुल सकता है। App lock की सुरक्षा अलग से लागू रहती है।

इन बदलावों से Google की approval अपने आप नहीं मिलती। नीचे वे काम हैं जो अभी
बाकी हैं।

## 1. Privacy policy के लिए सार्वजनिक URL

अभी policy हमारे project और app में उपलब्ध है। Play Console में ऐसा HTTPS link
देना है जिसे कोई भी बिना login, बिना विशेष permission और बिना file download किए
पढ़ सके। Mac पर चल रहा `127.0.0.1` URL आपके computer का local address है; Google
या दूसरे users उसे खोल नहीं सकते।

HTML file तैयार है। उसे hosting पर डालकर वास्तविक public URL बनाना बाकी है।
उस page में tracking script, form या external asset नहीं है। Hosting provider
page खोलने वाले व्यक्ति की सामान्य connection information अपने स्तर पर process
कर सकता है; policy में यह बात बताई गई है। अपना paid domain लेना आवश्यक नहीं,
लेकिन चुनी गई hosting और publisher account की website requirements देखनी होंगी।

आगे location, backup, analytics या cloud sync बदलें तो policy का text भी बदलना
होगा। Policy और app में अलग-अलग बात लिखना सही नहीं होगा।

## 2. Production signing: app की असली पहचान

Android हर installed app की digital signature देखता है। उससे वह पहचानता है कि
नई update उसी app की भरोसेमंद अगली version है। अभी हमारी preview app template
की Android Debug key से signed है। वह development/testing के लिए है और public
release के लिए सही key नहीं है।

हमें private production upload key बनानी है, उसे GitHub से बाहर सुरक्षित रखना
है, और Play App Signing configure करना है। Google वितरण के समय app-signing key
से APK sign करता है; upload key हमारी भेजी हुई bundle की पहचान के काम आती है।
ये दो अलग जिम्मेदारियाँ हैं।

App Bundle (`.aab`) बन जाना और उसका Play upload के योग्य signed होना अलग बातें
हैं। अभी bundle बनती है, लेकिन signing अभी भी debug वाली है। यह code/build
configuration का सुधार है; इससे transaction calculation बदलने की जरूरत नहीं।

## 3. आपके मौजूदा records को सुरक्षित तरीके से ले जाना

आपके फोन वाली app की signature debug key की है। नई store app की signing identity
अलग होने पर Android उसी package के ऊपर सामान्य update रोक सकता है। यह Android
की सुरक्षा है। इसे दूर करने के लिए current app uninstall करने से उसके local
records और app-private encryption keys हट सकते हैं। अभी cloud recovery नहीं है।

इसलिए production signing पर जाने से पहले सुरक्षित export/import बनाना और test
करना चाहिए। उदाहरण: पुरानी app से password-protected backup, फिर नई app में
उसी password से import। Password और exported data को सुरक्षित संभालना होगा।
सिर्फ database file copy करना पर्याप्त नहीं होगा, क्योंकि उसकी encryption key
पुरानी installation के Android Keystore में है।

यह backup/import feature अभी इस बदलाव में नहीं बनाया गया है। अपने records
बचाने के लिए current phone app uninstall या उसका storage clear न करें।

## 4. Background location: बंद app भी location क्यों ले रही है?

अभी location option चालू और आवश्यक Android permissions होने पर SMS आते ही app
एक location estimate लेने की कोशिश करती है, भले उस समय कोई दूसरी app खुली हो।
यह लगातार tracking नहीं है, लेकिन Android/Google के लिए background location
का उपयोग है।

Google चाहता है कि यह access app के मुख्य काम के लिए जरूरी हो और user को साफ
समझ आए। MoneyNoted खर्च save कर सकती है, भले location न मिले। इसीलिए पहली release
में background location का औचित्य कमजोर पड़ सकता है; यह हमारा risk assessment
है, Google की पहले से हुई rejection नहीं।

हमारी सिफारिश: automatic background location हटाएँ और transaction details में
Add current location का optional button दें। User app खोलकर button दबाए, तभी
location ली जाए। उस location को जोड़ने का समय दिखाएँ, ताकि बाद में जोड़ी गई
location को पुराने payment का प्रमाण न समझा जाए।

इस बदलाव का मतलब: payment/SMS recording अपने आप जारी रहेगी, लेकिन बिना user
action के location नहीं जुड़ेगी। सिर्फ permission की एक line हटाना काफी नहीं;
receiver, capture code और Settings का व्यवहार भी साथ बदलना होगा।

यह बदलाव version 0.3.2 में पूरा है। Popup expand करके या transaction details में
button दबाने पर location ली जाती है। SMS आते ही location नहीं ली जाती। Permission
या location न मिलने पर payment फिर भी save होता है। Policy भी इस नए behaviour
से मिलाई गई है। Foreground disclosure और अंतिम device testing फिर भी जरूरी हैं।

## 5. SMS exception: यह हमारे app का मुख्य approval point है

SMS permission से sensitive messages तक पहुँच मिल सकती है। इसलिए user से Android
permission मिलना ही Play Store approval नहीं है। Google को भी बताना है कि
MoneyNoted को incoming SMS क्यों चाहिए और वह जानकारी का उपयोग कैसे करती है।

Google की सूची में SMS-based money management/budgeting का exception है। हमारा
काम उसी दिशा में है। फिर भी specific app, disclosure, listing और declaration
की review Google करेगी।

हम submission के लिए demonstration तैयार कर सकते हैं: consent screen, supported
payment message, saved entry, popup on/off और manual review। इसमें sample data
इस्तेमाल करेंगे; असली bank details या OTP दिखाने की जरूरत नहीं। Description में
साफ लिखेंगे कि app supported bank SMS से खर्च track करती है। सभी banks के हर
message को पहचानने या bank से payment verify करने का दावा नहीं करेंगे।

यह तैयारी हम payment से पहले कर सकते हैं। वास्तविक Play permission review के
लिए developer account और submission की प्रक्रिया चाहिए। उसकी approval पहले से
गारंटी नहीं की जा सकती।

## 6. Personal या Organisation account

अभी यह तय करना है कि MoneyNoted किस publisher identity से जाएगी। Google financial
products/services के लिए Organisation account की जरूरत बताता है, और उसकी
परिभाषा money management तक जाती है। केवल app offline है, इसलिए Personal account
चलेगा—यह मान लेना सुरक्षित नहीं है। सही route पहले स्पष्ट करना चाहिए।

अगर Organisation account आवश्यक हो तो business identity, D-U-N-S, website और
contact verification जैसे काम होंगे। D-U-N-S का standard आवेदन free है, लेकिन
business और identity documents की तैयारी अलग विषय है। Developer account fee
US$25 एक बार लगती है; उससे business registration या किसी अन्य service की लागत
अपने आप cover नहीं होती।

## 7. Warnings, dependencies और final device testing

पिछले preflight में पाँच Android lint errors ठीक किए गए थे। Release lint अब
zero errors के साथ pass होती है। बाकी warnings को अलग-अलग देखना है। 38 warnings
का मतलब 38 security vulnerabilities नहीं है, लेकिन उन्हें बिना जाँच के hide
भी नहीं करना चाहिए।

दो high-severity dependency findings compatible updates से हट चुकी हैं। Production
npm scan में उस समय zero reported advisories थीं। Development की lint tooling
में एक moderate issue कई package entries में report हुआ था। उसे supported
toolchain update से resolve/review करना बाकी है। केवल npm scan से native Android
libraries, runtime behaviour या हर possible attack की जाँच नहीं होती।

Final production build को वास्तविक Android devices पर भी जाँचना है: SMS/location/
notification permissions मना करना, app lock, interrupted saves, process restart,
duplicate messages, popup बंद करके capture, और notification से review। Emulator
और unit tests उपयोगी evidence हैं; वे हर phone की guarantee नहीं हैं।

## 8. Store forms और closed testing

Submission में Data safety, financial-features declaration, content/age rating,
ads status, support contact और screenshots actual app से मेल खाने चाहिए। यह भी
स्पष्ट करना है कि local processing, support correspondence और user के Maps link
खोलने जैसी actions में जानकारी कहाँ जाती है।

अगर नया Personal account लागू होता है, तो वर्तमान Google rule के अनुसार कम से
कम 12 testers को लगातार 14 दिन closed test में opted-in रहना होगा। उसके बाद
production access के लिए आवेदन होता है; 14 दिन पूरे होना automatic approval
नहीं है। Organisation account की स्थिति अलग हो सकती है, इसलिए account type
पहले तय करना जरूरी है।

## आधिकारिक संदर्भ

- [Privacy policy requirements](https://support.google.com/googleplay/android-developer/answer/10144311?hl=en)
- [Android app signing](https://developer.android.com/studio/publish/app-signing)
- [Background location](https://support.google.com/googleplay/android-developer/answer/9799150?hl=en)
- [SMS exception](https://support.google.com/googleplay/android-developer/answer/10208820?hl=en)
- [Account types](https://support.google.com/googleplay/android-developer/answer/13634885?hl=en)
- [Financial services definition](https://support.google.com/googleplay/android-developer/answer/9876821?hl=en)
- [Closed testing](https://support.google.com/googleplay/android-developer/answer/14151465?hl=en)
