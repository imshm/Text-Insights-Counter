import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import {
  characterFrequency, countSyllables, countText, findHtml, readability, readingSeconds, wordFrequency,
} from '../../extension/lib/counting.js';
import { topWords } from '../../extension/lib/words.js';
import { filterText } from '../../extension/lib/filters.js';

/** One test per row: [text, expected number]. */
function table(name, rows) {
  describe(name, () => {
    for (const [text, expected] of rows) {
      test(`${JSON.stringify(text)} has ${expected}`, () => assert.equal(countText(text)[name], expected));
    }
  });
}

table('characters', [
  ['', 0],
  ['Hello', 5],
  ['a b', 3],
  ['a\nb', 3],
  ['a\r\nb', 3],
  ['👍', 1],
  ['👍🏽', 1],
  ['👩‍👩‍👧', 1],
  ['🇮🇳', 1],
  ['❤️', 1],
  ['e\u0301', 1],
  ['हिंदी', 2],
  ['“Hi” – it’s €5…', 15],
]);

table('charactersNoSpaces', [
  ['', 0],
  ['a b\nc', 3],
  ['  ', 0],
  ['👍 👍', 2],
]);

table('whitespace', [
  ['', 0],
  ['a b\n c\t', 4],
  ['a\u00a0b', 1],
]);

table('words', [
  ['', 0],
  ['   ', 0],
  ['Hello world', 2],
  ['  two   words  ', 2],
  ["don't", 1],
  ['a well-known fact', 3],
  ['3.14', 1],
  ['me@example.com', 1],
  ['C++', 1],
  ['tea - or coffee', 3],
  ['wait — what', 2],
  ['the dog—a big one—barked', 6],
  ['Great 🎉', 1],
  ['यह एक वाक्य है।', 4],
  ['これはペンです。', 4],
  ['สวัสดีครับ', 2],
]);

table('sentences', [
  ['', 0],
  ['...', 0],
  ['Hello world', 1],
  ['Hello. World.', 2],
  ['this is one. this is two.', 2],
  ['Really?! Yes!!!', 2],
  ['Dr. Smith came home.', 1],
  ['Mr. and Mrs. Brown met Prof. Lee.', 1],
  ['Mt. Everest is high.', 1],
  ['J. K. Rowling wrote it.', 1],
  ['George W. Bush spoke.', 1],
  ['So do I. Then we left.', 2],
  ['This is plan B. Then we left.', 2],
  ['Use it, e.g. at home.', 1],
  ['Use it on a weekday, i.e. Monday.', 1],
  ['We bought milk etc. and left.', 1],
  ['We bought milk etc. Then we left.', 2],
  ['The U.S. Army came.', 1],
  ['He lives in the U.S. The weather is fine.', 2],
  ['We meet at 5 p.m. on Monday.', 1],
  ['We meet at 5 p.m. Bring water.', 2],
  ['See No. 5 and Fig. 3.', 1],
  ['No. I do not.', 2],
  ['It costs 3.14 euros.', 1],
  ['Version 2.0 is out. Get it.', 2],
  ['See example.com for more.', 1],
  ['Open https://example.com/?q=1 now.', 1],
  ['Wait... what?', 1],
  ['Wait... What?', 2],
  ['So… yes.', 1],
  ['He said "Stop." Then he left.', 2],
  ['"Stop!" he said.', 1],
  ['Great! 🎉', 1],
  ['1. Buy milk\n2. Buy bread', 2],
  ['A title\nThen the text. It goes on.', 3],
  ['Here is a line that goes\non in the next line.', 1],
  ['first part\n\nsecond part', 2],
  ['यह एक वाक्य है। यह दूसरा है।', 2],
  ['क्या यह सच है? हाँ।', 2],
  ['डॉ. शर्मा आए।', 1],
  ['你好。今天天气很好！是吗？', 3],
  ['مرحبا. كيف حالك؟', 2],

  // text that was broken into lines of the same width: emails, PDF files
  ['Hello Anna,\nThe meeting with the people from the\nLondon office is moved to Monday, because\nMr. Smith is ill and can not travel to\nBerlin this week. See you!', 3],
  ['The meeting about the new budget with the team of\nAnna is moved to next week, because the people from\nLondon can not come before that. Please tell the\nOthers about it.', 2],
  ['यह एक बहुत लंबा वाक्य है जो एक किताब से आया है और\nजिसमें हर पंक्ति लगभग उतनी ही लंबी है जितनी पहली\nपंक्ति थी।', 1],
  ['Der neue Plan wurde gestern in der Sitzung von der\nLeitung des Hauses vorgestellt und danach in einer\nRunde besprochen.', 1],
  ['Milk\nEggs\nBread', 3],
  ['Buy two bottles of milk\nCall the plumber about the kitchen sink\nWrite to Tom\nPay the bill for the water', 4],

  // short forms
  ['The office is on Main St. It opens at nine.', 2],
  ['We saw St. John there.', 1],
  ['The latency is 5 ms. The limit is 10 ms.', 2],
  ['Ms. Brown is here.', 1],
  ['Vitamin C. Good for you.', 2],
  ['She has a Ph.D. in biology.', 1],
  ['He got his B.Sc. in 2010 and his M.Sc. later.', 1],
  ['Smith et al. (2020) found it.', 1],
  ['We meet on Mon. at 5.', 1],
  ['I like the sun. It is warm.', 2],
  ['एम.एस. धोनी आए।', 1],
  ['डॉ. ए.पी.जे. अब्दुल कलाम यहाँ थे।', 1],
  ['वह 5 कि.मी. दूर है।', 1],
  ['यह रु. 500 है।', 1],
  ['Am 3. Oktober 1990 war es so.', 1],
  ['Das ist z. B. für uns gut, d. h. nicht schlecht.', 1],
  ['Hunde, Katzen usw. sind Tiere.', 1],
  ['El Sr. García llegó.', 1],
  ['La Sra. López vive en EE. UU. desde 2010.', 1],
  ['Mme. Curie est ici.', 1],
  ['Он родился в 1990 г. в Москве.', 1],

  // the languages share their lists, so one must not break another
  ['He is my ex. She left.', 2],
  ['Prenez un fruit, p. ex. une pomme.', 1],
  ['Compra fruta, p. ej. Manzanas de aquí.', 1],
  ['The wall is 2 m. It is white.', 2],
  ['The gap is 5 mm. We can close it.', 2],
  ['M. Dupont et MM. Martin et Petit sont ici.', 1],
  ['It is a gem. We keep it.', 2],
  ['Das kostet 5 Mio. Euro.', 1],
  ['Frau Dr. med. Weber kommt um 44 v. Chr. in Rom vor.', 1],
  ['La clase empieza a las 5 p. m. y termina tarde.', 1],
  ['La clase empieza a las 5 p. m. Trae tu libro.', 2],
  ['Vivió en EE.UU. durante años.', 1],
  ['Paul Smith et H. G. Wells sont là.', 1],
  ['Prof. Dr. h.c. mult. Meier kommt.', 1],
  ['Dr.-Ing. Weber und Dipl.-Ing. Braun kommen.', 1],

  // found by a review: what an earlier version of these lists did wrong
  ["Please talk to HR. They will help you.", 2],
  ["I opened a PR. Can you review it?", 2],
  ["I met Phil. He was very kind.", 2],
  ["The drive takes 1 hr. We leave at six.", 2],
  ["She forgot her med. Now she feels sick.", 2],
  ["This is my friend Nat. She lives next door.", 2],
  ["She plays for the FA. They won twice.", 2],
  ["Please add OBS. We need it to stream.", 2],
  ["The package came from the mgr. He signed it.", 2],
  ["I called HR.\nThey said no.", 2],
  ["be there in 5 min. bring some snacks", 2],
  ["wait a min. i am coming", 2],
  ["i saw max. he looked tired", 2],
  ["she works for the cia. he does not", 2],
  ["Never mind. 5 minutes later he was back.", 2],
  ["Work on your abs. 3 sets are enough.", 2],
  ["Sit down at the tab. 5 more minutes.", 2],
  ["Are you coming? – yes, in a minute.", 2],
  ["DR. SMITH CAME HOME. HE WAS TIRED.", 2],
  ["Meet at 7 p.m. Friday at the cafe.", 1],
  ["The meeting is at 5 p.m. EST. Please dial in early.", 2],
  ["Rent is Rs. 5000 per month.", 1],
  ["Ticket ka price Rs. 500 hai. Paise bhej do.", 2],
  ["The recipe needs 2 oz. of butter. Melt it first.", 2],
  ["Global warming is a serious problem.1 Many scientists agree.", 2],
  ["J’ai pris le RER. Il était en retard.", 2],
  ["Mi banco es ING. Tiene buena app.", 2],
  ["Moro em Curitiba, PR. Aqui faz frio.", 2],
  ["Falei com a Ilma. Ela concorda.", 2],
  ["Tenho dez. 3 são azuis.", 2],
  ["Chegamos em 3 dez. 2026 e ficamos.", 1],
  ["Sie arbeitet in der PR. Er ist Lehrer.", 2],
  ["Mein Nachbar heißt Phil. Er ist nett.", 2],
  ["Bitte antworte per Tel. Danke!", 2],
  ["Der Umsatz stieg auf 5 Mio. Das ist ein Rekord.", 2],
  ["Der Schaden liegt bei 3 Mrd. Die Stadt braucht Hilfe.", 2],
  ["Das sind 200 Tsd. Mehr gibt es nicht.", 2],
  ["Die Stadt zahlt 3 Mio. Euro.", 1],
  ["Im 19. Jahrhundert gab es viele Fabriken.", 1],
  ["Ich gehe in die 10. Klasse.", 1],
  ["Der 2. Weltkrieg endete 1945.", 1],
  ["Sie wurde zum 3. Mal Meisterin.", 1],
  ["Der Kurs geht vom 3. bis 5. Mai.", 1],
  ["Am 3. und 4. Mai ist frei.", 1],
  ["Am 24.12. feiern wir Weihnachten. Alle kommen.", 2],
  ["Heute ist Montag, der 3. Okt. 2025.", 1],
  ["Er ist 5. Das ist noch klein.", 2],
  ["»Komm her!« Dann ging er weg.", 2],
  ["Die Lampe hat 60 W. Das reicht.", 2],
  ["Es gab Äpfel, Birnen u.a. Danach gab es Kaffee.", 2],
  ["Wir wohnen in der Bahnhofstr. 12 in Berlin.", 1],
  ["Sie ist bei der Meier GmbH & Co. KG in Köln.", 1],
  ["Das kostet inkl. MwSt. 119 Euro. Der Versand ist gratis.", 2],
  ["Fr. Müller kommt mit dem Zug.", 1],
  ["Kaiser Wilhelm II. regierte lange in dem Land.", 1],
  ["\"बेटा, खाना खा लो।\"\n\"नहीं माँ।\"\n\"क्यों?\"\n\"भूख नहीं है।\"", 4],
  ["“नमस्ते!”\n“नमस्ते, कैसे हो?”\n“मैं ठीक हूँ।”", 3],
  ["\"तुम कहाँ हो?\" \"मैं घर पर हूँ।\"", 2],
  ["“नमस्ते।”\nराम अंदर आया।", 2],
  ["“मेहनत करो।” यह बात सच है। हम सब जानते हैं।", 3],
  ["“तुम कहाँ जा रहे हो?” माँ ने पूछा। राहुल चुप रहा।", 2],
  ["“你好！”\n“你好吗？”", 2],

  ["No, I don't. Maybe later.", 2],
  ["I can't. Please help me.", 2],
  ["That is Anna's. Give it back.", 2],
  ["No, I don’t. Maybe later.", 2],
  ["'Dr. Smith is here.' That was all.", 2],
  ["Voir l’art. 3 du code.", 1],
  ["Selon l'art. 5, c’est permis.", 1],
  ["«Dr. Smith is here.»", 1],
  ["«M. Dupont est là.»", 1],
  ["»Dr. Weber kommt.«", 1],
  ["J. A. Smith came home.", 1],
  ["C. I. Lewis wrote it.", 1],
  ["S. Das is here.", 1],
  ["M. Le Pen est là.", 1],
  ["J.-P. Martin est là.", 1],
  ["He is 6 ft. tall. His brother is taller.", 2],
  ["Bake it for 20 min. at 180 degrees.", 1],
  ["Add 1 tsp. salt and 2 tbsp. sugar.", 1],
  ["The film is 2 hr. long. I liked it.", 2],
  ["Mide 5 cm. de largo.", 1],
  ["The max. speed is 50.", 1],
  ["The room is for max. 12 people.", 1],
  ["The bag weighs 5 kg. it is heavy", 2],
  ["TATA MOTORS LTD. is a big company.", 1],
  ["He lives in San Jose, CA. The weather is nice there.", 2],
  ["DR. Smith came home.", 1],
  ["I have MS. It is not easy.", 2],
  ["Martin Luther King JR. was born in 1929.", 1],
  ["\"What a day!\" I said. \"Let's go home.\"", 2],
  ["\"Where is it?\" Tom asked. Nobody answered.", 2],
  ["\"I am tired.\" Tom asked her to sit.", 2],
  ["Me gusta el mar. 3 veces al año voy.", 2],
  ["That was years ago. 5 people came.", 2],
  ["Nació el 5 de ago. 2020 en Lima.", 1],
  ["Wait a sec. 5 more minutes.", 2],
  ["Ver cap. 3 del libro.", 1],
  ["Mind. 18 Jahre alt.", 1],
  ["Ruf an: Tel. +49 30 1234.", 1],
  ["Siehe § 5 Abs. 3 und Abb. 2.", 1],
  ["Am 15. kommt meine Oma. Wir backen Kuchen.", 2],
  ["Wir treffen uns am 5. Kommst du auch?", 2],
  ["Heute ist der 3. Wir fahren los.", 2],
  ["I am 5. He is 6.", 2],
  ["i am 15. i like music", 2],
  ["Hi im 19. Nice to meet you.", 2],
  ["Bitte antworten Sie bis zum 15. Viele Grüße", 2],
  ["Wir öffnen um 9 Uhr (Mo. bis Fr.).", 1],
  ["Das ist am Mo. 12. Januar.", 1],
  ["Wir sehen uns am Fr. Danach gehen wir essen.", 2],
  ["Er studierte an der Univ. Wien.", 1],
  ["Papst Johannes Paul II. war Pole. Er reiste viel.", 2],
  ["They die in Act II. It is sad.", 2],
  ["Questo libro è mio. Non toccarlo!", 2],
  ["\"आप कैसे हैं? मैं ठीक हूँ।\" उसने कहा। फिर वह चला गया।", 3],
  ["राम ने कहा, “चलो।” सीता ने कहा, “नहीं।”", 2],
  ["मैंने कल श्री. गुप्ता से बात की। वे बहुत खुश थे।", 2],

  ["He works at Infosys Pvt. Ltd. in Pune.", 1],
  ["Smt. Sharma met Asst. Professor Rao.", 1],
  ["The Govt. of India said so.", 1],
  ["It is run by the Govt. We all know that.", 2],
  ["He did his B.Tech. in 2015. Now he works.", 2],
  ["M/s. Gupta Traders sent it.", 1],
  ["We live at 12 Main St., Apt. 4, in Boston.", 1],
  ["I went there with Max. 5 days later we left.", 2],
  ["Section A.1 General rules.", 1],
  ["Step.1 Open the app.", 1],
  ["See Ex.5 Show that it is true.", 1],
  ["Tél. : 01 23 45 67 89. Appelez-nous.", 2],
  ["Kaiser Wilhelm I. war alt.", 1],
  ["So do I. We all do.", 2],
  ["Er lebte im 3. Jh. v. Chr. in Rom.", 1],
  ["MR. DAS CAME HOME.", 1],

  // found with texts that people of six languages could have written
  ["- Buy milk and bread for the weekend\n- Call mum", 2],
  ["1. Buy milk and bread for the weekend\n2. Call mum", 2],
  ["• No tax on income up to twelve lakh rupees\n• New seats for students\n• Farmers get more credit", 3],
  ["✅ Free delivery in the whole country\n✅ Easy returns for a month", 2],
  ["a) the first thing to do\nb) the second thing to do", 2],
  ["Present: Carter, Wong, Miller, O'Neill\nApologies: Singh", 2],
  ["Pls store enough water. Thank you\nRavi", 3],
  ["Monday to Wednesday: full day available\nThursday: leave\nFriday: half day", 3],
  ["Grado en Turismo, Málaga, 2016\nInglés", 2],
  ["Grado en Turismo, Universidad de Málaga, 2016\nMáster en Dirección Hotelera, Barcelona, 2018\nInglés", 3],
  ["सोम से शनि: सुबह 9 से रात 8 तक\nरवि बंद", 2],
  ["शुद्ध देसी घी, 1 लीटर – मात्र ₹649\nआज ही लें!", 2],
  ["• दूध तीन लीटर और दही आधा किलो\n• घी", 2],
  ["milk\neggs\nbread", 3],
  ["te aviso\ngracias", 2],
  ["no puedo\nmañana te cuento", 2],
  ["i went home\nand slept", 1],
  ["things to buy:\nmilk", 2],
  ["Hola 🙄\n¿vas?", 2],
  ["Paula\nwww.example.com", 2],
  ["Ana\nana@example.com", 2],
  ["Ana Lima\ninstagram.com/ana", 2],
  ["The new library opens on Monday and everybody is\nwelcome to come. There will be tea, cake and some\nmusic for the children.\n\nThe old building was closed in May after the fire in\nLondon Road. It will not open again.", 4],
  ["Wir haben genug Milch, Etc.\n2. Brot", 2],
  ["Romero, S. L.\n2016: Hotel", 2],
  ["Great 😂 See you tomorrow.", 2],
  ["mast 😂 Kal aana.", 2],
  ["Thanks :) See you soon", 2],
  ["Happy Birthday 🎂 Rahul!", 1],
  ["I ❤️ New York in May", 1],
  ["🎉 Happy Birthday to you", 1],
  ["Ja. »Ja.«", 2],
  ["»Ja«, sagte er. »Gut.«", 2],
  ["Er ging. »Halt!«, rief sie. »Bleib!«", 3],
  ["Viens ! dit-il.", 1],
  ["— Qui est là ? demanda-t-il.", 1],
  ["— Viens ! dit Paul.", 1],
  ["\"रुको!\" वह फुसफुसाया।", 1],
  ["\"रुको!\" उसने आवाज़ दी।", 1],
  ["P.S. It rained.", 1],
  ["PS. It rained.", 1],
  ["He works at Miller Bros. Inc. now.", 1],
  ["Mohd. Ali met Md. Rafiq.", 1],
  ["के. एल. राहुल और पी. वी. सिंधु आए।", 1],
  ["ए. पी. जे. अब्दुल कलाम आए।", 1],
  ["हाँ जी. मैं आ रहा हूँ.", 2],
  ["Im 18. und 19. Jahrhundert war das so.", 1],
  ["Die 5. und 6. Klasse fährt mit.", 1],
  ["Im 1. Jahr und im 2. Schuljahr.", 1],
  ["Mo.–Fr. 9 bis 18 Uhr", 1],
  ["Mo. – Fr. 9 bis 18 Uhr", 1],
  ["So. zu", 1],
  ["So. geschlossen", 1],
  ["Das dauert 5 Std. und 20 Min. Danach ist Pause.", 2],
  ["Kundennr. 7, Best.-Nr. 77 und Kl. 3", 1],
  ["Four th. 6 pendant une heure.", 1],
  ["Tapis, dim. 90 x 60 cm, larg. 30 cm", 1],
  ["Sac à dos, 25 L. Neuf.", 2],
  ["In 1995 W. Brown left.", 1],
  ["Trabalhei lá de mar. 2019 a dez. 2022.", 1],
  ["Loja Sol Ltda. | Recife", 1],
  ["Rua das Flores, 12, apto. 32, bl. 2", 1],

  // found with a second round of new texts
  ["Neben der bekannten Honigbiene leben in Mitteleuropa mehrere hundert\nArten von Wildbienen. Die meisten von ihnen bilden keine Staaten,\nsondern leben allein.\n\nSchon kleine Maßnahmen können helfen, etwa ein Stück offener\nBoden, heimische Blumen oder ein Bündel hohler Stängel im Garten.", 3],
  ["sie auch bei kühlem Wetter fliegen. Nach Schätzungen von Berger et al.\n(2018) steigt der Ertrag im Obstbau um bis zu 20 %, wenn neben\nHonigbienen auch wilde Arten vorkommen. Dennoch werden die Tiere\nin der Praxis oft übersehen.", 3],
  ["Berger et al.\n(2018)", 1],
  ["Liebe Eltern,\nam Donnerstag entfällt die 6. Stunde.", 2],
  ["Hallo,\ndanke!", 2],
  ["Bom dia, Dra. Helena,\nsegue o exame.", 2],
  ["Hi Anna,\nthank you for the cake.", 2],
  ["Dear Phil,\nplease call me.", 2],
  ["In the morning,\nwe left.", 1],
  ["Liebe ist schön,\naber schwer.", 1],
  ["JONAS\n(setzt sich)\nVielleicht schläft er.", 3],
  ["He came home (the old\none) and slept.", 1],
  ["1.1. Leia o edital.\n1.2. Assine.", 2],
  ["2.1.3. Read this.", 1],
  ["Tomo vitamina C. Durmo cedo.", 2],
  ["Moro no bloco B. Você vem?", 2],
  ["Er ist in Klasse B. Sie auch.", 2],
  ["It came from the State Govt. \"Most of it is done,\" he said.", 2],

  ["हमारे विद्यालय में पिछले सप्ताह वार्षिक खेल दिवस बहुत धूमधाम से\nमनाया गया।", 1],
  ["आज का मौसम\nदिल्ली में तेज़ बारिश हुई।", 2],
  ["राम घर गया | वह सो गया |", 2],
  ["मेरा प्रिय खेल क्रिकेट है| मैं रोज़ खेलता हूँ||", 2],
  ["नाम | उम्र | शहर", 1],
  ["वह उठी... और चली।", 1],
  ["मैं... मैं नहीं जानता।", 1],
  ["बहुत थक गया हूँ... कल बात करते हैं", 2],
  ["प्रश्न 1. पौधे अपना भोजन कैसे बनाते हैं?", 1],
  ["पाठ 2. जल", 1],
  ["Question 1. What is it?", 1],
  ["Step 2. Mix the flour.\nStep 3. Bake it.", 2],
  ["Kapitel 3. Der Wald", 1],
  ["We are at step 2. Now we mix.", 2],
  ["Le vent se lève sur la plaine,\nLes blés se courbent doucement,\nEt la lumière s'enfuit.", 1],
  ["Flat 302, Shanti Apartments,\nGomti Nagar, Lucknow", 2],
  ["Yours sincerely,\nAnna", 2],
  ["The HR Manager,\nBrightline Infotech Pvt. Ltd.,\nHyderabad", 3],
  ["Department of Computer Science,\nUniversity of Delhi", 2],
  ["Le prix de la journée est fixé à 14 euros par enfant, transport\ncompris. Si cette somme pose un problème, parlez-en à la direction :\nune solution sera trouvée en toute discrétion.", 2],

  [":D Then we left.", 1],
  ["\n:D Then we left.", 1],
  ["We won :D Then we left.", 2],
  ["things to do\na)", 2],
  ["है| ठीक है।", 2],

  // what the new rules did wrong at first
  ["He weighs 80 kg. 5 years ago it was 60.", 2],
  ["I ran 5 km. 3 friends came with me.", 2],
  ["It takes 1 hr. 30 min. to get there.", 1],
  ["He is 5 ft. 3 in. tall.", 1],
  ["The baby weighs 7 lb. 5 oz. now.", 1],
  ["We close at 6 p.m. Sunday is our day off.", 2],
  ["We meet at 10 a.m. Monday in the park.", 1],
  ["My trip to 🇫🇷 France and 🇩🇪 Germany was great.", 1],
  ["ALL OUR SHOPS ARE CLOSED TODAY BECAUSE OF THE BAD WEATHER AND\nTHE ROADS ARE NOT SAFE.", 1],
  ["MILK\nEGGS", 2],
  ["You can find all the details at\nhttps://example.com/help and then call us.", 1],
  ["Paula Romero\nhttps://example.com/paula\npaula@example.com", 3],
  ["He yelled \"Fire!\" Everyone screamed and ran.", 2],
  ["\"How are you? Where is it?\" Tom asked.", 2],
  ["She said \"Wait!\" I said no.", 2],

  ["Happy Birthday 🎉 Rahul Sharma", 1],
  ["I love you 😘 Mom and Dad", 1],
  ["Happy Diwali 🪔 Rahul and Priya", 1],
  ["Meet me at 📍 Connaught Place at five.", 1],
  ["We love 🍕 Pizza Hut and nothing else.", 1],
  ["Call 📞 Mr Sharma today.", 1],
  ["Love it 😀 Thanks a lot", 2],
  ["Voll lustig 😂 Wann kommst du?", 2],
  ["i ran 5 km. on monday i will run 10.", 2],
  ["i slept 8 hrs. and i am still tired.", 2],
  ["I bought a new cap. 10 dollars only.", 2],
  ["Ver el cap. 3 del libro.", 1],
  ["\"Fire!\" People cried and ran.", 2],
  ["\"Fire!\" Tom cried.", 1],
  ["\"मुझे जाना है।\" उसने मुझसे कुछ नहीं कहा।", 2],
  ["The meeting next week will be held in the office of our partner in\nBerlin.", 1],
  ["मैं कल दिल्ली जा रहा हूँ और वहाँ से\nमुंबई जाऊँगा। फिर घर।", 2],
  ["Pls check if you are able to log in\nThanks", 2],

  // offices and schools in India, and film scripts
  ["He studies in a Govt. High School.", 1],
  ["Ref. No. 118", 1],
  ["Ref. No.: EDU/2023/118", 1],
  ["PTM for Std. VII will be held on 12/07.", 1],
  ["The meeting for Std. 7 is on Monday.", 1],
  ["The Dy. Commissioner came.", 1],
  ["Ans. The sun.", 1],
  ["Q3. What is a verb?", 1],
  ["He shouted at the ref. The game was over.", 2],
  ["Wir brauchen 5 Std. Danach ist Schluss.", 2],
  ["INT. KITCHEN - NIGHT", 1],
  ["EXT. PARK - DAY", 1],

  // typing mistakes, and lists in small letters
  ["I dont like it.Please help", 2],
  ["I am fine.I am at home.Please call me.", 3],
  ["What?No way!Really", 3],
  ["We were in Paris.It was nice.", 2],
  ["Node.js and Booking.Com are names.", 1],
  ["Dr.Smith and Mr.Brown came.", 1],
  ["Use System.Out.Println here.", 1],
  ["Write to anna.Smith@example.com today.", 1],
  ["See www.Example.Com for more.", 1],
  ["Open example.com/a.Then for more.", 1],
  ["It is on Yahoo!Mail now.", 1],
  ["1.Buy milk\n2.Call mum", 2],
  ["Shopping list:\nmilk\neggs\nbread", 4],
  ["To do:\ncall mum\nbuy milk", 3],
  ["I never thought\nthat he would come.", 1],
  ["The new law comes\ninto force in May.", 1],

  // what can stand directly behind the end mark
  ['Paris is the capital of France.[1] It has two million people.[2][3] The city is old.', 3],
  ['I love it.😀 So good.', 2],
  ['他说：“你好。”然后走了。', 1],
]);

table('paragraphs', [
  ['', 0],
  ['\n\n', 0],
  ['One', 1],
  ['One\n\nTwo', 2],
  ['One\nTwo\n', 2],
]);

describe('syllables', () => {
  const words = {
    the: 1, make: 1, whole: 1, smile: 1, queue: 1, jumped: 1, boxes: 2, table: 2, people: 2, wanted: 2, houses: 2,
    agree: 2, being: 2, quiet: 2, happy: 2, water: 2, idea: 3, area: 3, radio: 3, video: 3, beautiful: 3, created: 3,
    animal: 3, employee: 3, played: 1, eyes: 1, something: 2, every: 2, business: 2, changes: 2, reading: 2, sentence: 2, paragraph: 3, information: 4, university: 5,
  };
  for (const [word, expected] of Object.entries(words)) {
    test(`${word} has ${expected}`, () => assert.equal(countSyllables(word), expected));
  }
});

describe('readability', () => {
  test('is empty without words', () => {
    assert.equal(readability(''), null);
    assert.equal(readability(' ... '), null);
  });
  test('gives easy text a high score and hard text a low one', () => {
    const easy = readability('The cat sat on the mat. The dog ran to the cat. They had fun.');
    const hard = readability('Institutional accountability necessitates comprehensive organisational transparency, notwithstanding considerable administrative complications.');
    assert.ok(easy.ease > 90, `easy text got ${easy.ease}`);
    assert.ok(hard.ease < 10, `hard text got ${hard.ease}`);
    assert.ok(easy.grade < hard.grade);
  });
  test('does not count commas and full stops as part of a word', () => {
    assert.equal(readability('Hello, world!').wordLength, 5);
  });
  test('gives no score to a text that is not in Latin letters, the formula is made for English', () => {
    assert.equal(readability('यह एक लंबा वाक्य है जो बहुत सारे शब्दों से बना है।'), null);
  });
});

describe('character frequency', () => {
  const found = characterFrequency('Aab, é 🎉🎉 12 “x”');
  const of = (group) => Object.fromEntries(found[group].map(({ item, count }) => [item, count]));
  test('letters, big and small together, with accents', () => assert.deepEqual(of('letters'), { a: 2, b: 1, é: 1, x: 1 }));
  test('every kind of punctuation', () => assert.deepEqual(of('punctuation'), { ',': 1, '“': 1, '”': 1 }));
  test('an emoji stays in one piece', () => assert.deepEqual(of('symbols'), { '🎉': 2, 1: 1, 2: 1 }));
  test('Hindi letters are letters', () => assert.deepEqual(characterFrequency('कक').letters, [{ item: 'क', count: 2 }]));
});

describe('finding HTML', () => {
  test('counts tags', () => assert.equal(findHtml('<p class="a">Hi <b>you</b></p><br/>').tags, 5));
  test('a comparison is not a tag', () => assert.equal(findHtml('if a < b and c > d').tags, 0));
  test('an address or a type in a program is not a tag', () => {
    assert.equal(findHtml('See <https://example.com/page> or <me@example.com>').tags, 0);
    assert.equal(findHtml('List<String> and Map<K, V>').tags, 0);
    assert.equal(findHtml('<my-button>Go</my-button>').tags, 2);
  });
  test('counts every kind of code block', () => {
    assert.equal(findHtml('<code>a</code> ```b``` <pre>c</pre>').codeBlocks, 3);
    assert.equal(findHtml('<code class="js">a</code>').codeBlocks, 1);
    assert.equal(findHtml('<pre><code>a</code></pre>').codeBlocks, 1);
  });
});

describe('top words', () => {
  const words = (text) => topWords(text).map(({ item, count }) => `${item} ${count}`);
  test('the most used first, big and small letters together', () => assert.deepEqual(words('Cat, dog. cat! "Dog" (cat) bird'), ['cat 3', 'dog 2', 'bird 1']));
  test('without the and and, and without their short forms', () => assert.deepEqual(words("The cat and the dog. It's a cat, isn't it? I don’t know."), ['cat 2', 'dog 1', 'know 1']));
  test('numbers alone are not words that say something', () => assert.deepEqual(words('2024 was 100 good'), ['good 1']));
  test('US, WHO and IT are not us, who and it', () => assert.deepEqual(words('The US and the WHO tell us about IT. It is who we are.').sort(), ['IT 1', 'US 1', 'WHO 1', 'tell 1']));
  test("can't and won't are common words, too", () => assert.deepEqual(words("I can't and I won't sing"), ['sing 1']));
  test('Hindi words stay whole', () => assert.deepEqual(words('किताब, किताब।'), ['किताब 2']));
});

test('reading time', () => {
  assert.equal(readingSeconds(300, 200), 90);
  assert.equal(readingSeconds(0, 200), 0);
  assert.equal(readingSeconds(1, 200), 1);
});

describe('the quick way and the exact way agree', () => {
  const exact = new Intl.Segmenter('en', { granularity: 'grapheme' });
  test('for characters of every kind next to each other', () => {
    const pool = ['a', 'é', ' ', '\n', '’', '“', '—', '…', '€', '™', '©', '\u00ad', '\u0301', '\u200d', '\ufe0f', '👍', '🇮', '🇳', 'क', 'ि', '한', '1', '\u20e3', '\t'];
    let seed = 7;
    const next = () => { seed = (seed * 16807) % 2147483647; return seed; };
    for (let round = 0; round < 3000; round += 1) {
      const text = Array.from({ length: 1 + (next() % 8) }, () => pool[next() % pool.length]).join('');
      assert.equal(countText(text).characters, [...exact.segment(text)].length, JSON.stringify(text));
    }
  });
});

describe('strange texts of 1 MB do not hang', () => {
  const size = 1024 * 1024;
  const fill = (piece) => piece.repeat(Math.ceil(size / piece.length)).slice(0, size);
  const texts = {
    'only dashes': fill('-'), 'only full stops': fill('.'), 'full stops with spaces': fill('. '), 'only line breaks': fill('\n'), 'only spaces': fill(' '),
    'one endless word': fill('a'), 'a letter, then marks': `a${fill('!')}b`, 'open tags': fill('<a '), 'open code': fill('<pre><code>'), 'fences': fill('``` '),
    'open quotes': fill('"a. '), 'apostrophes': fill("it'"), 'short forms': fill('e.g. '), 'emoji': fill('👩‍👩‍👧 '), 'emoji without spaces': fill('😂'), 'emoji and capital letters': fill('a 😂 B c '), 'smileys': fill(':) '), 'speech': fill('"a!" Tom B. C. '), 'dialogue': fill('— a! b\n'), 'short lines': fill('milk\n'), 'addresses': fill('a.a.a.a.a.a.a.a.a.a.a.a.a.a.a.a.a.a.a.a.\n'), 'dates': fill('der 3. 4. '), 'missing spaces': fill('ab.Cd'), 'lists after a colon': fill('a:\nb\nc\n'), 'colons': fill('A:\nb:\n'), 'dots and a Hindi line': `${fill('.')} क\nकमल यहाँ है।`, 'signs and a line': `${fill('!a')} the\nHouse is big. ${fill('(')}\n${fill('a@')}`, 'Chinese': fill('今天天气很好。'), 'commas without words': fill(' , '),
  };
  for (const [name, text] of Object.entries(texts)) {
    test(name, () => {
      const start = performance.now();
      const counts = countText(text);
      const words = wordFrequency(text);
      readability(text, words, counts.sentences);
      topWords(text, words);
      characterFrequency(text);
      findHtml(text);
      filterText(text, { punctuation: true, numbers: true, commonWords: true });
      const ms = performance.now() - start;
      assert.ok(ms < 10_000, `took ${Math.round(ms)} ms`);
    });
  }
});
