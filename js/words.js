// Everything people say face to face. One file, so another language can be added later.
// A step is a line of text, [gesture, text], or { ask: [[answer, steps, remember?, warmth?]] }. Warmth adds up in T.isti and is never shown.
// Steps that do something: { take: kind } the person goes for the parcel, { wait: true } until it is here, { give: true } it goes into our hands.
// { see: true } the person looks at the parcel on the table, { pay: true } the delivery is settled and the money is ours.
// lv: hearts or stars needed. free: does not count as the one subject between two deliveries. Gestures: yes, laugh, shrug, thanks.
// c: G (state of the trip), T (what this person already told us), storm, hour, cargo (name of the cargo that starts or ends here)
// What there is between us, by our own answers: 'yaxin', 'dost', or nothing decided yet
const tie = T => [T.hiss, T.gozle].includes('dost') ? 'dost' : [T.cavab, T.aramiz].find(v => v === 'yaxin' || v === 'dost') || '';
// One love at a time: whoever hears "I love you" first has our heart, with the other it goes on as a friendship
const sure = T => !!T && [T.hiss, T.gozle].includes('sevgi'), loves = (c, id) => sure(c.G.told?.[id]);
const tieL = c => loves(c, 'meteo') ? 'dost' : tie(c.T), tieA = c => loves(c, 'baytar') ? 'dost' : tie(c.T);
const mood = c => tieL(c) === 'yaxin' && sure(c.T) ? 'sevgi' : tieL(c) || ((c.T.isti || 0) > 1 ? 'isti' : '');
const HELLO = {
  isti: ['Salam, şəhərli. Yol necə idi?', 'Gəldin? Çaydanı indicə sobaya qoymuşam.', 'Motorun səsindən tanıdım. Bir silindri küsüb, deyəsən.', 'Üstün-başın qardır. Keç, isin.'],
  dost: ['Salam, dost. Nə var, nə yox?', 'Gəl, gəl. Bu gün danışmağa adam tapmamışam.', 'Yaxşı ki gəldin. Keçi ilə söhbət tutmur.'],
  sevgi: ['Gəldin. Qapını bağla, isti qaçmasın.', 'Səni görəndə yorğunluğum yadımdan çıxır. Sonra qayıdır.', 'Motorunu körpüdən tanıdım. Çay qoydum.', 'Əlin soyuqdur. Ver bura.', 'Şəhərli, bu gün gec gəldin. Saymıram, elə-belə deyirəm.', 'Dayan, saçında qar var. Yaxşı, qalsın.'],
  yaxin: ['Gəldin, şəhərli. Mən də yola baxırdım.', 'Bu gün üç inək, bir keçi, bir də sən. Günüm düzəldi.', 'Gecikdin. Çay soyudu, təzəsini dəmlədim.', 'Dayan, papağın əyilib... İndi yaxşıdır.'],
};
// What stands next to the name in a conversation: hearts for a love story, stars for a friendship, five at most.
// The fifth heart waits for the player's own choice later in the story.
const HEART = ['yeni tanış', 'tanış', 'dostcanlı', 'yaxın', 'çox yaxın', 'birlikdə'], STAR = ['yeni tanış', 'tanış', 'dostcanlı', 'dost', 'yaxın dost', 'ən yaxın dost'];
// Deliveries open an event, the event opens the heart. GATE: how many deliveries the event of each heart waits for.
// Second: the hand and the ointment. Third: the talk about the parents (stands in for the night call until that mission exists).
// Fourth: her question. Fifth: the confession, or the scene of friends.
export const GATE = { 2: 5, 3: 15, 4: 28, 5: 45 };
// Never runs out: a quiet quarter of an hour by the stove, once between two deliveries. It warms us through.
// grandmother's kətə goes to whoever we give it to, one each
const kete = (who, q, warm, steps) => ({ id: 'kete', free: true, q, when: c => c.G.kete > 0 && !c.job, begin: c => { c.G.kete--; (c.G.ketePay ||= []).push(who); if (warm) c.T.isti = (c.T.isti || 0) + warm; }, steps });
// flowers from Solmaz's shop: n name, p price
export const BLOOMS = { qerenfil: { n: 'Qərənfil', p: 3 }, nergiz: { n: 'Nərgiz buketi', p: 8 }, dibcek: { n: 'Çiçəkli dibçək', p: 15 }, qizilgul: { n: 'Qızılgül', p: 20 } };
// Given in a conversation, to one person once in seven days. R: a kind → what is said the first time it is brought, any → otherwise, tez → too soon.
// It stands in their room afterwards (flowers.js). fav: the one they love. Stars and hearts do not open from it, warmth grows.
const gift = (who, q, fav, R) => ({ id: 'gul', free: true, again: true, q, when: c => !!c.G.gul && !c.job && c.hand !== true, steps: c => {
  const { G, T } = c, k = G.gul; if (T.gulgun !== undefined && G.day - T.gulgun < 7) return [R.tez]; const N = T.guller ||= {}, first = !N[k]; N[k] = (N[k] || 0) + 1; T.gulgun = G.day; G.gul = ''; (G.vaza ||= {})[who] = { k, day: G.day }; T.isti = (T.isti || 0) + (k === fav ? 2 : 1); c.gave?.();
  if (first && R[k]) return R[k](c); const A = R.any, n = Object.values(N).reduce((a, b) => a + b, 0); return [A[n % A.length]];
} });
const GIFT = {
  baytar: gift('baytar', 'Bu, sənə.', 'dibcek', {
    dibcek: () => ['Dibçək? Yaşayan?', { ask: [['Dedilər, kəsilmiş güldən xoşlanmırsan.', ['Kim dedi? Solmaz. O qadın adamın içini oxuyur.']], ['Adını sən qoy.', [['laugh', 'Adı var artıq. Cəmil. Sorma, baxan kimi bildim.']]]] }, ['thanks', 'Piştaxtada qalsın. Gələn heyvanlar yeməsə, əlbəttə.']],
    qizilgul: c => loves(c, 'meteo') ? ['Qızılgül? Mənə?', ['laugh', 'Dost qızılgülü. Yaxşı, qəbul edirəm. Aylinə də apar, yoxsa radioda deyəcəyəm.']] : ['Qızılgül...', { ask: [['Solmaz dedi, zarafat etməyim.', ['Onda etmə. Mən də etmirəm.']], ['Yaraşdı sənə.', [['laugh', 'Xalatıma it tükü yapışıb. Amma yaxşı, yaraşsın.']]]] }, ['thanks', 'Su tapım. Bir də nəfəs.']],
    any: [['thanks', 'Yenə gül? Xəstələrim qısqanacaq.'], 'Bura qoyuram, hər içəri girən əvvəl onu görsün.', ['laugh', 'Pişik artıq iyləyir. Bir saat ömrü var, ya da sevgi başlayıb.']],
    tez: 'Əvvəlki hələ dayanıb, bax. Bunu başqasına apar, o da sevinsin.' }),
  meteo: gift('meteo', 'Aşağıdan sənə bir şey gətirmişəm.', 'nergiz', {
    nergiz: () => ['Sarıdır.', { ask: [['Dedilər, yuxarıda günəş azdır.', ['Üç saat on bir dəqiqə. Bu gün ölçmüşəm. İndi bir az çox oldu.']], ['Yolda donmasın deyə çantada saxladım.', [['yes', 'Mənfi on səkkizdə nərgiz. Bunu jurnala yazıram.']]]] }, ['thanks', 'Cihazların yanına qoyuram. Onlar da bir dəfə gözəl şey ölçsün.']],
    qizilgul: c => loves(c, 'baytar') ? ['Qızılgül? Fara, ünvanı səhv salmısan.', ['laugh', 'Zarafat edirəm. Dostdan da qızılgül olar. Laləyə demərəm.']] : ['Buna proqnozum yox idi.', { ask: [['Yaxşı proqnozdur, ya pis?', ['Təzyiq qalxır, səma açılır. Özün hesabla.']], ['Bəzən xəbərdarlıqsız gəlir.', [['laugh', 'Belə havanı sevirəm. Az olur.']]]] }, ['thanks', 'Gecə növbəsində ona baxacağam. Yola yox. Yaxşı, yola da.']],
    any: [['thanks', 'Bura rəng gəlib. Divarlar çaşıb qaldı.'], 'Külək soruşsa, deyəcəyəm, yaz tez gəlib.', 'Bunun yanında cihazlar da isti göstərir. Yalan deyir, amma xoşdur.'],
    tez: 'Birincisi hələ durur, hər səhər yoxlayıram. Bunu aşağıda kiməsə ver.' }),
  nene: gift('nene', 'Bu, sənindir, nənə.', 'qerenfil', {
    qerenfil: c => ['...', 'Bu gün bazar ertəsidir?', { ask: [
      c.G.told?.gul?.bazarertesi ? ['Babamın qərənfilidir. Solmaz saxlayıb.', ['Saxlayıb? Hələ də?', 'Qırx il soruşmadım, hansı yolla gedir. Qərənfili görəndə bilirdim ki, uzağa.']] : ['Yox. Elə-belə aldım.', ['Elə-belə. Baban da belə deyirdi.', 'Qırx il elə-belə. Hər həftə bir dənə.']],
      ['Xoşuna gəldi?', [['yes', 'Gəldi, bala. Gözümə toz düşüb, sən baxma.']]] ] }, ['thanks', 'Radionun yanına qoyuram. Onun yeri oradır, həmişə ora olub.']],
    qizilgul: () => ['Vay. Bunu mənə verirsən, yoxsa yolda məşq edirsən?', { ask: [['Sənə, nənə.', [['laugh', 'İnandım. O birinə də belə de, düz üzünə baxıb.']]], ['Bir az da məşq.', [['laugh', 'Əlini titrətmə. Bir də papağını çıxart, gül verəndə.']]]] }],
    any: [['thanks', 'Ev bəzəndi. Qonşu gəlsə, deyəcəyəm, nəvəm alıb.'], 'Suyuna bir çimdik qənd atıram. Baban inanmırdı, amma işləyir.', 'Pulunu mənə xərcləmə... Yox, ver, ver, qoyum.'],
    tez: 'Birincisi solmayıb hələ. Bunu kimə istəyirsən, ona apar. Mən bilmirəm kimə, amma apar.' }),
  restoran: gift('restoran', 'Gülnar xala, bu, sizədir.', 'qizilgul', {
    qizilgul: c => ['Mənə? Sən idin? Hər ay qapıya qoyan?', { ask: [['Yox, mən birinci dəfədir verirəm.', c.G.told?.gul?.qizilgul ? [['shrug', 'Gülürsən. Nəsə bilirsən. Yaxşı, demə, tort bişirəndə özün deyəcəksən.']] : ['Onda o kimdir? Otuz nəfər yazmışam, birini sildim.']], ['Hansı qapıya?', ['Heç. Külək gətirir. Ayda bir dəfə, saplağı lentlə bağlı.']]] }, ['thanks', 'Otuz ildir, hamıya boşqab verirəm. Əlimə bir şey verən olmur. Otur, şorba məndən.'], { run: x => x.treat?.('sorba', true) }],
    any: ['Gül yeyilmir, niyə xərcə düşürsən? Ver bura, qaba qoyum.', ['thanks', 'Piştaxta gözəlləşdi. Bu gün hamı duzdan şikayət etməyəcək.'], 'Bu da menyuya düşsün. Baxmaq pulsuz.'],
    tez: 'Birini vermisən, yerindədir. Bunu cavan birinə apar, mən bişirəndən sonra iyləyərəm.' }),
  aptek: gift('aptek', 'Bu, sizin üçündür.', 'nergiz', {
    nergiz: () => ['Altı ləçək. Bunda da altı. Bunda da.', { ask: [['Hamısında altıdır?', [['yes', 'Hamısında. Nəhayət, kimsə qaydaya əməl edir.']]], ['Saymadan da gözəldir.', [['laugh', 'Gözəldir. Sayandan sonra əmin oldum.']]]] }, ['thanks', 'Suyunu hər gün doqquzda dəyişəcəyəm. Beş dəqiqə tez.']],
    any: [['thanks', 'Resept yazmamışdım, amma kömək edir. Gündə üç dəfə baxmaq.'], 'Çox sağ olun. Yerini ölçdüm, tam ortadır.', 'Öskürən də gəlib gülümsəyir. Dərman az satılacaq, eybi yox.'],
    tez: 'Əvvəlki gülün hələ iki günü var, hesablamışam. Bunu başqasına verin.' }),
  xestexana: gift('xestexana', 'Bu, sizin üçündür.', 'nergiz', {
    nergiz: () => ['Nərgiz Nərgizə?', { ask: [['Solmaz dedi, səhv salmaram.', [['laugh', 'Salmadınız. Otuz səkkiz ildir bu adı daşıyıram, çiçəyini birinci dəfə alıram.']]], ['Oxşayırsınız.', [['laugh', 'İkimiz də qarda ayaq üstə dururuq. Qəbul edirəm.']]]] }, ['thanks', 'Masaya qoyuram. İynədən qorxanlar buna baxsın.']],
    any: [['thanks', 'Dərman iyinin içində gül iyi. Bunu ölçməyə cihazım yoxdur.'], 'Çox sağ olun. Xəstələr məndən əvvəl gülü soruşacaq.', 'Bu gecə növbəni ikimiz çəkirik, mən və bu.'],
    tez: 'Birinci gül hələ tərk edilməyib, vəziyyəti yaxşıdır. Bunu başqasına aparın.' }),
};
const sit = (q, lines) => ({ id: 'otur', lv: 5, again: true, q, begin: c => { c.G.warm = 100; c.G.cozy = Math.max(c.G.cozy || 0, 1); c.T.oturdu = (c.T.oturdu || 0) + 1; }, steps: c => { const L = lines(c); return L[((c.T.oturdu || 1) - 1) % L.length]; } });
const QONAQ_A = {
  sevgi: [
    ['Otur. Efirə iyirmi dəqiqə var, hamısı bizimdir.', ['laugh', 'On doqquz. Danışdım, bir dəqiqəsi getdi.']],
    ['Pişiyi qaldırma, o tərəfdə otur.', 'Gördün? İndi ikiniz də isinirsiniz.'],
    ['İşığı söndürürəm. Pəncərədən yol görünsün.', 'Bu gecə heç kimi saymıram. Hamı evindədir.'],
    ['Qələmin səsini eşidirsən? Təzyiq düzdür.', ['yes', 'Sən gələndə həmişə düz olur. Təsadüfdür, yazmıram.']],
    ['Çiynini ver, gözümü bir az yumum.', 'Telefon çalsa, de ki, hava yaxşıdır.'],
  ],
  dost: [
    ['Otur. Divar da darıxıb səndən.', ['laugh', 'Üç ildir məni dinləyir, bir az da səni dinləsin.']],
    ['Çay burada, peçenye orada. Pişikdən qoru.', ['shrug', 'Gec dedim. Biri getdi.']],
    ['Teleskopu aya tutmuşam. Bax, mən hesabatı yazım.', 'Nə gördün? Heç kim? Yaxşı, hər şey yerindədir.'],
    ['Bir az susaq. Mən bütün günü danışmışam.', 'Yaxşı idi. Sağ ol.'],
  ],
  cov: [['Otur, bu gecə yol yoxdur.', 'Külək qülləni yırğalayır, bizə isə çay düşür.'], ['Efiri açıq saxlayıram. Sən sobaya bax.', ['yes', 'İki nəfər olanda çovğun qısa çəkir.']]],
};
const QONAQ_H = {
  adi: [
    ['Otur, bala. Çay süzüm.', 'Danışmaq lazım deyil. Yola baxaq.'],
    ['Ayağını sobaya uzat. Çəkmən su içindədir.', ['laugh', 'Baban da elə oturardı. Döşəmədə izi qalıb.']],
    ['Çörəyi böl, pendiri mən gətirim.', ['yes', 'Yol adamı ac danışmaz.']],
    ['Eşidirsən? Öküz də susdu.', ['shrug', 'Qonaq olanda özünü ağıllı aparır.']],
    ['Bu gün işim çox idi. Yaxşı ki oturmağa bəhanə gəldi.', 'Bir stəkan da iç. O biri iş qaçmır.'],
  ],
  cov: [['Otur. Bu havada adam qonaqdan buraxılmaz.', 'Tövlənin qapısını bağlamışam. Bizimki də bağlıdır.'], ['Bir odun da at sobaya.', 'Külək qoca kimidir. Deyinib yorulacaq.']],
};
const QONAQ = {
  sevgi: [
    ['Otur. Göy stəkan yerindədir.', 'Danışma, soba danışır. Qulaq as.'],
    ['Çəkməni çıxar, ayağını sobaya tərəf uzat.', ['laugh', 'Corabın deşikdir. Nənənə demirəm.']],
    ['Mən bunları yazıb qurtarım, sən otur.', ['yes', 'Yanımda olanda tez yazıram. Səbəbini bilmirəm.']],
    ['Çiynin buzdur. Yaxın otur.', 'Belə. İndi nə yol var, nə iş.'],
    ['Pəncərəyə bax. Qar elə yağır, elə bil tələsmir.', ['shrug', 'Biz də tələsmirik.']],
    ['Bu gün heç kim zəng etməyib. Sən gətirdin bu sakitliyi.', ['laugh', 'Sus, eşidərlər.']],
  ],
  dost: [
    ['Otur. Çay hazırdır, söhbət yoxdur.', ['laugh', 'Dostun yaxşısı da budur.']],
    ['O kresloda keçi yatırdı. Silmişəm.', 'Demək olar, silmişəm.'],
    ['Bir stəkan iç, sonra gedərsən.', ['yes', 'Yol qaçmır.']],
    ['Sən otur, mən dərmanları sayım.', 'On yeddi... Yox, sən mane olmursan. On səkkiz.'],
  ],
  cov: [['Bu havada hara? Otur.', 'Külək qapını döyür. Biz evdəyik.'], ['Sobaya bir odun da at.', ['yes', 'Çovğun keçənə qədər buradayıq.']]],
};
function bond(c) {
  const T = c.T, star = tieL(c) === 'dost', n = !T.tanis ? 0 : !T.el ? 1 : !T.itki ? 2 : !tie(T) ? 3 : (star ? T.dostlar : sure(T)) ? 5 : 4;
  return { star, n, t: (star ? STAR : HEART)[n] };
}
// An errand told by the person: the place, the pay, and the parcel brought from the cabinet while we talk
const LOAD = { vaksin: ['vaksin', 'Aşağı dolabdadır, soyuqda saxlayıram.', w => `${w} səhərdən gözləyir, iki dəfə zəng edib.`], yem: ['bir kisə yem', 'Kömək lazım deyil, öyrəşmişəm.', w => `${w} deyir, heyvanın yemi axşama çatmır.`],
  sovqat: ['çay və məlhəm', 'Kəklikotudur, özüm yığmışam. Bir də soyuqdəymə məlhəmi.', w => `${w} dünən telefonda asqırdı. Demir, amma eşitdim.`] };
function errand(c, i = 0) {
  const o = c.offers[i], [what, l1, l2] = LOAD[o.kind], next = c.offers[i + 1];
  return [i ? `Bir də ${o.place} ${what} var. ${o.pay} manat verirlər.` : ['yes', `Var, əslində. ${o.place} ${what} apara bilərsən. ${o.pay} manat verirlər.`],
    { ask: [
      ['Yaxşı, apararam.', [c.storm ? 'Bu havada yavaş sür. Dayan, gətirim.' : 'Əla. Dayan, gətirim.', { take: o.kind }, l1, l2(o.who), { wait: true }, 'Hazırdır, götür. Baqajın qapağını yaxşı bağla.', { ask: [['Götürürəm.', [{ give: true }]]] }]],
      ...(next ? [['Başqa nə var?', errand(c, i + 1)]] : []),
      ['Bu dəfə yox.', [['shrug', 'Olsun. Fikrin dəyişsə, buradayam.']]],
    ] }];
}
const GEDEK = ['Sən get, pəncərənin yanındakı masanı tut. Mən əlimi yuyum, gəlirəm.', { run(c) { c.G.nahar = { day: c.G.day, ph: 'wait' }; c.G.way = null; } }, { end: true }];
export const LALE = {
  who: 'Lalə', bond,
  // first: shown by itself, once. The order matters: the first that fits is said.
  first: [
    { id: 'tanis', free: true, steps: () => [
      'Salam. Bakıdan gələn sənsən, hə? Nənən danışmışdı.',
      'Babana görə başın sağ olsun. Mənim burada ilk qışımda qapımın qarını hər səhər o kürüyürdü. Bir dəfə də demədi ki, o idi.',
      { ask: [
        ['Mən bunu bilmirdim.', [['shrug', 'O deməzdi. Mən də pəncərədən görmüşdüm.']]],
        ['Sağ ol. Yaxşı ki dedin.', [['yes', 'Burada hamının onunla bağlı bir sözü var. Soruşsan, danışarlar.']]],
      ] },
      'Mən Laləyəm, baytaram. Heyvanla bağlı nə olsa, gəl. Gecə də olsa, qapını döy.',
    ] },
    { id: 'kucuk', free: true, when: c => c.G.dog === 1, begin: c => { c.G.dog = 2; c.T.dogAt = c.G.trips; }, steps: () => [
      'Bu kimdir belə? Harada tapmısan?',
      { ask: [
        ['Yolun kənarında, qarın içində.', ['Bu şaxtada... Yaxşı ki dayanmısan. Çoxu dayanmır.']],
        ['O məni tapdı.', [['laugh', 'Elə olur. İtlər adam seçəndə soruşmur.']]],
      ] },
      'Qoy baxım... Pəncələri donub, amma ürəyi möhkəmdir. İsti saxla, gündə iki dəfə yemək ver.',
      { ask: [
        ['Bəs sahibi çıxsa?', ['Onda danışarıq. Amma boynunda xalta izi yoxdur. Deyəsən, səni seçib.']],
        ['Mən it saxlamağı bacarmıram.', [['yes', 'Heç kim əvvəldən bacarmır. O sənə öyrədəcək.']]],
      ] },
    ] },
    // Aylin has our heart: they talk every evening, so she has heard
    { id: 'xeber', lv: 1, free: true, alone: true, when: c => loves(c, 'meteo'), steps: c => [
      'Aylin dünən zəng etdi. Beş dəqiqə havadan danışdı, səsi gülürdü. Havaya görə elə gülməzlər.',
      tie(c.T) === 'yaxin' ? { ask: [
        ['Bunu sənə özüm deməli idim.', [['shrug', 'Deməli idin. Bir az ağrıdı, düzünü deyirəm.'], 'Onu incitmə. Mənimlə də çay içməyi kəsmə.']],
        ['Biz dost qalırıq?', [['yes', 'Qalırıq. Bir həftə az danışsam, inciməyəsən.']]],
      ] } : { ask: [
        ['O sənə hər şeyi danışır?', [['laugh', 'Hər axşam. İndi mövzumuz da artdı.']]],
        ['Sən nə dedin?', ['Dedim ki, nəhayət. O təpədə tək oturmaq bəsdir.']],
      ] },
    ] },
    // from here on one scene a visit. lv: how many hearts or stars it takes
    { id: 'seherli', lv: 1, alone: true, when: c => c.G.trips >= 1, steps: () => [
      'Gəldin, şəhərli?',
      { ask: [
        ['Mənim adım var.', [['laugh', 'Var. Nənən çağıranda bütün qəsəbə eşidir.'], 'Amma şəhərli sənə yaraşır. Ayaqqabına görə.'], 'ad'],
        ['Sən deyəndə pis səslənmir.', [['shrug', 'Onda qalsın.']], 'xos', 1],
      ] },
    ] },
    { id: 'el', lv: 1, free: true, alone: true, when: c => c.G.trips >= GATE[2], steps: () => [
      'Əlin niyə belə çatlayıb?',
      { ask: [
        ['Şaxtadandır, keçər.', ['Keçməz. Hamı elə deyir, sonra gəlib sarıq istəyir.']],
        ['Narahat oldun?', [['shrug', 'Baytaram, gözüm öyrəşib.'], 'Bir az da narahat oldum.'], '', 1],
      ] },
      'Bax, bu məlhəm inəklər üçündür. Amma insana da kömək edir.',
      { ask: [
        ['İnək məlhəmi?', [['laugh', 'İndiyə qədər heç bir inək şikayət etməyib.']], 'ozu'],
        ['Onda sən sür.', ['Şəhərdə də belə tez öyrəşirdin?', ['laugh', 'Yaxşı, ver əlini. Bir dəfəlik.']], 'surtdu', 1],
      ] },
      'Əlcəksiz sükana toxunma. Yoxlayacağam.',
    ] },
    { id: 'gece', lv: 2, alone: true, when: c => c.T.tek === 'aparar', steps: () => [
      'Dünən gecə üçdə fermadan zəng gəldi. Sənin nömrəni yığdım, çalmamış bağladım.',
      { ask: [
        ['Çalsaydın, gələrdim.', [['yes', 'Bilirəm. Ona görə bağladım, qoydum yatasan.'], 'Növbəti dəfə bağlamaram.'], 'geler', 1],
        ['Yaxşı ki bağladın, yatmışdım.', [['laugh', 'Düz adamsan. Buzov da özü doğuldu.']]],
      ] },
    ] },
    { id: 'isiq', lv: 3, alone: true, when: c => c.hour >= 17, steps: () => [
      'Bu saatda gəlmisən. Bir şey olub?',
      { ask: [
        ['Yox. İşığın yanırdı.', ['Qəsdən yandırıram, yoldan görünsün deyə.', ['yes', 'Deyəsən, işə yarayıb.']], 'isiq', 1],
        ['İşə görə gəlmişəm.', [['laugh', 'Hə, iş. Əlbəttə.']]],
      ] },
    ] },
    { id: 'itki', lv: 2, free: true, alone: true, when: c => c.G.trips >= GATE[3], steps: () => [
      'Nənən ata-anandan danışdı. Mən soruşmamışdım, özü danışdı.',
      { ask: [
        ['Hələ bu haqda danışa bilmirəm.', [['yes', 'Danışma. Bir gün istəsən, çay qoyaram, qulaq asaram.']], 'sonra'],
        ['Yaxşı adamlar idi.', ['İnanıram. Yolda qalan küçüyə hamı dayanmır, bunu kimsə öyrədib sənə.'], 'danisdi'],
      ] },
    ] },
    { id: 'radio', lv: 3, alone: true, steps: () => [
      'Sən yolda olanda radionu söndürmürəm. Aylinin xəbərlərinə qulaq asıram.',
      { ask: [
        ['Mənə görə?', [['shrug', 'Havaya görə.'], 'Yaxşı. Sənə görə də.'], 'mene', 1],
        ['Aylin yaxşı danışır.', [['yes', 'Yaxşı danışır. Rəfiqəmdir, axşamlar zəngləşirik.'], ['laugh', 'Bəzən sənin yolundan da danışırıq.']]],
      ] },
      'Çatanda bir söz yaz. Bir söz bəsdir.',
    ] },
    // the lunch at «Ocaq»: she begins, the scene itself is NAHAR
    { id: 'ocaqda', lv: 3, free: true, alone: true, when: c => c.lunch && !c.T.ocaq && c.G.trips >= GATE[4], steps: c => [
      'Bu gün heç kim zəng etməyib. Belə gün ildə bir dəfə olur.',
      { ask: [
        ['Onda nahara gedək.', [c.T.nahar === 'men' ? ['laugh', 'Gedək. Pulu sən verirsən, yadımdadır. Sözündən qaçma.'] : c.T.nahar === 'yari' ? ['yes', 'Gedək. Yarı-yarıya, danışmışdıq.'] : ['yes', 'Gedək. Ayaqüstü çörəkdən bezmişəm.'], ...GEDEK]],
        ['Belə demə, indi zəng edəcəklər.', [['laugh', 'Sus. Ocağa gedirik, telefon oyanmamış.'], ...GEDEK]],
        ['Bu gün alınmır.', [['shrug', 'Eybi yox, masa qaçmır. Vaxtın olanda özün de.']]],
      ] },
    ] },
    { id: 'aramiz', lv: 3, free: true, alone: true, when: c => c.G.trips >= GATE[4] + (c.T.ocaq ? 0 : 8) && ['isiq', 'itki', 'radio', 'tonqal', 'kafe'].filter(k => c.T[k]).length > 2, steps: c => [
      (c.T.isti || 0) > 2 ? 'Bir şey soruşacağam, düzünü de.' : 'Səninlə danışmaq asandır. Bunu az adama deyirəm.',
      'Sən bura ancaq yükə görə gəlirsən?',
      { ask: [
        ...(loves(c, 'meteo') ? [] : [['Çoxdandır, yox.', ['Deyəsən, bilirdim. Səndən eşitmək istəyirdim.', ['shrug', 'Tələsmirəm, şəhərli. Burada hər şey yavaş əriyir.']], 'yaxin', 1]]),
        ['Söhbətə görə də. Yaxşı dostsan.', [['yes', 'Sağ ol, düz dedin. Burada dost tapmaq yük tapmaqdan çətindir.']], 'dost'],
        loves(c, 'meteo') ? ['Səninlə danışmaq mənə də asandır.', [['yes', 'Onda danışaq. Çay da var.']], 'dost'] : ['Özüm də bilmirəm.', ['Onda bilməyə tələsmə. Mən heç yerə getmirəm.'], 'bilmir'],
      ] },
    ] },
    { id: 'stekan', lv: 4, alone: true, when: c => tieL(c) === 'yaxin', steps: () => [
      'Şkafda bir göy stəkan var. Başqası ondan içmir.',
      { ask: [
        ['Mənimdir?', [['yes', 'Sənindir. Qonağa stəkan ayrılmır, ona görə bir də özünü qonaq sayma.']], '', 1],
        ['Bəs çay?', [['laugh', 'Dəmlənir. Səbir elə, şəhərli.']]],
      ] },
    ] },
    { id: 'hiss', lv: 4, free: true, alone: true, when: c => c.T.stekan && c.G.trips >= GATE[5] && tieL(c) === 'yaxin', steps: c => [
      'Bu gün üç dəfə maşın səsinə pəncərəyə çıxdım. Üçü də sən deyildin.',
      { ask: [
        ['Dördüncüsü mən idim.', [['laugh', 'Hə. Sevindim, gizlətmirəm.']], '', 1],
        ['Məni gözləyirdin?', [['shrug', 'Gözləyirdim. Bunu soruşmaq da olar?']], '', 1],
      ] },
      ...(tie(c.G.told?.meteo || {}) === 'yaxin' ? ['Aylin də səndən çox danışır. Kimi seçsən, düzünü de, mən küsən deyiləm.'] : []),
      'Bir sözün var, üzündən görürəm.',
      { ask: [
        ['Səni sevirəm, Lalə.', ['Dayan, bir də eşidim... Yox, birinci dəfə yaxşı dedin.', ['laugh', 'Mən də səni sevirəm, şəhərli.']], 'sevgi', 2],
        ['Tələsmək istəmirəm.', [['yes', 'Mən də. Çay dəmləyim, o da tələsmir.']], 'gozle'],
        ['Dost qalaq, Lalə.', ['Yaxşı. Açıq dedin, sağ ol.', ['yes', 'Göy stəkan yenə səninkidir.']], 'dost'],
      ] },
    ] },
    { id: 'dostlar', lv: 4, free: true, alone: true, when: c => c.G.trips >= GATE[5] && tieL(c) === 'dost' && c.T.ilk && c.T.qorxu, steps: () => [
      'Telefonumda təcili nömrələr var: fermalar, xəstəxana. İndi biri də sənsən.',
      { ask: [
        ['Gecə üçdə də?', [['laugh', 'Elə gecə üç üçün yazmışam.']]],
        ['Mən də səni yazmışam.', [['yes', 'Onda ikimiz də yatmayacağıq.']]],
      ] },
    ] },
    // the fifth heart: life together. One scene a visit, she begins some of them
    { id: 'acar', lv: 5, alone: true, when: c => sure(c.T), steps: () => [
      'Bunu götür. Baytarxananın ehtiyat açarıdır.',
      { ask: [
        ['Birdən itirsəm?', [['laugh', 'Onda ikimiz də çöldə qalarıq. Keçi içəridə.']]],
        ['Nə vaxt gəlim?', [['yes', 'Açarı olan adam soruşmur. Gəlir.']], '', 1],
      ] },
    ] },
    { id: 'duz', lv: 5, alone: true, when: c => c.T.acar && sure(c.T), steps: () => [
      'Bu səhər çaya duz atdım. İçdim də.',
      { ask: [
        ['Fikrin harada idi?', [['shrug', 'Yolda. Sənin yolunda.'], 'Gülmə. İki qaşıq idi.'], '', 1],
        ['Dadı necə idi?', [['laugh', 'Qoyunların niyə duz sevdiyini başa düşdüm.']]],
      ] },
    ] },
    { id: 'corab', lv: 5, alone: true, when: c => c.T.duz && sure(c.T), steps: () => [
      'Nənən mənə toxumaq öyrədir. Bu, birinci corabdır.',
      { ask: [
        ['Bəs ikincisi?', [['laugh', 'Səbirli ol. Birincisi üç həftə çəkdi.']]],
        ['Biri o birindən uzun olacaq?', [['yes', 'Olacaq. Sən də geyinəcəksən, heç nə deməyəcəksən.']], '', 1],
      ] },
    ] },
    { id: 'sobbet', lv: 5, alone: true, when: c => c.T.corab && sure(c.T), steps: () => [
      'Dünən qoyunla danışırdım. Bir də gördüm, səndən danışıram.',
      { ask: [
        ['Qoyun nə dedi?', [['laugh', 'Razıdır. Amma o, hər şeyə razıdır.']]],
        ['Yaxşı şey deyirdin?', ['Dedim, biri var, qapını həmişə yavaş bağlayır.', ['shrug', 'Mənim üçün bu, çox şeydir.']], '', 1],
      ] },
    ] },
    { id: 'susmaq', lv: 5, alone: true, when: c => c.T.sobbet && sure(c.T), steps: () => [
      'Bu gün bir quzunu saxlaya bilmədim.',
      { ask: [
        ['Danışmaq istəyirsən?', ['Yox. Bir az burada dur, bəsdir.', ['thanks', 'Sağ ol. İndi yaxşıyam.']], '', 1],
        ['Əlindən gələni etmisən.', [['yes', 'Bilirəm. Səndən eşitmək başqa cürdür.']], '', 1],
      ] },
    ] },
    { id: 'dcorab', lv: 5, alone: true, when: c => c.T.dostlar && tieL(c) === 'dost', steps: () => [
      'Nənən ikimizə də corab toxuyub. Eyni rəngdə.',
      { ask: [
        ['Geyinəcəksən?', [['laugh', 'Geyinmişəm. Sən də geyin, qəsəbə danışsın.']]],
        ['Mənimki kiçikdir.', [['yes', 'Dəyişək. Mənimki sənə olar.']]],
      ] },
    ] },
    { id: 'dgun', lv: 5, alone: true, when: c => c.T.dcorab && tieL(c) === 'dost', steps: () => [
      'Pis gün idi. Bir quzunu saxlaya bilmədim.',
      { ask: [
        ['Çay qoyum?', [['thanks', 'Qoy. Bu gün qonaq mən olum.']]],
        ['Danış, qulaq asıram.', ['Balaca idi. Adını da qoymuşdular.', ['yes', 'Yaxşı ki gəldin.']]],
      ] },
    ] },
  ],
  // the player asks: each once, two on the screen at a time
  topics: [
    GIFT.baytar,
    kete('baytar', 'Nənəm kətə bişirib. Biri sənindir.', 1, () => ['Nənəninki? Dayan, əlimi yuyum.', { ask: [['İstidir hələ.', [['thanks', 'Yarısını indi, yarısını gecə növbəsinə. Yalan deyirəm, hamısını indi.']]], ['İtə vermə.', [['laugh', 'İt soruşmayacaq, baxacaq. Mən də dözəcəyəm.']]]] }]),
    { id: 'ocaqa', lv: 3, free: true, again: true, when: c => c.lunch && c.T.ocaqda && !c.T.ocaq, q: 'Nahara gedək?', steps: () => [['yes', 'Gedək. Paltom qapıdadır, səbəbim yoxdur.'], ...GEDEK] },
    { id: 'paltar', lv: 1, q: 'Bu paltarda üşümürsən?', when: c => c.temp < 0, steps: () => [['laugh', 'İçəridə soba yanır, bir dəqiqəliyə çıxmışam.'], 'Hər dəfə elə deyirəm.'] },
    { id: 'tek', lv: 1, q: 'Burada tək işləyirsən?', steps: () => [
      ['yes', 'Tək. Fermada inək doğanda gecə telefon zəng çalır, geyinib gedirəm.'],
      { ask: [
        ['O yolda qorxmursan?', ['Qorxuram. Qorxmayan adam çovğunda yola çıxıb qalır. Sən də qorx, amma yavaş sür.']],
        ['Lazım olsa, səni mən apararam.', [['thanks', 'Bunu yadımda saxlayacağam. Gecə saat üçdə də deyəcəksən?'], { ask: [['Deyəcəm.', ['Yaxşı. Onda nömrəni silmirəm.'], 'aparar'], ['Üçdə yox, dörddə.', [['laugh', 'Dörddə buzov artıq doğulmuş olur.']], 'aparar']] }]],
      ] },
    ] },
    { id: 'qalmaq', lv: 2, q: 'Niyə burada qalmısan?', when: c => c.T.tek && c.G.trips > 0, steps: () => [
      'Bir qışlıq gəlmişdim. Dörd il oldu.',
      ['shrug', 'Hər yaz deyirdim, gedirəm. Hər yaz bir quzu xəstələnirdi.'],
      'Bəs sən? Çox qalacaqsan?',
      { ask: [
        ['Şəhərdən yorulmuşdum.', ['Burada da yorulacaqsan. Amma axşam yatanda nədən yorulduğunu biləcəksən.'], 'yorgun'],
        ['Nənəm tək qalmasın deyə gəldim.', [['yes', 'O da sən tək qalmayasan deyə sevinir. Bilirsən, hə?']], 'nene'],
        ['Özüm də bilmirəm.', ['Bilmək lazım deyil. Mən hələ də bilmirəm.'], 'bilmir'],
      ] },
    ] },
    { id: 'it', lv: 2, q: 'İtə bir də baxarsan?', when: c => c.G.dog > 1 && c.G.trips >= (c.T.dogAt ?? 2) + 3, steps: () => [
      'Pəncələri sağalıb. Çəki də yığıb, görürəm yeməyi kəsmirsən.',
      ['yes', 'Yaxşı baxırsan. Bunu hamıya demirəm.'],
    ] },
    { id: 'cay', lv: 1, q: 'Kəklikotu iyi gəlir.', steps: () => [
      'Çaya qatıram. Yayda özüm yığmışam.',
      { ask: [
        ['Mənə də bir stəkan düşər?', [['laugh', 'Stəkan birdir, onu da mən içirəm.'], 'Yaxşı, ikincisini taparam. Qonağım az olur.'], 'istedi', 1],
        ['Mən qəhvə içirəm.', ['Görürəm, stəkan maşınından əskik olmur. Buna da öyrəşərsən.'], 'qehve'],
      ] },
    ] },
    { id: 'ciddi', lv: 1, q: 'Sən həmişə belə ciddisən?', steps: () => [
      'İşdə, hə. Qoyun zarafat başa düşmür.',
      { ask: [
        ['Mən ki qoyun deyiləm.', [['laugh', 'Onu hələ yoxlamamışam.']], '', 1],
        ['Bəs işdən sonra?', [['shrug', 'İşdən sonra yatıram. Bəzən ayaqqabıda.']]],
      ] },
    ] },
    { id: 'kino', lv: 2, q: 'Axşamlar nə edirsən?', steps: () => [
      'Kitab oxuyuram. Universitetin zalında köhnə proyektor var, əvvəllər kino göstərirdilər. Birini də buraxmazdım.',
      'Sən nəyə baxarsan?',
      { ask: [
        ['Komediyaya.', [['yes', 'Yaxşı. Kinoda ağlayanda yanımda adam olmasını sevmirəm.']], 'komediya'],
        ['Qorxulu kinoya.', [['laugh', 'Sonra da o qaranlıq yolla evə tək gedəcəksən?']], 'qorxulu'],
        ['Sən nəyə baxsan, ona.', [['shrug', 'Asan cavabdır. Amma yadımda saxladım.']], 'secim', 1],
      ] },
    ] },
    { id: 'nahar', lv: 2, q: 'Bu gün nahar etmisən?', steps: () => [
      ['shrug', 'Çörək, pendir. Ayaqüstü.'],
      { ask: [
        ['Bu nahar deyil ki.', ['Gülnar xala da belə deyir. Onun düşbərəsi üçün pəncərənin yanındakı masaya otururam. Boş olanda.'], 'masa'],
        ['Bir gün Ocağa gedək.', ['Pulu kim verir?', { ask: [
          ['Mən.', [['laugh', 'Onda iki boşqab düşbərə yeyəcəyəm.'], 'Çağırışlar bir az azalsın, gedərik.'], 'men', 1],
          ['Yarı-yarıya.', [['yes', 'Ədalətlidir. Çağırışlar bir az azalsın, gedərik.']], 'yari', 1],
        ] }], '', 1],
      ] },
    ] },
    { id: 'tonqal', lv: 3, q: 'Qışda çöldə gecələmisən?', steps: () => [
      'Bir dəfə. Səhərə qədər tonqala odun atdım, ulduzlara baxdım. Elə sakitlik idi ki, qarın yağmağını eşidirdim.',
      { ask: [
        ['Yenə gedərdin?', ['Gedərdim. Bu dəfə odunu başqası daşısa.', { ask: [
          ['Mən daşıyaram.', [['yes', 'Onda çay məndən. Danışdıq.']], 'danisdiq', 1],
          ['Odun ağır olur.', [['laugh', 'Bunu inək doğuzduran adama deyirsən?']]],
        ] }]],
        ['Tək qorxmadın?', ['Bir səs eşidib qorxdum.', ['laugh', 'Sonra bildim ki, öz dişlərimdir. Üşüyürdüm.']]],
      ] },
    ] },
    { id: 'kafe', lv: 3, q: 'Şəhərdən nə üçün darıxırsan?', steps: () => [
      'Kafe üçün. Pəncərənin yanında oturub heç nə etməmək üçün.',
      { ask: [
        ['Mən hər gün elə otururdum. Darıxdırıcıdır.', ['Yəqin, yanında düz adam oturmayıb.']],
        ['Yanında mən də otura bilərəm.', ['Danışmadan?', { ask: [
          ['Danışmadan.', [['laugh', 'On dəqiqə dözərsən. Sonra mən danışmağa başlayacağam.']], 'sakit', 1],
          ['Söz vermirəm.', [['yes', 'Yaxşı. Yalan söz verəndən yaxşıdır.']], 'soz', 1],
        ] }]],
      ] },
    ] },
    { id: 'cavab', lv: 3, q: 'O sualına cavabım var.', when: c => c.T.aramiz === 'bilmir' && !loves(c, 'meteo'), steps: () => [
      'Hansı sualıma?',
      ['laugh', 'Bilirəm hansına. De.'],
      { ask: [
        ['Mən bura sənə görə gəlirəm.', ['Düşünüb gəlmisən. Bu, tez cavabdan yaxşıdır.'], 'yaxin', 1],
        ['Səninlə dost olmaq istəyirəm.', [['yes', 'Onsuz da dostuq. İndi adını qoyduq.']], 'dost'],
      ] },
    ] },
    { id: 'ilk', lv: 4, q: 'Məni ilk görəndə nə düşündün?', steps: () => [
      'Düşündüm ki, bir həftəyə qaçacaq.',
      { ask: [
        ['Bəs indi?', [['shrug', 'İndi qaçsan, acığım tutar.']], '', 1],
        ['Az qalmışdı qaçım.', [['yes', 'Yola baxmağından bilinirdi. Amma qaldın.']]],
      ] },
    ] },
    { id: 'qorxu', lv: 4, q: 'Səni nə qorxudur?', steps: c => [
      'Telefonun susmağı. Zəng gəlirsə, demək, hələ kömək etmək olar.',
      'Bəs səni?',
      { ask: [
        ['Yenə gec qalmaq.', ['Nənən üçün gec qalmamısan. O hər gün qapıya baxır, bilirsən?'], 'gec'],
        tieL(c) === 'yaxin' ? ['Səni itirmək.', ['Bunu demək asan deyildi, gördüm.', ['shrug', 'Mən buradayam. Hələ çay da içməmişik.']], 'seni', 1] : ['Buzlu döngələr.', [['laugh', 'Ağıllı qorxudur. Onu saxla.']], 'buz'],
      ] },
    ] },
    { id: 'gozle', lv: 4, q: 'O gün sözümü yarımçıq qoydum.', when: c => c.T.hiss === 'gozle' && !loves(c, 'meteo'), steps: () => [
      'Bilirəm. Eşidirəm.',
      { ask: [
        ['Səni sevirəm.', ['Bir stəkan çaya bu qədər fikirləşdin?', ['laugh', 'Mən də səni sevirəm, şəhərli.']], 'sevgi', 2],
        ['Dost qalaq.', [['yes', 'Yaxşı. Dost az şey deyil.']], 'dost'],
      ] },
    ] },
    { id: 'ad', lv: 5, q: 'Bir dəfə də adımla çağır məni.', when: c => tieL(c) === 'yaxin', steps: () => [
      ['laugh', 'Adınla hamı çağırır. Şəhərlini təkcə mən deyirəm.'],
      { ask: [['Onda qalsın.', [['yes', 'Qalsın.']], '', 1], ['Nənəm də öyrənib, şəhərli deyir.', ['Hə? Onda mən təzəsini taparam.']]] },
    ] },
    { id: 'yaz', lv: 5, q: 'Yazda nə edəcəyik?', when: c => tieL(c) === 'yaxin', steps: () => [
      'Kəklikotu yığmağa gedəcəyik. Səbəti sən daşıyacaqsan.',
      { ask: [
        ['Hər yaz "gedirəm" deyirdin.', ['Deyirdim. Bu yaz demədim, fikir vermisən?'], '', 1],
        ['Səbət ağır olacaq?', [['laugh', 'Yem kisəsi daşıyırsan, səbətdən qorxursan?']]],
      ] },
    ] },
    { id: 'nevaxt', lv: 5, q: 'Məni sevdiyini nə vaxt bildin?', when: c => sure(c.T), steps: () => [
      'Bir axşam çox yubandın. Üç dəfə çaydanı qızdırdım.',
      ['shrug', 'Çay üçün adam belə narahat olmur.'],
      { ask: [
        ['Mən birinci gün bildim.', [['laugh', 'Birinci gün sən küçükdən başqa heç kimə baxmırdın.']]],
        ['Bundan sonra yubanmaram.', ['Yuban. Təki gəl.'], '', 1],
      ] },
    ] },
    { id: 'seher', lv: 5, q: 'Şəhərə qayıtsam, gələrdin?', when: c => sure(c.T), steps: () => [
      'Bir həftəlik, hə. Kafedə oturardıq.',
      { ask: [
        ['Bəs həmişəlik?', ['Burada məni gecə üçdə oyadırlar. Orada kim oyadacaq?', ['laugh', 'Sən? Sən özün oyanmırsan.']]],
        ['Mən də qayıtmaq istəmirəm.', [['yes', 'Bilirəm. Yola baxmırsan daha.']], '', 1],
      ] },
    ] },
    { id: 'istirahet', lv: 5, q: 'Bir gün işləməsən, nə edərsən?', when: c => sure(c.T), steps: () => [
      'Günortaya qədər yataram. Sonra sən gələrsən, yenə yataram.',
      { ask: [
        ['Mən nə edim?', [['laugh', 'Telefona cavab ver. De ki, həkim ölüb, sabah diriləcək.']]],
        ['Onda sakitcə oturaram.', [['yes', 'Bax buna görə səni seçmişəm.']], '', 1],
      ] },
    ] },
    { id: 'it5', lv: 5, q: 'İt səni məndən çox istəyir.', when: c => c.G.dog > 1 && sure(c.T), steps: () => [
      ['laugh', 'Cibimdə quru ət var. Sənin cibində nə var?'],
      { ask: [['Açar.', [['yes', 'Hə. Onu da mən vermişəm.']], '', 1], ['Bundan sonra ət olacaq.', ['Onda ikiniz də məni unudarsınız.']]] },
    ] },
    { id: 'nene5', lv: 5, q: 'Nənəm səndən nə soruşur?', when: c => sure(c.T), steps: () => [
      'Hər dəfə eyni şeyi. "Yemək yeyir?"',
      { ask: [
        ['Sən nə deyirsən?', ['Deyirəm, yeyir. Sonra mənə baxır, mənə də boşqab qoyur.'], '', 1],
        ['Bizi bilir?', [['laugh', 'Bizdən əvvəl bilirdi.']]],
      ] },
    ] },
    { id: 'meslehet', lv: 5, q: 'Dost kimi bir məsləhət ver.', when: c => tieL(c) === 'dost', steps: () => [
      'Nənən danışanda telefonu cibinə qoy. Vəssalam.',
      { ask: [['Sən də nahar elə.', [['laugh', 'Bu məsləhət deyil, şikayətdir. Yaxşı, qəbul edirəm.']]], ['Sağ ol. Lazım idi.', [['yes', 'Dost bunun üçündür.']]]] },
    ] },
    { id: 'sevinc', lv: 5, q: 'Burada xoşbəxtsən?', when: c => tieL(c) === 'dost', steps: () => [
      'Çox vaxt. Axşam çəkmələri çıxaranda lap çox.',
      { ask: [['Mən də öyrəşirəm.', [['yes', 'Görürəm. Çiynin düşüb, əvvəl qulağına dirənirdi.']]], ['Dost olmasa, çətin olardı.', ['Mənə də. Bunu ayda bir dəfə deyirəm, bu ay dedim.']]] },
    ] },
    { id: 'daylin', lv: 5, q: 'Aylin məndən danışır?', when: c => tieL(c) === 'dost' && loves(c, 'meteo'), steps: () => [
      ['laugh', 'Hər axşam. Hava xəbərindən sonra, bəzən onun yerinə.'],
      { ask: [['Nə deyir?', ['Rəfiqə sirri satılmır. Üzünə bax, bilərsən.']], ['Sən incimirsən?', [['yes', 'Yox. İkiniz də gülürsünüz, mənə bəsdir.']]]] },
    ] },
    { id: 'dkomek', lv: 5, q: 'Sənə nə kömək edim?', when: c => tieL(c) === 'dost', steps: () => [
      'O rəfi görürsən? Dörd ildir əyridir.',
      { ask: [['Düzəldərəm.', [['laugh', 'Kamal da belə demişdi. Üç il əvvəl.']]], ['Mənə düz görünür.', [['shrug', 'Başını əyib baxırsan, ona görə.']]]] },
    ] },
    sit('Bir az yanında oturum.', c => c.storm ? QONAQ.cov : QONAQ[tieL(c) === 'dost' ? 'dost' : 'sevgi']),
  ],
  // said when there is nothing new
  hello: c => c.job === 'from' ? `Qəbul etdiyini gördüm. ${c.cargo} hazırdır, piştaxtanın üstündədir.` : c.hand ? 'Götürdün? Baqaja qoy, yolda sürüşməsin.' : c.storm ? 'Bu havada hara gedirsən? Çovğun keçsin, sonra.' : mood(c) ? HELLO[mood(c)][c.G.trips % HELLO[mood(c)].length] : c.hour < 11 ? 'Sabahın xeyir. Yollar necədir?' : c.hour > 17 ? 'Axşamın xeyir. Qaranlıqda yavaş sür.' : 'Salam. Necəsən?',
  // the answer about work: { t: our words, steps, give: the parcel is handed over at the end }, or nothing
  work: c => c.job === 'from' ? { t: 'Bağlamanı götür', give: true, steps: [['yes', c.kind === 'yem' ? 'Bu kisədir. Ağırdır, belini qoru.' : c.kind === 'sovqat' ? 'Bu qutudur. Şüşəsi var, yavaş qoy. Aylinə de ki, əlcək geysin.' : 'Bu soyuducu qutudur. Əlində çox gəzdirmə, vaksin donmamalıdır.'], 'Baqaja qoy, qapağı da yaxşı bağla. Yolun açıq olsun.'] } : c.busy || !c.offers?.length ? null : { t: 'İş var?', steps: errand(c) },
  // we have talked enough for now
  tired: c => c.storm ? 'Çovğundan əvvəl işimi qurtarım. Sonra danışaq.' : sure(c.T) ? 'İşim var, amma getdiyini eşidəcəyəm. Qayıdanda içəri keç.' : 'Bir az işim var. Yoldan qayıdanda danışaq.',
  brew: c => !!c.T.tanis && !c.hand && !c.job, // tea is always possible, see CAY
  bye: c => tieL(c) === 'yaxin' ? 'Mən gedim. Yenə gələcəyəm.' : 'Sağ ol, mən gedim.',
};
// ---------- Lalə at home, in the evening (room laleev). No work and no counting here: every subject comes once and does not change the hearts.
export const EVDE = {
  who: 'Lalə', bond,
  first: [{ id: 'evgor', free: true, steps: () => [
    'Keç, çəkməni qapının yanında qoy. Ev balacadır, amma istidir.',
    { ask: [
      ['Gözəl evdir.', [['laugh', 'Nənəmdən qalıb. Mən ancaq gülləri artırdım. Dayana bilmədim.']]],
      ['Klinikadan sakitdir.', [['yes', 'Ona görə seçmişəm. Burada heç kim dişləmir. Pişik istisna.']]],
    ] },
    'Sobanın yanında iki kreslo var. Biri mənimdir, o biri boş qalırdı.'] }],
  topics: [
    { id: 'evpis', free: true, q: 'Pişiyin adı nədir?', steps: () => [
      'Pambıq. Klinikaya bir gecəlik gəlmişdi, üç il əvvəl.',
      { ask: [['Çarpayını tutub.', [['laugh', 'Çarpayı onundur. Mənə kənarını verir.']]], ['Klinikadakı pişik inciməsin.', [['shrug', 'Onlar bir-birinin qoxusunu məndən alır. Hər axşam yoxlama var.']]]] }] },
    { id: 'evgul', free: true, q: 'Bu qədər gülü necə saxlayırsan?', steps: () => [
      'Danışıram onlarla. Bir də sobadan uzaq qoyuram.',
      { ask: [['Nə danışırsan?', ['Günümü. Heyvanlar cavab verir, güllər sözümü kəsmir.']], ['Mənimkilər həmişə quruyurdu.', [['yes', 'Bakıda ofisdə idi, hə? Orada adam da quruyur.']]]] }] },
    { id: 'evot', free: true, lv: 1, q: 'Divardan asılan otlar nədir?', steps: () => [
      'Nanə, kəklikotu, lavanda. Yayda yığıram, qışda içirik.',
      { ask: [['Yayda mən də yığaram.', [['yes', 'Səbəti sən götürərsən. Yamac dikdir, xəbərin olsun.']]], ['Dərmandır?', [['shrug', 'Yarısı dərmandır, yarısı xatirə. Hansı hansıdır, qarışdırmışam.']]]] }] },
    { id: 'evsek', free: true, lv: 2, q: 'Bu şəkildəki dağ haradır?', steps: () => [
      'Buzlaq tərəfdir. Nənəm çəkib, gözü yaxşı görməyəndə. Ona görə dağ bir az mavidir.',
      { ask: [['Mavi yaraşır.', ['Hə. Mən də düzəltmirəm, deyirəm ki, axşam olub.']], ['Ora getmisən?', ['Yarı yola qədər. Sonra bir quzu tapdıq, qayıtdıq.']]] }] },
    { id: 'evyor', free: true, lv: 2, q: 'Evdə nə edirsən?', steps: () => [
      'Çəkməni çıxarıram. Sonra on dəqiqə heç nə. Ən yaxşı on dəqiqədir.',
      { ask: [['Mən o on dəqiqəni pozdum?', ['Sən içindəsən. Danışmasan, lap yaxşı.']], ['Sonra?', ['Kitab. Üç səhifə, sonra üzümə düşür.']]] }] },
    { id: 'evkit', free: true, lv: 3, q: 'Kitabı götürə bilərəm?', steps: () => [
      'Götür. Amma yetmişinci səhifəni qatlama, orada mənim yerim var.',
      { ask: [['Özün oxu, mən dinləyərəm.', [['laugh', 'Yatarsan. Yaxşı, bir səhifə. Yatmasan, ikincisi.']]], ['Sabah qaytararam.', [['yes', 'Tələsmə. Qaytarmağa gələrsən, bəhanən olar.']]]] }] },
    { id: 'evyol', free: true, lv: 3, q: 'Axşamlar səni gətirim?', steps: c => [
      'Yaz mənə. Saatı deyərəm.',
      { ask: [['Hər axşam yazaram.', [['laugh', tieL(c) === 'yaxin' ? 'Hər axşam gözləyərəm. Bunu eşitmədin.' : 'Hər axşam yox, qar olanda. Qalanını gəzim, dost.']]], ['Yol üstüdür.', [['laugh', 'Deyil. Amma yalanın yaxşı qoxuyur.']]]] }] },
    { id: 'evkres', free: true, lv: 5, when: c => tieL(c) === 'yaxin', q: 'O biri kreslo hələ boşdur?', steps: () => [
      'Boş deyil. Kimsə hər dəfə yastığını əyri qoyub gedir.',
      { ask: [['Düzəldim?', ['Dəymə. Əyri qalanda bilirəm ki, qayıdacaqsan.']], ['O kimsə bu axşam qalsa?', [['laugh', 'Çay qoyum. Pişikdən icazəni özün al.']]]] }] },
  ],
  hello: c => c.storm ? turn(c, ['Bu havada qapını tapdın? Tez keç içəri.', 'Eşidirsən? Damı yoxlayır. Otur, tutar.']) : tieL(c) === 'yaxin' ? turn(c, ['Gəldin. Qapını bağla, isti qaçmasın.', 'Bu gün ev səssiz idi. İndi yaxşıdır.', 'Sobaya bir odun at, sonra gəl yanıma.']) : tieL(c) === 'dost' ? turn(c, ['Gəl, dost. Pişik də səni soruşurdu.', 'Çəkməni çıxart, otur.']) : turn(c, ['Axşamın xeyir. Keç, isin.', 'Gəldin? Ev istidir, otur.', 'Pişikdən başqa qonağım yox idi.']),
  work: () => null, brew: c => !!c.T.tanis && !c.hand && !c.job,
  bye: c => c.hour >= 21 ? 'Gecən xeyrə, Lalə.' : 'Mən gedim, sən dincəl.',
  farewell: c => tieL(c) === 'yaxin' ? turn(c, ['Çatanda yaz. İşığı onda söndürəcəyəm.', 'Gecən xeyrə. Şərfini bağla.']) : turn(c, ['Yavaş sür. Çatanda yaz.', 'Gecən xeyrə. Gətirdiyin üçün sağ ol.']),
};
// ---------- Tea with Lalə (tea.js): always possible once we know her, and it changes nothing between us. Three subjects to a glass, then she fills it again if we like.
// Every subject counts how often it was heard (T.dedi), the least heard ones come first, so all of them pass before anything returns.
const near5 = c => tieL(c) === 'yaxin' && sure(c.T), turn = (c, L) => L[(c.T.dem || 0) % L.length];
const tea = (id, lv, q, steps, when) => ({ id, lv, q, steps: typeof steps === 'function' ? steps : () => steps, when, free: true, again: true, once: true, begin(c) { (c.T.dedi ||= {})[id] = (c.T.dedi[id] || 0) + 1; c.n = (c.n || 0) + 1; c.view(id === 'susaq'); } });
const SUSAQ = [['Susaq.', 'Soba danışır. Eşidirsən?'], ['Yaxşı.', 'İki stəkan, bir soba. Bəsdir.'], ['Bu sözü gözləyirdim.', ['yes', 'Az adam susa bilir. Sən bacarırsan.']], ['Olar.', 'Çay soyuyana qədər heç kimə lazım deyilik.']];
const CAYLAR = [
  tea('gun', 1, 'Bu gün kimlər gəlmişdi?', ['İki quzu, bir pişik. Bir də telefonda Həsənin öküzü.', { ask: [
    ['Pişiyin nəyi var idi?', ['Heç nəyi. Yiyəsi danışmağa adam axtarırdı, pişiyi bəhanə elədi.']],
    ['Öküzün nəyi var?', [['laugh', 'Acıqlıdır. Onun dərmanını hələ tapmamışam.']]] ] }]),
  tea('dem', 1, 'Çayı necə belə dəmləyirsən?', ['Əvvəl çaydanı isidirəm. Sonra tələsmirəm.', { ask: [
    ['Vəssalam?', [['yes', 'Vəssalam. Hamı ikinci hissədə səhv edir.']]],
    ['Mən paketlə dəmləyirdim.', [['laugh', 'Şəhərdə onu da çay sayırlar?']]] ] }]),
  tea('hava', 1, 'Hava düzələcək?', ['Düzələr. Düzəlməsə də, çaynik doludur.', { ask: [
    ['Yol bağlansa?', ['Onda kreslo sənin, müayinə masası mənim. Bir dəfə yatmışam, pis deyil.']],
    ['Tələsmirəm.', [['yes', 'Bax bunu bu qəsəbədə öyrənmisən.']]] ] }], c => c.storm),
  tea('qend', 1, 'Çayı qəndlə içirsən?', ['Qəndlə. Dişimin arasında saxlayıram.', { ask: [
    ['Mən də elə.', [['yes', 'Nənən öyrədib. Bu qəsəbədə hamını bir adam öyrədib.']]],
    ['Mən qarışdırıram.', [['shrug', 'Qarışdır. Heç kimə demərəm.']]] ] }]),
  tea('yol', 1, 'Bilirsən, bu gün yolda nə gördüm?', ['Nə?', { ask: [
    ['Bir maral. Durub mənə baxırdı.', ['Qışda duz axtarırlar, ona görə aşağı enirlər.', 'Siqnal vermədin ki? Yaxşı. Özü gedir.']],
    ['Heç nə. Bomboş yol.', [['laugh', 'Ən yaxşısı odur. Mənə həmişə belə yoldan danış.']]],
    ['Qardan başqa heç nə görünmürdü.', ['Yola baxma, dirəklərə bax. Dirək yalan demir.']] ] }]),
  tea('toyuq', 1, 'İlk kimi müalicə etmisən?', ['Toyuğu. Yeddi yaşım var idi, ayağını çubuqla sarıdım.', { ask: [
    ['Sağaldı?', ['Sağaldı. Bir həftə ardımca gəzdi. İlk xəstəm, ilk dostum.']],
    ['Həkim olacağın bəlli imiş.', [['shrug', 'Toyuq da elə dedi. Öz dilində.']]] ] }]),
  tea('odun', 1, 'Bu soba gecə də yanır?', ['Yanır. İki dəfə durub odun atıram. Xəstə heyvan üşüyər.', { ask: [
    ['Bəs sən?', [['laugh', 'Mən də onların hesabına isinirəm.']]],
    ['Odunu kim yarır?', ['Özüm. Buzov çəkən qol balta da qaldırır.']] ] }]),
  tea('kreslo', 1, 'Bu kresloda çox adam oturub?', ['Çox. Hamısının da qucağında heyvan. Sən birinci əliboşsan.', { ask: [
    ['Əlimdə stəkan var.', [['laugh', 'Düzdür. O da xəstə deyil, şükür.']]],
    ['Rahatdır.', ['Bilərəkdən belə seçmişəm. Heyvanın yiyəsi titrəsə, heyvan da titrəyir.']] ] }]),
  tea('sobada', 1, 'İtim burada özünü necə aparır?', ['Qapıdan girən kimi sobanın yanına gedir. Yerini özü seçib.', { ask: [
    ['Evdə də mənim yerimi tutur.', [['laugh', 'Ağıllıdır. Sən də ondan öyrən, isti yeri tut.']]],
    ['Səni sevir.', [['yes', 'İynədən sonra da sevirsə, deməli, ciddidir.']]] ] }], c => c.G.dog > 1),
  tea('uzun', 2, 'Ən uzun gecən hansı olub?', ['Keçən qış. Üç doğuş, iki ferma, bir ölü akkumulyator.', { ask: [
    ['Necə çatdın?', ['Həsənin atı ilə. Yolun yarısını atın üstündə yatmışam.', ['laugh', 'At yolu bilirdi, yaxşı ki.']]],
    ['Yorulmursan?', ['Yoruluram. Sonra buzov ayağa qalxır, yadımdan çıxır.']] ] }]),
  tea('keci', 2, 'Keçinin adı nədir?', ['Professor.', { ask: [
    ['Niyə?', ['Kağız yeyir. Diplom işimin yarısını yedi.', ['laugh', 'O biri yarısını müəllim oxudu, dedi, bəsdir.']]],
    ['Yaraşır ona.', [['yes', 'Saqqalına görə. Bir də heç kimə qulaq asmır.']]] ] }]),
  tea('kitab', 2, 'İndi nə oxuyursan?', ['Detektiv. Qatili üçüncü səhifədə tapdım, indi səhv çıxmağımı gözləyirəm.', { ask: [
    ['Kimdir?', ['Bağban. Həmişə bağbandır.']],
    ['Mən onu oxumuşam. Sonunu deyim?', [['laugh', 'De. O biri stəkanı da özün dəmləyərsən.']]] ] }]),
  tea('kirpi', 2, 'Uşaqlıqda necə idin?', ['Cibimdə həmişə kimsə olurdu. Quş, qurbağa, bir dəfə kirpi.', { ask: [
    ['Kirpi?', ['Müəllim cibimi yoxlamaq istədi.', ['laugh', 'Bir də istəmədi.']]],
    ['Mənim cibimdə saqqız olurdu.', ['Faydalıdır. Kirpini bölüşmək olmur.']] ] }]),
  tea('at', 2, 'İşdə heç səhvin olub?', ['Olub. Atın sağ ayağını sarımışam. Ağrıyan sol idi.', { ask: [
    ['At nə etdi?', ['Gözlədi. Atlar nəzakətlidir.']],
    ['Bunu kim bilir?', ['At, mən, indi də sən.', ['shrug', 'Üçümüz də susuruq, düzdür?']]] ] }]),
  tea('fesil', 3, 'Qışı çox istəyirsən, yayı?', ['Qışı. Yayda hamı işləyir, qışda hamı oturub danışır.', { ask: [
    ['İndi olduğu kimi.', [['yes', 'İndi olduğu kimi.']]],
    ['Mən yayı.', ['Yayda otaq boş qalır, hamı çöldədir. Səni də çöldə axtararam.']] ] }]),
  tea('deniz', 3, 'Bakıda bir boş günün olsa?', ['Səhər yatardım. Günorta yatardım. Axşam dənizə baxardım.', { ask: [
    ['Dəniz soyuq olar.', ['Baxaram dedim, girərəm demədim.']],
    ['Yaxşı bir yer bilirəm.', ['Skamyası olsun, küləyi az olsun.', ['laugh', 'Bakıda ikincisi olmur, bilirəm.']]] ] }]),
  tea('tezyiq', 3, 'Nənəm sənin yanına gəlir?', ['Hər ay. Təzyiqini ölçürəm. Deyir, həkimə getməyə vaxtım yoxdur.', { ask: [
    ['Sən heyvan həkimisən axı.', [['laugh', 'Mən də elə dedim. Dedi, qızım, mənimki də ürəkdir.']]],
    ['Necədir halı?', [['yes', 'Yaxşıdır. Səni görəndən sonra lap yaxşıdır.']]] ] }]),
  tea('fikir', 3, 'Nə fikirləşirsən?', ['Heç nə. Soba yanır, çay istidir, heç kimin heç yeri ağrımır.', { ask: [
    ['Yaxşı andır.', [['yes', 'Hə. Adam belə anda danışıb korlayır.'], ['laugh', 'Bax, korladım.']]],
    ['Qoy belə qalsın.', ['Qalsın. Telefon da eşitsin bunu.']] ] }]),
  tea('arzu', 4, 'Bir arzun var?', ['İkinci otaq. Xəstələr üçün. Yoxsa hərdən keçi ilə bir otaqda yatıram.', { ask: [
    ['Divarını birlikdə hörərik.', ['Hörə bilirsən?', ['laugh', 'Mən də yox. Kamalı çağırarıq.']]],
    ['Keçi nə deyir?', [['shrug', 'O razıdır. Xoruldayan mənəm.']]] ] }]),
  tea('ref', 4, 'Bir gün gedəcəyimi düşünürsən?', ['Əvvəl düşünürdüm. İndi stəkanın rəfdədir, öz yerində.', { ask: [
    ['Orada qalsın.', [['yes', 'Qalır. Tozunu da alıram.']]],
    ['Getmirəm.', ['Bilirəm. Yola baxmağını dəyişmisən.']] ] }]),
  tea('el5', 4, 'Əllərin niyə soyuqdur?', ['İsti stəkanı sənə verdim, ona görə.', { ask: [
    ['Ver, isidim.', ['Çayın soyuyar.', ['shrug', 'Yaxşı. Soyusun.']]],
    ['Dəyişək stəkanları.', [['laugh', 'Yarısını içmisən, hiyləgər.']]] ] }], c => tieL(c) === 'yaxin'),
  tea('ev', 5, 'Nə vaxt bizdə çay içəcəyik?', ['Nənən hər dəfə deyir, gəl. Mən də hər dəfə deyirəm, gələcəyəm.', { ask: [
    ['Niyə gəlmirsən?', ['Qorxuram, sonra getmək istəmərəm.']],
    ['Bu axşam gəl.', ['Çağırış olmasa, gələrəm.', ['laugh', 'Çağırış olsa, sən də mənimlə gedərsən.']]] ] }], near5),
  tea('qas', 5, 'Nəyə baxırsan?', ['Sənə. Çay içəndə qaşını çatırsan.', { ask: [
    ['İstidir.', [['laugh', 'Üfür. Böyük adamsan.']]],
    ['Sən isə gülümsəyirsən.', [['shrug', 'Çaya görədir. Yaxşı dəmləmişəm.']]] ] }], near5),
  tea('qirx', 5, 'Qırx ildən sonra nə edəcəyik?', ['Eynisini. Sən yoldan gələcəksən, mən çay qoyacağam.', { ask: [
    ['Qulağımız eşitməyəcək.', ['Onda ucadan susarıq.']],
    ['Kreslolar dözər?', [['laugh', 'Dözər. Professor dözməz, o qocadır.']]] ] }], near5),
  tea('bash', 5, 'Dostluğumuz nədən başladı?', ['Küçükdən. Onu gətirəndə özünü də gətirdin.', { ask: [
    ['O bizi tanış etdi.', [['yes', 'Baytar haqqını ödəyib, deməli.']]],
    ['Mən ancaq yol soruşurdum.', [['laugh', 'Tapdın yolu. Hər dəfə buradasan.']]] ] }], c => tieL(c) === 'dost' && c.G.dog > 1),
  tea('sirr', 5, 'Mənə bir sirr de.', ['Aylinin göndərdiyi qənd qurtarıb. Səndən gizlədirdim ki, dostluğumuz pozulmasın.', { ask: [
    ['Bunu bağışlamaq çətindir.', [['laugh', 'Bilirəm. Yarısını sənə saxlamışdım, onu da Professor yedi.']]],
    ['Özüm gətirərəm.', [['thanks', 'Bax, dost belə olur.']]] ] }], c => tieL(c) === 'dost'),
];
const QUIET = tea('susaq', 1, 'Bir az susaq.', c => SUSAQ[((c.T.dedi?.susaq || 1) - 1) % SUSAQ.length]);
export const CAY = {
  who: 'Lalə', always: true, show: 3, call: ['Keç otur, çay gətirirəm.', 'Otur, indi süzürəm.', 'Yerini tut. Çay hazırdır.', 'Yaxşı vaxtda dedin. Otur.'], bond,
  first: [{ id: 'bitdi', free: true, again: true, once: true, when: c => c.n >= 3, begin: c => c.view(false), steps: c => [
    turn(c, ['Stəkanın boşaldı. Bir də süzüm?', 'Bir stəkan da içərsən?', 'Dibi göründü. Süzüm?']),
    { ask: [
      ['Süz.', [{ run(c) { c.n = 0; const o = c.once; c.once = c.pool > 7 ? { ...o, bitdi: 0 } : {}; c.fill(); } }, turn(c, ['Ver bura... Al, bu daha tünddür.', 'Bu da ikincisi. Yavaş iç.', ['yes', 'Birinci stəkan susuzluğadır, ikinci söhbətə.']])]],
      ['Sağ ol, bu bəsdir.', [{ leave: true }]],
    ] } ] }],
  // the least heard first; silence is always there as the last one
  topicsFor(c) { const N = c.T.dedi || {}, L = CAYLAR.filter(t => (!t.when || t.when(c)) && !c.once?.[t.id] && t.lv <= bond(c).n).sort((a, b) => (N[a.id] || 0) - (N[b.id] || 0) || b.lv - a.lv); c.pool = L.length; return c.n >= 3 ? [] : [...L.slice(0, 2), ...(c.once?.susaq ? [] : [QUIET])]; }, topics: [],
  hello: c => c.storm ? turn(c, ['Çovğun keçənə qədər bir çaynik içərik.', 'Bu havada ən yaxşı yer buradır.']) : near5(c) ? turn(c, ['Göy stəkan yenə sənindir.', 'Yaxın otur. Telefon susur.', 'Bax belə. Günün ən yaxşı yeri budur.', 'İstidir, üfür. Mən gözləyirəm.']) : tieL(c) === 'dost' ? turn(c, ['İç, dost. Vaxtımız var.', 'İstidir, tələsmə.', 'Yaxşı ki gəldin. Tək çay içmək olmur.']) : turn(c, ['İstidir, yavaş iç.', 'Qənd yanındadır, utanma.', 'Telefon susur. Vaxtımız var.', 'Bir az oturum mən də. Səhərdən ayaq üstəyəm.']),
  work: () => null, bye: 'Çay üçün sağ ol.',
  farewell: c => near5(c) ? turn(c, ['Get. Stəkanı yumuram, yenə gələcəksən.', 'Yolda yavaş. Çay qaçmır, mən də.']) : turn(c, ['Yenə gəl. Çay həmişə var.', 'Nuş olsun. Yolda yavaş sür.', 'Sənə də sağ ol. Bir az dincəldim.']),
};
// ---------- Həsən, the farmer and the oldest friend of grandfather. Friendship only. T.yuk counts what we have brought him.
// YUK: how many deliveries to the farm the event of each star waits for. The memories of grandfather open star by star;
// those with c.home are told only in the evening, in his house, next to the thing they are about.
// The end of the story is not told here: he only knows that grandfather went up to the pass on bad nights.
export const YUK = { 2: 3, 3: 8, 4: 12, 5: 16 };
const GOT = { mektub: 'Poçt? Gözlüyüm içəridədir. Oğlandandırsa, üç dəfə oxuyacağam.', vaksin: 'Vaksindir? Yaxşı. Lalə sabah gəlib iynələri vuracaq.', yem: 'Yem gəldi, şükür. Öküz səhərdən mənə küsülüdür.', suse: 'Tövlənin pəncərəsi üçündür. İki gecədir, oranı yorğanla bağlayıram.' };
export const HESEN = {
  who: 'Həsən', to: 'Həsənə',
  bond({ T }) { const n = !T.tanis ? 0 : !T.emi ? 1 : !T.ogul ? 2 : !T.elcek ? 3 : !T.soz ? 4 : 5; return { star: true, n, t: STAR[n] }; },
  first: [
    { id: 'tanis', free: true, steps: () => [
      'Bakıdan gələn sənsən, hə? Babana oxşayırsan.',
      { ask: [
        ['Babamı yaxşı tanıyırdınız?', ['Qırx il. Bu hasarı birlikdə vurmuşuq.', ['laugh', 'Əyri tərəfi onunkudur. Mən deyirdim, o da deyirdi mənimkidir.']]],
        ['Hə, mənəm.', [['yes', 'Başın sağ olsun. Yaxşı kişi idi, çox danışmazdı.']]],
      ] },
      'Mən Həsənəm. Burada mal-qara çoxdur, danışan azdır.',
    ] },
    { id: 'emi', lv: 1, free: true, alone: true, when: c => !c.job && c.T.yuk >= YUK[2], steps: () => [
      'Üç dəfədir gəlirsən, hələ də bilmirsən mənə nə deyəsən.',
      { ask: [
        ['Düzdür, bilmirəm.', [['laugh', 'Həsən əmi de. Uşaqlıqda elə deyirdin.']]],
        ['Həsən əmi desəm, olar?', [['yes', 'Olar. Uşaqlıqda da elə deyirdin.']]],
      ] },
      'Beş yaşın olardı. Bu masanın altında gizlənirdin, inəkdən qorxurdun.',
    ] },
    { id: 'ogul', lv: 2, free: true, alone: true, when: c => !c.job && c.T.yuk >= YUK[3], steps: () => [
      'Oğlum zəng etmişdi. Yazda gəlir, uşaqları da gətirir.',
      { ask: [
        ['Gözünüz aydın.', [['thanks', 'Sağ ol. İki ildir bu sözü gözləyirəm.']]],
        ['Çoxdan gəlmir?', [['shrug', 'İki ildir. Yol uzaqdır, iş çoxdur. Sən bilirsən bunu.']]],
      ] },
      'Dedim, burada birini görmüşəm, şəhərdən gəlib, qayıtmayıb. İnanmadı.',
    ] },
    { id: 'elcek', lv: 3, free: true, alone: true, when: c => !c.job && c.T.yuk >= YUK[4], steps: () => [
      'Dayan, getmə. Səndə bir əmanətim var. Yox, səhv dedim, məndə sənin əmanətin var.',
      'Babanın əlcəkləridir. Payızda burada unutmuşdu. Dedi, gələn dəfə götürərəm.',
      { ask: [
        ['Gələn dəfə olmadı.', ['Olmadı. Hər səhər mismarda görürəm, əlim getmir yerini dəyişim.']],
        ['Qoy sizdə qalsın.', [['shrug', 'Yox. Əlcək mismardan asılmaq üçün deyil.']]],
      ] },
      'Götür. Sağ tayının baş barmağı yamaqlıdır, nənən tikib. Əlinə olar, baxmışam.',
    ] },
    { id: 'soz', lv: 4, free: true, alone: true, when: c => !c.job && c.T.yuk >= YUK[5], steps: () => [
      'Bir söz var, çoxdan demək istəyirəm. Baban məndən söz almışdı.',
      'Dedi, uşaq gəlsə, ona göz ol. Mən də dedim, gəlməz, şəhərdə işi var.',
      { ask: [
        ['O bilirdi ki, gələcəyəm?', ['Bilmirdi. Amma Nivanın açarını heç kimə vermədi.']],
        ['Siz də göz oldunuz.', [['laugh', 'Hə. Yem sifariş edə-edə. Öküz kökəldi sənə görə.']]],
      ] },
      'Bir şey də dedi. Dedi, qal demə ona. Qalmaq istəsə, özü qalsın. Getsə, yola sal.',
      'Bax, dedim. Ürəyim yüngülləşdi.',
    ] },
    // the fifth star: he counts us among his own
    { id: 'buzov', lv: 5, alone: true, when: c => !c.job, steps: () => [
      'Səhər Qonur doğdu. Dişi buzovdur, ayağa da qalxıb.',
      'Adını sən qoy. Mən on dörd ad qoymuşam, fikrim qurtarıb.',
      { ask: [
        ['Qar olsun.', [['yes', 'Qar. Yaxşıdır. Özü də alnında ağ ləkə var.']], 'Qar'],
        ['Niva olsun.', [['laugh', 'Niva? Qapını iki dəfə çırpmayaq ki, hürkməsin. Yaxşı, Niva olsun.']], 'Niva'],
      ] },
    ] },
    { id: 'stekan', lv: 5, alone: true, when: c => !c.job && c.T.buzov, steps: () => [
      'Bu stəkan babanınkı idi. Bu gün çayı sənə bunda süzdüm.',
      { ask: [
        ['Saxlayın, qırılar.', ['Qırılsın. Stəkan rəfdə durmaq üçün deyil. O da belə deyərdi.']],
        ['Sağ olun, Həsən əmi.', [['yes', 'İç. Yarısını qoysan, inciyərəm. O, axıra qədər içərdi.']]],
      ] },
    ] },
    { id: 'bizim', lv: 5, alone: true, when: c => !c.job && c.T.stekan, steps: () => [
      'Bazarda soruşdular, sənə yük gətirən kimdir. Dedim, bizimkidir.',
      { ask: [
        ['Nə dedilər?', [['laugh', 'Dedilər, onda niyə pul verirsən? Dedim, bizimki olanda daha çox verirlər.']]],
        ['Düz demisiniz.', [['thanks', 'Bilirəm. Yenə də səndən eşitmək yaxşıdır.']]],
      ] },
    ] },
    { id: 'sekil5', lv: 5, alone: true, when: c => !c.job && c.T.bizim, steps: () => [
      'Oğlum uşaqların şəklini göndərib. Balacası masanın altındadır.',
      { ask: [
        ['Yazda bura da girər.', [['yes', 'Girsin. Çayı ora verməyi bilirəm.']]],
        ['Mənə oxşayır.', [['laugh', 'Oturuşu oxşayır. O da çıxmır ki çıxmır.']]],
      ] },
    ] },
  ],
  topics: [
    kete('ferma', 'Nənəm sizə kətə göndərib.', 0, () => ['Kətə? Otuz il bundan qabaq da belə iy gəlirdi o evdən.', { ask: [['Tez-tez gedirdiniz?', [['laugh', 'Bişirən gün gedirdim. Təsadüfən. Baban təsadüfə inanmırdı.']]], ['Nuş olsun.', [['thanks', 'Nənənə de, dəsmalı özüm gətirəcəyəm. Boş gətirməyəcəyəm.']]]] }]),
    // in his house
    { id: 'nerd', lv: 2, when: c => c.home, q: 'Nərdi kiminlə oynayırsınız?', steps: () => [
      'Babanla. Bu, yarımçıq qalan oyundur. Növbə onundur.',
      { ask: [
        ['Yığışdırmamısınız?', [['shrug', 'Tələsən yoxdur. Tozunu alıram, daşlara dəymirəm.']]],
        ['Kim udurdu?', [['laugh', 'O. Ona görə də deyirəm, qoy dursun, bəlkə fikrini dəyişər.']]],
      ] },
      'İkinci stəkanı da vərdişdən süzürəm. Soyuq olmasın, iç.',
    ] },
    { id: 'sekil', lv: 3, when: c => c.home, q: 'Divardakı şəkli kim çəkib?', steps: () => [
      'Nənən. Hasarı qurtardığımız gün idi.',
      'Baban dedi, əyri tərəf düşməsin. Nənən də düz ora tutdu.',
      { ask: [
        ['Nənəm belə şey edər.', [['laugh', 'Edər. Üç gün danışmadılar. Dördüncü gün özü mismarladı bu şəkli.']]],
        ['Babam burada gülür.', ['Şəkildə bir dəfə gülüb, o da budur. Ona görə divardadır.']],
      ] },
    ] },
    { id: 'tanisliq', lv: 1, q: 'Babamla necə tanış olmusunuz?', steps: () => [
      'Qar gecəsi idi. Ot dolu xizəyim yolda qalmışdı. O gəldi, bağladı Nivaya, çəkdi.',
      'On addım getdik, Niva da batdı.',
      { ask: [
        ['Sonra nə etdiniz?', ['Səhərə qədər maşında oturduq. Bir çörək, bir soğan. Səhər artıq dost idik.']],
        ['Yaxşı köməkdir.', [['laugh', 'Mən də elə dedim. O da dedi, heç olmasa, tək deyilsən.']]],
      ] },
    ] },
    { id: 'mal', lv: 1, q: 'Neçə inəyiniz var?', steps: () => [
      'On dörd inək, bir öküz. Öküz özünü müdir sayır.',
      { ask: [['Bəs müdir kimdir?', [['laugh', 'Ağca. Ən qoca inəkdir, o durmasa, heç biri durmur.']]], ['Hamısına tək baxırsınız?', [['shrug', 'Öyrəşmişəm. Səhər beşdə duranda gün uzun olur.']]]] },
    ] },
    { id: 'lale', lv: 1, q: 'Lalə bura tez-tez gəlir?', steps: () => [
      'Nə vaxt çağırsam. Keçən qış gecə üçdə gəldi, paltosu da əynində yox idi.',
      { ask: [['O özünə heç baxmır.', [['yes', 'Baxmır. Sən görəndə de, məni eşitmir.']]], ['Yaxşı baytardır?', ['Yaxşı baytar çoxdur. Gecə üçdə gələn azdır.']]] },
    ] },
    { id: 'qis', lv: 1, q: 'Bu qış çətindir?', steps: c => [
      c.temp < -8 ? 'Suyu səhər balta ilə qırıram. Hə, çətindir.' : 'Hələ yumşaq keçir. Pisi qabaqdadır.',
      { ask: [['Yem çatacaq?', ['Sən gətirsən, çatar.']], ['Necə dözürsünüz?', [['laugh', 'Soba, çay, bir də öküzlə dava. Günlər keçir.']]]] },
    ] },
    { id: 'baba', lv: 2, q: 'Babam burada nə edirdi?', steps: () => [
      'Deyirdi, yolüstüdür. Yolu bura düşmürdü, özü salırdı.',
      { ask: [['Nə danışırdınız?', ['Heç nə. Oturub yola baxırdıq. Bəzən ən yaxşı söhbət elə odur.']], ['Mənə heç deməyib.', [['shrug', 'Deməzdi. Səndən isə çox danışırdı.']]]] },
    ] },
    { id: 'usaq', lv: 2, q: 'Masanın altında çox gizlənirdim?', steps: () => [
      'Bir dəfə axşama qədər çıxmadın. İnək sənə baxmışdı.',
      { ask: [
        ['Babam nə etdi?', ['Özü də girdi masanın altına. Bir saat oturdunuz. Çayı ora verdim.']],
        ['Kim çıxartdı məni?', [['laugh', 'Heç kim. Baban dedi, çıxmaq istəyəndə çıxacaq. Acanda çıxdın.']]],
      ] },
      'O gün ona dedim ki, sən bu uşağı korlayırsan. Dedi, Həsən, sus, çay ver.',
    ] },
    { id: 'seher', lv: 2, q: 'Şəhərdə yaşamaq istəmisiniz?', steps: () => [
      'Bir həftə yaşamışam. Gecə heç kim susmurdu.',
      { ask: [['Mən də yata bilmirdim.', [['yes', 'Burada yatırsan? Onda düz gəlmisən.']]], ['Mən öyrəşmişdim.', ['İnsan hər şeyə öyrəşir. Yaxşıya öyrəşmək çətindir.']]] },
    ] },
    { id: 'getdim', lv: 3, q: 'Mən Bakıya gedəndə babam nə dedi?', steps: () => [
      'Heç nə. Gəldi, baltanı götürdü, axşama qədər odun yardı. Mənim odunumu.',
      { ask: [
        ['Mənə deyirdi, yaxşı edirsən.', [['yes', 'Sənə elə deyərdi. Gedən arxaya baxmasın deyə.']]],
        ['Mən bunu bilmirdim.', ['Bilməyəsən deyə mənim həyətimdə yarırdı.']],
      ] },
      'O odun iki qış çatdı mənə.',
    ] },
    { id: 'niva', lv: 3, q: 'Babamın Nivasını xatırlayırsınız?', steps: () => [
      'Qapısını iki dəfə çırpmasan, bağlanmazdı. Səsindən bilirdim ki, gəlir.',
      { ask: [['O səs üçün darıxırsınız?', [['shrug', 'Hərdən səhərlər qulaq asıram. Vərdişdir.']]], ['Mən də iki dəfə çırpıram.', [['laugh', 'Onda düz öyrənmisən.']]]] },
    ] },
    { id: 'hasar', lv: 3, q: 'Hasarın əyri tərəfini düzəldək?', steps: () => [
      'Yox. Qoy qalsın.',
      { ask: [['Başa düşdüm.', [['yes', 'Bilirdim, başa düşəcəksən.']]], ['Nə vaxt desəniz, gələrəm.', [['thanks', 'Sağ ol. O biri tərəfi düzəldərik. Mənimki də düz deyil, düzünü desəm.']]]] },
    ] },
    { id: 'axirinci', lv: 4, q: 'Babamı axırıncı dəfə nə vaxt gördünüz?', steps: () => [
      'Yanvarda. Yataqda idi. Halını soruşdum, o məndən yolu soruşdu.',
      { ask: [
        ['Hansı yolu?', ['Aşırımı. Dedi, qar çoxdur, keçən var?']],
        ['Siz nə dediniz?', ['Dedim, yol açıqdır, hamı keçir. Bağlı idi.']],
      ] },
      'Qırx ildə ona bir yalan demişəm, o da budur. Gözünü yumdu, yatdı. Peşman deyiləm.',
    ] },
    { id: 'gece', lv: 4, q: 'Babam qışda burada gecələyirdi?', steps: () => [
      'Yox. Hava pozulan kimi çayını yarımçıq qoyub gedirdi. Deyirdi, işim var.',
      { ask: [
        ['Hara gedirdi?', [['shrug', 'Yuxarı, aşırıma tərəf. Soruşurdum, gülürdü.']]],
        ['Çovğunda nə iş?', [['shrug', 'Mən də onu soruşurdum. Deyirdi, sən çayını iç.']]],
      ] },
      'Bu qış aşırımda işıq da görmürəm. Bəlkə elə-belədir. Bilmirəm.',
    ] },
    { id: 'ata', lv: 5, when: c => c.T.hasar, q: 'Hasarın əyri tərəfi doğrudan babamındır?', steps: () => [
      'Yox. Mənim də deyil.',
      'Atanındır. On yaşı var idi, dirəkləri özü basdırdı. Axşam qürurla baxırdı.',
      { ask: [
        ['Bəs niyə bir-birinizə atırdınız?', ['Uşaq eşitməsin deyə. O dedi səninkidir, mən dedim səninki. Elə qaldı.']],
        ['Ona görə düzəltmirsiniz.', [['yes', 'Ona görə. Külək yıxsa da, elə əyri vuracağam.']]],
      ] },
      'Qırx il mübahisə etdik, bir dəfə də düzünü demədik. İndi sən bilirsən.',
    ] },
    { id: 'ata2', lv: 5, when: c => c.T.ata, q: 'Atam uşaqlıqda necə idi?', steps: () => [
      'Sakit. Danışmazdı, düzəldərdi. Saatımı da söküb yığdı, iki vint artıq qaldı.',
      { ask: [
        ['Saat işlədi?', [['laugh', 'Bu günə qədər işləyir. O iki vinti də saxlayıram.']]],
        ['Mənə heç danışmamışdı.', ['Danışmazdı. Bir gün o vintləri sənə göstərərəm.']],
      ] },
    ] },
    { id: 'nece', lv: 5, when: c => c.T.buzov, q: 'Buzov necədir?', steps: c => [
      `${c.T.buzov === 'Niva' ? 'Niva' : 'Qar'}? Anasından çox məni əmir.`,
      { ask: [
        ['Böyüyəndə sakitləşər.', [['shrug', 'Öküz üçün də elə deyirdilər.']]],
        ['Məni tanıyar?', [['yes', 'Maşının səsinə qulağını dikir. Deməli, tanıyır.']]],
      ] },
    ] },
    { id: 'nenem', lv: 5, q: 'Nənəmi cavanlıqdan tanıyırsınız?', steps: () => [
      'Toylarında at mən sürmüşəm. Yarı yolda at dayandı, nənən düşüb özü çəkdi.',
      { ask: [
        ['Babam nə etdi?', [['laugh', 'Güldü. Sonra düşüb kömək etdi. Düz ardıcıllıq deyildi.']]],
        ['İnanıram, edər.', [['yes', 'O gündən bilirdim, o evdə kim sürür.']]],
      ] },
    ] },
    { id: 'yaz', lv: 5, q: 'Yazda işiniz çox olacaq?', steps: () => [
      'Damı örtmək, arxı açmaq, malı çəmənə çıxarmaq. Bir də oturub baxmaq.',
      { ask: [
        ['Mən də gələrəm.', ['Oturub baxmağa gəl. O işi tək görmək olmur.']],
        ['Yorulmursunuz?', [['shrug', 'Yorulanda bilirəm ki, gün düz keçib.']]],
      ] },
    ] },
    { id: 'meslehet', lv: 5, q: 'Mənə bir məsləhət verin.', steps: () => [
      'Axşam evə girəndə əvvəl nənəni soruş, sonra yeməyi.',
      { ask: [
        ['Həmişə belə edirəm.', [['laugh', 'Onda məsləhət qurtardı. Çay iç.']]],
        ['Başqa?', ['Sevdiyin adama sabah demə. Bu gün de.', ['shrug', 'Bunu mən özüm gec öyrəndim.']]],
      ] },
    ] },
    sit('Bir az yanınızda oturum.', c => c.storm ? QONAQ_H.cov : QONAQ_H.adi),
  ],
  hello(c) {
    if (c.job === 'here') return c.T.zerer ? 'Xoş gəldin. Bu dəfə salamatdır?' : c.storm ? 'Bu havada yola çıxmısan? Keç bəri, yel tutmasın.' : ['Xoş gəldin. Yolda əziyyət çəkmədin?', 'Gəldin? Maşının səsini aşağıdan eşitdim.', 'Salam, salam. Öküz səni məndən tez gördü.'][(c.T.yuk || 0) % 3];
    return c.storm ? 'Çovğun gəlir. Çox ləngimə, yol bağlanar.' : c.T.emi ? 'Xoş gördük, qonşu.' : 'Salam. Bu dəfə əliboşsan? Olsun, xoş gəldin.';
  },
  tired: () => 'Heyvanlar gözləyir, işimə baxım. Sonra danışarıq.',
  work(c) {
    if (c.job !== 'here') return null; const bad = c.cond < 70, meh = c.cond < 92;
    return { t: 'Yükünüzü gətirdim, masadadır.', steps: [{ see: true }, GOT[c.kind] || `${c.cargo}? Yaxşı, gözləyirdim.`,
      ...(bad ? [['shrug', 'Amma yarısı xarab olub. Yolda nə etmisən buna?']] : meh ? ['Bir az əzilib, olsun. Yolu görürəm.'] : ['Hamısı salamatdır. Əlin var imiş.']),
      { pay: true }, ['thanks', `Bu da haqqın, ${c.pay} manat.${bad ? ' Artığını verə bilmərəm.' : c.mult > 1.05 ? ' Hava pisdir deyə üstünə də qoydum.' : ''}`]] };
  },
  bye: c => c.job === 'here' ? 'Bir dəqiqəyə qayıdıram.' : 'Sağ olun, mən gedim.',
  // until the board on his table has been spoken of, he asks us in for the evening
  farewell: c => !c.home && !c.storm && c.T.emi && !c.T.nerd && c.hour < 18 ? 'Axşam vaxtın olsa, evə gəl. Altıdan sonra içəridəyəm.' : c.storm ? 'Yavaş sür. Çatanda nənən zəng eləsin.' : c.hour >= 18 || c.hour < 7 ? 'Yolun açıq olsun. Qaranlıqda döngələrə tələsmə.' : ['Yolun açıq olsun. Nənənə salam de.', 'Sağ ol. Yenə gəl, yüksüz də gəl.'][(c.T.yuk || 0) % 2],
};
// ---------- Aylin, the voice of the night radio. She watches the roads from the hill: to her we are the only headlight down there, so she calls us Fara.
// Hearts, or stars when the player chose friendship or loves Lalə. T.yuk counts what we have brought to the station.
// AY: how many parcels the event of each heart waits for; the fourth and fifth also wait for GATE, so that neither love comes earlier than the other. Third: the storm night, told here until it can be lived through.
// Fourth: her question about the northern lights, until that night exists. Fifth: the confession, or the key given to a friend.
export const AY = { 2: 2, 3: 5, 4: 9, 5: 13 };
const HELLO_A = {
  sevgi: ['Gəldin. Son iyirmi dəqiqəni pəncərədə keçirmişəm.', 'Fara söndü, qapı açıldı. Ən sevdiyim ardıcıllıqdır.', 'Yaxın gəl. Mikrofon bağlıdır.', 'Bu gün efirdə iki dəfə güldüm. Günahkar gəldi.', 'Səni gördüm, çayı qoydum. Dörd dəqiqə yarım. Dəqiqsən.'],
  isti: ['Salam, Fara. Son döngədə yavaşladın, gördüm.', 'Gəldin? Jurnala yazım: tək fara, sağ-salamat.', 'Səni aşağı körpüdən izləyirəm. Darıxdırıcı sürürsən, yaxşı mənada.'],
  dost: ['Salam, dost Fara. Bu gün hava da, sən də vaxtında gəlmisiniz.', 'Gəl, isin. Bu gün iki nəfər zəng edib, ikisi də nömrəni səhv yığmışdı.'],
  yaxin: ['Gəldin, Fara. Çay hazırdır, qar da dayanıb.', 'Efirə beş dəqiqə var. Beş dəqiqə mənimsən.', 'Bu gün görünüş yaxşıdır. Səni lap uzaqdan gördüm.'],
};
export const AYLIN = {
  who: 'Aylin', to: 'Aylinə',
  bond(c) {
    const T = c.T, said = tie(T), star = tieA(c) === 'dost', n = !T.tanis ? 0 : !T.ses ? 1 : !T.covgun ? 2 : !said ? 3 : (star ? T.acar : sure(T)) ? 5 : 4;
    return { star, n, t: (star ? STAR : HEART)[n] };
  },
  first: [
    { id: 'tanis', free: true, steps: () => [
      'Dayan, demə. Sən aşağıdakı farasan, hə?',
      { ask: [
        ['Fara?', ['Buradan yol bir xətdir, maşın da bir işıq. Gecələr o işıq çox vaxt sənsən.']],
        ['Sən də radiodakı səssən.', [['laugh', 'Mənəm. Adətən bunu eşidəndə deyirlər ki, səni daha hündür bilirdik.']]],
      ] },
      'Mən Aylinəm. Havaya baxıram, sonra da onu hamıya danışıram.',
      'İçəri keç, qapını ört. İstini itirsək, onu da proqnoza yazmalıyam.',
    ] },
    // Lalə has our heart: they are friends, she knows it before we say a word
    { id: 'xeber', lv: 1, free: true, alone: true, when: c => !c.job && loves(c, 'baytar'), steps: c => [
      'Dünən Lalə zəng etdi. On dəqiqə inək öskürəyindən danışdı, sonra dedi ki, xoşbəxtdir.',
      tie(c.T) === 'yaxin' ? { ask: [
        ['Bunu sənə özüm deməli idim.', [['shrug', 'Deməli idin. Bir az incidim, keçər. Hava kimidir.'], 'Çayını iç. Dostum olmağın bitmir ki.']],
        ['Məndən inciyirsən?', ['Bir az. Sabaha keçər, proqnozum belədir.', 'Dostum olmağın bitmir ki.']],
      ] } : { ask: [
        ['O sənə hər şeyi danışır?', [['laugh', 'Hər şeyi. Hədiyyə seçəndə əvvəl məndən soruş.']]],
        ['Mən də xoşbəxtəm.', [['yes', 'Görünür. Buradan da görünür.']]],
      ] },
    ] },
    { id: 'ses', lv: 1, free: true, alone: true, when: c => !c.job && c.T.yuk >= AY[2], steps: () => [
      'Bir sual. Mən radioda danışanda səsi azaldırsan?',
      { ask: [
        ['Yox, artırıram.', [['laugh', 'Yalan olsa da, xoşuma gəldi.']], 'artir', 1],
        ['Yaxşı mahnıdan sonra, hə.', [['shrug', 'Düz dedin. Yaxşı mahnı ilə yarışmıram.']], 'azalt'],
      ] },
      'Üç ildir bu otaqda divara danışıram. Divar heç vaxt demir ki, sağ ol, çatdım.',
      'Sən çatanda de. Jurnalda sənə ayrıca səhifə açmışam.',
    ] },
    { id: 'covgun', lv: 2, free: true, alone: true, when: c => !c.job && c.T.yuk >= AY[3], steps: () => [
      'Birinci qışımda çovğun üç gün çəkdi. Heç kim zəng etmirdi, xətt qırılmışdı.',
      'Səsimi unutmayım deyə proqnozu ucadan oxuyurdum. Köhnəsini, sonra yenə köhnəsini.',
      { ask: [
        ['Heç kim gəlmədi?', ['Üçüncü gün Lalə gəldi. Dizə qədər qarda, əlində termos. Dedi ki, yolüstü idim.', ['laugh', 'Bu təpə heç yerin yolüstü deyil.']]],
        ['İndi olsa, mən gələrdim.', ['Çovğunda gəlmə. Mən onu hər axşam deyirəm.', ['shrug', 'Amma sağ ol. Bunu heç kim deməmişdi.']], 'gel', 1],
      ] },
      'O vaxtdan çovğunda efiri bağlamıram. Bəlkə kimsə mənim kimi oturub qulaq asır.',
    ] },
    { id: 'aramiz', lv: 3, free: true, alone: true, when: c => !c.job && c.T.yuk >= AY[4] && c.G.trips >= GATE[4] && ['xerite', 'deniz', 'qulle', 'sehv'].filter(k => c.T[k]).length > 1, steps: c => [
      'O yaşıl işıqları gecələr görürsən? Onlar xırdasıdır. Cihaz deyir, böyüyü gəlir, göyün yarısını tutanı.',
      'Çıxsa, gecənin bir vaxtı kimə zəng edəcəyimi fikirləşdim. Siyahı qısa oldu.',
      { ask: [
        ...(loves(c, 'baytar') ? [] : [['Birinci mənə zəng et.', ['Birinci sənsən. İkinci yoxdur, onu demirdim.', ['shrug', 'Telefonu yanında saxla, Fara.']], 'yaxin', 1]]),
        ['Laləni də götürüb üçümüz baxarıq.', [['yes', 'Yaxşı fikirdir. O termosu gətirər, sən bizi gətirərsən.']], 'dost'],
        ...(loves(c, 'baytar') ? [['Zəng et, durub gələrəm.', [['yes', 'Dost dediyin elə olur. Yazdım.']], 'dost']] : [['Mən bərk yatıram.', [['laugh', 'Onda uzun zəng çalaram. Sən bir fikirləş.']], 'bilmir']]),
      ] },
    ] },
    { id: 'hiss', lv: 4, free: true, alone: true, when: c => !c.job && c.T.yuk >= AY[5] && c.G.trips >= GATE[5] && c.T.jurnal && tieA(c) === 'yaxin', steps: c => [
      'Dünən efirdə çaşdım. Aşırımda görünüş zəifdir deməli idim, sənin adını dedim.',
      { ask: [
        ['Hamı eşitdi?', [['laugh', 'Hamı. Nənən zəng etdi, dedi ki, qızım, bu gün havanı lap aydın dedin.']], '', 1],
        ['Mən eşitmədim.', [['shrug', 'Bir dəfə lazım olanda radion sönülü olub.']]],
      ] },
      ...(tie(c.G.told?.baytar || {}) === 'yaxin' ? ['Lalənin də ürəyi səndədir, görürəm. Tələsmə. Nə desən, ikimiz də inciməyəcəyik.'] : []),
      'Ona görə indi mikrofonsuz soruşuram. Yaxından. Sən nə deyirsən?',
      { ask: [
        ['Səni sevirəm, Aylin.', ['Gözlə, bunu jurnala yazım... Yox, bunu yazmıram. Bu mənimdir.', ['laugh', 'Mən də səni sevirəm, Fara.']], 'sevgi', 2],
        ['Mənə bir az vaxt ver.', [['yes', 'Götür. Mən onsuz da buludların getməyini gözləyən adamam.']], 'gozle'],
        ['Dost qalaq, Aylin.', ['Yaxşı. Açıq hava kimi dedin, sağ ol.', ['yes', 'Jurnaldakı səhifən yerində qalır.']], 'dost'],
      ] },
    ] },
    { id: 'acar', lv: 4, free: true, alone: true, when: c => !c.job && c.T.yuk >= AY[5] && c.T.jurnal && tieA(c) === 'dost', steps: () => [
      'Al, bu açar stansiyanındır. Üç ildir ehtiyatı kimə verəcəyimi bilmirdim.',
      { ask: [
        ['İtirsəm?', [['laugh', 'Onda qapını döyərsən. Qapı onsuz da açıqdır.']]],
        ['Yaxşı saxlayaram.', [['thanks', 'Bilirəm. Mən işığa baxıram, sən həmişə geri qayıdırsan.']]],
      ] },
      'Çovğunda yaxında olsan, evə tələsmə, bura gir. Mən yatmışamsa da, soba yanır.',
    ] },
    // the fifth heart: one scene a visit, she begins some of them
    { id: 'sehife', lv: 5, alone: true, when: c => !c.job && sure(c.T), steps: () => [
      'Jurnalda sənin səhifən doldu. Bu gün təzəsini açdım.',
      { ask: [
        ['Köhnəsini nə etdin?', ['Saxladım. Axırıncı sətirdə yazılıb: fara gəldi, qaldı.'], '', 1],
        ['Təzəsində nə var?', [['laugh', 'Hələ heç nə. Çayını iç, yazmağa bir şey olsun.']]],
      ] },
    ] },
    { id: 'pisik', lv: 5, alone: true, when: c => !c.job && c.T.sehife && sure(c.T), steps: () => [
      'Pişik dünən sənin yerində yatdı. Üç ildir mənim yerimdə yatmır.',
      { ask: [
        ['Qısqanırsan?', [['laugh', 'Pişiyi, yoxsa səni? Hələ qərar verməmişəm.']], '', 1],
        ['Yerimi qaytarsın.', [['shrug', 'Özün de. O, proqnoza qulaq asmır, mənə necə assın?']]],
      ] },
    ] },
    { id: 'saydim', lv: 5, alone: true, when: c => !c.job && c.T.pisik && sure(c.T), steps: () => [
      'Dünən döngədə işığın itdi. Sayırdım. İyirmini keçdi.',
      { ask: [
        ['Dayanıb pəncərənə baxırdım.', ['Otuz dörddə çıxdın.', ['laugh', 'Bir də baxsan, işığını iki dəfə yandır. Ürəyim yerinə düşsün.']], '', 1],
        ['Yol buzlu idi, yavaş sürürdüm.', [['yes', 'Düz etmisən. Yavaş sür, mən yüzə qədər saya bilirəm.']]],
      ] },
    ] },
    { id: 'stul', lv: 5, alone: true, when: c => !c.job && c.T.saydim && sure(c.T), steps: () => [
      'Mikrofonun yanına ikinci stul qoydum.',
      { ask: [
        ['Mən efirdə danışmaram.', [['yes', 'Danışma. Otur, mən gülümsəyəndə səsimdən bilinsin.']], '', 1],
        ['Bəs pişik?', [['laugh', 'O artıq oturub. Üçüncüsünü axtarıram.']]],
      ] },
    ] },
    { id: 'susdu', lv: 5, alone: true, when: c => !c.job && c.T.stul && sure(c.T), steps: () => [
      'Dünən bir maşın iki saat gecikdi. Sağ-salamat çatdı, amma əlim hələ titrəyir.',
      { ask: [
        ['Əlini ver.', ['Yaxşı. İndi titrəmir.', ['thanks', 'Mən hamını evə yola salıram. Məni soruşan sən oldun.']], '', 1],
        ['Çatıb da. Səsini eşidirdi.', [['yes', 'Hə. Sürücü də elə dedi. Bir də səndən eşitmək istəyirdim.']], '', 1],
      ] },
    ] },
    { id: 'dsehife', lv: 5, alone: true, when: c => !c.job && c.T.acar && tieA(c) === 'dost', steps: () => [
      'Jurnala təzə bölmə açdım: dostlar. Hələlik iki ad var.',
      { ask: [
        ['Biri mənəm?', [['yes', 'Biri sən, biri Lalə. Pişik namizəddir.']]],
        ['Az deyil?', [['shrug', 'Üç il bir idi. Yüz faiz artım, rəsmi rəqəmdir.']]],
      ] },
    ] },
    { id: 'dyorgun', lv: 5, alone: true, when: c => !c.job && c.T.dsehife && tieA(c) === 'dost', steps: () => [
      'Bu gün səsim çıxmır. Axşam efirini necə oxuyacağam, bilmirəm.',
      { ask: [
        ['Çay dəmləyim.', [['thanks', 'Dəmlə. Mən bu gün səssiz ev sahibiyəm.']]],
        ['Qısa oxu.', ['"Soyuqdur, evdə qalın." Hə, bəsdir.', ['laugh', 'Üç il boş yerə uzun yazmışam.']]],
      ] },
    ] },
  ],
  topics: [
    GIFT.meteo,
    kete('meteo', 'Sənə bir şey gətirmişəm. Kətədir.', 1, () => ['Bu yuxarıya isti yemək çatmır. Bu çatıb.', { ask: [['Nənəm bükmüşdü.', [['thanks', 'Axşam efirdə təşəkkür edərəm. Adını demədən, o bilər.']]], ['Yolda az qala yeyirdim.', [['laugh', 'Qırağı dişlənib. Yox, zarafatdır. Amma üzün dəyişdi.']]]] }]),
    { id: 'efir', lv: 1, q: 'Radioda salam mənə idi?', when: c => c.T.salam, steps: () => [
      'Yolda tək bir fara vardı. Sən nə fikirləşirsən?',
      { ask: [
        ['Mənə idi.', [['yes', 'Sənə idi. Bir dəfəlik etdim, öyrəşmə.']], '', 1],
        ['Bəlkə traktor idi.', [['laugh', 'Onda bir traktorçu bu axşam çox sevinib.']]],
      ] },
    ] },
    { id: 'cihaz', lv: 1, q: 'Bu cihazlar nəyi ölçür?', steps: () => [
      'O qələm təzyiqi çəkir. Xətt aşağı düşəndə mən də susuram, qulaq asıram.',
      { ask: [
        ['Çovğunu əvvəldən bilirsən?', ['Altı saat əvvəl. Dizim isə səkkiz saat əvvəl bilir.', ['laugh', 'Dizimi rəsmi hesabata yazmırlar.']]],
        ['Səhv salsa?', ['Pəncərəyə baxıram. O heç vaxt xarab olmur.']],
      ] },
    ] },
    { id: 'cekme', lv: 1, q: 'Çəkmələrin niyə sarıdır?', steps: () => [
      'Qarda yıxılsam, tapsınlar deyə.',
      { ask: [
        ['Ciddi deyirsən?', [['yes', 'Ciddi. Bir də xoşuma gəlir, amma birinci səbəb daha ağıllı səslənir.']]],
        ['Ördək kimi.', [['laugh', 'Lalə də belə deyir. O, heyvanlardan başı çıxan adamdır, mübahisə etmirəm.']], '', 1],
      ] },
    ] },
    { id: 'yuxu', lv: 1, q: 'Sən nə vaxt yatırsan?', steps: () => [
      'Səhər hesabatından sonra. Bir də günorta, divanda. Pişik yer versə.',
      { ask: [
        ['Mən də gecələr yatmırdım.', ['Şəhərdə? Orada gecə yoxdur ki, işıqları söndürmürlər.']],
        ['Tək darıxmırsan?', ['Darıxıram. Ona görə mikrofonu yandırıram.', ['shrug', 'Hava bəhanədir, bunu bilirsən də.']]],
      ] },
    ] },
    { id: 'lale', lv: 1, q: 'Lalə ilə çoxdan dostsunuz?', steps: c => [
      'Birinci qışdan. Hər axşam zəngləşirik. O heyvanlardan danışır, mən buludlardan.',
      loves(c, 'baytar') ? 'İndi bir az da səndən danışırıq. Narahat olma, yaxşı şeylər.' : 'Çayı da o göndərir. Soyuqdəymə üçündür deyir, mən dadına görə içirəm.',
    ] },
    { id: 'banka', lv: 2, q: 'O bankalarda nə var?', steps: () => [
      'Hər qışın ilk qarı. Əriyib, su kimi görünür. Amma mən bilirəm hansı hansıdır.',
      { ask: [
        ['Bu qışınkı da var?', [['yes', 'Dördüncü banka. Həmin axşam yolda tək bir maşın var idi.'], 'Hansı maşın olduğunu sonra bildim.']],
        ['Suyu niyə saxlayırsan?', [['shrug', 'Adamlar şəkil saxlayır. Mənim şəklim ərimiş çıxıb.']]],
      ] },
    ] },
    { id: 'teleskop', lv: 2, q: 'Teleskopla nəyə baxırsan?', steps: () => [
      'Açıq gecələrdə aya. Buludlu gecələrdə yola.',
      { ask: [
        ['Mənə də baxırsan?', ['Faranın biri zəifdir. Sol tərəf. Kamala de, baxsın.', ['laugh', 'Hə, baxıram.']], '', 1],
        ['Ayda nə görünür?', ['Heç kim. Ona görə rahatdır, proqnoz istəyən yoxdur.']],
      ] },
    ] },
    { id: 'nene', lv: 2, q: 'Nənəm sənə zəng edir?', steps: () => [
      'Sən yola çıxan kimi. Havanı soruşur, amma havanı soruşmur.',
      { ask: [
        ['Sən nə deyirsən?', [['yes', 'Deyirəm ki, işığını görürəm. O da deyir, sağ ol, qızım, mən yatım.']]],
        ['Mənə deməyib.', ['Deməz. Sən də bilmədiyini de. O belə rahatdır.']],
      ] },
    ] },
    { id: 'xerite', lv: 3, q: 'Xəritədəki sancaqlar nədir?', steps: () => [
      'Qırmızılar maşınların qarda qaldığı yerlərdir. Yanan isə indi yolda olandır.',
      { ask: [
        ['Yanan mənəm?', ['İndi buradasan, amma söndürmədim.', ['shrug', 'Söndürəndə otaq bir az boş görünür.']], '', 1],
        ['Qırmızılar çoxdur.', [['yes', 'Hər birinin adını bilirəm. Hamısı evinə çatıb. Yavaş sür ki, sənin üçün sancaq axtarmayım.']]],
      ] },
    ] },
    { id: 'deniz', lv: 3, q: 'Bu təpədən hara gedərdin?', steps: () => [
      'Dənizə. Üç ildir dalğa deyəndə hamı radio dalğası başa düşür.',
      { ask: [
        ['Yayda gedək.', ['Kim aparır?', { ask: [
          ['Mən.', [['laugh', 'On saat yol. On saat susmayacağam, bilirsən də.']], 'gedek', 1],
          ['Avtobus.', [['laugh', 'Romantik adamsan, Fara.']], 'avtobus'],
        ] }]],
        ['Mən dənizin yanından gəlmişəm.', ['Bilirəm. Bakıda küləyə necə dözürdünüz? Burada külək heç olmasa, xəbər verir.']],
      ] },
    ] },
    { id: 'qulle', lv: 3, q: 'Küləkdə qüllə yıxılmır?', steps: () => [
      'Səs salır, amma dözür. Hər payız çıxıb boltlarını özüm sıxıram.',
      { ask: [
        ['O hündürlüyə?', ['On doqquz metr. Yuxarıda əllərim titrəyir, aşağıda dizlərim.', ['shrug', 'Payızda gəl, alətləri uzadarsan.']]],
        ['Mən qalxmazdım.', [['laugh', 'Mən də elə deyirdim. Sonra antenna düşdü, efir susdu.']]],
      ] },
    ] },
    { id: 'sehv', lv: 3, q: 'Proqnozun heç səhv çıxıb?', steps: () => [
      'Bir dəfə toy günü. Dedim, günəşli olacaq. Dolu yağdı, noğul boyda.',
      { ask: [
        ['Gəlin nə dedi?', [['laugh', 'Heç nə. İki ildir mənə heç nə demir.']]],
        ['Hamı səhv edir.', [['thanks', 'Bunu efirdə deyim? Yox, deməyim. Sonra hamı mənə inanmaz.']]],
      ] },
    ] },
    { id: 'cavab', lv: 3, q: 'O böyük işıq çıxsa, mənə zəng et.', when: c => c.T.aramiz === 'bilmir' && !loves(c, 'baytar'), steps: () => [
      'Bərk yatırdın?',
      { ask: [
        ['Sənin zənginə durram.', ['Onda birinci sənə. Fikirləşib dedin, bunu eşitdim.'], 'yaxin', 1],
        ['Dostlar bunun üçündür.', [['yes', 'Yaxşı, dost. Termosu da götür.']], 'dost'],
      ] },
    ] },
    { id: 'jurnal', lv: 4, q: 'Jurnalda mənim səhifəmdə nə yazılıb?', steps: () => [
      'Oxuyum? Beşi, axşam. Tək fara, körpünün yanında dayandı. İki dəqiqə.',
      'Altısı. Tək fara, tez keçdi. Yeddisi. Fara yoxdur.',
      { ask: [
        ['Yeddisində evdə idim.', [['yes', 'Bilirəm. Altında yazmışam: yəqin yatıb, yaxşı edib.']]],
        ['Körpüdə çaya baxırdım.', ['Mən də işığa baxırdım. Deməli, iki nəfər idik.'], '', 1],
      ] },
    ] },
    { id: 'isiq', lv: 4, q: 'Aşırımda işıq görürsən?', steps: () => [
      'Əvvəl görürdüm. Hava pozulanda yuxarıda biri yanırdı. Jurnala yazırdım: aşırım, işıq var.',
      'Bu qış o sətri bir dəfə də yazmamışam.',
      { ask: [
        ['Kim yandırırdı?', [['shrug', 'Bilmirəm. Soruşmağa adam tapmadım. Mən də ora baxıb rahat yatırdım.']]],
        ['Bəlkə lampası xarabdır.', ['Bəlkə. Amma lampanı kimsə yandırır, Fara. Özü yanmır.']],
      ] },
    ] },
    { id: 'qorxu', lv: 4, q: 'Səni nə qorxudur?', steps: c => [
      'İşığın yarıda sönməyi. Döngəyə girirsən, dağ örtür. Sayıram. İyirmiyə qədər.',
      { ask: [
        tieA(c) === 'yaxin' ? ['İyirmidən əvvəl çıxaram.', [['yes', 'Çıx. Mən saymaqda yaxşı deyiləm, on beşdə qalıram.']], '', 1] : ['Tez keçməyə çalışaram.', [['shrug', 'Tez yox. Mən uzun saya bilirəm.']]],
        ['Çıxmasa?', ['Onda efirə çıxıb hamını oyadaram. Bir dəfə etmişəm. Sürücü sadəcə çay içirmiş.']],
      ] },
    ] },
    { id: 'gozle', lv: 4, q: 'O sualına cavab verim.', when: c => c.T.hiss === 'gozle' && !loves(c, 'baytar'), steps: () => [
      'Buludlar getdi?',
      { ask: [
        ['Getdi. Səni sevirəm.', ['Bilirdim, təzyiq səhərdən qalxırdı.', ['laugh', 'Mən də səni sevirəm, Fara.']], 'sevgi', 2],
        ['Getdi. Dost qalaq.', [['yes', 'Yaxşı. Açıq hava açıq havadır.']], 'dost'],
      ] },
    ] },
    { id: 'pult', lv: 5, q: 'İndi radioda məndən danışacaqsan?', when: c => sure(c.T), steps: () => [
      'Yox. Radio hamınındır. Səninlə mikrofonsuz danışıram.',
      { ask: [['Bir işarə ver.', ['Axırda bir saniyə susacağam. O bir saniyə səninkidir.'], 'susur', 1], ['Nənəm onsuz da bilir.', [['laugh', 'Nənən məndən əvvəl bilirdi. Yaxşı müşahidəçi olardı.']]]] },
    ] },
    { id: 'yaz', lv: 5, q: 'Qar əriyəndə nə edəcəksən?', when: c => sure(c.T), steps: () => [
      'Beşinci bankanı boş qoyacağam, qışa. Sonra səninlə dənizə.',
      { ask: [['Bankanı da götür.', ['Dəniz suyu üçün?', ['yes', 'Yaxşı fikirdir. Rəfdə yer açaram.']], '', 1], ['On saat danışacaqsan?', [['laugh', 'Doqquz. Bir saat dənizə baxıb susacağam.']]]] },
    ] },
    { id: 'mahni', lv: 5, q: 'Radioda mənə mahnı qoyarsan?', when: c => sure(c.T), steps: () => [
      'Qoyuram onsuz da. Hər axşam hesabatdan sonra birincisi sənindir.',
      { ask: [
        ['Bilmirdim.', [['laugh', 'Bilirəm. Üç həftədir gözləyirəm ki, soruşasan.']], '', 1],
        ['Bəs ikincisi?', [['shrug', 'İkincisi traktorçunundur. O da adamdır.']]],
      ] },
    ] },
    { id: 'getmek', lv: 5, q: 'Səni başqa yerə göndərsələr?', when: c => sure(c.T), steps: () => [
      'Payızda təklif gəlmişdi. Şəhər, isti otaq, pəncərəsi divara baxır.',
      { ask: [
        ['Niyə getmədin?', ['Yazdım ki, burada müşahidəm yarımçıqdır.', ['shrug', 'Müşahidə sən idin.']], '', 1],
        ['Pəncərəsiz darıxardın.', [['yes', 'Yol görünməyən yerdə kimi sayım?']]],
      ] },
    ] },
    { id: 'evvel', lv: 5, q: 'Məni tanımamış haqqımda nə düşünürdün?', when: c => sure(c.T), steps: () => [
      'Düşünürdüm, bu fara niyə körpüdə dayanır? Ya itib, ya da tələsmir.',
      { ask: [
        ['İtmişdim.', ['Mən də. Sadəcə, mən hündürdə itmişdim, oradan yaxşı görünür.'], '', 1],
        ['Tələsmirdim.', [['laugh', 'Onda düz tapmışam. Jurnalda ikinci variantın altından xətt çəkilib.']]],
      ] },
    ] },
    { id: 'zeng', lv: 5, q: 'Nənəm yenə zəng edir?', when: c => sure(c.T), steps: () => [
      'Edir. Havanı daha soruşmur. Birbaşa səni soruşur.',
      { ask: [
        ['Nə deyirsən?', [['yes', 'Deyirəm, buradadır, yeyir, isinir. O da deyir, sən də ye, qızım.']], '', 1],
        ['Darıxır yəqin.', ['Darıxır. Bu axşam tez get. Mən işığına baxaram.']],
      ] },
    ] },
    { id: 'dlale', lv: 5, q: 'Lalə sənə məndən nə danışır?', when: c => loves(c, 'baytar'), steps: () => [
      ['laugh', 'Dünən iyirmi dəqiqə. On beşi sən, beşi keçi.'],
      { ask: [
        ['Keçi də məndən artıqdır?', ['Keçi xəstə idi. Sən sağlamsan, sevin.']],
        ['Şikayət edir?', [['shrug', 'Edir. Deyir, az görürəm. Mən bunu sənə demədim.']]],
      ] },
    ] },
    { id: 'dbolt', lv: 5, q: 'Qüllənin boltlarını kim sıxacaq?', when: c => tieA(c) === 'dost', steps: () => [
      'Payızda mən. Sən aşağıda dayanıb deyəcəksən: "Yaxşı gedir."',
      { ask: [
        ['Yaxşı getməsə?', [['laugh', 'Yenə elə de. Yuxarıda həqiqət lazım olmur.']]],
        ['Mən qalxaram.', [['yes', 'Qalx. Onda "yaxşı gedir" deyən mən olum.']]],
      ] },
    ] },
    { id: 'meslehet', lv: 5, q: 'Dost kimi bir proqnoz ver.', when: c => tieA(c) === 'dost', steps: () => [
      'Səhər soyuq, günorta işlər, axşam çay. Ürəyində aydınlaşma gözlənilir.',
      { ask: [['Bu, dəqiqdir?', [['shrug', 'Yetmiş faiz. Dostlara bundan artığını demirəm.']]], ['Sənin üçün necədir?', [['yes', 'Qonaq gəlib. Deməli, artıq aydındır.']]]] },
    ] },
    sit('Bir az səninlə oturum.', c => c.storm ? QONAQ_A.cov : QONAQ_A[tieA(c) === 'dost' ? 'dost' : 'sevgi']),
  ],
  hello(c) {
    if (c.job === 'here') return c.T.zerer ? 'Qutudan yenə səs gəlir? Yox, bu dəfə sakitdir, deyəsən.' : c.storm ? 'Bu havada çıxmısan? Mən efirdə nə deyirdim, Fara?' : ['Qutunun iyi qapıdan gəldi. Kəklikotudur.', 'Gəldin? Səni son döngədən bəri gözləyirəm.', 'Gir, gir. Çaydan qaynayır, çay yox idi.'][(c.T.yuk || 0) % 3];
    const m = c.T.ses ? tieA(c) === 'yaxin' && sure(c.T) ? 'sevgi' : tieA(c) || ((c.T.isti || 0) > 1 ? 'isti' : '') : ''; return c.storm ? 'Heç yerə getmirsən. Otur, keçsin.' : m ? HELLO_A[m][c.G.trips % HELLO_A[m].length] : c.hour >= 21 || c.hour < 5 ? 'Bu saatda oyaq olan iki nəfərik. Xoş gəldin.' : 'Salam. Yuxarıda hava yaxşıdır, gördüyün kimi.';
  },
  tired: c => c.storm ? 'Çovğun xəbərini yazmalıyam. Otur, isin.' : sure(c.T) && tieA(c) !== 'dost' ? 'Efirə hazırlaşıram. Yola çıxanda radionu aç, səninlə gedim.' : 'Efirə hazırlaşmalıyam. Sonra danışarıq.',
  work(c) {
    if (c.job !== 'here') return null; const bad = c.cond < 70, meh = c.cond < 92;
    if (c.kind !== 'sovqat') { // from the shops in the town
      const W = { erzaq: ['Səmayə sənə ərzaq göndərib.', 'Çörək? Təzə çörək? İki həftədir, peçenye ilə şam edirəm.'], derman: ['Nigar dərman göndərib.', 'İçində kağız var, yeddi bənddir. Nigar mənim cədvəllərimdən də dəqiqdir.'], mektub: ['Vəfa sənə poçt göndərib.', 'Kağız məktub! Burada hər şey siqnalla gəlir, bunu isə əllə tutmaq olur.'], suse: ['Pəncərə şüşəsini gətirmişəm.', 'Şimal pəncərəsi üçün. Ora karton vurmuşdum, külək onu hər gecə oxuyurdu.'] }[c.kind] || ['Yükünü gətirdim.', 'Gözləyirdim.'];
      return { t: W[0], steps: [W[1], bad ? ['shrug', 'Yarısı yolda qalıb. Küləkdən küsmürəm, səndən də yox.'] : meh ? 'Bir az silkələnib. Yolun yaxşı olmadığını mən də ölçmüşəm.' : ['yes', 'Hər şey yerindədir. Jurnala yazıram: çatdırılma, sıfır itki.'], { pay: true }, ['thanks', `Bu da haqqın, ${c.pay} manat.${c.mult > 1.05 ? ' Hava payı içindədir.' : ''}`]] };
    }
    return { t: 'Lalə bunu sənə göndərib.', steps: ['Çay ilə məlhəm? Dünən bir dəfə asqırdım, telefonda. Bir dəfə.',
      ...(bad ? [['shrug', 'Şüşə sınıb. Çayım bundan sonra məlhəm dadacaq.']] : meh ? ['Bir küncü əzilib, içi yerindədir.'] : ['Hər şey yerindədir. İçinə qeyd də qoyub: əlcək geyin.']),
      { pay: true }, ['thanks', `Lalənin borcunu mən verirəm, ${c.pay} manat.${bad ? ' Sınanı çıxdım.' : c.mult > 1.05 ? ' Hava payı da içindədir, onu mən hesablayıram.' : ''}`]] };
  },
  bye: c => c.job === 'here' ? 'Bir dəqiqəyə qayıdıram.' : sure(c.T) && tieA(c) !== 'dost' ? 'Mən gedim. İşığıma bax.' : 'Mən gedim. Efirdə eşidərəm.',
  farewell: c => c.storm ? 'Yavaş. Döngələrdə sayacağam, məni çox saydırma.' : c.hour >= 18 || c.hour < 6 ? 'Yolun açıq olsun. Aşağıda uzaq işığı bir dəfə yandır, bilim ki, çatmısan.' : ['Yolun açıq olsun, Fara.', 'Yaxşı yol. Axşama qədər hava qalır, söz verirəm. Yetmiş faiz.'][(c.T.yuk || 0) % 2],
};

// ---------- Usta Kamal, the mechanic. He put the Niva together with grandfather once and knows it by ear. Everything done to the car is done by him.
// Stars. T.is counts the jobs: a repair, a part ordered, a part fitted. KY: [jobs, deliveries] the event of each star waits for.
export const KY = { 2: [1, 2], 3: [3, 9], 4: [6, 18], 5: [9, 30] };
const due = (c, n) => !c.job && (c.T.is || 0) >= KY[n][0] && c.G.trips >= KY[n][1];
// what he says of a part before we pay, and when it is in its place
const PART = {
  aku: ['Akkumulyatorun ömrü bitib. Səhərlər ona görə inildəyir.', 'Akkumulyator yerindədir. İndi şaxtada da birinci dəfədən tutacaq.'],
  soba: ['Soba radiatoru tutulub, ona görə salon gec qızır.', 'Soba radiatorunu dəyişdim. Barmaqların donmayacaq daha.'],
  teker: ['Bu təkərlə qışa çıxmaq olmaz. Buzda xizək kimi gedir.', 'Qış təkərləri yerindədir. Dərin qarda da tutacaq, amma buz yenə buzdur.'],
  asqi: ['Amortizatorlar ölüb. Hər çuxur düz yükə vurur.', 'Amortizatorlar təzədir. İndi yumurta da daşıya bilərsən.'],
  bak: ['Böyük bak var, əlli beş litrlik. Uzaq yola yaxşıdır.', 'Bak böyükdür indi, əlli beş litr tutur. Boş yarısını unutma, doldur.'],
  motor: ['Karbüratoru da, porşenləri də dəyişsək, yoxuşda nəfəsi kəsilməz.', 'Motoru yığdım. Dördü də eyni danışır indi. Bir az öyrəşsin, sonra bas.'],
};
const cap = s => s[0].toLocaleUpperCase('az') + s.slice(1);
function parts(c, i = 0) {
  const s = c.shop(), L = s.parts, p = L[i]; if (!p) return [s.car === 'niva' ? 'Daha heç nə lazım deyil. Bu maşın sənin yox, nəvənin də olar.' : 'Daha heç nə lazım deyil. Əjdər bunu belə görsə, geri istəyər.'];
  return [PART[p.id][0], { ask: [
    [`${cap(p.name)}, ${p.price} manat. Sifariş et.`, s.money >= p.price ? [{ order: p.id }, ['yes', 'Yazdım. Sabah səhər gələr, xəbər edərəm.'], 'Gələndə maşını gətir, özüm taxacağam. Sən çayını içərsən.'] : [['shrug', 'Pulun çatmır, bala. Tələsmə, hissə qaçmır.']]],
    ...(L[i + 1] ? [['Başqa nə lazımdır?', parts(c, i + 1)]] : []),
    ['Hələ qalsın.', ['Qalsın. Yıxılmaz, dözər.']],
  ] }];
}
function service(c) {
  const s = c.shop(), bad = s.cond < 99, o = s.order; if (!c.car) return ['Maşın hanı? Qabaqda saxla, sonra danışaq. Telefonla baxa bilmirəm.'];
  return [s.flat ? 'Təkər oturub. Bu axşam o tərəfə mismar tökülüb, bilirəm kimdir.' : !bad ? 'Baxdım. Bu saat hər şeyi yerindədir.' : s.cond > 80 ? 'Xırda şeydir. Bir-iki yeri boşalıb.' : s.cond > 45 ? 'Bunu daşa vurmusan. Demə, mən görürəm.' : ['shrug', 'Vay... Bunu bura necə gətirmisən?'],
    { ask: [
      ...(s.tyre >= 0 ? [[s.tyre ? `Partlaq təkəri yamaq et, ${s.tyre} manat.` : 'Təkəri yamaq edərsən? Pulum yoxdur.', [s.tyre ? 'Ver görüm. Mismar kiçikdir, səsi böyük olub.' : 'Yamağın pulu olmaz. Ver bura.', { serve: 'tyre' }]]] : []),
      ...(o?.ready ? [[`${cap(o.name)} gəlib. Taxaq.`, [c.G.job?.where === 'boot' ? 'Yükə dəymərəm. Qaldırıram, çəkil bir az.' : 'Verirsən açarı? Keç, sobanın yanında otur.', { serve: 'fit' }]]] : []),
      ...(bad ? [s.money > 0 ? [`Təmir et, ${s.pay} manat.`, [...(s.pay < s.fix ? ['Pulun hamısına çatmır. Çatdığı qədərini edim, yarı yolda qalmayasan.'] : ['Yaxşı. Qaldıraq görək.']), { serve: 'fix' }]] : ['Pulum yoxdur.', [['yes', 'Bilirəm. Yeriyən hala salım, qalanını sonra danışarıq.'], { serve: 'fix' }]]] : []),
      ...(o && !o.ready ? [['Hissə nə vaxt gələcək?', [o.other ? `${cap(o.name)} bunun üçün deyil. Onu ${o.other} gələndə taxacağam.` : `${cap(o.name)} sabah səhərə buradadır. Yol açıq olsa.`]]] : !o && s.parts.length ? [['Nəyi dəyişmək lazımdır?', parts(c)]] : []),
      ['Görünüşünü dəyişək.', [c.T.gor ? 'Gəl. Rəng də var, dəmir də.' : 'Rəngləyərik, geyindirərik. Amma sən seç, mən zövqümə inanmıram.', { serve: 'mod' }]],
      ['Sağ ol, qalsın.', ['Özün bil. Qapı açıqdır.']],
    ] }];
}
export const KAMAL = {
  who: 'Usta Kamal', to: 'Kamala',
  bond({ T }) { const n = !T.tanis ? 0 : !T.acar ? 1 : !T.defter ? 2 : !T.sehv ? 3 : !T.cirak ? 4 : 5; return { star: true, n, t: STAR[n] }; },
  // the words after the work; w: what was done
  done: w => w.kind === 'tyre' ? 'Yamaqladım. Mismarı saxladım, sahibinə qaytaracağam.' : w.kind === 'mod' ? !w.n ? 'Fikirləş. Rəng qaçmır.' : w.wild ? 'Baban görsəydi, tanımazdı. Sonra bir dövrə vurub, açarı istəyərdi.' : 'Pis olmadı. Bir də yudum onu, birinci gün təmiz gəzsin.' : w.kind === 'fit' ? PART[Object.keys(PART).find(k => PART_NAME[k] === w.name)][1] : w.all ? w.lost > 50 ? 'Budur. Üç saat söydüm ona, indi qulaq asır.' : 'Hazırdır. Açar üstündədir.' : 'Pulun çatan qədərini etdim. Yavaş sür, qalanına sonra baxarıq.',
  first: [
    { id: 'tanis', free: true, steps: () => [
      'Bu səsi yolun başından tanıdım. Babanın Nivasıdır.',
      { ask: [
        ['Siz onu tanıyırsınız?', [['laugh', 'Tanıyıram? Mühərrikini üç dəfə açmışam. Birini babanla, ikisini söyə-söyə.']]],
        ['İndi mən sürürəm.', [['yes', 'Görürəm. Oturacağı irəli çəkmisən. O heç kimə icazə verməzdi.']]],
      ] },
      'Mən Kamalam. Maşına nə olsa, bura gətir. Özün açma, sonra iki iş görürəm.',
      'Hissə lazım olsa, deyərsən. Sifariş verirəm, səhər gəlir, taxıram.',
    ] },
    { id: 'acar', lv: 1, free: true, alone: true, when: c => due(c, 2), steps: () => [
      'Dayan. Sənə bir şey göstərim. Bu açarı görürsən? On üçlük.',
      'Babanındır. İyirmi il qabaq borc almışam. Hər həftə soruşurdu, hər həftə deyirdim, sabah.',
      { ask: [
        ['Niyə qaytarmırdınız?', ['Qaytarsaydım, hər həftə gəlməzdi.']],
        ['İndi də sizdə qalsın.', [['thanks', 'Qalsın. Amma sən də soruş hərdən. Adətdir.']]],
      ] },
      'Yaxşı. İşə baxaq.',
    ] },
    { id: 'defter', lv: 2, free: true, alone: true, when: c => due(c, 3), steps: () => [
      'Rəfin arxasından bir dəftər çıxdı. Babanın xəttidir.',
      'Nivanın hər işini yazıb. Yağ, kəmər, şam. Yanında da kimi hara apardığını.',
      { ask: [
        ['Oxuyun, eşidim.', ['«On iki yanvar. Kəmər dəyişdi. Lalənin dərmanı buzlağa.» Vəssalam. Az yazırdı.', '«Üç mart. Heç nə xarab olmayıb. Kamala dəydim.»']],
        ['Məndən də yazıb?', [['yes', 'Bir yerdə. «Uşaq zəng etdi. Səsi yorğun idi. Yağ dəyişdi.»']]],
      ] },
      'Dəftər burada qalsın, mən də yazıram indi. Sonuncu səhifə sənindir.',
    ] },
    { id: 'sehv', lv: 3, free: true, alone: true, when: c => due(c, 4), steps: () => [
      'Bir şey demək istəyirəm, işin ortasında deyil. Əlimi yuyum.',
      'Babanla iki il danışmamışam. Nərdə görə başladı, amma nərd deyildi.',
      'Dedim, uşağı şəhərdən çağır, qocalmısan. O da dedi, bu, sənin işin deyil.',
      { ask: [
        ['Sonra kim barışdı?', ['Niva. Yolda qaldı, mənə zəng etdi. Getdim, düzəltdim. Pul vermək istədi, götürmədim. Barışdıq.']],
        ['Məni çağırmalı idi.', [['shrug', 'Mən də elə bilirdim. İndi fikirləşirəm, o düz deyirdi. Çağırılan adam qalmır.']]],
      ] },
      'İki il uzun müddətdir. Küsəndə qısa küs.',
    ] },
    { id: 'cirak', lv: 4, free: true, alone: true, when: c => due(c, 5), steps: () => [
      'Bu gün işə başlamamışdım. Səni gözləyirdim.',
      'Qarajın ikinci açarıdır. Birincisi məndədir, bu, babanda olurdu.',
      { ask: [
        ['Mən usta deyiləm.', [['laugh', 'O da deyildi. Bir dəfə təkəri tərsinə taxmışdı. Açar usta üçün deyil.']]],
        ['Götürürəm. Sağ olun.', [['yes', 'Götür. Gecə yolda qalsan, işığı yandır, soba həmişə odunludur.']]],
      ] },
      'On üçlük açarı isə hələ vermirəm. Gələn həftə soruşarsan.',
    ] },
  ],
  topics: [
    kete('qaraj', 'Usta, kətə yeyirsiniz?', 0, () => ['Əlim yağlıdır. Ağzıma qoy... Zarafat edirəm, qoy ora, radionun yanına.', { ask: [['Nənəm bişirib.', [['yes', 'Bilirəm. Altı bir az yanıb, soba sol tərəfdən qızır. Gəlib baxaram.']]], ['Soyumasın.', ['Soyumaz. Mühərrikin üstünə qoyuram, orada iki saat isti qalır.']]] }]),
    { id: 'pas', lv: 1, q: 'Bu pası silmək olmaz?', steps: () => [
      'Olar. Amma soruş görək, hansını. Qapıdakı doxsan beşin qışıdır, qanaddakı çayın içi.',
      { ask: [['Çayın içi?', [['laugh', 'Baban dedi, dayazdır. Mən dedim, dərindir. Mən düz deyirdim.']]], ['Onda qalsın.', [['yes', 'Qalsın. Üzü rəngləmək asandır, içi saz olsun.']]]] },
    ] },
    { id: 'silindr', lv: 1, when: c => !c.G.up?.motor, q: 'Motor niyə axsayır?', steps: () => [
      'Dördüncü silindr. Zəifdir, amma işləyir. Mənim dizim kimi.',
      { ask: [['Yolda qoymaz məni?', ['Qoymaz. Axsayan maşın sahibini tanıyır, ehtiyat edir.']], ['Düzəltmək olur?', ['Porşen lazımdır. Pulunu yığ, deyərsən.']]] },
    ] },
    { id: 'cay', lv: 1, q: 'Bütün günü təksiniz?', steps: () => [
      'Radio danışır, mən cavab verirəm. Bəzən o düz deyir.',
      { ask: [['Aylini dinləyirsiniz?', ['Gecələr. O qız yolu deməsə, yarınızı kanavdan çıxarardım.']], ['Darıxmırsınız?', [['shrug', 'Darıxanda bir şey sökürəm. Yığana qədər axşam olur.']]]] },
    ] },
    { id: 'nerd', lv: 2, q: 'Bu nərd kimindir?', steps: () => [
      'Mənim. Taxtası babanın düzəltdiyidir. Bir xanası dardır, daş ilişir.',
      { ask: [['Kim yaxşı oynayırdı?', [['laugh', 'Mən. Həsəndən soruşsan, o deyəcək. İnanma.']]], ['Mənə də öyrədərsiniz?', [['yes', 'Əlin boşalanda. Zər qar gözləmir, amma yol gözləmir heç.']]]] },
    ] },
    { id: 'evak', lv: 2, q: 'Gecələr də yola çıxırsınız?', steps: c => [
      c.storm ? 'Belə havada, hə. Telefon bir dəfə çalanda ayaqqabını geyinirəm.' : 'Zəng gəlsə, çıxıram. Ayaqqabım qapının yanındadır.',
      { ask: [['Qorxmursunuz?', ['Qorxuram. Ona görə yavaş gedirəm, ona görə çatıram.']], ['Ən uzağa hara getmisiniz?', ['Aşırıma. Avtobus qalmışdı, on dörd adam. Səhərə qədər nağıl danışdım onlara.']]] },
    ] },
    { id: 'mator', lv: 2, q: 'Maşını səsindən tanıyırsınız?', steps: () => [
      'Hamısını. Elçinin maşını öskürür, Vəfanınkı fit çalır.',
      { ask: [['Bəs mənimki?', ['Səninki mızıldanır. Baban da elə idi, sübh tezdən.']], ['İnsanı da tanıyırsınız?', [['laugh', 'Ayaq səsindən. Pulsuz gələn yavaş yeriyir.']]]] },
    ] },
    { id: 'usta', lv: 3, q: 'Ustalığı kimdən öyrənmisiniz?', steps: () => [
      'Traktordan. On iki yaşım var idi, atam dedi, işləsə, sənindir.',
      { ask: [['İşlədi?', ['Üç aydan sonra. Bir də dayanmadı, satana qədər.']], ['Niyə satdınız?', [['shrug', 'Bu qarajı almaq üçün. Hərdən yolda görürəm onu, hələ işləyir.']]]] },
    ] },
    { id: 'sekil', lv: 3, q: 'Divardakı şəkildə kimdir?', steps: () => [
      'Mən, baban, bir də Niva. O gün birinci dəfə aşırımı keçmişdi.',
      { ask: [['Niva çox ağdır orada.', [['laugh', 'Bir həftə elə qaldı. Sonra yol onu tanıdı.']]], ['Babam cavandır.', ['Cavan idi. Biz elə bilirdik, həmişə elə olacaq.']]] },
    ] },
    { id: 'satmaq', lv: 4, q: 'Nivanı satmaq olar?', steps: () => [
      'Olar. Mən də bir həftə səninlə danışmaram.',
      { ask: [['Zarafat edirəm.', [['yes', 'Bilirəm. Mən yox.']]], ['Babam satmaq istəyib?', ['Bir dəfə. Alıcı gəldi, qapını bağladı. Bağlanmadı. Baban dedi, görürsən, istəmir.']]] },
    ] },
  ],
  hello(c) {
    const o = c.shop?.().order; if (o?.ready) return `Gəldin? ${cap(o.name)} buradadır, səni gözləyir.`; if (c.shop && c.shop().cond < 45) return 'Səsini eşitdim. Danışma, əvvəl maşına baxım.';
    return c.storm ? 'Bu havada maşın sürmürlər, bala. Keç sobanın yanına.' : c.T.acar ? ['Gəldin? Açarı soruşma, sabah.', 'Salam. Ayağını sil... Zarafat edirəm, burada kim silir.', 'Hə, gəl. Çaydan təzə qaynayıb.'][c.G.trips % 3] : 'Salam. Maşın necədir, özün necəsən?';
  },
  tired: () => 'Əlim yağlıdır, sonra danışarıq. Maşına görə gəlmisənsə, de.',
  work: c => c.G.trial ? { t: 'Maşına baxarsan?', again: true, steps: ['Bu Əjdərindir. Onun maşınına sən niyə pul verəsən?', ['laugh', 'Al, sonra gətir. O vaxt söyə-söyə düzəldərəm.']] } : ({ t: c.shop().order?.ready ? 'Hissəyə görə gəlmişəm.' : 'Maşına baxarsan?', again: true, steps: service(c) }),
  bye: 'Sağ olun, mən gedim.',
};
const PART_NAME = { aku: 'akkumulyator', soba: 'soba radiatoru', teker: 'qış təkərləri', asqi: 'amortizatorlar', bak: 'böyük bak', motor: 'karbürator və porşenlər' };

// ---------- Gülnar xala, who keeps «Ocaq». She feeds the town and knows its news; the fire in her fireplace has a reason.
// Stars. T.yedi counts what we ate at her table. GY: [meals, deliveries] the event of each star waits for.
export const GY = { 2: [1, 3], 3: [3, 10], 4: [5, 20], 5: [8, 33] };
const dueG = (c, n) => (c.T.yedi || 0) >= GY[n][0] && c.G.trips >= GY[n][1];
// news of the town, each told once; when: only if it is true in our story
const XEBER = [
  { s: ['Vəfa məktubları səhv küçəyə aparıb. İki qonşu on ildən sonra barışdı.', ['laugh', 'Zərfi açıb oxumasaydılar, hələ küsülü idilər.']] },
  { s: ['Elçinin maşını körpüdə öskürüb. Kamal buradan eşitdi, çörəyini yarımçıq qoydu.'] },
  { s: ['Solmaz şaxtada qızılgül açdırıb. Kimə satdığını demir.', ['shrug', 'Mən də soruşmadım. İki dəfə soruşmadım.']] },
  { when: c => (c.G.told?.baytar?.isti || 0) > 1, s: ['Lalə dünən çayı üç dəfə qarışdırdı. Şəkər atmamışdı.', ['laugh', 'Heç nə demirəm. Sənə baxıram, vəssalam.']] },
  { when: c => (c.G.told?.meteo?.isti || 0) > 1, s: ['Aylin bu səhər efirdə mahnı oxudu. Sonra dedi, texniki səhv idi.', ['laugh', 'Texniki səhvin səsi yaxşı idi.']] },
  { when: c => !!c.G.told?.ferma?.tanis, s: ['Həsən bazara enmişdi. Üç dəfə dedi ki, sən gəlmisən.', 'Birinci dəfə eşitmişdim. Dayandırmadım.'] },
  { s: ['Şahin göldən bir balıq çıxarıb, qolu boyda.', ['shrug', 'Axşama qədər balıq böyüdü. Sabah qayığa sığmayacaq.']] },
  { s: ['Tələbələr yataqxanada düşbərə bişirib. Xəmiri qaynar suya bütöv salıblar.', 'İki nəfəri buraya göndərdilər, öyrənsin. Üç boşqab yeyib getdilər.'] },
  { s: ['Səmayə portağal gətirib. Bazarın yarısı alır, yarısı iyləyir.'] },
  { s: ['Mübariz mənə təzə stol yonur. Üç ildir yonur.', ['laugh', 'Ayağının biri hazırdır. Gözəl ayaqdır.']] },
  { s: ['Turanə yanacaqdoldurmada bir yolçunu saxlayıb. Bakı boş idi, getmək istəyirdi.', 'Adam qayıdıb burada şorba içdi. Dedi, orada adama qışqırırlar. Dedim, bəxtin gətirib.'] },
  { s: ['Bu gün xəbər yoxdur. Hamı evində, hamı tox.', ['yes', 'Ən yaxşı xəbər də budur.']] },
  { when: c => !!c.G.told?.baytar?.ocaq, s: ['Pəncərənin yanından iki boşqab yığmışdım. İkisi də tərtəmiz idi.', ['laugh', 'Kimin olduğunu demirəm. Soruşanların hamısına demədim.']] },
];
const freshNews = c => XEBER.findIndex((x, i) => !(c.T.dedim || []).includes(i) && (!x.when || x.when(c)));
// what stands on the fire: a dish, its price, what she says when we take it
function menu(c) {
  const M = c.menu, m = c.G.money, five = !!c.T.masa5, A = [], poor = m < M.sorba.price;
  if (m >= M.dusbere.price) A.push([`Düşbərə, ${M.dusbere.price} manat.`, [['yes', 'Keç pəncərənin yanına. Sirkəsi də gəlir.'], { meal: 'dusbere' }]]);
  A.push(poor ? ['Pulum azdır.', ['Pulu soruşmadım. Ac olub-olmadığını soruşdum.', 'Şorba var. Otur.', { meal: 'sorba', free: true }]] : [`Mərci şorbası, ${M.sorba.price} manat.`, ['Qaynardır. Otur, gətirirəm.', { meal: 'sorba' }]]);
  if (five || m >= M.cay.price) A.push([five ? 'Bir stəkan çay.' : `Çay, ${M.cay.price} manat.`, [five ? 'Çayın haqqını danışmışıq. Keç yerinə.' : 'Otur. Samovar elə səni gözləyir.', { meal: 'cay', free: five }]]);
  if ((c.G.cup || 0) >= 3) A.push(['Heç nə, sağ olun.', ['Otur, isin. Oturmaq pulsuzdur.']]);
  else { if (m >= M.kofe.price) A.push([`Stəkanıma qəhvə, ${M.kofe.price} manat.`, [{ run: q => q.buy('kofe') }, 'Doldurdum. Qapağını möhkəm bağla, Kamal hələ öz oturacağını silir.']]); A.push(['Heç nə, sağ olun.', ['Otur, isin. Oturmaq pulsuzdur.']]); }
  return [c.storm ? 'Düşbərə var, şorba var. Belə havada ikisini də yeyirlər.' : ['Düşbərə təzədir, səhər bükmüşəm. Şorba da qaynayır.', 'Nə istəyirsən? Yox demək menyuda yoxdur.', 'Əvvəl ye, sonra danışarsan.'][(c.T.yedi || 0) % 3], { ask: A }];
}
export const GULNAR = {
  who: 'Gülnar xala', to: 'Gülnar xalaya', show: 2,
  bond({ T }) { const n = !T.tanis ? 0 : !T.bosqab ? 1 : !T.doqquz ? 2 : !T.od ? 3 : !T.masa5 ? 4 : 5; return { star: true, n, t: STAR[n] }; },
  // said when the plate is on the table
  serve: (k, n) => k === 'cay' ? ['Şəkəri özün at, mən çox atıram.', 'İç, soyumasın. Hələ var.', 'Küçəyə bax. Bu saat hamı evə gedir.'][n % 3] : k === 'sorba' ? ['Çörəyi içinə doğra. Ayıb deyil.', 'Üfür. Hamı tələsir, hamı yanır.', 'Dibinə qədər. Dibi ən yaxşısıdır.'][n % 3] : ['Nuş olsun. Sayma, mən də saymamışam.', 'Sirkə-sarımsaq sağdadır. Bundan sonra üç saat soyuq səni tutmaz.', 'Tələsmə. Yol qaçmır.'][n % 3],
  first: [
    { id: 'tanis', free: true, steps: () => [
      'Qapını ört, isti qaçır... Dayan. Bu qaşları mən tanıyıram.',
      { ask: [
        ['Bizi tanış ediblər?', [['laugh', 'Səni mən yedizdirmişəm. Bir qaşıq sənə, iki qaşıq döşəməyə.']]],
        ['Mən Nivanı sürən adamam.', [['yes', 'Bilirəm. Niva körpüyə çatmamış bütün küçə bilirdi.']]],
      ] },
      'Mən Gülnaram. Hamı xala deyir, sən də de.',
      'Baban cümə günləri pəncərənin yanında otururdu. İndi oranı Lalə tutur. Boş görsən, otur.',
      'Bir qayda var. Acsansa, əvvəl ye, sonra danış.',
    ] },
    { id: 'bosqab', lv: 1, free: true, alone: true, when: c => dueG(c, 2), steps: () => [
      'Bax bu boşqaba. Qırağı qopub, görürsən?',
      'Babanındır. Atmağa qoymurdu. Deyirdi, sınıq yeri mənə tərəf qoy, tanıyıram.',
      { ask: [
        ['Niyə bunu sevirdi?', ['Nənən atmışdı ona. Evlənən ili. Tutub, bircə qırağı dəyib.', ['laugh', 'Deyirdi, həyatımda tutduğum ən yaxşı şeydir.']]],
        ['Mənə də bunda verin.', [['thanks', 'Verərəm. Bir az gözlədim, istəyərsən, ya yox.']]],
      ] },
      'Yaxşı. Rəfin sol tərəfində durur, qarışdırma.',
    ] },
    { id: 'doqquz', lv: 2, free: true, alone: true, when: c => dueG(c, 3), steps: () => [
      'Buxarının üstündəki şəkli gördün? Yolun bağlandığı qışdır. Doqquz gün.',
      'Qırx bir adam burada yeyirdi. Un altıncı gün qurtardı.',
      { ask: [
        ['Sonra nə yedilər?', ['Hərə evində nə var, gətirdi. Bir banka mürəbbə, üç kartof. Ən dadlı şorba o idi, bir də alınmadı.']],
        ['Babam da burada idi?', [['yes', 'O, səkkizinci gün aşırımdan un gətirdi. Nivanın qapısı donmuşdu, pəncərədən çıxdı.']]],
      ] },
      'O gündən bir kisə unu həmişə saxlayıram. Heç kimə demirəm. Sənə dedim.',
    ] },
    { id: 'od', lv: 3, free: true, alone: true, when: c => dueG(c, 4), steps: () => [
      'Soruşursan, görmürəm? Yayda da yanır bu ocaq. Hamı soruşur.',
      'Oğlum on yeddi yaşında şəhərə getdi. Qapıda dedi, qayıdanda ocaq yansın, mən evi tapım.',
      { ask: [
        ['Qayıtdı?', ['Bazar günləri zəng edir. Soruşur, yanır? Deyirəm, yanır. Danışığımız budur.']],
        ['Mən də illərdən sonra qayıtdım.', [['thanks', 'Bilirəm. O gün odunu iki dəfə atdım. Nənən üçün də, özüm üçün də.']]],
      ] },
      'Sən şəhərdə idin. Ordan bura uzaq görünür?',
      { ask: [
        ['Ordan yox. Yoldan uzaq görünür.', [['yes', 'Onda deyərəm ona. Yola baxmasın, minib gəlsin.']]],
        ['Uzaq görünürdü. İndi yox.', ['Bir qış qalsan, şəhər uzaq olacaq.']],
      ] },
    ] },
    { id: 'masa5', lv: 4, free: true, alone: true, when: c => dueG(c, 5), steps: () => [
      'Otur, bu gün mən danışıram, sən yemirsən. Qorxma, sonra yeyəcəksən.',
      'Oğlum gəlir. Yazda. Bir həftəlik deyir, mən də inanıram.',
      { ask: [
        ['Ocağı söndürəcəksiniz?', [['laugh', 'Dəli olmusan? İndi sənin üçün yanır. Gecə yoldan görürsən onu, deyil?']]],
        ['Onu yoldan mən gətirərəm.', [['thanks', 'Mən də bunu istəyirdim. Dilim gəlmirdi.']]],
      ] },
      'Bir də çay. Bundan sonra çaya pul vermirsən. Etiraz etsən, düşbərəyə də vermərsən.',
    ] },
  ],
  topics: [
    GIFT.restoran,
    kete('restoran', 'Nənəmin kətəsindən sizə də gətirdim.', 0, () => ['Mənim mətbəximə yemək gətirirsən? Ver görüm.', { ask: [['Necədir?', ['Yağı çoxdur, qəndi azdır. Yəni düz qaydasındadır.', ['laugh', 'Reseptini otuz ildir soruşuram. Otuz ildir deyir, gözəyarı.']]], ['Nənəm salam dedi.', [['thanks', 'Salamını aldım. Boşqabını da boş qaytarmıram, de.']]]] }]),
    { id: 'xeber', lv: 1, again: true, q: 'Qəsəbədə nə var, nə yox?', when: c => freshNews(c) >= 0, begin: c => { const i = c.T.yeni = freshNews(c); (c.T.dedim ||= []).push(i); }, steps: c => XEBER[c.T.yeni].s },
    { id: 'dusbere', lv: 1, q: 'Düşbərəni necə belə kiçik bükürsünüz?', steps: () => [
      'Bir qaşığa on ikisi girməlidir. Anamın qaydasıdır. O sayırdı.',
      { ask: [['Siz də sayırsınız?', [['laugh', 'On birdə dayanıram. Anam bilsə, durub gələr.']]], ['Mənə də öyrədin.', ['Əllərini göstər. Yox, bunlar sükan əlidir. Duz atarsan.']]] },
    ] },
    { id: 'sac', lv: 1, q: 'Saçınızdakı lent çox qəşəngdir.', steps: () => [
      ['thanks', 'Sarı lentdir. Tüstüdə məni belə tapırlar.'],
      { ask: [['Özünüz hörürsünüz?', ['Hər səhər, xəmir dincələnə qədər. İkisinin də vaxtı eynidir.']], ['Jilet də yaraşır.', [['laugh', 'Nənən tikib. Üç cibi var, birini mən də tapa bilmirəm.']]]] },
    ] },
    { id: 'nerdk', lv: 2, q: 'Nərdi kim oynayır burada?', steps: () => [
      'Kamal oynayır, Həsən uduzmadığını deyir.',
      { ask: [['Bəs siz?', [['shrug', 'Mən zərləri yuyuram. Hamıdan çox mən bilirəm, hansı tərəfə düşür.']]], ['Babam da oynayırdı?', ['Oynayırdı. Uduzanda çayın pulunu verirdi. Çox çay satmışam.']]] },
    ] },
    { id: 'tek', lv: 2, q: 'Hamısını tək bişirirsiniz?', steps: () => [
      'Tək bişirirəm, tək yemirəm. Fərqi budur.',
      { ask: [['Yorulmursunuz?', ['Yoruluram. Sonra kimsə boşqabı çörəklə silir, keçir.']], ['Kömək lazımdır?', [['yes', 'Odun gətirənə yox demirəm. Oduna kömək deyirlər, qalanına söhbət.']]]] },
    ] },
    { id: 'nenem', lv: 3, q: 'Nənəm necədir? Mənə düzünü demir.', steps: () => [
      'Yaxşıyam deyirsə, dizi ağrıyır. Əla deyirsə, dərmanı qurtarıb.',
      { ask: [['Bunu bilmirdim.', ['İndi bilirsən. Mən demədim.']], ['Babam üçün darıxır?', ['İki stəkan süzür hələ. Birini mən içirəm, cümə axşamları.']]] },
    ] },
    { id: 'gorus', lv: 3, q: 'Pəncərənin yanındakı masanı saxlamaq olar?', steps: () => [
      ['laugh', 'Bir nəfərə, ya iki?'],
      { ask: [['Bir.', [['shrug', 'Bir. Yaxşı. İki stul qoyuram, boş yer çoxdur.']]], ['Bəlkə iki.', ['Süfrəni ütüləyirəm onda. Kim olduğunu soruşmuram. Sabah onsuz da biləcəyəm.'], 'iki']] },
    ] },
    { id: 'sirr', lv: 4, q: 'Hamının sirrini bilirsiniz?', steps: () => [
      'Hamınınkını. Ona görə heç kiminkini demirəm.',
      { ask: [['Bəs xəbərlər?', [['laugh', 'Xəbər başqa, sirr başqa. Xəbər şorba kimidir, hamıya çatır.']]], ['Mənimkini də?', [['yes', 'Səninkini səndən qabaq.']]]] },
    ] },
  ],
  hello(c) {
    if (c.hand) return 'Əvvəl əlindəkini yerinə çatdır. Düşbərə gözləyir.';
    if (c.G.warm < 40) return 'Dodaqların göyərib. Danışma, ocağın yanına keç.';
    return c.storm ? 'Bu havada yola çıxırsan? Heç olmasa tox çıx.' : c.hour >= 20 ? ['Bu vaxta qədər yolda idin? Otur.', 'Qazan hələ istidir. Bağlamamışam.'][c.G.trips % 2] : c.T.bosqab ? ['Gəldin? Boşqabın yerindədir.', 'Yolda idim deyəcəksən. Bilirəm, Niva səsini göndərib.', 'Keç, bala. Səndən üç nəfər danışıb bu gün. Yaxşı danışıb.'][c.G.trips % 3] : ['Salam, bala. Ayağını döy, keç.', 'Gəl, gəl. Ac adam qapıda durmaz.'][c.G.trips % 2];
  },
  tired: () => 'Qazan daşır, bala. Yemək istəsən, de, söhbət qalsın.',
  work: c => c.hand ? null : { t: 'Yeməyə nə var?', again: true, steps: menu(c) },
  bye: 'Sağ olun, Gülnar xala.',
};

// ---------- The lunch with Lalə at «Ocaq», once in the game. Her question is asked here and opens the fourth heart (or star).
// c: pay(n) takes the money. wide(on): both of them in the picture.
const undecided = c => !tieL(c);
const bill = c => {
  const m = c.G.money, said = c.T.nahar, A = [];
  if (m >= 24) A.push(['Mən verirəm.', [{ run: q => q.pay(24) }, said === 'men' ? ['laugh', 'Sözünün üstündə durdun. Mən də ikinci boşqabı yemədim, insaf etdim.'] : ['thanks', 'Sağ ol. Onda növbəti dəfə məndən.']], '', 1]);
  if (m >= 12) A.push(['Yarı-yarıya.', [{ run: q => q.pay(12) }, ['yes', said === 'yari' ? 'Danışdığımız kimi. Xoşuma gəlir.' : 'Ədalətlidir. Heç kim borclu qalmır.']]]);
  A.push([m >= 12 ? 'Bu dəfə səndən olsun.' : 'Cibim boşdur, Lalə.', [m >= 12 ? ['laugh', 'Utanmadan dedin. Yaxşı, məndən.'] : ['shrug', 'Görürəm, yanacağa vermisən. Bu gün məndən.']]]);
  return { ask: A };
};
export const NAHAR = {
  who: 'Lalə', bond, topics: [], work: () => null, bye: 'Gedək?',
  come: c => c.G.warm < 40 ? 'Gəldim. Sən də donmusan, ocağa tərəf otur.' : 'Gəldim. Bir pişik məni qapıda saxladı.',
  plates: 'İki düşbərə. Sirkə ortadadır, davası olmasın.',
  first: [{ id: 'ocaq', free: true, steps: c => [
    c.G.told?.restoran?.gorus === 'iki' ? 'Süfrə ütülənib. Gülnar xala süfrə ütüləmir. Sən nə demisən ona?' : 'Burada həmişə tək otururam. Qarşımdakı stul paltomun yeridir.',
    { ask: c.G.told?.restoran?.gorus === 'iki' ? [
      ['Dedim ki, bəlkə iki nəfər.', [['laugh', 'Onda qəsəbə səhərdən bilir. Ye, soyumasın.']], '', 1],
      ['Heç nə. Özü bildi.', [['yes', 'O həmişə özü bilir. Ye, soyumasın.']]],
    ] : [
      ['Bəs palton indi haradadır?', [['laugh', 'Ocağın yanında. Bu gün yerini sənə verdi.']], '', 1],
      ['Niyə tək?', ['Telefon çalanda durub gedirəm. Tək olanda heç kim incimir.']],
    ] },
    'Bakıda nahar necə olurdu?',
    { ask: [
      ['Kompüterin qabağında, bir əllə.', ['O biri əl nə edirdi?', { ask: [['Cədvəl doldururdu.', [['shrug', 'Burada o biri əl də boşdur. Bax, çörək tutur.']]], ['Bilmirəm. Heç baxmamışam.', ['İndi bax. Çörək tutur, sakitdir.'], '', 1]] }]],
      ['On iki dəqiqə. Sayırdım.', ['Biz çoxdan keçmişik on ikini.', ['yes', 'Saymadın, hə? Yaxşı əlamətdir.']], '', 1],
    ] },
    'Dayan, telefonum yandı. Fermadandır.',
    { ask: [
      ['Bax, vacib ola bilər.', ['Həsən əmidir. Soruşur, düşbərə necədir.', ['laugh', 'Gülnar xala artıq zəng edib ona. Biz hələ sirkəni tökməmişdik.']]],
      ['Bir dəqiqə gözləsin.', ['Gözləsin... Yox, dözmədim. Həsən əmidir. Soruşur, düşbərə necədir.', ['laugh', 'Bütün qəsəbə bizimlə nahar edir.']]],
    ] },
    { run: q => q.wide?.(false) },
    ...(undecided(c) ? [
      'Yaxşı. İndi mən soruşuram, sən də düzünü de.',
      'Sən klinikaya ancaq yükə görə gəlirsən?',
      { ask: [
        ...(loves(c, 'meteo') ? [] : [['Çoxdandır, yox.', [{ run: q => { q.T[q.T.aramiz ? 'cavab' : 'aramiz'] = 'yaxin'; } }, 'Deyəsən, bilirdim. Səndən eşitmək istəyirdim.', ['shrug', 'Tələsmirəm, şəhərli. Burada hər şey yavaş əriyir.']], '', 1]]),
        ['Söhbətə görə də. Yaxşı dostsan.', [{ run: q => { q.T[q.T.aramiz ? 'cavab' : 'aramiz'] = 'dost'; } }, ['yes', 'Sağ ol, düz dedin. Burada dost tapmaq yük tapmaqdan çətindir.']]],
        ...(loves(c, 'meteo') ? [] : [['Özüm də bilmirəm.', [{ run: q => { q.T.aramiz ||= 'bilmir'; } }, 'Onda bilməyə tələsmə. Düşbərəni bitir, mən heç yerə getmirəm.']]]),
      ] },
    ] : tieL(c) === 'yaxin' ? [
      'Bu pəncərədən yol görünür. Əvvəl sadəcə baxırdım. İndi Nivanı axtarıram.',
      { ask: [
        ['Bu gün axtarma, buradayam.', [['yes', 'Görürəm. Pəncərəyə baxmağa vaxtım olmadı.']], '', 1],
        ['Tapanda nə edirsən?', [['laugh', 'Yeməyi yarımçıq qoyub klinikaya qaçıram. Səndən əvvəl çatım deyə.'], 'Bunu sənə deməməli idim.'], '', 1],
      ] },
    ] : [
      'Belə oturmaq yaxşıdır. Heç kim xəstə deyil, heç kim saata baxmır.',
      { ask: [
        ['Hər ay bir dəfə edək.', [['yes', 'Edək. Stulu da saxlayıram sənə.']]],
        ['Sən indi saata baxdın.', [['laugh', 'Adətdir. Dost olan görməzdi.']]],
      ] },
    ]),
    { run: q => q.wide?.(true) },
    'Gülnar xala hesabı masaya qoydu. Özü də uzaqdan baxır.',
    bill(c),
    { leave: true },
  ] }],
  hello: () => 'Gedək?',
  farewell: c => tieL(c) === 'yaxin' ? 'Mən piyada qayıdıram, iki addımdır. Bir də gələk. Bu dəfə səbəbsiz.' : tieL(c) === 'dost' ? 'Mən piyada qayıdıram, iki addımdır. Yaxşı nahar idi, dost.' : 'Mən piyada qayıdıram, iki addımdır. Yaxşı nahar idi, şəhərli.',
};

// ---------- Grandmother. No hearts and no stars by her name: with her there is nothing to earn. What she tells waits only for the days to pass.
// She never raises her voice; she looks at our hands. About the accident she says one sentence, in `yol`.
// c.kete: the day of the kətə (main.js), c.home: she sits in the armchair and knits.
const WHOM = { baytar: 'Lalə', meteo: 'Aylin', ferma: 'Həsən', qaraj: 'Kamal', restoran: 'Gülnar' };
export const NENE = {
  who: 'Nənə', to: 'Nənəyə', show: 2, always: true,
  first: [
    { id: 'tanis', free: true, steps: () => [
      'Ayağını çırp... Dayan. Əvvəl əllərini göstər.',
      { ask: [
        ['Əllərimə nə olub ki?', ['Heç nə. Heç nə olmasın deyə baxıram.']],
        ['İstidir, bax.', [['yes', 'Hə, istidir. Keç içəri.']]],
      ] },
      'Çarpayın yerindədir. Yorğanı səhər çırpmışam, dünən də çırpmışdım.',
      'Nə vaxt istəsən, gəl, yat. Qapını döymə. Öz evinin qapısını döyməzlər.',
    ] },
    { id: 'kete', free: true, again: true, when: c => c.kete, steps: () => [
      'Əlini vurma, qaynardır! Bacanı gördün, hə?',
      { ask: [
        ['Körpüdən gördüm. Nə bişirirsən?', [['laugh', 'Kətə. Elə bilirdim, qoxusu səndən qabaq çatar.']]],
        ['Bu gün nə bayramdır?', ['Bayram deyil. Getdin, qayıtdın. Bəs deyil?']],
      ] },
      'Otur. Çayı da süzdüm.',
      { meal: 'kete', free: true },
    ] },
    { id: 'pay', free: true, alone: true, when: c => c.G.ketePay?.length > 0 && !c.G.kete, steps: c => { const N = [...new Set(c.G.ketePay)].map(k => WHOM[k]), L = N.pop(); return [
      N.length ? `${N.join(', ')} və ${L} zəng etmişdilər. Kətəyə görə.` : `${L} zəng etmişdi. Kətəyə görə.`,
      { ask: [
        ['Xoşlarına gəlib?', [['laugh', 'Resept soruşurlar. Gözəyarı deyirəm, inciyirlər.']]],
        ['Düz adama vermişəm?', [['yes', 'Baban da belə paylayardı. Özünə saxlamazdı, sonra gəlib qazanın dibini axtarardı.']]],
      ] },
    ]; } },
    { id: 'yol', alone: true, when: c => c.G.trips >= 3, steps: () => [
      'Bu gün külək döndü. Çayı üç dəfə qaynatdım.',
      { ask: [
        ['Narahat olma, yavaş sürürəm.', ['Onlar da elə demişdi.']],
        ['Məni gözləyirdin?', ['Yox. Pəncərənin yanında işim vardı.']],
      ] },
      'Yoldan dönəndə faranı bir dəfə söndürüb yandır. Mənə bəsdir.',
      { ask: [
        ['Yaxşı, nənə.', [['yes', 'Yaxşı. Ver əlini, baxım... Get, yu. Yemək hazırdır.']]],
      ] },
    ] },
    { id: 'stekan', alone: true, when: c => c.G.trips >= 6, steps: () => [
      'İki stəkan süzmüşəm yenə. Əlim öyrəşib.',
      { ask: [
        ['Birini mən içərəm.', [['thanks', 'İç. Onunkunda iki qənd olurdu, sənə də atmışam.']]],
        ['Çox darıxırsan?', ['Gündüz yox. Axşam bir də görürsən, qapıya tərəf danışıram.']],
      ] },
      'Paltosunu da asılqandan götürmürəm. Orada yaxşı durur.',
    ] },
    { id: 'acarlar', alone: true, when: c => c.G.trips >= 14, steps: () => [
      'Baban gecə yola çıxanda mən soruşmurdum, hara. Soruşurdum, kimə.',
      { ask: [
        ['Nə deyirdi?', ['Ad deyirdi. Tanımadığım adlar da olurdu. Termosu iki nəfərlik doldururdum.']],
        ['Mən də deyim?', [['yes', 'De. Hara getdiyini Aylin onsuz da deyir. Kimə getdiyini sən de.']]],
      ] },
    ] },
    { id: 'usaq', alone: true, when: c => c.G.trips >= 22, steps: () => [
      'Dünən Bakıdan zəng gəldi. Şirkətindən. Soruşdular, nə vaxt qayıdırsan.',
      { ask: [
        ['Sən nə dedin?', [['shrug', 'Dedim, yemək yeyir. Yalan idi, yolda idin.']]],
        ['Bir də zəng etsələr, yoxam.', [['laugh', 'Elə dedim. Dedim, evdə yoxdur. Evdə olduğunu demədim, amma evini düz dedim.']]],
      ] },
      'Mən saxlamıram səni. Getsən, yol çörəyi də qoyaram. Amma çarpayını yığmıram.',
    ] },
  ],
  topics: [
    GIFT.nene,
    { id: 'derman', free: true, again: true, q: 'Dərmanını gətirmişəm.', when: c => c.G.ev?.have?.derman === 'bag', begin: c => c.put('derman'), steps: c => [
      [['thanks', 'Ver bura. Gözlüyüm hanı... Hə, budur.'], 'Yadında qalıb? Mən özüm unutmuşdum.', 'Nigar nə dedi? Danışmasın çox, mən yaxşıyam.'][((c.G.ev?.n || 1) - 1) % 3],
      { ask: [
        ['Vaxtında iç, nənə.', [['yes', 'İçirəm. Səhər çayla. Baban buna müalicə demirdi, səhər yeməyi deyirdi.']]],
        ['Başın ağrıyır?', [['shrug', 'Hava dəyişəndə. Aylin deməmiş bilirəm.']]],
      ] },
    ] },
    { id: 'qars', q: 'Əllərin necədir, nənə?', when: c => c.G.trips >= 1, steps: () => [
      'Mənimki? Mənimkinə kim baxır?',
      { ask: [['Mən baxıram. Göstər.', [['laugh', 'Bax, bax. Un var, yara yoxdur.']]], ['Yorulma çox.', ['Yorulanda otururam. Oturanda toxuyuram. Yorulmaq olmur.']]] },
    ] },
    { id: 'toxu', q: 'Kimə toxuyursan?', when: c => c.home, steps: () => [
      'Əli kimin üşüyürsə, ona. Hələ bilmirəm, kimdir.',
      { ask: [['Mənə də toxu.', [['yes', 'Səninki hazırdır. Böyümüsən, söküb yenidən başladım.']]], ['Lalə səndən öyrənir?', ['Öyrənir. Dördüncü ilmədə səbri çatmır, iynə vuran kimi vurur mili.']]] },
    ] },
    { id: 'otaq', q: 'Burada heç nə dəyişməyib.', when: c => c.G.trips >= 2, steps: () => [
      'Dəyişib. Pərdəni qısaltmışam. Çərpələng isə sən asan yerdədir.',
      { ask: [['Uçmurdu o.', [['laugh', 'Uçurdu. Sən görmürdün, ağlayırdın.']]], ['Hələ uçar?', ['Yaz gəlsin. Quyruğuna bir lent çatmır, onu da tapmışam.']]] },
    ] },
    { id: 'at', q: 'Bu şəkildəki at niyə dayanıb?', when: c => c.G.trips >= 4, steps: () => [
      'Toydan qabaq dayandı, getmədi. Həsən dil tökdü, baban qənd verdi.',
      { ask: [['Bəs sən?', [['laugh', 'Mən düşüb yüyənindən tutdum. Gəlinlikdə. Çəkmə kimin idi, yadımda deyil.']]], ['Axırda getdi?', ['Getdi. Evə mən gətirdim ikisini də.']]] },
    ] },
    { id: 'niva', q: 'Babam Nivanı çox istəyirdi?', when: c => c.G.trips >= 5, steps: () => [
      'Məni də istəyirdi. Növbə ilə.',
      { ask: [['Qısqanırdın?', [['shrug', 'Bir dəfə. Mənə gül almamışdı, ona faraları təzələmişdi.']]], ['Sən sürə bilirsən?', ['Sürmüşəm. Bir dəfə, hasara qədər. Hasarı təzələdik.']]] },
    ] },
    { id: 'diz', q: 'Dizin ağrıyır? Düzünü de.', when: c => c.G.told?.restoran?.nenem, steps: () => [
      'Kim dedi? ... Gülnar.',
      { ask: [['Dərmanın var?', ['Var. Qutunun yarısı. Qurtaranda yaxşıyam demirəm, yaxşıdır?']], ['O demədi, mən bildim.', [['laugh', 'Yalanı da babana oxşayır. Qulağın qızarır.']]]] },
    ] },
    { id: 'lale', q: 'Lalə bura gəlir?', when: c => c.G.told?.baytar?.tanis && c.G.trips >= 5, steps: c => [
      loves(c, 'baytar') ? 'Gəlir. İndi səni soruşmur, ona görə bilirəm.' : 'Gəlir. Pişiyə baxmağa. Pişik sağdır, yenə gəlir.',
      { ask: [['Nə danışırsınız?', ['Sükutu. O yaxşı susur, mən də.']], ['Pişik nə deyir?', [['laugh', 'Razıdır. Hər dəfə bir tikə ət düşür.']]]] },
    ] },
    { id: 'aylin', q: 'Radioda Aylini dinləyirsən?', when: c => c.G.told?.meteo?.tanis && c.G.trips >= 7, steps: c => [
      loves(c, 'meteo') ? 'Hər axşam. Əvvəl hava üçün dinləyirdim, indi səsi üçün. Sevinəndə tez danışır.' : 'Hər axşam. Yol bağlıdır deyəndə, sən evdəsənsə, səsini azaldıram.',
      { ask: [['Evdə deyiləmsə?', ['Onda artırıram. Çox artırıram.']], ['O da səndən danışır.', [['yes', 'Yaxşı qızdır. Tək oturur orada, isti corabı da yoxdur. Yəni, yox idi.']]]] },
    ] },
    { id: 'bosqab', q: 'Babama boşqab atmısan?', when: c => c.G.told?.restoran?.bosqab, steps: () => [
      ['laugh', 'Gülnar danışıb. Atmışam. O da tutdu, üzsüz.'],
      { ask: [['Nəyə görə?', [['shrug', 'Yadımda deyil. Boşqabın gülləri yadımdadır.']]], ['Bir də atdın?', ['Atmadım. Tutandan sonra mənası qalmadı.']]] },
    ] },
    { id: 'soba', q: 'Bu sobanı kim tikib?', when: c => c.G.trips >= 9, steps: () => [
      'Baban kərpicini düzdü, mən suvadım. Üç gün danışmadıq.',
      { ask: [['Niyə?', ['O dedi, düzdür. Mən dedim, sola əyilib.', ['laugh', 'Bax, sola əyilib.']]], ['Möhkəm tikib.', [['yes', 'Əyri şeylər möhkəm olur. Özünə oxşayırdı.']]]] },
    ] },
    { id: 'baki', q: 'Səncə, düz elədim, qayıtdım?', when: c => c.G.trips >= 12, steps: () => [
      'Gələndə çiyinlərin qulağında idi. İndi yerindədir.',
      { ask: [['Bu, hə deməkdir?', ['Bu, çiyinlərin yerindədir deməkdir. Qalanını özün bil, bala.']], ['Sənin üçün gəldim.', ['Bilirəm. Mən də özümü yaxşı göstərdim ki, mənə görə qalmayasan.']]] },
    ] },
    { id: 'mahni', q: 'Nə zümzümə edirsən?', when: c => c.home && c.G.trips >= 10, steps: () => [
      'Özüm də bilmirəm. Sözlərini unutmuşam, havası qalıb.',
      { ask: [['Babam oxuyardı?', [['laugh', 'O oxuyanda inək süd vermirdi. Mən oxuyurdum, o dinləyirdi.']]], ['Davam et.', ['Sən otur, mən oxuyum. Sən yatanda da oxuyuram, eşitmirsən.']]] },
    ] },
  ],
  hello(c) {
    if (c.G.warm < 40) return 'Buz kimisən. Danışma, sobanın qabağına keç.';
    if (c.storm) return c.home ? 'Gəldin. Hə... İndi çovğun nə qədər istəyir, əssin.' : 'Bu havada bir yerə getmirsən. Çay var, çarpayı var.';
    const A = c.hour < 6 || c.hour >= 23 ? ['Yatmamışdım. Yuxum gəlmirdi.', 'Yavaş keç, pişik yatıb. Mən yatmamışam.'] : c.hour < 11 ? ['Oyandın? Çörəyin üstünü örtmüşəm.', 'Sabahın xeyir, bala. Hava soyuqdur, ağzını bağla.'] : c.home ? ['Gəl, otur. İşığı sənə görə yandırmışam.', 'Gəldin? Maşının səsini hasardan tanıdım.', 'Əllərini göstər... Yaxşı.'] : ['Gəldin? Ayaqqabını çırp, içəri qar gətirmə.', 'Bala, yemək yemisən?', 'Əllərini göstər... Yaxşı.'];
    return A[c.G.trips % A.length];
  },
  tired: c => c.hour >= 20 || c.hour < 6 ? 'Sözün qalanı sabaha. Get, yat.' : 'Söz qaçmır, bala. Get, işini gör, gəl.',
  work: c => c.hand ? null : { t: 'Bir stəkan çay verərsən?', steps: [['yes', 'Dəmdədir. İki qənd, hə?'], { run: q => { q.G.warm = 100; q.G.cozy = Math.max(q.G.cozy || 0, 1); } }, 'İç. Mən də sənə baxım bir az.'] },
  bye: 'Mən gedim, nənə.',
  farewell: c => c.storm ? 'Gözlə, keçsin. Yox? Onda yavaş. Çatanda zəng elə.' : c.hour >= 20 || c.hour < 6 ? ['Uzağa getmə, gecədir.', 'İşığı söndürmürəm.'][c.G.trips % 2] : ['Yavaş sür, bala.', 'Papağını geyin. Yolda yavaş.', 'Get, işin avand olsun.'][c.G.trips % 3],
};

// ---------- The kətə, once in the game: both of us at her table. Nobody is told about it beforehand, only the chimney smokes thicker.
// wide(on): both of them in the picture.
export const KETE = {
  who: 'Nənə', topics: [], work: () => null, bye: 'Əllərin var olsun, nənə.', always: true,
  first: [{ id: 'sufre', free: true, steps: c => [
    'Üfür əvvəl. Baban üfürməzdi, hər dəfə dili yanardı.',
    { ask: [
      ['Dadı heç dəyişməyib.', ['Un həmin undur, əl həmin əldir. Soba bir az qocalıb.']],
      ['Uşaqlıqda beşini yeyirdim.', [['laugh', 'Yeddi. Beşini boşqabdan, ikisini cibindən.']]],
    ] },
    { run: q => q.wide?.(false) },
    'Babandan sonra bişirməmişdim. Bir nəfərə xəmir yoğrulmur.',
    { ask: [
      ['İndi iki nəfərik.', [['yes', 'Ona görə də yoğurdum.'], 'Bir az çox yoğurmuşam. Əl ikiyə öyrəşib, üçə də.']],
      ['Babam üçün darıxıram.', ['Mən də. Xəmiri yoğuranda keçir bir az. Yumruqla döyürsən, heç kim soruşmur niyə.']],
    ] },
    'O, həmişə qırağını özünə götürərdi. Deyərdi, ortasını xoşlamıram.',
    'Otuz il sonra bildim ki, ən çox ortasını xoşlayırmış.',
    { ask: [
      ['Onda ortasını sən ye.', [['thanks', 'Ver. Bu dəfə yeyirəm.'], 'Hə. Haqlı imiş, ortası yaxşıdır.']],
      ['Mən də qırağını götürürəm.', [['laugh', 'Götürmə! Bu evdə bir yalançı bəs idi.']]],
    ] },
    { run: q => q.wide?.(true) },
    c.storm ? 'Külək bacada oxuyur. Qoy oxusun, biz buradayıq.' : 'Bax, pəncərə tərləyib. Ev dolu olanda tərləyir.',
    'Üçünü dəsmala büküb çantana qoymuşam. Birini yolda ye.',
    { ask: [
      ['Bəs o biriləri?', ['Kim üşüyürsə, ona ver. Özün taparsan, mən demirəm.']],
      ['Üçü də mənimdir.', [['laugh', 'Səninkidir. Amma bilirəm, paylayacaqsan. Babana çəkmisən.']]],
    ] },
    { leave: true },
  ] }],
  hello: () => 'Ye, bala.',
  farewell: () => 'Boşqabı yığma, mən yığaram. Sən otur, isin.',
};

// ---------- Əjdər dayı, who sells cars. Hard to look at, soft to talk to; a price said without a quarrel offends him.
// Stars: EY: [cars we bought from him, deliveries] the event of each star waits for. T.al counts the cars, T.end the discount agreed for a car.
export const EY = { 2: [0, 4], 3: [1, 12], 4: [1, 22], 5: [1, 34] };
const dueE = (c, n) => !c.job && (c.T.al || 0) >= EY[n][0] && c.G.trips >= EY[n][1];
// what he says of a car, its past, and how he bargains for it: [our words, his answer, how much it takes off (0 to 1)]
const MASIN = {
  vaqon: {
    ad: 'Yaşıl universal', d: 'Beş qapı, isti soba, az yanacaq. Yolda gedəndə elə bil evdə oturmusan.',
    h: ['Bir müəllimin idi. İyirmi il eyni yolla məktəbə getdi.', ['laugh', 'Baqajında hələ təbaşir var. Silmişəm, yenə çıxır.']],
    b: [['Müəllim maşınıdır, sürətli gedə bilməz.', ['Yavaş gedən az sınır. Amma düz deyirsən, yaşı var.'], 0.06], ['Dərin qarda nə edəcək bu?', [['shrug', 'Heç nə. Yolda qalacaq, sən də yolda qal.'], 'Yaxşı, buna görə bir az düşürəm.'], 0.1], ['Yaxşı maşındır. Qiyməti də düzdür.', [['laugh', 'Bazara birinci dəfə gəlirsən, hə? Belə demirlər, bala.']], 0.02]],
  },
  pikap: {
    ad: 'Göy pikap', d: 'Ağır yükün dostudur. Arxası brezentlidir, qar yükə dəymir. Salonu bir az soyuqdur, paltonu çıxarma.',
    h: ['Mübarizin idi. Mişarxanadan altı il taxta daşıdı.', 'Satanda ağlamadı. Sadəcə iki saat getmədi.'],
    b: [['Mübariz daşıyıbsa, beli əyilib.', ['yes', 'Baxmısan demək. Sağdır, amma sözünə görə düşürəm.'], 0.1], ['Brezentin yamağı var.', ['Yamaq yox, xatirədir. Yaxşı, xatirəni ucuz verirəm.'], 0.07], ['Salonu soyuqdur, özün dedin.', [['laugh', 'Gör necə! Mənim sözümlə məni vurur.']], 0.08]],
  },
  yeddi: {
    ad: 'Yeddilik', d: 'Sadə, düz, dürüst maşın. Yolda yaxşıdır. Qara girsən, oturub yazı gözləyəcəksən.',
    h: ['Bir toyda hədiyyə verilmişdi. Otuz il gəlin maşını oldu.', ['laugh', 'Qapısını bağlayanda hələ zurna səsi gəlir.']],
    b: [['Bu mənim yaşımdadır.', [['laugh', 'Səndən yaxşı qalıb amma.'], 'Yaxşı, həmyaşıd güzəşti.'], 0.1], ['Pası var.', ['Pas deyil, bəzəkdir. Bir az düşürəm.'], 0.08], ['Sadə maşın yaxşıdır, az sınır.', [['yes', 'Ağıllı sözə də güzəşt var.']], 0.05]],
  },
  ceyirtke: {
    ad: 'Çəyirtkə', d: 'Balaca hetçbekdir, amma itidir. Yanacağı qoxlayıb gedir. Yük vurma, inciyər.',
    h: ['Bir tələbənin idi. Dərsə həmişə gecikirdi, maşınla yox, yuxu ilə.', 'Diplom aldı, mənə gətirdi. Dedi, indi yavaş gedəcəm.'],
    b: [['Bu maşındır, yoxsa çəkmə qutusu?', [['laugh', 'Çəkmə qutusu otuz üç ilə getmir.'], 'Güldürdün. Düşürəm.'], 0.1], ['Tələbə yaman sürüb bunu.', ['yes', 'Düz tapdın. Sükanı ürkəkdir, ona görə düşürəm.'], 0.08], ['Rəngi xoşuma gəlir.', [['shrug', 'Bazarlıqda belə demirlər. Öyrənəcəksən.']], 0.02]],
  },
  dordgoz: {
    ad: 'Dördgöz', d: 'Dörd gözü var, hamısı ilə yola baxır. Uzun universaldır, içi hamam kimidir. Dərin qarı sevmir.',
    h: ['Bir həkimin idi. Gecə çağırışa bununla gedirdi, uşaqlar işığından tanıyırdı.', 'Təqaüdə çıxanda dedi, qoy bir az da kiminsə işinə yarasın.'],
    b: [['Dörd fara, dörd dəfə lampa pulu.', [['laugh', 'Bunu mən də fikirləşməmişdim.'], 'Lampa pulunu çıxıram.'], 0.1], ['Uzundur, harada döndərəcəyəm?', ['Qəsəbədə bir meydan var, orada. Yaxşı, düşürəm.'], 0.07], ['Həkim maşınıdır, təmiz olar.', [['yes', 'Dərman iyi də gəlir. Buna görə az düşürəm.']], 0.04]],
  },
  colluk: {
    ad: 'Çöllük', d: 'Universaldır, amma ayağı hündürdür. Yolda da gedir, çöldə də. İkisindən birini seçə bilməyənə.',
    h: ['Göldə balıq tutan bir qadının idi. Arxasında qayıq, tor, üç pişik.', ['shrug', 'Balıq iyi getdi. Pişik tükü qaldı.']],
    b: [['Balıq iyi gəlir.', ['Gəlmir. Gəlsə də, qışda bilinmir. Yaxşı.'], 0.09], ['Pişik tükü kimə lazımdır?', [['laugh', 'Salonu isti saxlayır.'], 'Təmizlik pulunu çıxıram.'], 0.1], ['Hər yerə gedir, demək heç yerə yaxşı getmir.', ['yes', 'Fəlsəfəçi müştəri. Buna da güzəşt var.'], 0.07]],
  },
  pasa: {
    ad: 'Paşa', d: 'Özünü paşa kimi aparır, amma işləyəndir. Yolsuz yerə gedir, səni də yormur.',
    h: ['Bir toy müğənnisinin idi. Dağ kəndlərinə bununla qalxırdı.', 'Səsi batanda satdı. Maşının səsi hələ yerindədir.'],
    b: [['Kapotundakı deşik nədir?', ['Nəfəs alır. Sən də alırsan.', 'Düz sualdır amma, düşürəm.'], 0.07], ['Müğənni maşını çox gəzib.', ['yes', 'Hər kənddə bir toy. Kilometri çoxdur, haqlısan.'], 0.1], ['Paşaya bu qiymət azdır.', [['laugh', 'Onda artırım? Yox, qorxma.']], 0.02]],
  },
  patrul: {
    ad: 'Patrul', d: 'Ağırdır, tələsmir, dayanmır. Qar onun üçün sadəcə ağ yoldur. İçməyi də sevir.',
    h: ['Dağ xilasedicilərinin idi. İki qışda on bir adam çıxarıb.', 'Onuncusu mən idim. Ona görə bunu hər gün silirəm.'],
    b: [['Sizi çıxarıbsa, mənə niyə satırsınız?', ['Maşın həyətdə adam çıxarmır. Yolda çıxarır.', 'Yaxşı adama bir az düşərəm.'], 0.12], ['Yanacağına pul çatmaz.', [['shrug', 'Çatmaz. Ona görə qiymətdən çatdırıram.']], 0.09], ['Ağır maşındır, yavaş gedir.', ['Yavaş gedir, qayıdır. İkincisi vacibdir.'], 0.05]],
  },
  seksen: {
    ad: 'Səksənlik', d: 'Uzaq yolun maşınıdır. Səhər minirsən, axşam düşürsən, belin xəbər tutmur.',
    h: ['Bir geoloqun idi. Dörd yüz min kilometr gedib, mühərriki açılmayıb.', 'Dedi, bu məndən çox yaşayacaq. Hələlik düz deyir.'],
    b: [['Dörd yüz min kilometr?', ['yes', 'Dörd yüz min. Yalan demirəm, qiyməti düşürəm.'], 0.12], ['Kamal buna nə deyir?', ['Heç nə. Bir dəfə baxdı, susdu. Ondan yaxşı söz eşitməmişəm.'], 0.04], ['Salonu çox köhnədir.', ['Köhnə yox, oturulmuşdur. Yaxşı, düşürəm.'], 0.08]],
  },
  qirgi: {
    ad: 'Qırğı', d: 'Balacadır, amma qırğı kimi gedir. Quru yolda ona çatan olmaz. Qarda onu sən gözləyəcəksən.',
    h: ['İki qardaşın idi. Hər həftə kimin sürəcəyinə görə küsürdülər.', ['laugh', 'Satdılar, barışdılar. İndi heç birinin maşını yoxdur.']],
    b: [['Belə sürətlə bu yolda hara gedim?', [['laugh', 'Kamalın yanına. Tez-tez.'], 'Haqlısan, düşürəm.'], 0.1], ['İki qardaş bunu çox qovub.', ['yes', 'Qovub. Təkərindən bilinir. Buna güzəşt var.'], 0.09], ['Qırmızı xətti niyə var?', ['Gözəllik üçün. Gözəlliyə güzəşt olmur, amma bir az olar.'], 0.03]],
  },
  dovsan: {
    ad: 'Dovşan', d: 'Balacadır, qarın üstü ilə gedir. Böyük maşın batan yerdə bu iz salıb keçir. Yükünü az vur.',
    h: ['Bir meşəbəyinin idi. Dar cığırlara bununla girirdi.', 'Bir dəfə dovşanın dalınca düşüb. İkisi də sağ qayıtdı. Adı ordan qalıb.'],
    b: [['Bura mənim dizim sığmır.', [['laugh', 'Dizini bükəndə sığır.'], 'Yaxşı, diz pulunu çıxıram.'], 0.1], ['Balaca maşın, balaca qiymət.', ['yes', 'Məntiqlidir. Bir az kiçildirəm.'], 0.08], ['Dovşanı tutub bəri?', [['shrug', 'Tutmayıb. Deyir, yolunu azmışdı.']], 0.03]],
  },
  coban: {
    ad: 'Çoban', d: 'Sadədir, düzdür, hər yeri vintlədir. Yük vur, apar. İçində papağını çıxarma.',
    h: ['Yaylaqda bir çobanın idi. On iki qoyun sığırdı, on üçüncü qabaqda otururdu.', ['laugh', 'Qabaqdakı kəmər də bağlayırdı, deyirlər.']],
    b: [['Salonu soyuqdur.', ['yes', 'Soyuqdur. Çoban deyirdi, adam ayıq qalır. Düşürəm.'], 0.1], ['Qoyun iyi gəlir.', [['laugh', 'Təmizləmişəm. Sən on üçüncünün yerindəsən.'], 'Yaxşı, güzəşt.'], 0.09], ['Babam da belə maşın istəyirdi.', ['Bilirəm. Baxıb gedirdi. Axırda Nivanı seçdi.', 'Ona görə bir az düşürəm.'], 0.07]],
  },
  general: {
    ad: 'General', d: 'Alanın ən bahalısı. Güclüdür, istidir, qapısı seyf kimi bağlanır. Yanacağı da general kimi içir.',
    h: ['Hərbi hissədən çıxıb. Bir generalı gəzdirirdi, general təqaüdə getdi, maşın getmədi.', 'Hələ də səhər yeddidə özü isinmək istəyir.'],
    b: [['Bu qiymətə ev alınar.', ['Evlə dağa çıxa bilməzsən.', 'Amma sözün düzdür, bir az düşürəm.'], 0.08], ['Mən əsgər deyiləm.', [['laugh', 'Görünür. Komandasız da işləyir.']], 0.05], ['Yanacağı kim verəcək?', ['shrug', 'General vermirdi, dövlət verirdi. Sənə güzəşt düşür.'], 0.1]],
  },
  narinci: {
    ad: 'Narıncı', d: 'Bu maşın deyil, traktorun nəvəsidir. Yol bitən yerdə bu başlayır. İçdiyi də ona görə çoxdur.',
    h: ['Bir səyyahın idi. Dünyanı gəzəcəkdi, bura çatdı, qaldı.', 'İndi göldə balıq tutur. Deyir, dünya burada qurtarır, o yanı lazım deyil.'],
    b: [['Bu qədər yanacağı kim alacaq?', [['shrug', 'Düşünən almaz. Sevən alar.'], 'Sən düşünürsən. Ona görə düşürəm.'], 0.08], ['Rəngi çox qışqırır.', ['Qarda itməzsən. Xilasedici iki saat tez tapır.', 'Amma yaxşı, qulağını tutursansa, bir az düşürəm.'], 0.06], ['Babama Nivanı necə satmışdınız, elə satın.', [['laugh', 'Vay... Sən onun nəvəsisən.'], 'Ona üç günə satmışdım. Sənə bir sözə.'], 0.14]],
  },
};
const off = (c, id) => Math.round(c.cars.price(id) * (1 - (c.T.end?.[id] || 0)) / 5) * 5;
function deal(c, id) {
  const m = MASIN[id], K = c.cars, p = off(c, id), again = c.T.end && id in c.T.end, on = K.trial === id;
  return { ask: [
    K.money >= p ? [`Alıram. ${p} manat.`, [{ run: () => { K.buy(id, p); c.T.al = (c.T.al || 0) + 1; } }, ['thanks', 'Əl ver. Mübarək olsun.'], K.trial === id || on ? 'Köhnə maşınını oğlan evinizə aparır. Açarı da nənəndə qalacaq.' : 'Qabağa çıxarıram. Köhnəni oğlan evinizə aparar.', { end: true }]] : [`${p} manatım yoxdur.`, ['Maşın gözləyər. Pul tez gələr, tez gedər. Dəmir qalır.']],
    ...(again ? [] : [['Bir az düş, Əjdər dayı.', ['Hə, indi danışaq. Nəyini bəyənmirsən?', { ask: m.b.map(([q, a, k]) => [q, [{ run: () => { (c.T.end ||= {})[id] = k; } }, ...(a[0] === 'yes' ? [a] : a), { deal: id }]]) }]]]),
    ...(on ? [] : [['Əvvəl bir sürüm, baxım.', K.busy ? ['Baqajın doludur. Yükünü apar, sonra gəl. İki maşına bir baş çatmaz.'] : ['Sür. Açar üstündədir. Qəsəbədən çıxma, yanacağı sayıram.', { run: () => K.try(id) }, { end: true }]]]),
    ['Fikirləşim.', ['Fikirləş. Yaxşı maşın səni özü çağırır.']],
  ] };
}
const carTalk = (c, id) => [MASIN[id].d, { ask: [['Kimin olub bu?', [...MASIN[id].h, { deal: id }]], ['Neçəyədir?', [`${c.cars.price(id)} manat.${c.T.end?.[id] ? ` Sənə ${off(c, id)}. Söz vermişəm.` : ''}`, { deal: id }]], ['Başqasına baxım.', [{ goto: 'list' }]]] }];
const NOV = { yol: ['Yolsuzluq maşını lazımdır.', 'Bunlar qarı görəndə sevinir. Sən yanacağa baxanda yox.'], uni: ['Universal axtarıram.', 'Uzun baqaj, isti salon. Ağıllı seçimdir.'], minik: ['Sedan, hetçbek, pikap.', 'Sadə maşınlar. Sadə adam kimi, az danışır, çox işləyir.'] };
const row = (c, q) => { const k = q.replace(/\d/, ''), p = +q.slice(k.length), L = c.cars.list().filter(id => c.cars.kind(id) === k), last = L.length <= p * 3 + 4; return [p ? 'Arxa cərgədə bunlar durur.' : NOV[k][1], { ask: [...L.slice(p * 3, p * 3 + (last ? 4 : 3)).map(id => [`${MASIN[id].ad}, ${off(c, id)} manat.`, [{ goto: id }]]), ...(last ? [] : [['Daha nə var?', [{ goto: '@' + k + (p + 1) }]]]), ['Başqa növ olsun.', [{ goto: 'list' }]]] }]; };
function shelf(c) {
  const K = c.cars, L = K.list(), A = Object.keys(NOV).filter(k => L.some(id => K.kind(id) === k)).map(k => [NOV[k][0], [{ goto: '@' + k }]]), S = K.extra(); if (K.trial) { const id = K.trial; return [K.hurt() ? 'Gəldin? Yanını cızmısan. Görürəm, demə.' : 'Gəldin? Üzündən görürəm, xoşuna gəlib.', { ask: [['Alıram, danışaq.', [{ deal: id }]], ['Geri verirəm.', [{ run: () => K.back() }, ['yes', 'Zorla deyil. Özününkü yerindədir, açarı al.'], { end: true }]], ['Bir az da sürüm.', ['Sür. Amma gün batmamış qayıt.']]] }]; }
  if (!L.length && !S.length) return ['Hamısını sən almısan. Həyətdə bulud satıram indi.'];
  if (S.length) A.push(['Maşınımı satıram.', [{ goto: 'sell0' }]]); A.push(['Hələ baxıram.', ['Bax. Baxmaq pulsuzdur.']]);
  return [L.length ? ['Nə axtarırsan?', 'Hara gedəcəksən? Ona görə seçək.', 'Hansından başlayaq?'][c.G.trips % 3] : 'Satmağa heç nə qalmayıb. Almağa həmişə varam.', { ask: A.slice(0, 5) }];
}
const sell = (c, n) => ['Hansını? Nivanı demə. Onu almaram, sən də satma.', { ask: [...c.cars.extra().slice(n * 3, n * 3 + 3).map(id => { const p = Math.round(c.cars.price(id) * 0.6 / 5) * 5; return [`${MASIN[id].ad}, ${p} manat.`, [{ run: () => c.cars.sell(id, p) }, ['yes', 'Pulu say. Qalanını oğlan həll edər.']]]; }), ...(c.cars.extra().length > n * 3 + 3 ? [['Başqasını.', [{ goto: 'sell' + (n + 1) }]]] : []), ['Fikrimi dəyişdim.', [['laugh', 'Gördün? Dəmirə də alışırsan.']]]] }];
export const EJDER = {
  who: 'Əjdər dayı', to: 'Əjdər dayıya', show: 2,
  bond({ T }) { const n = !T.tanis ? 0 : !T.niva ? 1 : !T.defter ? 2 : !T.ilk ? 3 : !T.acarlar ? 4 : 5; return { star: true, n, t: STAR[n] }; },
  // { deal: car } and { goto: page } inside an answer lead to the same few pages again
  page: (c, s) => s.deal ? [`${MASIN[s.deal].ad}. ${off(c, s.deal)} manat.`, deal(c, s.deal)] : s.goto === 'list' ? shelf(c) : s.goto.startsWith('sell') ? sell(c, +s.goto.slice(4)) : s.goto[0] === '@' ? row(c, s.goto.slice(1)) : carTalk(c, s.goto),
  first: [
    { id: 'tanis', free: true, steps: () => [
      'Qapını ört, isti qaçır. Alan isti içəridə qalsın, baxan çöldə də baxar.',
      { ask: [
        ['Baxmağa gəlmişəm.', [['laugh', 'Düz danışan müştəri. Otur, sənə çay düşür.']]],
        ['Burada nə satılır?', [['shrug', 'Uşaqlıq. Üstünə təkər taxmışam.']]],
      ] },
      'Mən Əjdərəm. Bu dərədə hansı maşın kimindir, kimdən alıb, niyə satıb, hamısı bu dəftərdədir.',
      'Çöldə on dörd maşın var. Yaxınlaş, bax, əlini vur. Bəyənsən, gəl danışaq. İstəsən, əvvəl sürərsən.',
    ] },
    { id: 'niva', lv: 1, free: true, alone: true, when: c => dueE(c, 2), steps: () => [
      'O Nivanı bayaqdan pəncərədən görürəm. Onu bu həyətdən mən satmışam.',
      { ask: [
        ['Babama siz satmısınız?', [['yes', 'Ona. Min doqquz yüz səksən yeddi, payız.']]],
        ['Sizdən alınıb?', [['yes', 'Bu qapının qabağından. Ağ idi, yumurta kimi.']]],
      ] },
      'Üç gün bazarlıq etdik. Üçüncü gün axşam dedi, pulum bu qədərdir, qalanına bal verərəm.',
      ['laugh', 'Dörd il bal yedim. Hər payız bir banka, özü gətirirdi.'],
      'Borcu çoxdan qurtarmışdı. Banka gəlməyə davam edirdi.',
    ] },
    { id: 'defter', lv: 2, free: true, alone: true, when: c => dueE(c, 3), steps: () => [
      'Gəl bir şey göstərim. Bu dəftərdə üç yüz on iki maşın var.',
      'Hər birinin yanında bir söz yazmışam. Qiyməti yox, adamı.',
      { ask: [
        ['Mənim yanıma nə yazmısınız?', ['«Bazarlığı bilmir, öyrənər.»', ['laugh', 'Düzəldərəm. Qələm buradadır.']]],
        ['Babamın yanına nə yazmısınız?', ['«Gec gələr, sözünün üstündə durar.»', 'Ondan sonra o sözü heç kimə yazmadım.']],
      ] },
      'Maşın dəyişir, adam dəyişmir. Ona görə adamı yazıram.',
    ] },
    { id: 'ilk', lv: 3, free: true, alone: true, when: c => dueE(c, 4), steps: () => [
      'Mənim öz maşınım yoxdur. Bilirdin?',
      { ask: [
        ['Maşın satan adamın maşını yoxdur?', [['yes', 'Yoxdur. Gülməlidir, bilirəm.']]],
        ['Niyə?', ['Bir dənə var idi. Qırmızı.']],
      ] },
      'İlk maşınım qırmızı idi. Həmin maşınla toyuma getdim, həmin maşınla qızımı xəstəxanadan gətirdim.',
      'Sonra qız böyüdü, Gəncəyə oxumağa getdi. Pul lazım oldu, satdım.',
      ['shrug', 'İyirmi ildir, hər qırmızı maşının nömrəsinə baxıram.'],
      'Stolun üstündəki oyuncağı qızım göndərib. Yazıb ki, tapılana qədər bunu sür.',
    ] },
    { id: 'acarlar', lv: 4, free: true, alone: true, when: c => dueE(c, 5), steps: () => [
      'O lövhəyə bax. Hər qarmaqda bir açar asılıb. Maşın gedib, ehtiyat açarı qalıb.',
      'Adamlar qayıdıb istəmir. Mən də atmıram.',
      { ask: [
        ['Hansı babamındır?', ['Yuxarıda, soldan birinci. Əlini uzat.', ['thanks', 'Götür. Otuz ildir, sahibini gözləyirdi.']]],
        ['Niyə atmırsınız?', ['Kim bilir, kim qayıdacaq.', 'Bax, sən qayıtdın. Yuxarıda, soldan birinci. Babanındır, götür.']],
      ] },
      'Dəftərdə adının yanını da düzəltdim. Oxumaram. Özün bilirsən nə yazılıb.',
    ] },
  ],
  topics: [
    { id: 'qar', q: 'Bu qışda hansı maşın yaxşıdır?', steps: () => ['Yavaş gedən. Hansını alsan, yavaş sür, yaxşı olacaq.', 'Dərəyə düşənlərin hamısının maşını güclü idi.'] },
    { id: 'kamal', q: 'Usta Kamalla yola gedirsiniz?', steps: () => ['Mən satıram, o söyür. Otuz ildir, belə dostuq.', ['laugh', 'Mənim maşınlarıma «xəstə uşaqlar» deyir. Pulunu o qazanır, söyüşü mən yeyirəm.']] },
    { id: 'brezent', lv: 2, q: 'Brezentin altındakılar nədir?', steps: () => ['Birinin motoru yoxdur, o birinin sahibi.', ['shrug', 'Yaza qədər yatsınlar. Yazda dəmir də oyanır.']] },
    { id: 'qiz', lv: 4, q: 'Qızınız necədir?', steps: () => ['Mühəndis olub. Maşın düzəldir, təsəvvür edirsən?', ['yes', 'Dedim, qayıt, bura sənindir. Dedi, əvvəl qırmızını tap.']] },
  ],
  hello(c) { const K = c.cars; return K.trial ? 'Gəldin? Mühərriki söndür, isti-isti danışaq.' : c.storm ? 'Bu havada maşın satılmır. Çay satılır, o da pulsuz.' : c.T.al && c.G.trips % 2 ? 'Mən satdığım maşın səni incitmir ki?' : ['Gəl, gəl. Qiymətlər ayaq üstə deyilmir.', 'Salam. Bu gün üç nəfər baxdı, heç kim bazarlıq etmədi. Darıxmışam.', 'Hə, cavan. Gözün çöldə qalıb, görürəm.'][c.G.trips % 3]; },
  tired: () => 'Söhbət qaçmır. Maşın lazımdırsa, de.',
  work: c => ({ t: c.cars.trial ? 'Sınaqdan qayıtdım.' : 'Maşınlara baxırdım.', again: true, steps: shelf(c) }),
  bye: 'Sağ olun, Əjdər dayı.',
};

// ---------- the three shopkeepers of the lower street and the yard: Səmayə (market), Nigar (pharmacy), Rövşən (building supplies).
// What grandmother wrote down is bought in the conversation (c.need, c.shopBuy). T.al counts what we bought from them.
// Stars wait for [purchases, deliveries].
export const SHOPS = { herbi: { 2: [2, 8], 3: [4, 20] }, universitet: { 2: [1, 5], 3: [3, 17] }, ulduz: { 2: [1, 5], 3: [2, 15], 4: [4, 27] }, orxan: { 2: [1, 4], 3: [2, 14], 4: [4, 26] }, yataqxana: { 2: [1, 5], 3: [2, 16], 4: [3, 27], 5: [4, 39] }, poct: { 2: [1, 4], 3: [3, 16] }, geyim: { 2: [1, 5], 3: [2, 15], 4: [3, 26], 5: [4, 38] }, ydm1: { 2: [1, 6], 3: [3, 15] }, ydm2: { 2: [1, 6], 3: [2, 16], 4: [3, 27], 5: [5, 39] }, ydm3: { 2: [1, 7], 3: [2, 17], 4: [3, 28], 5: [4, 40] }, xestexana: { 2: [1, 4], 3: [2, 12], 4: [4, 23], 5: [5, 35] }, polis: { 2: [1, 5], 3: [2, 14], 4: [3, 25], 5: [5, 36] }, gul: { 2: [1, 3], 3: [2, 10], 4: [3, 20], 5: [5, 33] }, bazar: { 2: [0, 3], 3: [1, 9], 4: [3, 19], 5: [5, 31] }, aptek: { 2: [0, 4], 3: [1, 11], 4: [2, 22], 5: [3, 34] }, tikinti: { 2: [0, 5], 3: [1, 13], 4: [2, 24], 5: [3, 37] } };
const dueS = (c, id, n) => (c.T.al || 0) >= SHOPS[id][n][0] && c.G.trips >= SHOPS[id][n][1], starS = (T, L) => { let n = 0; while (n < 5 && T[L[n]]) n++; return { star: true, n, t: STAR[n] }; };
const turnS = (c, L) => L[(c.G.trips + c.G.day) % L.length];
// one thing from grandmother's list: how it is asked for, what they say, where it goes
function fetchS(c, q, { offer, sold, later, far }) {
  const n = c.need?.[0]; if (!n || n.w) return null; const poor = c.G.money < n.price && !n.credit && !n.gift;
  return { t: q, again: true, steps: [offer(n), { ask: [
    ...(poor ? [] : n.far ? [['Maşın uzaqdadır, yaxına gətirim.', [far]]] : [[n.gift ? 'Çox sağ olun, götürürəm.' : n.credit ? 'Pulum çatmır. Sonra versəm olar?' : `Götürürəm, ${n.price} manat.`, [{ run: x => x.shopBuy(n.k) }, sold(n)]]]),
    [poor ? 'Pulum çatmır, sonra gələrəm.' : 'Bir az sonra götürərəm.', [later]],
  ] }] };
}
// ---------- Work from the three shops: asked for in the shop, or agreed by message and taken from the counter
const YUKS = {
  bazar: { q: 'Göndəriləcək yük var?', get: 'Yeşiyi götürürəm.', yes: 'Yaxşı, aparıram.', no: ['shrug', 'Olsun. Kartof küsməz, mən də küsmərəm.'], go: 'Ay sağ ol! Dayan, arxadan gətirim.', more: 'Başqa yük yoxdur?',
    erzaq: { say: o => [`Var! ${o.place} bir yeşik ərzaq. ${o.pay} manat verirlər, üstəlik dua da edirlər.`, `${o.place} gedən olsa, deyirdim. Bir yeşik ərzaq, ${o.pay} manat.`], on: o => [`Un, yağ, çay, bir də çörək. ${o.who} siyahını mahnı kimi oxuyur telefonda.`, 'Çörəyi üstə qoymuşam. Çörək altda qalanda inciyir.'], hand: 'Buyur, yeşik sənindir. Döngədə yavaş, yağ yatmağı sevmir.' } },
  aptek: { q: 'Aparılacaq dərman var?', get: 'Dərman qutusunu götürürəm.', yes: 'Aparıram.', no: ['yes', 'Başa düşürəm. Başqa yol tapacağam, narahat olmayın.'], go: 'Çox sağ olun. Bir dəqiqə, yoxlayıb gətirim.', more: 'Başqa nə var?',
    derman: { say: o => [`Bəli. ${o.place} dərman qutusu. ${o.pay} manat ödəyirlər.`, `${o.place} dərman lazımdır, ${o.pay} manat. Mən özüm gedərdim, amma maşını sürəndə gözümü yumuram.`], on: o => [`${o.who} üç gündür gözləyir. Siyahını iki dəfə yoxlamışam, indi üçüncüdür.`, 'Donmamalıdır. Salonu isti saxlayın, qutunu da günə qoymayın. Gün yoxdur, amma deməliyəm.'], hand: 'Buyurun. Çatanda desinlər ki, əvvəl kağızı oxusunlar, sonra qutunu açsınlar.' } },
  poct: { q: 'Aparılacaq poçt var?', get: 'Bağlamaları götürürəm.', yes: 'Aparıram.', no: ['shrug', 'Olsun. Sabahkı poçtla gedər, mən də sabahkı tarixi vuraram.'], go: 'Əla! Dayan, möhürləyim.', more: 'Başqa poçt var?',
    mektub: { say: o => [`Var. ${o.place} bir dəstə məktub, iki bağlama. ${o.pay} manat.`, `${o.place} poçt yığılıb. ${o.pay} manat, yüngüldür.`], on: o => [`${o.who} pəncərədən yola baxır, mən bilirəm. Poçt gözləyən adam belə olur.`, 'Küncünü əzmə. Əzik bağlamanı mən qəbul etmirəm, heç öz əlimdən də.'], hand: 'Buyur. İpi ikiqatdır, düyünü gəmiçi düyünüdür. Kitabdan öyrənmişəm.' } },
  tikinti: { q: 'Yük var?', get: 'Götürürəm.', yes: 'Apararam.', no: 'Dayanır.', go: 'Dayan.', more: 'Başqa?',
    sement: { say: o => [`Sement. ${o.place}. ${o.pay} manat.`, `Var. ${o.place} sement gedir. ${o.pay} manat.`], on: () => ['Ağırdır. Dizlə qaldır, bellə yox.', 'Əyləci tez bas. Yük səni itələyəcək.'], hand: 'Yaş yerə qoyma. Daş olar.' },
    suse: { say: o => [`Pəncərə şüşəsi. ${o.place}. ${o.pay} manat.`, `Şüşə var. ${o.place}. ${o.pay} manat. Yavaş gedən lazımdır.`], on: o => [`${o.who} pəncərəyə kisə asıb. Qışda kisə pəncərə deyil.`, 'Çalaya girmə. Girsən, səsini eşidəcəksən.'], hand: 'Dik saxla. Yatırtma.' } },
};
function askS(c, V, i = 0) {
  const o = c.offers[i], W = V[o.kind];
  return [turnS(c, W.say(o)), { ask: [
    [V.yes, [V.go, { take: o.kind }, ...W.on(o), { wait: true }, W.hand, { ask: [[V.get, [{ give: true }]]] }]],
    ...(c.offers[i + 1] ? [[V.more, askS(c, V, i + 1)]] : []), ['Bu dəfə yox.', [V.no]],
  ] }];
}
const jobS = (c, V) => c.job === 'from' ? V[c.kind] && { t: V.get, give: true, steps: [V[c.kind].hand] } : c.busy || !c.offers?.length || !c.T.tanis ? null : { t: V.q, again: true, steps: askS(c, V) };
export const SEMAYE = {
  who: 'Səmayə', to: 'Səmayəyə', show: 2, bond: ({ T }) => starS(T, ['tanis', 'terezi', 'solmaz', 'defter', 'portagal']),
  first: [
    { id: 'tanis', free: true, steps: () => [
      'Əl vurma, onlar pulludur. Bax, baxmaq pulsuzdur.',
      { ask: [
        ['Salam. Mən Nivanı sürən adamam.', [['laugh', 'Bilirəm. Nivanın səsi gələndə armudları içəri çəkirəm, titrəyib yıxılırlar.']]],
        ['Bu portağallar haradandır?', ['Aşırımın o üzündən. Yolda üç dəfə donub, üç dəfə fikrini dəyişib.']],
      ] },
      'Mən Səmayəyəm. Tərəzi də mənimdir, dedi-qodu da. İkisini də düz çəkirəm.',
      'Nənən siyahı yazanda bura gəl. Yağın yaxşısını o bilir, harada olduğunu mən.',
    ] },
    { id: 'terezi', lv: 1, free: true, alone: true, when: c => dueS(c, 'bazar', 2), steps: () => [
      'Sənə bir sirr deyim. Bu tərəzi düz çəkmir.',
      { ask: [
        ['Neçə qram aldadır?', ['İyirmi. Alıcının xeyrinə.', ['laugh', 'Atam belə qurub. Deyirdi, adam evdə çəkib sevinsin.']]],
        ['Bunu polisə də demisiniz?', [['laugh', 'Fəridə bilir. Hər şənbə gəlir, öz iyirmi qramını alır, gedir.']]],
      ] },
      'Otuz ildir, hər kiloda iyirmi qram. Hesablasan, bir maşın alma paylamışıq.',
    ] },
    { id: 'solmaz', lv: 2, free: true, alone: true, when: c => dueS(c, 'bazar', 3), steps: () => [
      'Gül dükanının Solmazı mənim bacımdır. Oxşayırıq, hə. O, mənim ciddi variantımdır.',
      'Atam gedəndə bazarı böldük. Yeyiləni mən götürdüm, iylənəni o.',
      { ask: [
        ['Mübahisə etmədiniz?', ['Bircə tərəziyə görə. Dedim, gülü çəkmirlər. Üç gün danışmadı.']],
        ['Piştaxtadakı qızılgül ondandır?', [['yes', 'Hər cümə səhər bura qoyur. Pulunu da alır.', ], ['laugh', 'Bacıdır, amma tacirdir.']]],
      ] },
      'Gülnar hələ də soruşur, şaxtada açan qızılgülü kim alır. Demə ona. Qoy bir az da yaşasın bu maraqla.',
    ] },
    { id: 'defter', lv: 3, free: true, alone: true, when: c => dueS(c, 'bazar', 4), steps: () => [
      'Bu dəftəri görürsən? Kimin mənə borcu var, hamısı buradadır.',
      { ask: [
        ['Çoxdur?', ['Yarım qəsəbə. O biri yarısı da yazılmağa utanır.']],
        ['Mənim adım da var?', ['Yoxdur. Babanınkı var. Bir kisə kartof, üstündən xətt çəkilib. Özü çəkib, qələmi əlimdən alıb.']],
      ] },
      'Bayram axşamı vərəqləri cırıb sobaya atıram. Səhər təzə dəftər başlayıram.',
      ['shrug', 'Hamı elə bilir, unutqanam. Sən də belə bil.'],
    ] },
    { id: 'portagal', lv: 4, free: true, alone: true, when: c => dueS(c, 'bazar', 5), steps: () => [
      'Soruşmursan, niyə hər qış portağal gətirirəm. Qazancı yoxdur ki.',
      'Qızım altı yaşında xəstələndi. Yol bağlı idi. Bircə portağal istəyirdi.',
      { ask: [
        ['Tapdınız?', ['Elçin getdi. Bir gecə, bir gündüz. Qayıtdı, cibində bir portağal.', ['laugh', 'Dedi, iki dənə idi, birini yolda yedim. Düzünü dedi, kişi.']]],
        ['İndi necədir?', [['yes', 'Yaxşıdır. Bakıda oxuyur, hər gün zəng edir, pul istəyir. Yəni lap yaxşıdır.']]],
      ] },
      'O vaxtdan qış portağalsız keçmir. Yola çıxan adam da əliboş getmir.',
      ['thanks', 'Bundan sonra gələndə birini götür. Pul uzatsan, inciyərəm.'],
    ] },
  ],
  topics: [
    { id: 'zarafat', lv: 1, q: 'Alverin necə gedir?', steps: () => ['Səhər üç nəfər gəldi. Biri aldı, ikisi məsləhət verdi.', { ask: [['Məsləhət yaxşı idi?', [['laugh', 'Qiyməti aşağı sal, dedilər. Hər gün eyni adamlar, eyni məsləhət.']]], ['Mən də alım, üç olmasın.', ['Bax, bu alıcıdır. Qabıqlısını götür, yolda əlin isinər.']]] }] },
    { id: 'qarpiz', lv: 1, q: 'Qışda ən çox nə soruşurlar?', steps: () => ['Qarpız. Yanvarda.', ['shrug', 'Deyirəm, var, iyulda gəl. Bir kişi iyulda gəldi. Qarpızı verdim, üstəlik bir də qucaqladım.']] },
    { id: 'pisik', lv: 2, q: 'Pişiyin adı nədir?', steps: () => ['Mühasib. Bütün günü oturur, heç nə etmir, hamıya şübhə ilə baxır.', { ask: [['Siçan tutur?', ['Birini tutmuşdu. Sonra dost oldular, indi ikisi də kişmiş yeyir.']], ['İtimlə yola gedər?', [['laugh', 'İtin yaxşı baxır, o isə yuxarıdan. Yola gedərlər, hərəsi öz mərtəbəsində.']]]] }] },
    { id: 'donma', lv: 2, q: 'Meyvə yolda donmasın deyə nə etmək olar?', steps: () => ['Salonu isti saxla, saman qoy, bir də danış onunla.', ['laugh', 'Axırıncısı sənin üçündür, yuxulamayasan. Meyvəyə fərqi yoxdur.']] },
    { id: 'aile', lv: 3, q: 'Divardakı şəkil sizindir?', steps: () => ['Atam, mən, bir də Solmaz. Ortada incik duran odur.', 'Dondurmasını mən yemişdim. Otuz ildir, hər toyda bu söhbət açılır.'] },
    { id: 'sehv', lv: 4, q: 'Kiməsə uzun müddət küsmüsünüz?', steps: () => ['Bacarmıram. Küsürəm, axşam yadımdan çıxır, səhər özüm salam verirəm.', ['shrug', 'Sonra xatırlayıram, deyirəm, eybi yox, daha salam vermişəm.']] },
  ],
  hello: c => c.job === 'from' ? 'Gəldin! Yeşik piştaxtanın üstündədir, mən də yanında keşikçiyəm.' : c.storm ? 'Bu havada bazara gələn ya dostdur, ya da çörəyi qurtarıb. Hansısan?' : c.need?.[0]?.w ? 'Nənənin qutusu baqajdadır. Yağı aşağı qoyma, axar.' : turnS(c, ['Gəl, gəl. Bu gün almalar özlərini yaxşı aparır.', 'Xoş gəldin. Qapını ört, kahı üşüyür.', 'Yenə sən? Yaxşı, mən də darıxmağa başlayırdım.', 'Salam. Nəyi seçsən, onu tərifləyəcəyəm.']),
  tired: c => turnS(c, ['Dayan, arxada bir maşın kartof gözləyir. Sonra danışarıq.', 'Bu söhbətin davamı var, amma alıcı da var. Yoldan qayıdanda gəl.']),
  work: c => { const L = [fetchS(c, 'Nənəmin siyahısı ilə gəlmişəm.', {
    offer: () => turnS(c, ['Un, yağ, çay, qənd. Yağı özüm seçmişəm, o tutmasa, mənə desin.', 'Hazırdır. Un ələnib, çay da onun sevdiyidir, qara, iri yarpaq.', 'Qutunu səhər yığmışam. Hiss etmişdim, gələcəksən.']),
    sold: () => turnS(c, [['thanks', 'Baqaja qoydurdum. Nənənə salam de, unu ələyib yoğursun.'], ['yes', 'Baqajdadır. Yolda sürətlə dönmə, yağ sürətli dönməyi sevmir.']]),
    later: 'Olsun. Qutu buradadır, qaçmır. Mühasib gözləyir onu.', far: 'Gətir. Ağırdır, əlində aparsan, belin məndən küsər.' })];
    const free = !!c.T.portagal; if (c.T.meyve !== c.G.day && (free || c.G.money >= 2)) L.push({ t: free ? 'Bir portağal götürürəm.' : 'Özümə bir portağal, 2 manat.', again: true, steps: [{ run: x => { if (x.treat('portagal', free)) { x.T.meyve = x.G.day; if (!free) x.T.al = (x.T.al || 0) + 1; } } }, turnS(c, ['Qabığını peçin üstünə at. Salon bayram iyi verir.', ['yes', 'Ən ağırını götür. Ağır portağal şirəlidir, ağır adam yox.'], 'İtə vermə, üzünü turşudur, sonra mənə baxır.'])] }); return [jobS(c, YUKS.bazar), ...L]; },
  bye: 'Sağ olun, bazarınız bol olsun.',
};
export const NIGAR = {
  who: 'Nigar', to: 'Nigara', show: 2, bond: ({ T }) => starS(T, ['tanis', 'saat', 'qeyd', 'gecikme', 'zeng']),
  first: [
    { id: 'tanis', free: true, steps: () => [
      'Bir dəqiqə. Otuz yeddi, otuz səkkiz, otuz doqquz... Buyurun.',
      { ask: [
        ['Nəyi sayırsınız?', ['Həbləri. Qırx olmalıdır. Otuz doqquz olsa, bu gecə yatmaram.']],
        ['Salam. Mən yük daşıyıram.', ['Bilirəm. Yola neçədə çıxdığınızı da bilirəm, qapının qabağından keçirsiniz.']],
      ] },
      'Mən Nigaram. Dərmanda «təxminən» olmur, vaxtda da olmur. Qalan hər şeydə mehribanam.',
      'Nənənizin təzyiq dərmanı məndədir. Yeddi gündən bir qurtarır. Mən sayıram.',
    ] },
    { id: 'saat', lv: 1, free: true, alone: true, when: c => dueS(c, 'aptek', 2), steps: () => [
      'Divardakı saata baxırsınız. O, beş dəqiqə qabağa gedir.',
      { ask: [
        ['Düzəldim?', ['Yox! Özüm qurmuşam. Hamı beş dəqiqə gecikir. Burada isə hamı vaxtında gəlir.']],
        ['Siz və səhv saat?', [['laugh', 'Səhv deyil, tədbirdir. Telefonumda düzü var, kimə lazımdırsa.']]],
      ] },
      'İndi siz də bilirsiniz. Xahiş edirəm, bundan istifadə etməyin.',
    ] },
    { id: 'qeyd', lv: 2, free: true, alone: true, when: c => dueS(c, 'aptek', 3), steps: () => [
      'Nənəniz deyib ki, qutuların üstünü oxuyursunuz?',
      { ask: [
        ['Nə yazılıb ki?', ['«Səhər, yeməkdən sonra. Televizoru açmazdan əvvəl.» Əks halda serial başlayır və dərman unudulur.']],
        ['Hamıya belə yazırsınız?', [['yes', 'Hamıya. Kamala yazmışam: «Gündə iki dəfə. Yağlı əllə yox.»']]],
      ] },
      'Resepti həkim yazır. Mən adamı yazıram. İkisi birlikdə işləyir.',
    ] },
    { id: 'gecikme', lv: 3, free: true, alone: true, when: c => dueS(c, 'aptek', 4), steps: () => [
      'Deyirlər, gecikəndə hirslənirəm. Doğrudur. İzah edim, bir dəfə.',
      'Altı il əvvəl buzlaq kəndinə insulin göndərdim. Maşın iki saat gecikdi. Telefon da yox idi.',
      { ask: [
        ['Adam necə oldu?', ['Yaxşı. Qonşusunda ehtiyat varmış. Mən bunu səhər bildim.']],
        ['Siz neylədiniz?', ['Bu qapının ağzında durdum. Bütün gecə. Elə bil, dursam, tez çatacaqdı.']],
      ] },
      'Ona görə saata baxıram. Sizə yox, saata.',
      ['thanks', 'Siz yola çıxanda isə daha qapıda durmuram. Bunu da deyim, ədalətli olsun.'],
    ] },
    { id: 'zeng', lv: 4, free: true, alone: true, when: c => dueS(c, 'aptek', 5), steps: () => [
      'Qapının yanında balaca düymə var. Gecə zəngi. Üç nəfər bilir: Nərgiz, Lalə, bir də indi siz.',
      { ask: [
        ['Niyə mən?', ['Çünki gecə yolda olan sizsiniz. Kiməsə dərman lazım olsa, əvvəl sizi görəcək.']],
        ['Boş yerə basmaram.', [['laugh', 'Kamal bir dəfə basdı. Saqqız istəyirdi. Gecə üçdə.']]],
      ] },
      'Bir də, yola çıxanda otların çayından için. Sizdən pul götürmürəm. Yox, mübahisə etmirik, yazmışam.',
    ] },
  ],
  topics: [
    GIFT.aptek,
    { id: 'otlar', lv: 1, q: 'Tavandan asılan otlar nədir?', steps: () => ['Kəklikotu, yarpız, dağ çayı. Yayda özüm yığıram, hər birinin günü var.', { ask: [['Dərmandan yaxşıdır?', ['Yox. Amma dərmandan əvvəl bir stəkan çay çox şeyi həll edir.']], ['Aylin də yığır?', [['yes', 'O, mənə hava günlərini deyir, mən ona öskürək çayı. Ədalətli mübadilədir.']]]] }] },
    { id: 'kamal', lv: 1, q: 'Ən çətin xəstəniz kimdir?', steps: () => ['Usta Kamal. Beli ağrıyır, məlhəmi maşına sürtür.', ['laugh', 'Deyir, cırıltı kəsildi. Soruşuram, beliniz? Deyir, hansı beli?']] },
    { id: 'terezi', lv: 2, q: 'Bu balaca tərəzi işləyir?', steps: () => ['İşləyir. Bir tükü də çəkir. Səmayə gəlib yanında çox danışdı, nəfəsindən əyildi.', 'Ondan xahiş etdim, söhbəti küçədə davam etdirək.'] },
    { id: 'yatmaq', lv: 2, q: 'Uzun yolda yuxunu necə qovum?', steps: () => ['Heç necə. Saxlayıb iyirmi dəqiqə yatırsınız.', { ask: [['Qəhvə?', ['Qəhvə yuxunu qovmur, borc götürür. Sonra faizi ilə qaytarır.']], ['Mahnı oxuyuram.', [['shrug', 'İt razıdırsa, olar. Yenə də iyirmi dəqiqə yatın.']]]] }] },
    { id: 'usaq', lv: 3, q: 'Həmişə əczaçı olmaq istəmisiniz?', steps: () => ['Pianoçu. Barmaqlarım uzun idi, səbrim qısa.', 'İndi səbrim uzandı. Axşamlar universitetin pianosunda çalıram, pəncərə bağlı olanda. Heç kimə deməyin.'] },
    { id: 'nizam', lv: 4, q: 'Bir dəfə qaydanı pozmusunuz?', steps: () => ['Dünən. Yeddi dəqiqə tez bağladım.', { ask: [['Niyə?', ['Qar gözəl yağırdı.', ['laugh', 'Dəftərə də belə yazdım. Səbəb: qar.']]], ['Dünya dağılmadı?', [['yes', 'Yoxladım. Yerindədir.']]]] }] },
  ],
  hello: c => c.job === 'from' ? 'Xoş gəldiniz. Qutu hazırdır, üç dəfə yoxlamışam.' : c.G.ev?.debt ? 'Salam. Borc dəftərdədir, tələsmir. Siz də tələsməyin.' : c.need?.[0]?.w ? 'Dərman çantanızdadır. Səhərlər, yeməkdən sonra.' : c.storm ? 'Bu havada yola çıxırsınızsa, əvvəl mənə saatı deyin. Gözləyəcəyəm.' : c.hour >= 20 ? 'Axşamınız xeyir. Bağlamağa az qalıb, sizə vaxt var.' : turnS(c, ['Xoş gəldiniz. Əlləriniz soyuqdur, radiatora tutun.', 'Salam. Üç dəqiqə tez gəlmisiniz. Bəyəndim.', 'Buyurun. Bu gün hamı öskürür, siz öskürməyin.']),
  tired: c => turnS(c, ['İndi reseptləri yığıram, səhv salaram. Sonra danışaq.', 'Bir az sonra. Sayıram, yarıda qalmasın.']),
  work: c => { const L = [], e = c.G.ev; if (e?.debt && c.G.money >= e.debt) L.push({ t: `Dərmanın borcunu gətirmişəm, ${e.debt} manat.`, again: true, steps: [{ run: x => x.repay() }, ['thanks', 'Dəftərdən silirəm. Görürsünüz, bir xətt, vəssalam.']] });
    L.push(fetchS(c, 'Nənəmin dərmanına gəlmişəm.', {
      offer: n => n.credit ? 'Buradadır, adını yazmışam. Pul çatmırsa, deyin. Dərman pulu gözləmir, mən gözləyirəm.' : turnS(c, ['Rəfdədir, adını yazmışam. Həftəlik qutudur, yeddi xana.', 'Hazırdır. Üç gündür, hazırdır. Sizi gözləyirdi.', 'Qırx dəfə saydım. Düzdür.']),
      sold: n => n.credit ? 'Aparın, içsin. Pulu olanda verərsiniz. Yazdım, unutmaram.' : turnS(c, [['yes', 'Səhərlər, yeməkdən sonra. O bilir, siz yenə deyin.'], 'Təzyiqini də ölçsün. Rəqəmi yox, əhvalını soruşun, rəqəm orada görünür.']),
      later: 'Olar. Amma siyahıdakı gün düz gündür, onu keçirməyin.', far: '' }));
    const free = !!c.T.zeng; if (c.T.ot !== c.G.day && c.T.saat && c.G.warm < 85 && (free || c.G.money >= 4)) L.push({ t: free ? 'Otların çayından olar?' : 'Dağ otlarının çayından bir stəkan, 4 manat.', again: true, steps: [{ run: x => { if (x.treat('otcay', free)) x.T.ot = x.G.day; } }, turnS(c, ['Yavaş için. Kəklikotu, yarpız, bir də səbir.', 'İçin, mən də bu vaxt əllərinizin rənginə baxıram. Düzəlir.'])] }); return [jobS(c, YUKS.aptek), ...L]; },
  bye: 'Sağ olun, mən gedim.',
};
export const ROVSEN = {
  who: 'Rövşən', to: 'Rövşənə', show: 2, bond: ({ T }) => starS(T, ['tanis', 'agac', 'dam', 'misra', 'kreslo']),
  first: [
    { id: 'tanis', free: true, steps: () => [
      'Hə.',
      { ask: [
        ['Salam. Mən yük daşıyıram.', ['Gördüm. Kisəni dizinlə qaldırırsan, belinlə yox. Düzdür.']],
        ['Sizdə nə var?', ['Taxta. Mismar. Boya. Sükut.']],
      ] },
      'Rövşən. Odun pəncərənin altındadır, qurusu. Yaşını satmıram.',
      ['yes', 'Çox danışdım. İşin olsa, buradayam.'],
    ] },
    { id: 'agac', lv: 1, free: true, alone: true, when: c => dueS(c, 'tikinti', 2), steps: () => [
      'Gözünü yum. Bunu iylə.',
      { ask: [
        ['Şam ağacı?', [['yes', 'Şam. Bizim dağın arxasından. Burnun işləyir.']]],
        ['Çörək iyi verir.', [['laugh', 'Palıddır. Düz deyirsən, çörək. Otuz ildir, deyə bilmirdim, nəyə oxşayır.']]],
      ] },
      'Taxta kəsiləndən sonra da isti havada işləyir. Nəfəs alır. Evin gecə cırıldayanda qorxma, söhbət edir.',
    ] },
    { id: 'dam', lv: 2, free: true, alone: true, when: c => dueS(c, 'tikinti', 3), steps: () => [
      'Yuxarı küçədə neçə dam var?',
      { ask: [
        ['Saymamışam.', ['On doqquz. On birini mən vurmuşam.']],
        ['On beş?', ['On doqquz. Pis deyil, yaxındır.']],
      ] },
      'Səhər bura gəlməmişdən küçəni yeriyirəm. Bacalara baxıram. Tüstü çıxırsa, yaxşıdır.',
      'Bir səhər sənin nənənin bacası gec tüstülədi. Getdim. Yatıb qalmışdı, vəssalam. Çay içdik.',
    ] },
    { id: 'misra', lv: 3, free: true, alone: true, when: c => dueS(c, 'tikinti', 4), steps: () => [
      '«Ocaq»ın döşəməsini mən salmışam. Pəncərənin yanında üçüncü taxta. Altında yazı var.',
      { ask: [
        ['Nə yazılıb?', ['Bir misra. Özüm yazmışam. «Qar yağır, deməli, evdəyik.»']],
        ['Kim oxuyacaq onu?', ['Yüz ildən sonra döşəməni söksələr, kimsə. Tələsmirəm.']],
      ] },
      'Hər evdə bir taxtanın arxasında biri var. Heç kim bilmir. Sən bildin.',
      ['shrug', 'Gülnara demə. Döşəməni bu gün sökər.'],
    ] },
    { id: 'kreslo', lv: 4, free: true, alone: true, when: c => dueS(c, 'tikinti', 5), steps: () => [
      'Nənənin kreslosu. Sol arxa ayağı təzədir. Fikir vermisən?',
      { ask: [
        ['Yox, heç bilmirdim.', ['Yaxşı. Bilinməməlidir, iş odur.']],
        ['Siz düzəltmisiniz?', [['yes', 'Baban gətirmişdi. Dedi, səssiz düzəlt, yoxsa deyəcək ki, kökəlmişəm.']]],
      ] },
      'Pulunu verəndə dedim, qalsın, odun gətirərsən. Gətirmədi. Yəni, çatdırmadı.',
      'İndi sən gətirirsən. Hesab bağlıdır. Nənənin odununa bundan sonra pul yazmıram.',
      ['thanks', 'Cavab vermə. Mən də bilmirəm, nə deyim.'],
    ] },
  ],
  topics: [
    { id: 'susmaq', lv: 1, q: 'Az danışırsınız.', steps: () => ['Hə.', { ask: [['...', [['laugh', 'Bax, yaxşı söhbət oldu.']]], ['Səmayə bunu bilir?', ['O, mənim yerimə də danışır. Rahatdır.']]] }] },
    { id: 'kurek', lv: 1, q: 'Yola hansı kürəyi götürüm?', steps: () => ['Enlisini. Qarı atma, it. Belin qalsın.', 'Saplağı şamdan olsun. Dəmir saplaq əli dondurur.'] },
    { id: 'boya', lv: 2, q: 'Ən çox hansı boyanı alırlar?', steps: () => ['Qırmızı. Qarda evini tapmaq üçün.', ['laugh', 'İndi hamının evi qırmızıdır. Yenə tapmırlar.']] },
    { id: 'mismar', lv: 2, q: 'Mismarı sayıb satırsınız?', steps: () => ['Çəki ilə. Tələbə gəldi, bir dənə istədi. Verdim.', 'Sabah çəkici istədi. O biri gün plastır. Nigar göndərdi, təşəkkür edib.'] },
    { id: 'mubariz', lv: 3, q: 'Taxtanı kimdən alırsınız?', steps: () => ['Mübarizdən, mişarxanadan. Düz kəsir.', ['shrug', 'İkimiz yarım saat danışırıq, üç söz çıxır. Ən yaxşı dostumdur.']] },
    { id: 'xizek', lv: 4, q: 'Divardakı xizəyi satırsınız?', steps: () => ['Yox. Oğlumundur, on ildir, böyüyüb. Hərbidədir, yuxarıda, postda.', 'Qar yağanda düşürüb yağlayıram. Lazım olar. Kiməsə.'] },
  ],
  hello: c => c.job === 'from' ? 'Hazırdır. Piştaxtadadır.' : c.storm ? 'Yola çıxma. Otur.' : c.need?.[0]?.w ? 'Bağlamışam, baqajdadır. Yaş yerə qoyma.' : c.G.job?.on && (c.kind === 'yem') ? 'Yükün ağırdır. Arxanı yavaş döndər.' : turnS(c, ['Hə, gəl.', 'Salam. Qapı cırıldayır, bilirəm. Xoşuma gəlir.', 'Gəldin. Yaxşı.', 'Soba isti, çay da var. Özün süz.']),
  tired: c => turnS(c, ['Bu günlük söz qurtardı.', 'Taxta ölçürəm. Sonra.']),
  work: c => [jobS(c, YUKS.tikinti), fetchS(c, 'Nənəmə odun lazımdır.', {
    offer: n => n.gift ? 'Ayırmışam. Pul yoxdur, danışmışıq.' : turnS(c, ['Quru palıd. Bir bağlama, beş gün.', 'Pəncərənin altındakı. Özüm doğramışam, sobasının ölçüsünə.', 'Var. Səsinə bax: tık. Qurudur.']),
    sold: () => turnS(c, ['Baqajdadır. Yaş yerə qoyma.', ['yes', 'Qoydum, bağladım. Nənənə de, aşağıdakılar yavaş yanandır.']]),
    later: 'Dayanır.', far: 'Gətir. Əldə aparılmır.' })],
  bye: 'Sağ olun.',
};

// ---------- Solmaz, the flower shop: few words, sees much. What we buy goes into the bag and is given in a conversation (gift at the top of this file).
const KIM = { baytar: ['Lalə', 'Laləyə'], meteo: ['Aylin', 'Aylinə'], nene: ['', 'Nənəmə'], restoran: ['Gülnar xala', 'Gülnar xalaya'], aptek: ['Nigar', 'Nigara'] };
const SEV = {
  baytar: () => ['Kəsilmiş gül gətirmə ona. Solanda özünü günahkar sayır.', 'Dibçək. Yaşayan bir şey. Adını da özü qoyacaq.'],
  meteo: () => ['Orada yanvarda günəş üç saatdır.', 'Nərgiz apar. Sarısı. Otağa bir az gün düşsün.'],
  nene: () => ['Qərənfil.', { ask: [['Niyə qərənfil?', ['Bunu mən deməyim. Özün verəndə üzünə bax.']], ['Hansı rəngdə?', ['Fərqi yoxdur. O, rənginə baxmır.']]] }],
  restoran: () => ['Deyəcək ki, gül yeyilmir, niyə xərcə düşmüsən.', 'Qızılgül apar. Əsl qızılgül. Otuz il hamıya boşqab verib, ona bir dənə gül verən olmayıb.'],
  aptek: () => ['Nərgiz. Ləçəkləri altıdır, həmişə altı. O, belə şeyi qiymətləndirir.'],
};
export const SOLMAZ = {
  who: 'Solmaz', to: 'Solmaza', show: 2, bond: ({ T }) => starS(T, ['tanis', 'su', 'baci', 'bazarertesi', 'qizilgul']),
  first: [
    { id: 'tanis', free: true, steps: () => [
      'Qapını ört. Soyuq girəndə hamısı eyni anda susur.',
      { ask: [
        ['Salam. Onlar danışır ki?', ['Yox. Ona görə burada işləyirəm.']],
        ['Bağışlayın. Mən yük daşıyıram.', ['Bilirəm. Ayaqqabında aşırımın qarı var, əlində isə heç nə. Deməli, gül üçün gəlmisən.']],
      ] },
      'Solmaz. Bazardakı Səmayənin bacısıyam. O danışan, mən o biri.',
      'Bax, seç. Kimin üçün olduğunu demə, özüm başa düşəcəyəm.',
    ] },
    { id: 'su', lv: 1, free: true, alone: true, when: c => dueS(c, 'gul', 2), steps: () => [
      'Saplağı çəpinə kəsirəm. Görürsən? Düz kəssən, dibə yapışar, su içə bilməz.',
      { ask: [
        ['Bunu kim öyrədib?', ['Heç kim. Yüz dənə soldurdum, yüz birinci dedi.']],
        ['Adam da belədir, hə?', [['yes', 'Adam da. Bəzisinə düz demək olmur, çəpinə deyirsən, içir.']]],
      ] },
      'Gətirdiyin soyuğu da bağışladım. Qapını bu dəfə tez örtdün.',
    ] },
    { id: 'baci', lv: 2, free: true, alone: true, when: c => dueS(c, 'gul', 3), steps: () => [
      'Səmayə sənə nə deyib? Mən onun ciddi variantıyam?',
      { ask: [
        ['Hə, elə dedi.', [['laugh', 'Otuz ildir, eyni zarafat. Hər dəfə özü gülür, mən də ona gülürəm.']]],
        ['Mən heç nə eşitməmişəm.', ['Yaxşı yalan danışmırsan. Bu, yaxşı haldır.']],
      ] },
      'Atamız xəstə yatanda o, hər gün zarafat edirdi. Mən mətbəxdə ağlayırdım.',
      'İllərlə inciyirdim, niyə ağlamır. Sonra bir gecə bazarda gördüm onu. Tək. Almaları sayırdı, üzü yaş idi.',
      ['shrug', 'İndi hər cümə ona bir qızılgül aparıram. Pulunu alıram ki, səbəbini soruşmasın.'],
    ] },
    { id: 'bazarertesi', lv: 3, free: true, alone: true, when: c => dueS(c, 'gul', 4) && !c.G.gul, steps: () => [
      'Hər bazar ertəsi bir qərənfil kənara qoyuram. Vərdişdir. Alan adam daha gəlmir.',
      { ask: [
        ['Kim alırdı?', ['Baban.']],
        ['Babam?', [['yes', 'Baban.']]],
      ] },
      'Qırx il. Yola çıxmazdan əvvəl girirdi, bir dənə alırdı, pulu piştaxtaya qoyurdu. «Yol puludur», deyirdi.',
      'Bir dəfə soruşdum, nə yol pulu. Dedi, qərənfili verəndə nənən soruşmur, hansı yolla gedirəm.',
      { run: x => x.flower('qerenfil', 0) },
      ['thanks', 'Bu həftəninki burada qalıb. Apar. Bundan sonra nənənin qərənfilinə pul yoxdur.'],
    ] },
    { id: 'qizilgul', lv: 4, free: true, alone: true, when: c => dueS(c, 'gul', 5), steps: () => [
      'Şüşənin altındakını soruşmursan. Hamı soruşur, sən yox.',
      { ask: [
        ['Gözləyirdim, özünüz deyəsiniz.', [['yes', 'Düz eləmisən.']]],
        ['Kim alır onu?', ['Nəhayət.']],
      ] },
      'Hər ay birini alan var. Özü vermir. Gecə «Ocaq»ın qapısına qoyur, gedir. Gülnar da otuz nəfərdən şübhələnir.',
      { ask: [
        ['Mən onu tanıyıram?', ['Az danışır. Döşəmə salır. Taxtanın altına yazır, üstünə yox.', ['laugh', 'Mən ad demədim.']]],
        ['Niyə özü demir?', ['Mən də bir dəfə soruşdum. Dedi: «Mən danışmağı bacarmıram. Gül bacarır.»']],
      ] },
      'İndi bunu iki nəfər bilir. Üç olsa, sən demisən.',
    ] },
  ],
  topics: [
    { id: 'kime', free: true, again: true, q: 'Gülü kimə aparım, məsləhət ver.', when: c => Object.keys(KIM).some(k => c.G.told?.[k]?.tanis), steps: c => [
      turnS(c, ['Kimə? Adını de, üzünü özüm xatırlayaram.', 'De görüm, kim üçündür.']),
      { ask: Object.keys(KIM).filter(k => c.G.told?.[k]?.tanis).slice(0, 5).map(k => [`${KIM[k][1]}.`, SEV[k](c)]) },
    ] },
    { id: 'saxta', lv: 1, q: 'Şaxtada gül necə açır?', steps: () => ['İstixanada iyirmi dərəcədir. Çöldə mənfi iyirmi. Aramızda üç millimetr şüşə var.', { ask: [['Şüşə sınsa?', ['Sınıb. Bir qış Rövşən gecə ilə gəldi, taxta vurdu. Bir kəlmə də demədi.']], ['Qorxmursan?', ['Hər gecə. Ona görə səhər açılanı görəndə sevinirəm.']]] }] },
    { id: 'telebe', lv: 1, q: 'Ən çox kim gül alır?', steps: () => ['Tələbələr. Bir dənə, üç nəfər pul yığıb.', ['laugh', 'Sonra küçədə mübahisə edirlər, kim verəcək. Pəncərədən baxıram.']] },
    { id: 'sus', lv: 2, q: 'Gül verəndə nə demək lazımdır?', steps: () => ['Heç nə. Ver, əlini geri çək.', 'Çox danışanda adam gülə yox, sənə baxır.'] },
    { id: 'kombinezon', lv: 2, q: 'Kombinezonundakı ləkələr boyadır?', steps: () => ['Yarısı boya, yarısı torpaq. Dibçəkləri özüm rəngləyirəm.', { ask: [['Gözəl rənglərdir.', [['thanks', 'Səmayə deyir, palçıqdır. Sən deyirsən, rəngdir. Gördün, adam necə bilinir.']]], ['Yuyulmur?', [['shrug', 'Yuyulur. Yumuram. Bu göy ləkə iki min on dördüncü ildir.']]]] }] },
    { id: 'baki', lv: 3, q: 'Başqa yerdə yaşamaq istəmisən?', steps: () => ['Bakıda bir il yaşamışam. Dükanım metronun yanında idi.', 'Hamı tələsirdi. Gülü də tələsə-tələsə alırdılar, üzr istəmək üçün. Burada sevindirmək üçün alırlar.'] },
    { id: 'solan', lv: 4, q: 'Solan gülləri neynirsən?', steps: () => ['Tavandadır, bax. Qurudub asıram.', 'Atmaq olmur. Kimsə onları seçməyib, bu, onların günahı deyil.'] },
  ],
  hello: c => c.storm ? 'Külək istixananı döyür. Otur, sən olanda az qorxuram.' : c.G.gul ? 'Hələ çantandadır. Gül gözləməyi sevmir, adam kimi.' : turnS(c, ['Gəl. Ayağını sil, qalanı eybi yox.', 'Nərgizlər bu səhər açıldı. Birinci sən görürsən.', 'Bu gün üzün yaxşıdır. Kiminsə xəbəri var bundan?', 'Salam. Səs eləmə, qərənfillər təzə suya düşüb.']),
  tired: c => turnS(c, ['Su dəyişirəm. Sən bax, mən işləyim.', 'Bu qədər danışdığımı Səmayəyə demə.']),
  work: c => {
    if (c.G.gul) return null; const free = !!c.T.bazarertesi, L = Object.entries(BLOOMS).filter(([k, b]) => c.G.money >= b.p && !(free && k === 'qerenfil')), SAY = {
      qerenfil: ['Sadədir, amma çox yaşayır. Yaxşı seçimdir.', 'Üç dənə qoydum, beş oldu. Saymağı bacarmıram.'],
      nergiz: ['Yolda çantanı aç, qoxusu çıxsın. Sənə də qalsın bir az.', 'Ləçəklərini örtdüm, üşüməz.'],
      dibcek: ['Həftədə bir stəkan su. Çox sevəndə çox sulayırlar, onda ölür.', 'Torpağı təzədir. Yazda yenə açacaq.'],
      qizilgul: [['yes', 'Bunu verəndə zarafat etmə. Sonra peşman olursan.'], 'Tikanlarını təmizlədim. Birini saxladım, qızılgül olduğu bilinsin.'],
    };
    return [{ t: 'Gül almaq istəyirəm.', again: true, steps: [turnS(c, ['Bax, seç.', 'Hansı sənə baxır?', 'Tələsmə.']), { ask: [
      ...(free ? [['Nənəmə bir qərənfil.', [{ run: x => x.flower('qerenfil', 0) }, turnS(c, ['Bazar ertəsi deyil, amma olsun.', ['yes', 'Kənara qoymuşdum. Bilirdim.']])]]] : []),
      ...L.map(([k, b]) => [`${b.n}, ${b.p} manat.`, [{ run: x => x.flower(k, b.p) }, turnS(c, SAY[k])]]),
      ...(L.length + free > 4 ? [] : [[L.length || free ? 'Hələ baxıram.' : 'Pulum çatmır.', [L.length || free ? 'Baxmaq da onlara xoşdur.' : 'Onda iylə. O, pulsuzdur.']]]),
    ] }] }];
  },
  bye: 'Sağ ol, mən gedim.',
};
// ---------- Mübariz at the sawmill and Cavad at the quarry. What they get is put on the table and told to them; hearts of friendship grow with what was brought to them and with our trips.
const YARD = { 2: [1, 3], 3: [2, 10], 4: [3, 20], 5: [4, 30] }, dueY = (c, n) => !c.job && (c.T.yuk || 0) >= YARD[n][0] && c.G.trips >= YARD[n][1];
const takeIn = (c, V) => c.job !== 'here' ? null : { t: V.say[c.kind] || 'Yükünüzü gətirdim, masadadır.', steps: [{ see: true }, V.got[c.kind] || V.got.any, c.cond < 70 ? V.bad : c.cond < 92 ? V.meh : V.good, { pay: true }, ['thanks', V.pay(c.pay) + (c.cond < 70 ? V.less : c.mult > 1.05 ? V.more : '')]] };
export const MUBARIZ = {
  who: 'Mübariz', to: 'Mübarizə', show: 2, bond: ({ T }) => starS(T, ['tanis', 'stol', 'masin', 'rovsen', 'otur']),
  first: [
    { id: 'tanis', free: true, steps: () => [
      'Dayan. Ayağının altına bax.',
      { ask: [
        ['Nə var ki?', ['Mismar. Dünəndən axtarıram. Tapdın, sağ ol.']],
        ['Mən yük daşıyıram.', ['Görürəm. Mən də daşıyırdım. Əvvəl ayağının altına bax, sonra yükə.']],
      ] },
      'Mübariz. Mişar mənimdir. Səs verəndə danışma, eşitmirəm. Susanda da az danışıram.',
    ] },
    { id: 'stol', lv: 1, free: true, alone: true, when: c => dueY(c, 2), steps: () => [
      'Bir stol yonuram. Meteostansiyadakı qıza.',
      { ask: [
        ['Aylinə? Nə vaxtdan?', ['Üç il. Bir ayağı hazırdır.', ['laugh', 'Gözəl ayaqdır. O birilər ona baxıb utanır.']]],
        ['Üç ilə bir stol?', [['shrug', 'Ağac altmış il böyüyüb. Mən üç il fikirləşirəm. Hansımız tələsir?']]],
      ] },
      'Orada külək güclüdür. Yüngül stol olsa, o qız yazanda titrəyər. Ona görə palıddan edirəm.',
    ] },
    { id: 'masin', lv: 2, free: true, alone: true, when: c => dueY(c, 3), steps: () => [
      'Əjdərin həyətində bir yük maşını var. Görmüsən?',
      { ask: [
        ['Sizin idi?', [['yes', 'Altı il. Buradan qəsəbəyə, qəsəbədən bura. Adı var idi, demirəm.']]],
        ['Niyə satdınız?', ['Gözüm axşam yaxşı seçmir. Yol bunu bağışlayır, bir dəfə. İkincisini gözləmədim.']],
      ] },
      'Açarı verəndə iki saat getmədim. Əjdər çay gətirdi, heç nə demədi. O adam heç nə deməməyi ilk dəfə orada öyrəndi.',
      'Sən sür. Mən səsinə baxıram, döngəni düz alırsan.',
    ] },
    { id: 'rovsen', lv: 3, free: true, alone: true, when: c => dueY(c, 4), steps: () => [
      'Rövşən yenə taxtanın altına yazırmış.',
      { ask: [
        ['Siz də bilirsiniz?', [['yes', 'Taxtanı mən kəsirəm. Geri qayıdanı da mən görürəm.']]],
        ['Nə yazır ki?', ['Şeir. Yaxşıdır, ya pis, bilmirəm. Bircə onu bilirəm ki, oxuyandan sonra mişarı yavaş işlədirəm.']],
      ] },
      'Birini saxlamışam. Dəzgahın altındadır. Özünə demə, çünki onda düz yazmağa çalışar.',
    ] },
    { id: 'otur', lv: 4, free: true, alone: true, when: c => dueY(c, 5), steps: () => [
      'Bir şey göstərim. Stolun ikinci ayağı.',
      { ask: [
        ['Təbrik edirəm!', [['thanks', 'Sağ ol. Bu, sənin reyslərinin arasında çıxdı. Gözləyəndə əlim işləyir.']]],
        ['Birincidən də gözəldir.', [['laugh', 'Sus, eşidər. Birinci hələ özünü tək bilir.']]],
      ] },
      'Babanla burada dördümüz otururduq. O, mən, Rövşənin atası, bir də çaydan. İndi çaydan qalıb.',
      'Yükün olmasa da gəl. Bir kötük səninkidir, üstünə qar yığılmağa qoymuram.',
    ] },
  ],
  topics: [
    { id: 'barmaq', q: 'Mişardan qorxmursunuz?', steps: () => ['Qorxuram. On barmağım da ona görə yerindədir.', { ask: [['Ağıllı sözdür.', [['shrug', 'Söz deyil. Sayıram hər axşam. On. Yatıram.']]], ['Heç kəsilməyib?', ['Köynəyin qolu. Köynək günahkar idi.']]] }] },
    { id: 'agac', q: 'Hansı ağacı kəsəcəyinizi necə bilirsiniz?', steps: () => ['Yunus göstərir. Meşəni o tanıyır. Mən yalnız yıxılanı, quruyanı götürürəm.', 'Birini kəsəndə üç dənə əkirik. Meşə hesab bilir.'] },
    { id: 'qar', lv: 1, q: 'Burada tək darıxmırsınız?', steps: () => ['Mişar var, qar var, arada sən gəlirsən. Bu, üç eləyir.', ['laugh', 'Üçdən artığı izdihamdır.']] },
    { id: 'iy', lv: 2, q: 'Yonqarın iyi gözəldir.', steps: () => ['Küknardır. Ovcuna götür, cibinə qoy. Maşın bir həftə meşə qoxuyacaq.', { ask: [['Götürürəm.', [['yes', 'Götür. Pulu yoxdur, yerdədir.']]], ['İt yeyər.', ['Yeməz. İyləyər, asqırar. Ona da yaxşıdır.']]] }] },
    { id: 'duz', lv: 3, q: 'Düz taxta necə olur?', steps: () => ['Düz taxta yoxdur. Əyrisini bilib düz yerə qoyan var.', 'Babanın hasarı da elə idi. Həsən hələ də deyir, əyridir. Qırx ildir, durur.'] },
  ],
  hello(c) {
    if (c.job === 'here') return turnS(c, ['Səsini eşitdim. Masaya qoydun?', 'Gəldin. Mişarı söndürdüm.', 'Hə. Gözləyirdim, amma demirdim.']);
    return c.storm ? 'Damın altına keç. Külək budaq atır.' : turnS(c, ['Salam. Ayağının altına bax.', 'Gəldin. Kötük boşdur.', 'Hə, sən. Yaxşı.']);
  },
  tired: c => turnS(c, ['Mişar soyudu, işə qayıdım.', 'Yarım saatlıq sözüm qurtardı. Sonra.']),
  work: c => takeIn(c, { say: { mektub: 'Vəfa poçt göndərib.', erzaq: 'Səmayə sizə ərzaq göndərib.', derman: 'Nigar dərman göndərib.', sement: 'Rövşən sement göndərib.' },
    got: { erzaq: 'Çörək də var? Səmayə həmişə bir artıq qoyur, guya səhv sayıb.', mektub: 'Zərfi sabah açaram. Yaxşı xəbər qaçmır, pisi də.', derman: 'Bel üçündür. Nigar yazıb: ağır qaldırma. Mişarxanaya yazıb bunu.', sement: 'Dirəyin dibinə tökəcəyəm. Dam sola baxır, mən sağa baxıram, yorulmuşuq.', any: 'Yaxşı. Lazım idi.' },
    bad: ['shrug', 'Yarısı yoldadır. Olur. Yol da yeyir.'], meh: 'Küncü əzilib. Mənim də əzilib, işləyirəm.', good: ['yes', 'Salamatdır. Düz sürmüsən.'], pay: n => `Al, ${n} manat.`, less: ' Artığı yoxdur, özün bilirsən.', more: ' Qarın haqqını da qoydum.' }),
  bye: c => c.job === 'here' ? 'Bir dəqiqəyə qayıdıram.' : 'Sağ olun, mən gedim.', farewell: c => c.storm ? 'Bu havada getmə. Getsən də, yavaş.' : turnS(c, ['Yaxşı yol.', 'Get. Ayağının altına bax.']),
};
export const CAVAD = {
  who: 'Cavad', to: 'Cavada', show: 2, bond: ({ T }) => starS(T, ['tanis', 'qulaq', 'mahni', 'das', 'ulduz']),
  first: [
    { id: 'tanis', free: true, steps: () => [
      'Oradan uzaq dur, əziz qardaş! Partlayış olacaq!',
      { ask: [
        ['Nə?! İndi?', [['laugh', 'Cümə axşamı. Amma adam əvvəldən öyrəşsin.']]],
        ['Siz zarafat edirsiniz.', [['laugh', 'Bildin! Hamı qaçır, sən durdun. Xoşuma gəldin.']]],
      ] },
      'Mən Cavad. Bu dağın yarısını mən yığmışam, yarısı hələ nazlanır.',
      'Qəsəbədə hansı divara söykənsən, mənə söykənirsən. Yadında saxla.',
    ] },
    { id: 'qulaq', lv: 1, free: true, alone: true, when: c => dueY(c, 2), steps: () => [
      'Sol tərəfimdən danışma, sağa keç. Sol qulağım təqaüdə çıxıb.',
      { ask: [
        ['Partlayışdan?', [['yes', 'İyirmi il əvvəl. Qulaqlığı unutmuşdum, çünki nahara tələsirdim. Nahar da soyuq idi.']]],
        ['Çətin deyil?', ['Yarısı yaxşıdır. Müdirin səsi həmişə soldan gəlir.']],
      ] },
      'İndi gələn hər cavana birinci qulaqlıq verirəm, ikinci salam. Bax, bu da səninki. Cibində qalsın.',
    ] },
    { id: 'mahni', lv: 2, free: true, alone: true, when: c => dueY(c, 3), steps: () => [
      'Eşitdin? Yox? Bayaq oxuyurdum. Daş da qulaq asırdı.',
      { ask: [
        ['Bir də oxuyun.', [['laugh', 'Bu saatda? Uçqun olar. Axşam oxuyuram, dağ yatanda.']]],
        ['Daş necə qulaq asır?', ['Vururam, səs verir. Boşdursa, boş verir. Mən də səsinə uyğun oxuyuram, növbə ilə.']],
      ] },
      'Atam dənizçi olub. Gəmidə oxuyurdular ki, kürək düz düşsün. Mən də çəkici elə düşürürəm.',
      ['shrug', 'Dənizə min kilometr var. Amma adam öz dənizini harada olsa, tapır.'],
    ] },
    { id: 'das', lv: 3, free: true, alone: true, when: c => dueY(c, 4), steps: () => [
      'Bunu çoxdan demək istəyirdim. Bu dəfə zarafatsız.',
      { ask: [
        ['Buyurun.', ['Babanın başdaşını mən kəsmişəm.']],
        ['Nə olub?', ['Heç nə pis deyil. Babanın başdaşını mən kəsmişəm.']],
      ] },
      'Nənən gəldi, dedi, qara olmasın, parıldamasın. O, parıltını sevmirdi. Boz qranit seçdik, şimal yamacından.',
      'Üç gün işlədim. Bir dəfə də oxumadım. Dördüncü gün oxudum, çünki o, susan adamı danışdırardı.',
      { ask: [
        ['Sağ olun, Cavad.', [['thanks', 'Sən sağ ol. Gedəndə əlini daşın üstünə qoy. Bir küncünü hamar saxlamışam, əl üçün.']]],
        ['Bunu bilmirdim.', [['yes', 'Bilməməlisən. Daş özü demir. İndi dedim, rahat oldum.']]],
      ] },
    ] },
    { id: 'ulduz', lv: 4, free: true, alone: true, when: c => dueY(c, 5), steps: () => [
      'Gəl, əlini ver. Yox, ovcunu aç.',
      'Kvars. Partlayışdan çıxdı, heç yeri sınmayıb. Mən bütün dağı dağıdıram, bu isə içəridə otuz milyon il sakit oturub.',
      { ask: [
        ['Çox gözəldir.', [['laugh', 'Gözəldir! Maşında günə qoy, tavana ulduz salacaq.']]],
        ['Bunu mənə verirsiniz?', [['yes', 'Sənə. Hər reysdə bir daş gətirsəydin, indi evin var idi. Bu da təməl olsun.']]],
      ] },
      'Dost adamın cibində bir daş olmalıdır. Ağır deyil, amma yadına salır.',
    ] },
  ],
  topics: [
    { id: 'partla', q: 'Partlayışı necə edirsiniz?', steps: () => ['Deşik qazıram, doldururam, qaçıram. Ən çox üçüncünü məşq etmişəm.', { ask: [['Ciddi deyirsiniz?', [['laugh', 'Ciddisi belədir: siren, yoxlama, bir də yoxlama. Sonra uzaqdan düymə.']]], ['Heyvanlar qorxmur?', ['Əvvəl üç dəfə siren verirəm. Dovşanlar öyrənib, birincidə gedirlər. İkinci insanlar üçündür.']]] }] },
    { id: 'corek', q: 'Yeməyi kim bişirir burada?', steps: () => ['Mən! Düyü, lobya, istiot. Bir dəfə Gülnar xala dadına baxdı.', ['laugh', 'Su istədi. Sonra resepti istədi. Ardıcıllığı yadda saxla.']] },
    { id: 'isti', lv: 1, q: 'Bu soyuğa necə dözürsünüz?', steps: () => ['Gödəkçə dəridir, içi zarafatdır.', 'Birinci qış ağladım. Göz yaşı dondu, mən də güldüm. O vaxtdan isinirəm.'] },
    { id: 'mubariz', lv: 2, q: 'Mübarizlə yaxınsınız?', steps: () => ['Bir il qonşuluqda işlədik. Mən danışdım, o dinlədi. Ayrılanda dedi: «Yaxşı söhbət etdik».', ['laugh', 'On iki ayda üç cümləsi olub. Üçü də yadımdadır.']] },
    { id: 'dag', lv: 3, q: 'Dağ qurtarmaz ki?', steps: () => ['Qurtarar. Ona görə az götürürəm, tələsmirəm.', 'Yamacın o üzünü bağlatdırdım, qartal yuvası var. Müdir soruşdu, kim icazə verib. Dedim, qartal.'] },
  ],
  hello(c) {
    if (c.job === 'here') return turnS(c, ['Gəldi mənim qəhrəmanım! Yolda daş atan olmadı ki?', 'Maşının səsini sağ qulağımla eşitdim!', 'Masaya qoydun? Dayan, baxım, sevinim.']);
    return c.storm ? 'Bu külək mənim daşımı oğurlamaq istəyir! Divarın dibinə keç.' : turnS(c, ['Salam, əziz qardaş! Yeri düz seç, qalanı daşdır.', 'Gəl, gəl! Dağ da darıxmışdı.', 'O! Bu gün partlayış yoxdur, sən varsan.']);
  },
  tired: c => turnS(c, ['Siren vaxtıdır, qardaş. Qayıdanda davam edərik.', 'Bir vaqon daş gözləyir. Daş gözləyər, amma müdir yox.']),
  work: c => takeIn(c, { say: { erzaq: 'Səmayə sizə ərzaq göndərib.', derman: 'Nigar dərman göndərib.', sement: 'Rövşən sement göndərib.' },
    got: { erzaq: 'Yağ var, un var... İstiot? İstiot da var! Səmayə mələkdir!', derman: 'Nigar yenə kağız yazıb. Divardan asıram, artıq altı dənədir, kitab olacaq.', sement: 'Sement! Daşı dağdan ayırıram, sonra bununla yapışdırıram. İnsan qəribədir, hə?', any: 'Ay sağ ol! Lap vaxtında.' },
    bad: ['shrug', 'Oy. Bunu elə bil mən partlatmışam. Olur, qardaş.'], meh: 'Bir az silkələnib. Yol mənim daşlarımdandır, günah yarı-yarıya.', good: ['yes', 'Hamısı salamatdır! Bir cızıq da yoxdur!'], pay: n => `Halal haqqın, ${n} manat!`, less: ' Sınanı çıxdım, küsmə.', more: ' Hava pis idi, üstünə də qoydum.' }),
  bye: c => c.job === 'here' ? 'Bir dəqiqəyə qayıdıram.' : 'Sağ olun, mən gedim.', farewell: c => c.storm ? 'Yavaş sür! Yamacın altında dayanma!' : turnS(c, ['Yolun hamar olsun! Hamar deyilsə, mənə de.', 'Get, qardaş! Yenə gəl, bu dağ hələ çoxdur.']),
};
// ---------- Gülnisə in the village, Yunus at the forester's hut, Fidan at the camp, Şahin by the lake: same rules as Mübariz and Cavad (YARD, takeIn)
const leave = c => c.job === 'here' ? 'Bir dəqiqəyə qayıdıram.' : 'Sağ olun, mən gedim.';
export const GULNISE = {
  who: 'Gülnisə', to: 'Gülnisəyə', show: 2, bond: ({ T }) => starS(T, ['tanis', 'qas', 'covgun', 'mahni', 'qapi']),
  first: [
    { id: 'tanis', free: true, steps: () => [
      'Papağın hanı?',
      { ask: [
        ['Maşında qalıb.', ['Maşın üşümür. Sən üşüyürsən. Növbəti dəfə başında görüm.']],
        ['Mənə soyuq deyil.', [['shrug', 'Hamısı elə deyir. Sonra mənim ballı çayımı içirlər.']]],
      ] },
      'Gülnisəyəm. Bu kənddə on dörd baca var. Hər səhər sayıram, hansı tüstüləmirsə, qapısını döyürəm.',
    ] },
    { id: 'qas', lv: 1, free: true, alone: true, when: c => dueY(c, 2), steps: () => [
      'Niyə elə baxırsan? Qaşlarım çatılıb?',
      { ask: [
        ['Bir az.', [['laugh', 'Anadan belə olmuşam. Toy şəklimdə də elə bil gəlini danlayıram. Gəlin də mənəm.']]],
        ['Yox, yox!', [['laugh', 'Yalan danışma, yaxşı bacarmırsan. Bu, yaxşı əlamətdir.']]],
      ] },
      'Uşaqlar əvvəl qorxur, sonra cibimi öyrənirlər. Cibimdə həmişə noğul var. Al, biri sənə.',
    ] },
    { id: 'covgun', lv: 2, free: true, alone: true, when: c => dueY(c, 3), steps: () => [
      'Yetmiş səkkizinci ilin qışı idi. Yol altı gün bağlandı. Kənddə un qurtardı.',
      { ask: [
        ['Nə etdiniz?', ['Kartof sayırdıq. Axşam bir motor səsi gəldi. Heç kim inanmadı.']],
        ['Kömək gəldi?', [['yes', 'Gəldi. Bir maşın, bir adam, səkkiz kisə un.']]],
      ] },
      'Baban idi. Qaşları buz bağlamışdı. Dedi, «yol bağlı idi, mən də yanından keçdim».',
      'Həmin gün on dörd bacanın hamısı tüstülədi. Niyə saydığımı indi bilirsən.',
    ] },
    { id: 'mahni', lv: 3, free: true, alone: true, when: c => dueY(c, 4), steps: () => [
      'Toxuculuqda ilmə saymıram, mahnı oxuyuram. Mahnı bitəndə corab da bitir.',
      { ask: [
        ['Hansı mahnıdır?', ['Anamın. Sözlərini unudanda burnumda zümzümə edirəm. Ona görə bəzi corablar bir az uzundur.']],
        ['Mənə də toxuyarsınız?', [['laugh', 'Ayağına çoxdan baxmışam. Qırx üç. Başlamışam.']]],
      ] },
      'Cavanlar şəhərə gedəndə hərəsinə bir cüt verirəm. Ayağı isti olan geri yolu unutmur.',
    ] },
    { id: 'qapi', lv: 4, free: true, alone: true, when: c => dueY(c, 5), steps: () => [
      'Bu kənddə qapını qonaq döyür. Özümüzünkülər döymür, girir.',
      { ask: [
        ['Mən hansıyam?', [['laugh', 'Bir də döysən, inciyərəm.']]],
        ['Sağ olun, Gülnisə xala.', [['yes', 'Xala dedin. Bax, bu, açardan möhkəmdir.']]],
      ] },
      'Bacaları indi on beş sayıram. On beşincisi nənəngildir. Buradan görünmür, olsun. Mən bilirəm ki, yanır.',
    ] },
  ],
  topics: [
    { id: 'su', q: 'Quyunun suyu donmur?', steps: () => ['Üzü donur, altı yox. Səhər birinci mən sındırıram, səsinə kənd oyanır.', ['shrug', 'Xoruzumuz var idi, mənə həsəd apardı, susdu.']] },
    { id: 'bal', q: 'Ballı çay nəyə kömək edir?', steps: () => ['Öskürəyə, kədərə, bir də qonşu ilə küsülülüyə.', { ask: [['Küsülülüyə necə?', ['İkisinə bir çaydan verirəm. Çaydan böyükdür, danışmasan bitmir.']], ['Resepti var?', ['Su, bal, səbir. Səbri çox tök.']]] }] },
    { id: 'usaq', lv: 1, q: 'Kənddə uşaq çoxdur?', steps: () => ['Yeddi. Səsə qalsa, otuz.', 'Qar adamı düzəldəndə hamısı ona mənim qaşlarımı qoyur. Küsmürəm, oxşayır.'] },
    { id: 'goy', lv: 2, q: 'Buzlaq səs verir?', steps: () => ['Verir. Gecə inildəyir, elə bil yerini düzəldir.', ['yes', 'Qoca adamdır. Mən də yerimi düzəldəndə elə səs verirəm.']] },
    { id: 'nene', lv: 3, q: 'Nənəmi tanıyırsınız?', steps: () => ['Tanıyıram. Onun kətəsi, mənim corabım. Qırx ildir dəyişirik, hələ kimin borclu olduğunu bilmirik.'] },
  ],
  hello(c) {
    if (c.job === 'here') return turnS(c, ['Gəldin? Əllərini göstər, donub?', 'Səni yoldan gördüm. Yavaş gəlirdin, xoşuma gəldi.', 'Masaya qoydun? Yaxşı. Əvvəl nəfəsini al.']);
    return c.storm ? 'Bu havada çöldə nə gəzirsən? Papağını düzəlt!' : turnS(c, ['Gəl, gəl. Qaşıma baxma, kefim yaxşıdır.', 'Salam, bala. Papaq yerindədir?', 'On dördü də tüstüləyir. Yaxşı gündür.']);
  },
  tired: c => turnS(c, ['İlmə qaçdı. Sonra danışarıq.', 'Bacalara baxmağa gedirəm. Sən də işinə bax.']),
  work: c => takeIn(c, { say: { mektub: 'Vəfa poçt göndərib.', erzaq: 'Səmayə kəndə ərzaq göndərib.', derman: 'Nigar dərman göndərib.', vaksin: 'Lalə heyvan vaksini göndərib.', suse: 'Rövşən pəncərə şüşəsi göndərib.', sement: 'Rövşən sement göndərib.' },
    got: { mektub: 'Kəndin poçtudur. Axşam yığışarıq, hərə öz zərfini oxuyar, hamı da qulaq asar.', erzaq: 'Un da var, qənd də. On dörd evə bölərəm, heç kim artıq-əskik deməz. Deyə bilməz.', derman: 'Hərəsinin adını özüm oxuyaram. Nigar yazır, mən qorxuduram, hamı vaxtında içir.', vaksin: 'Keçilər üçündür. İynəni onlar görmür, mən görürəm. Mən də gözümü yumuram.', suse: 'Kisəni pəncərədən bu axşam çıxarıram. Üç aydır küçəni eşidirəm, görmürəm.', sement: 'Quyunun qırağı üçündür. Uşaqlar söykənir, daş tərpənir. Tərpənməyəcək.', any: 'Lazım idi. Sağ ol.' },
    bad: ['shrug', 'Yarısı getmiş. Danlamıram, üzüm belədir. Amma bir az da danlayıram.'], meh: 'Küncü əzilib. Yeyilər, işlənər, olsun.', good: ['yes', 'Sapsağlam. Əlin yüngüldür, babana çəkmisən.'], pay: n => `Götür, ${n} manat.`, less: ' Az verdim, bilirsən niyə.', more: ' Havaya görə artıq qoydum. Mübahisə etmə.' }),
  bye: leave, farewell: c => c.storm ? 'Çatanda nənən xəbər versin. Gözləyəcəyəm.' : turnS(c, ['Yavaş get. Papağını da tax.', 'Get, bala. Noğulu yolda ye.']),
};
export const YUNUS = {
  who: 'Yunus', to: 'Yunusa', show: 2, bond: ({ T }) => starS(T, ['tanis', 'lampa', 'ilk', 'cay', 'ip']),
  first: [
    { id: 'tanis', free: true, steps: () => [
      'Yanacağın nə qədər qalıb?',
      { ask: [
        ['Yetər.', ['«Yetər» rəqəm deyil. Mən adamları «yetər»dən sonra axtarıram.']],
        ['Baxım, deyim.', [['yes', 'Yaxşı. Baxan adamı axtarmıram.']]],
      ] },
      'Yunus. Meşəyə baxıram. Dağda adam itəndə, ona da baxıram.',
      'Qapım açıqdır, soba yanır. Gecə düşsə, yola çıxma, burada qal.',
    ] },
    { id: 'lampa', lv: 1, free: true, alone: true, when: c => dueY(c, 2), steps: () => [
      'Gecə pəncərəmdə lampa görmüsən?',
      { ask: [
        ['Görmüşəm.', [['yes', 'Onda işləyir. Elə bunun üçün yanır.']]],
        ['Yox, niyə?', ['Görsən, bil ki, yol buradadır. Söndürmürəm.']],
      ] },
      'On bir ildir yanır. Neft pulunu çox deyirlər. Bir nəfər o işığa gəlib çıxdı. Mənə bəsdir.',
    ] },
    { id: 'ilk', lv: 2, free: true, alone: true, when: c => dueY(c, 3), steps: () => [
      'İlk axtarışıma tək getməmişəm. Baban aparmışdı.',
      { ask: [
        ['Babam?', [['yes', 'Yolu o bilirdi, dağı mən. Bir maşın, bir ip, iki termos.']]],
        ['Kimi axtarırdınız?', ['Bir çoban. Qoyunları tapmışdı, özünü itirmişdi.']],
      ] },
      'Səhərə yaxın tapdıq. Mən qışqırmaq istədim, baban qoymadı. Dedi, «yavaş danış, qorxub».',
      'O gündən belə edirəm. Tapanda əvvəl salam verirəm. Adi salam.',
    ] },
    { id: 'cay', lv: 3, free: true, alone: true, when: c => dueY(c, 4), steps: () => [
      'Həmişə iki stəkan qoyuram. Bilirsən niyə?',
      { ask: [
        ['Qonaq üçün?', ['Qonaq üçün də. Əsas o ki, tək stəkan səs çıxarmır.']],
        ['Darıxırsınız?', [['shrug', 'Darıxmıram. Amma çay tək içiləndə tez soyuyur. Yoxlamışam.']]],
      ] },
      'Səsini yoldan tanıyıram. Döngəyə çatanda ikinci stəkanı götürürəm. Hələ bir dəfə də səhv etməmişəm.',
    ] },
    { id: 'ip', lv: 4, free: true, alone: true, when: c => dueY(c, 5), steps: () => [
      'Bu düyünü öyrən. Bir dövrə, altdan keç, çək. Bir də göstərirəm.',
      { ask: [
        ['Belə?', [['laugh', 'Yox. Bu, ayaqqabı bağıdır. Bir də.']]],
        ['Nəyə lazımdır?', ['Ümid edirəm, heç nəyə.']],
      ] },
      'İndi oldu. Mən ipin bir ucunu hər adama vermirəm. O biri ucda özüm dururam.',
      ['yes', 'Dağda itsən, yerində qal. Gələcəyəm. Bu, söz deyil, iş qaydasıdır.'],
    ] },
  ],
  topics: [
    { id: 'iz', q: 'Qarda izləri oxuya bilirsiniz?', steps: () => ['Dovşan qaçır, tülkü gəzir, canavar düz gedir. İnsan dolaşır.', { ask: [['Mənim izim necədir?', ['Sağ ayağını sürüyürsən. Çəkməni dəyiş.']], ['Ən qəribə iz?', ['Bir dəfə öz izimi iki saat izlədim. Yaxşı gedirdi, tərifləyirdim.']]] }] },
    { id: 'kimse', q: 'Tək yaşamaq çətin deyil?', steps: () => ['Tək deyiləm. Sincab var, baca küləyi var, arada radio.', ['shrug', 'Sincab borcludur mənə. On altı qoz.']] },
    { id: 'uckun', lv: 1, q: 'Uçqunu əvvəldən bilmək olur?', steps: () => ['Qar boş səs verir. Ayağının altında «uf» deyir.', 'Eşitdin, dayan. Geri, öz izinlə. Tələsmə, amma söhbət də etmə.'] },
    { id: 'aylin', lv: 2, q: 'Aylinin verilişini dinləyirsiniz?', steps: () => ['Hər gecə. Havanı deyir, mən çantamı ona görə yığıram.', ['yes', 'Bir dəfə «Yunus, yat» dedi efirdə. Yatdım.']] },
    { id: 'bahar', lv: 3, q: 'Yazda burada nə olur?', steps: () => ['Əvvəl su səsi. Sonra bir sarı çiçək, həmişə eyni daşın yanında.', 'Yerini heç kimə demirəm. Sənə göstərərəm, qar getsin.'] },
  ],
  hello(c) {
    if (c.job === 'here') return turnS(c, ['Gördüm. Özün necəsən?', 'Yol necədir, yuxarıda buz var?', 'Çatdın. Yaxşı.']);
    return c.storm ? 'Maşını söndür, içəri keç. Bu hava keçənə qədər getmirsən.' : turnS(c, ['Salam. Yanacaq?', 'Səsini döngədən tanıdım.', 'Gəldin. Hava axşama qədər dözər.']);
  },
  tired: c => turnS(c, ['Cığıra baxmalıyam. Qaranlıq düşməmiş.', 'Bu günlük çox danışdım. Sincab da təəccüblənib.']),
  work: c => takeIn(c, { say: { mektub: 'Vəfa poçt göndərib.', erzaq: 'Səmayə sizə ərzaq göndərib.', yem: 'Lalə yem göndərib.' },
    got: { mektub: 'Keçən il çıxartdığım adamdandır. Hər qış yazır. Cavab yazmağı bacarmıram, odun göndərirəm.', erzaq: 'Yarısı mənə, yarısı ehtiyata. Gecə kimin gələcəyi bilinmir.', yem: 'Marallar üçündür. Qar dərin olanda aşağı düşürlər. Özləri götürür, mən görməmiş kimi edirəm.', any: 'Lazım idi. Sağ ol.' },
    bad: ['shrug', 'Yarısı gedib. Sən salamatsan, əsası budur.'], meh: 'Bir az əzilib. Yol ağırdır, bilirəm.', good: ['yes', 'Hamısı yerindədir. Yaxşı sürürsən.'], pay: n => `Haqqın, ${n} manat.`, less: ' Qalanını zərərə yazdım.', more: ' Bu havada gəldiyinə görə artıqdır. Bir də gəlmə.' }),
  bye: leave, farewell: c => c.storm ? 'Getmə desəm, gedəcəksən. Onda fənəri açıq saxla.' : turnS(c, ['Yanacağa bax. Yolun açıq.', 'Get. Lampa yanır.']),
};
export const FIDAN = {
  who: 'Fidan', to: 'Fidana', show: 2, bond: ({ T }) => starS(T, ['tanis', 'yay', 'qorxu', 'ulduz', 'dosek']),
  first: [
    { id: 'tanis', free: true, steps: () => [
      'Dayan! Sağ ayaqla girmək lazımdır, düşərgənin qaydasıdır!',
      { ask: [
        ['Belə?', [['laugh', 'Əla! Əslində qayda yox idi. İndi var.']]],
        ['Bu qaydanı kim qoyub?', [['laugh', 'Mən, indicə. Amma səsim inandırıcı idi, hə?']]],
      ] },
      'Fidan! Düşərgənin rəhbəri, aşpazı, gözətçisi. Bir də yeganə işçisi.',
      'Ocağa yaxın gəl. Burada hamı eyni dərəcədə hisə batır, çox ədalətlidir.',
    ] },
    { id: 'yay', lv: 1, free: true, alone: true, when: c => dueY(c, 2), steps: () => [
      'Yayda burada qırx uşaq olur. Qışda bir mən, bir də çadırlar.',
      { ask: [
        ['Qışda niyə qalırsınız?', ['Çadırlar qarın altında çökür. Hər səhər silkələyirəm, bir də «sabahınız xeyir» deyirəm.']],
        ['Sakitlik yaxşıdır.', [['shrug', 'İki gün yaxşıdır. Üçüncü gün çaydanla mübahisə edirsən.']]],
      ] },
      'Uşaqlar məktub yazır. Biri soruşub: «Ağacım böyüyüb?» Gedib ölçdüm. İki barmaq. Cavab yazdım: «Nəhəngdir!»',
    ] },
    { id: 'qorxu', lv: 2, free: true, alone: true, when: c => dueY(c, 3), steps: () => [
      'Sənə bir sirr. Mən qaranlıqdan qorxuram.',
      { ask: [
        ['Meşədə yaşayırsınız ki!', [['laugh', 'Hə! Ən pis plan! Amma işlədi.']]],
        ['Mən də bəzən.', [['yes', 'Gördün? Deyən kimi yarıya düşür. Düşərgənin ikinci qaydası.']]],
      ] },
      'Uşaq vaxtı düşərgədə ağlamışdım. Rəhbərimiz fənəri mənə verdi, dedi, «sən məni apar». Apardım.',
      'İndi hər yay o fənəri ən çox qorxana verirəm.',
    ] },
    { id: 'ulduz', lv: 3, free: true, alone: true, when: c => dueY(c, 4), steps: () => [
      'Gecə burada ulduz o qədərdir ki, sayanda yuxun gəlir. Mənim rekordum dörd yüz on.',
      { ask: [
        ['Sonra yatdınız?', [['laugh', 'Ağzım açıq! Səhər dilimdə qar var idi.']]],
        ['Sevdiyiniz ulduz var?', ['Ən solğunu. Heç kim ona baxmır, mən baxıram. Adını Düymə qoymuşam.']],
      ] },
      'Şəhərdə işləyirdim, tavanda bir ləkə var idi. Bir gün tutdum ki, ona ad qoymuşam. Ertəsi gün ərizə yazdım.',
      { ask: [
        ['Mən də elə gəldim.', [['yes', 'Bilirdim! Səndə də o baxış var. Keçir, söz verirəm.']]],
        ['Peşman olmadınız?', ['Bir dəfə, çadır uçanda. Tutdum, keçdi.']],
      ] },
    ] },
    { id: 'dosek', lv: 4, free: true, alone: true, when: c => dueY(c, 5), steps: () => [
      'Lövhədə adlar var, görmüsən? Hər yay uşaqlar yazır. Aşağıda bir boş yer saxlamışdım.',
      { ask: [
        ['Kimin üçün?', [['laugh', 'Özün oxu. Yazı pisdir, əlim donmuşdu.']]],
        ['Mən uşaq deyiləm.', ['Lövhə bilmir. Lövhə boy soruşmur.']],
      ] },
      'Adının yanında «sürücü» yazmışam. Yanında da balaca maşın var. Kirpiyə oxşayır, amma maşındır.',
      ['thanks', 'Yayda gəl. Qırx uşağa deyəcəyəm ki, qışda bu düşərgəni sən saxlamısan.'],
    ] },
  ],
  topics: [
    { id: 'sup', q: 'Ocaqda nə bişirirsiniz?', steps: () => ['Şorba. Adı «Nə varsa».', { ask: [['İçində nə var?', [['laugh', 'Adını dedim də!']]], ['Dadlıdır?', ['İsti olur. Burada bu, dadlının bacısıdır.']]] }] },
    { id: 'mahni', q: 'Düşərgənin mahnısı var?', steps: () => ['Var, on yeddi bənd. On altısını uşaqlar uydurub.', ['laugh', 'Birində mən ayı ilə evlənirəm. Ayı razı deyil.']] },
    { id: 'yunus', lv: 1, q: 'Yunus buraya gəlir?', steps: () => ['Gəlir. Hər çadırın ipini yoxlayır, heç nə demir, gedir.', 'Səhər baxıram, bütün düyünlər təzədir. Ən nəzakətli xəyalətdir.'] },
    { id: 'heyvan', lv: 2, q: 'Gecələr heyvan gəlir?', steps: () => ['Tülkü gəlir. Qaşıq oğurlayır. Yalnız qaşıq!', ['shrug', 'Yəqin bir yerdə onun da düşərgəsi var, orada çəngəl çatmır.']] },
    { id: 'gele', lv: 3, q: 'Gələn yay üçün planınız var?', steps: () => ['Ağacda ev! Mübariz taxta verəcək, əvəzində uşaqlar bir gün susmalıdır.', ['laugh', 'Razılaşdıq. Bir saatla başlayırıq.']] },
  ],
  hello(c) {
    if (c.job === 'here') return turnS(c, ['Gəldin! Masaya qoydun? Açım? Açıram!', 'Maşın səsi! Bu gün ilk insan sənsən!', 'Oy, üşümüsən! Əvvəl ocaq, sonra iş.']);
    return c.storm ? 'Çadırın ipindən tut! Yox, zarafat deyil, tut!' : turnS(c, ['Sağ ayaqla! Afərin, öyrənmisən.', 'Sabahın, günortan, axşamın, hamısı xeyir!', 'Gəl, çaydanla söhbətimiz alınmır.']);
  },
  tired: c => turnS(c, ['Odun qaçmır, amma ocaq keçir. Gəlirəm!', 'Çadırlar silkələnmək istəyir. Sonra davam edərik!']),
  work: c => takeIn(c, { say: { mektub: 'Vəfa poçt göndərib.', erzaq: 'Səmayə sizə ərzaq göndərib.', derman: 'Nigar dərman göndərib.' },
    got: { mektub: 'Uşaqların anaları yazıb! Hamısı eyni şeyi soruşur: corabı geyinirmi?', erzaq: 'Makaron! «Nə varsa» şorbasının adı bu axşam dəyişir!', derman: 'Yara bantları! Nigar üstündə ayı şəkli olanları seçib. Mənə lazımdır. Uşaqlar üçün, əlbəttə.', any: 'Ura! Nə olduğunu bilmirəm, amma ura!' },
    bad: ['shrug', 'Oy... Yarısı yola qalıb. Tülkü sevinər.'], meh: 'Bir az əzilib. Düşərgədə buna «gəzib» deyirik.', good: ['yes', 'Hamısı bütöv! Sən sehrbazsan!'], pay: n => `Buyur, ${n} manat!`, less: ' Az oldu, üzr istəyirəm.', more: ' Qəhrəmanlıq əlavəsi də var!' }),
  bye: leave, farewell: c => c.storm ? 'Fənərini yoxla! Çatanda mənə əl elə, hiss edəcəyəm.' : turnS(c, ['Get! Arxana bax, əl edirəm!', 'Yaxşı yol! Tülkü görsən, qaşıqları soruş!']),
};
export const SAHIN = {
  who: 'Şahin', to: 'Şahinə', show: 2, bond: ({ T }) => starS(T, ['tanis', 'boyuk', 'saat', 'buz', 'duz']),
  first: [
    { id: 'tanis', free: true, steps: () => [
      'Ssss. Balıq eşidir.',
      { ask: [
        ['(pıçıltı ilə) Bağışlayın.', [['laugh', 'Zarafat edirəm, buzun qalınlığı yarım metrdir. Top atsan da eşitməz.']]],
        ['Balıq yoldadır ki?', [['laugh', 'Ağıllı adamsan! Ya da mən pis aktyoram.']]],
      ] },
      'Şahin. Bu gölün ən böyük balığını mən tutmuşam. Ən böyüyünü də mən buraxmışam. İkincisinə inanmırlar.',
    ] },
    { id: 'boyuk', lv: 1, free: true, alone: true, when: c => dueY(c, 2), steps: () => [
      'O balığı danışım? Bu boyda idi!',
      { ask: [
        ['Qollarınız qısaldı.', [['laugh', 'Keçən dəfə yorğun idim, bu boyda idi!']]],
        ['Niyə buraxdınız?', ['Gözümə baxdı. Mənim qayınatama oxşayırdı. Qayınatanı tavaya qoymazsan.']],
      ] },
      'Adı Paşadır. Hər qış bir dəfə yemi yeyir, qarmağı qaytarır. Aramızda hörmət var.',
    ] },
    { id: 'saat', lv: 2, free: true, alone: true, when: c => dueY(c, 3), steps: () => [
      'Kombinezonumda iki saat görürsən. Biri düz işləyir, biri dayanıb.',
      { ask: [
        ['Dayanan niyə qalıb?', ['Atamındır. Göldə düşürmüşdü, yazda tapdım. Beşə on dəqiqə qalıb, həmişə.']],
        ['Təmir etdirməmisiniz?', [['shrug', 'Kamal dedi, edərəm. Dedim, qalsın. Beşə on dəqiqə qalmış atam evə qayıdardı.']]],
      ] },
      'Ona görə mən də o vaxt qarmağı yığıram. Balıq gözləyər. Ev də gözləyir, amma ev üşüyür.',
    ] },
    { id: 'buz', lv: 3, free: true, alone: true, when: c => dueY(c, 4), steps: () => [
      'Babanla burada bir mərc etmişdik. O, balıq tutmağı bacarmırdı. Heç!',
      { ask: [
        ['Mərc nə idi?', ['Birinci tutan o birinə çay süzür. On iki il mən içdim, o süzdü.']],
        ['Mənə deməyib.', [['laugh', 'Deməz də! Evə mənim balığımı aparırdı. Nənənə «özüm tutmuşam» deyirdi.']]],
      ] },
      'Nənən bilirdi. Balıq təmizlənmiş gəlirdi, baban isə bıçağın hansı tərəfi kəsdiyini soruşurdu.',
      'Bir dəfə tutdu. Barmaq boyda. Elə sevindi ki, geri buraxdıq. Çayı o gün mən süzdüm.',
    ] },
    { id: 'duz', lv: 4, free: true, alone: true, when: c => dueY(c, 5), steps: () => [
      'İndi düzünü deyəcəyəm. O balıq qolum boyda deyildi.',
      { ask: [
        ['Bilirdim.', [['laugh', 'Bilirdin, amma dinlədin! Dost elə olur.']]],
        ['Nə boyda idi?', ['Dirsəyə qədər. Yaxşı, biləyə qədər.']],
      ] },
      'Hamıya böyüdürəm, çünki göl sakitdir, evdə də səs azdır. Yalan deyil, bir az bəzəkdir.',
      ['yes', 'Sənə bəzəksiz deyirəm: gələndə sevinirəm. Bu, düz öz boyundadır.'],
    ] },
  ],
  topics: [
    { id: 'soyuq', q: 'Saatlarla buzun üstündə üşümürsünüz?', steps: () => ['Sirri var: üç corab, bir termos, pis mahnı.', { ask: [['Mahnı niyə pis?', ['Yaxşısını oxuyanda hisslənirəm, hərəkət etmirəm. Pisini oxuyanda əsəbdən isinirəm.']], ['Termosda nə var?', ['Çay. Nənən soruşsa, çay. Əslində də çay.']]] }] },
    { id: 'yem', q: 'Balıq nəyi sevir?', steps: () => ['Çörəyi, qurdu, bir də unudulmağı.', 'Gözləyəndə gəlmir. Telefona baxan kimi dartır. Yoxla.'] },
    { id: 'qayiq', lv: 1, q: 'Qayığın adı var?', steps: () => ['«Sürətli». Avarı sınıb, altı deşikdir.', ['laugh', 'Ad ümid üçündür. Uşağa da elə ad qoyurlar.']] },
    { id: 'semaye', lv: 2, q: 'Səmayə balığınızı satır?', steps: () => ['Satır. Məndən kilo ilə alır, hekayəni pulsuz götürür.', 'Hekayə məndə dirsəyə qədər idi, bazarda qola çatıb. Tacir adamdır.'] },
    { id: 'dinc', lv: 3, q: 'Gölü niyə sevirsiniz?', steps: () => ['Tələsdirmir. Nə desən, qaytarmır da.', ['shrug', 'Arvadım da elə deyirdi: «Şahin gölə danışır, gec gəlir, sakit gəlir».']] },
  ],
  hello(c) {
    if (c.job === 'here') return turnS(c, ['Gəldin! Bu dəfə mən deyil, sən tutmusan!', 'Yükün səsi gəldi. Ağırdır? Bu boyda?', 'Ssss. Yox, danış, danış. Nə gətirmisən?']);
    return c.storm ? 'Gölə yaxın getmə! Külək qarı buzla bir edir, kənar bilinmir.' : turnS(c, ['Ssss... yaxşı, salam!', 'Bayaq biri qopdu! Görsəydin, bu boyda!', 'Gəl, sənə hələ danışmadığım var.']);
  },
  tired: c => turnS(c, ['Qarmaq tərpəndi! Gördün? Yox? Mən gördüm, getdim!', 'Söz qurtardı, balıq qalıb. Sonra gəl.']),
  work: c => takeIn(c, { say: { mektub: 'Vəfa poçt göndərib.', erzaq: 'Səmayə sizə ərzaq göndərib.' },
    got: { mektub: 'Mənə? Göldə adama məktub gəlsin! Yaş əllə açmaram, qoy quruyum.', erzaq: 'Çörək! Yarısı mənə, yarısı Paşaya. O, kənarını sevir.', any: 'Oho! Sağ ol, lap yerinə düşdü.' },
    bad: ['shrug', 'Yarısı qopub gedib. Balıqçı bunu başa düşür.'], meh: 'Bir az əzilib. Danışanda bütöv deyəcəyəm.', good: ['yes', 'Hamısı yerində! Bunu böyütməyə də ehtiyac yoxdur.'], pay: n => `Al, ${n} manat.`, less: ' Bu rəqəmi böyüdə bilmədim.', more: ' Hava pisdir, üstünə qoymuşam. Düz deyirəm!' }),
  bye: leave, farewell: c => c.storm ? 'Yavaş! Göldən deyil, yoldan get!' : turnS(c, ['Get. Soruşsalar, mənimki daha böyük idi.', 'Yolun açıq. Beşə on dəqiqə qalmış evdə ol.']),
};
// ---------- Doctor Nərgiz in the hospital and chief Fəridə at the police. T.al counts the days we came for a check-up or for the news of the road (SHOPS).
const today = c => c.T.bax === c.G.day, came = q => { q.T.bax = q.G.day; q.T.al = (q.T.al || 0) + 1; };
const SKY = { clear: 'aydın', snow: 'qar', fog: 'duman', storm: 'çovğun', rain: 'yağış', sleet: 'sulu qar' };
export const NERGIZ = {
  who: 'Nərgiz', to: 'Nərgizə', show: 2, bond: ({ T }) => starS(T, ['tanis', 'yuxu', 'yol', 'baba', 'otaq']),
  first: [
    { id: 'tanis', free: true, steps: () => [
      'Oturun. Haranız ağrıyır?',
      { ask: [
        ['Heç yerim. Salam verməyə gəlmişəm.', ['Salam verməyə?', ['laugh', 'Bağışlayın, bir saniyə. Bura belə gələn olmur, sevinməyi yadıma salıram.']]],
        ['Belim, bir az.', [['yes', 'Sürücüsünüz. Hamınız «bir az» deyirsiniz. Oturacağı dikəldin, hər saat düşüb gəzin.']]],
      ] },
      'Mən Nərgizəm, həkim. Bu qəsəbədə bir dənəyəm, ona görə xəstələnməyə vaxtım yoxdur.',
      'Yoldan gələndə uğrayın, baxım. Pulu yoxdur. Gec gəlməyin pulu var, onu da siz ödəyirsiniz.',
    ] },
    { id: 'yuxu', lv: 1, free: true, alone: true, when: c => dueS(c, 'xestexana', 2), steps: () => [
      'Bağışlayın, oxuduğum sətri üçüncü dəfədir oxuyuram.',
      { ask: [
        ['Nə vaxtdan yatmırsınız?', ['Çərşənbədən. Bu gün nədir?', ['laugh', 'Yox, deməyin. Bilməsəm, az yorğunam.']]],
        ['Mən burada otururam. Yatın.', [['yes', 'On dəqiqə. Biri gəlsə, öskürün.'], 'On dəqiqə oldu? Ən yaxşı yuxudur, başqasının növbəsində yatmaq.']],
      ] },
      'Gecə xəstəxanasının səsi var. Soba, saat, bir də kimsə rahat nəfəs alır. Mən o sonuncuya görə qalıram.',
    ] },
    { id: 'yol', lv: 2, free: true, alone: true, when: c => dueS(c, 'xestexana', 3), steps: () => [
      'Dərman qutularının üstündə təkər izi olurdu əvvəllər. İndi yoxdur.',
      { ask: [
        ['Salondakı istidə aparıram.', [['yes', 'Bilirəm. Daş karxanasından bir barmaq gəldi, yarası təmiz idi. Sizin apardığınız sarğı ilə bağlanmışdı.']]],
        ['Nigar yaxşı qablaşdırır.', ['Yaxşı qablaşdırır. Amma qutu özü yeriyə bilmir.']],
      ] },
      'Mən burada bir otaqda müalicə edirəm. Siz yolda edirsiniz. Adını həkimlik qoymuruq, çünki sizin iş saatınız daha pisdir.',
    ] },
    { id: 'baba', lv: 3, free: true, alone: true, when: c => dueS(c, 'xestexana', 4), steps: () => [
      'Bunu sizə demək istəyirdim. Nə vaxt istəsəniz, dayandırın.',
      { ask: [
        ['Babam haqqındadır?', [['yes', 'Hə. Son gecəsində növbədə mən idim.']]],
        ['Danışın, dinləyirəm.', ['Babanızın son gecəsində növbədə mən idim.']],
      ] },
      'Ağrısı yox idi. Bunu birinci deyirəm, çünki hamı bunu ən axırda soruşur.',
      'Pəncərəni açmağımı istədi. Qar yağırdı. Dedi, «eşidirsən, yol yumşalır».',
      { ask: [
        ['Başqa nə dedi?', ['«Nivaya köhnə yağ tökməsinlər». Sonra da güldü. Özü yatdı.']],
        ['Tək deyildi, demək.', [['yes', 'Bir dəqiqə də. Nənəniz əlini tutmuşdu, mən də çayını.']]],
      ] },
      'O pəncərəni hər qarda bir az açıram. İstilik gedir, bilirəm. Qoy getsin.',
    ] },
    { id: 'otaq', lv: 4, free: true, alone: true, when: c => dueS(c, 'xestexana', 5), steps: () => [
      'Şəhərdən təklif gəlib. Böyük xəstəxana, doqquzdan altıya.',
      { ask: [
        ['Gedirsiniz?', ['Məktubu iki gün cibimdə gəzdirdim. Sonra üstündə resept yazdım. Cavab elə bu idi.']],
        ['Doqquzdan altıya... tanıyıram.', [['laugh', 'Ona görə sizə danışıram. Oradan bura gələn bir siz varsınız.']]],
      ] },
      'Burada adamı qapıdan girəndə tanıyıram. Ayaq səsindən bilirəm, kimin dizi ağrıyır.',
      ['yes', 'Sizin ayaq səsinizi də tanıyıram. Sağlamdır. Bütün günün ən yaxşı səsidir.'],
    ] },
  ],
  topics: [
    GIFT.xestexana,
    { id: 'carpayi', q: 'Çarpayılar boşdur?', steps: () => [['yes', 'Boşdur. Mən boş çarpayıya baxıb dincəlirəm. Başqaları dənizə baxır.']] },
    { id: 'usaq', q: 'Divardakı şəkilləri kim çəkib?', steps: () => ['Uşaqlar. İynədən sonra karandaş verirəm.', { ask: [['Bu, sizsiniz?', [['laugh', 'Mənəm. Üç əlim var. Deyirlər, ikisi ilə bu qədər iş görmək olmaz.']]], ['Bu nədir?', ['Ayı, ya da Usta Kamal. Rəssam dəqiqləşdirmədi.']]] }] },
    { id: 'nigar', lv: 1, q: 'Nigarla yaxşı işləyirsiniz?', steps: () => ['Mən yazıram, o oxuya bilmir, zəng edir. Hər gün beş dəqiqə danışırıq.', ['laugh', 'Xəttim düzəlsə, dostluğumuz bitər. Ona görə düzəltmirəm.']] },
    { id: 'lale', lv: 2, q: 'Lalə ilə növbə dəyişirsiniz?', steps: () => ['Bir dəfə dəyişdik. O, bir nəfərin qızdırmasını qulağından yoxladı.', ['shrug', 'Düz tapdı. Mən də keçiyə «öskürün» dedim. Öskürdü.']] },
    { id: 'dincel', lv: 3, q: 'Siz necə dincəlirsiniz?', steps: () => ['Gülnar xalanın şorbası, ayaqqabısız, danışmadan. On beş dəqiqə.', 'Sonra kimsə öskürür və mən özüm də bilmədən ayağa dururam.'] },
  ],
  hello(c) {
    const n = c.hour >= 21 || c.hour < 7;
    if (c.G.warm < 35) return 'Dayanın, əllərinizə baxım. Buz kimidir. Keçin, sobaya yaxın.';
    return c.storm ? 'Siz yaralı deyilsiniz ki? Bu havada qapı açılanda ürəyim düşür.' : n ? turnS(c, ['Siz də yatmırsınız? Keçin, yavaş.', 'Gecə gələn ya xəstə olur, ya dost. Hansısınız?']) : turnS(c, ['Salam. Rənginiz yaxşıdır, xoşuma gəldi.', 'Keçin. Bu gün sakitdir, deməyin ki, sakitdir.', 'Siz gələndə stuldan durmuram, olar? Dedim və durdum.']);
  },
  tired: c => turnS(c, ['Kimsə öskürdü. Eşitdiniz? Mən eşitdim.', 'Qeydlərimi yazmalıyam, yoxsa sabah özüm də oxuya bilmərəm.']),
  work: c => today(c) || c.hand ? null : { t: 'Mənə bir baxarsınız?', steps: [
    c.G.warm < 50 ? 'Barmaqlarınız soyuqdur. Ovcunuzu yumun, açın. Yaxşı, qan işləyir.' : turnS(c, ['Nəfəs alın. Saxlayın. Buraxın. Ciyəriniz dağ havasını sevir.', 'Mənə baxın. İşığa. Yuxunuz azdır, ürəyiniz yerindədir.', 'Nəbziniz sakitdir. Mənimkindən də sakit.']),
    { run: q => { q.G.warm = 100; q.G.cozy = Math.max(q.G.cozy || 0, 3); came(q); } },
    ['yes', 'Bu isti kisəni götürün, köynəyin altına. Üç saat isti saxlayır, sürə-sürə.'],
    c.storm ? 'Çovğunda təkbaşına qəhrəman olmayın. Qəhrəmanları mənə gətirirlər.' : 'Sağlamsınız. Belə qalın, xahiş edirəm.'] },
  bye: 'Sağ olun, həkim.',
  farewell: c => c.storm ? 'Yavaş gedin. Sizi burada yalnız salam verəndə görmək istəyirəm.' : turnS(c, ['Papağınızı geyinin. Bu, resept idi.', 'Gedin. Xəstələnməyin, çarpayılar gözəl görünür.']),
};
export const FERIDE = {
  who: 'Fəridə', to: 'Fəridəyə', show: 2, bond: ({ T }) => starS(T, ['tanis', 'terezi', 'mahni', 'cerime', 'yoldas']),
  first: [
    { id: 'tanis', free: true, steps: () => [
      'Dayanın, tanıyım. Maşınınızın sol farası bir az aşağı baxır. Dünən qəsəbəyə otuz səkkizlə girdiniz.',
      { ask: [
        ['Hər şeyi görürsünüz.', [['laugh', 'Pəncərəm böyükdür, qəsəbəm balaca. Bu, istedad deyil, yerləşmədir.']]],
        ['Cərimə var?', ['Yox. Qırxa qədər olar. Mən rəqəmi deyirəm ki, siz bilin, mən bilirəm.']],
      ] },
      'Rəis Fəridə. Burada cinayət azdır, qar çox. Ona görə yola baxıram.',
      'Uzağa çıxmazdan əvvəl uğrayın. Hansı hava gəlir, kim harada ilişib, hamısı məndədir.',
    ] },
    { id: 'terezi', lv: 1, free: true, alone: true, when: c => dueS(c, 'polis', 2), steps: () => [
      'Sizə bir iş açıram. Sənəd yoxdur, şahid də mənəm.',
      { ask: [
        ['Ciddi işdir?', [['yes', 'Çox. Bazarda tərəzi iyirmi qram səhv çəkir. Alıcının xeyrinə.']]],
        ['Mən heç nə etməmişəm.', [['laugh', 'Bilirəm. Siz etsəydiniz, otuz səkkizlə qaçardınız.']]],
      ] },
      'Otuz ildir, hər şənbə gedib yoxlayıram. Bir kilo alma alıram, iyirmi qramını da sübut kimi götürürəm.',
      ['laugh', 'Sübutu yolda yeyirəm. İş ona görə bağlana bilmir.'],
    ] },
    { id: 'mahni', lv: 2, free: true, alone: true, when: c => dueS(c, 'polis', 3), steps: () => [
      'Ratsiyanı söndürdüm. İndi danışmaq olar.',
      { ask: [
        ['Nə olub?', ['Keçən həftə ratsiya açıq qalmışdı. Mən isə oxuyurdum.']],
        ['Sirr?', [['shrug', 'Sirr idi. Yarım saat bütün dağ dinləyib.']]],
      ] },
      'Yunus cavab verdi: «Eşidirəm. Davam edin». O adam on ildə mənə ilk dəfə tərif dedi.',
      ['laugh', 'Cavad isə ikinci səsi oxuyurdu. Karxanadan. Yaxşı da oxuyurdu, zalım.'],
    ] },
    { id: 'cerime', lv: 3, free: true, alone: true, when: c => dueS(c, 'polis', 4), steps: () => [
      'Köhnə qovluqları yığışdırırdım. Babanızın işi çıxdı.',
      { ask: [
        ['Babamın işi var idi?!', [['laugh', 'On yeddi cərimə. Hamısı eyni: qadağan olunmuş yerdə dayanmaq.']]],
        ['Nə edib?', ['On yeddi dəfə yolun ortasında dayanıb.']],
      ] },
      'Hər dəfə izahat yazıb. Baxın: «Dovşan keçirdi». «Qarı ağır zənbillə gedirdi». «Gün batırdı, yazıq idi baxmamaq».',
      { ask: [
        ['Ödəyib?', ['On yeddisini də. Dedi, dəyərdi.']],
        ['Mən ödəyim?', [['yes', 'Ödənib. Amma ailədə xasiyyət qalıb, görürəm. Keçən gün siz də gün batanda dayanmışdınız.']]],
      ] },
      'Qanunla qovluğu yandırmalıyam. Yandırmadım. Bu da mənim ilk pozuntumdur.',
    ] },
    { id: 'yoldas', lv: 4, free: true, alone: true, when: c => dueS(c, 'polis', 5), steps: () => [
      'Ayağa durun. Rəsmi hissədir.',
      { ask: [
        ['(düz dayanıram)', [['yes', 'Belə yaxşıdır.']]],
        ['Onsuz da ayaq üstəyəm.', [['laugh', 'Onda bir az da hündür durun.']]],
      ] },
      '«Qarlıdağ yolunun könüllü yoldaşı». Belə vəzifə yox idi, dünən gecə özüm yazdım. Möhür əsldir.',
      'Maaşı yoxdur, üstünlüyü var: yolda kimi saxlasanız, deyə bilərsiniz ki, mən göndərmişəm.',
      ['thanks', 'Otuz səkkizlə gedin. Qırxa qədər olar. Sizə qırx birə də göz yumaram, bir dəfə.'],
    ] },
  ],
  topics: [
    { id: 'pisik', q: 'Kamerada kim yatır?', steps: () => ['Mayor. Pişikdir. Gülnar xaladan kotlet oğurlayıb.', { ask: [['Nə vaxt buraxılır?', [['laugh', 'Qapı açıqdır. Üç ildir çıxmır. Sobaya yaxın kameradır.']]], ['Peşman olub?', ['Dindirmədə mırıldadı. Etiraf kimi yazdım.']]] }] },
    { id: 'itki', q: 'Bu rəfdə nə var?', steps: () => ['Tapılmış əşyalar. On dörd əlcək, hamısı sol.', ['shrug', 'Sağları kim aparır, tapa bilmirəm. Ən çətin işim budur.']] },
    { id: 'surat', lv: 1, q: 'Yolda ən çox nəyə diqqət edim?', steps: () => ['Körpüyə. Yol quru olanda da körpü buzdur.', 'Enişdə əyləcə yox, ötürməyə güvənin. Və heç kimə göstərməyə tələsməyin ki, yaxşı sürürsünüz.'] },
    { id: 'tahir', lv: 2, q: 'Hərbi hissə ilə işləyirsiniz?', steps: () => ['Mayor Tahir hər səhər zəng edir: «Vəziyyət?» Deyirəm: «Qar». Deyir: «Aydındır».', ['laugh', 'Üç söz, altı il. Ən sabit münasibətimdir.']] },
    { id: 'niye', lv: 3, q: 'Niyə polis oldunuz?', steps: () => ['Uşaq idim, itmişdim. Bir polis məni evə gətirdi, yol boyu mənimlə nağıl danışdı.', 'Evə çatanda nağıl bitməmişdi. Gəldim ki, axırını bilim.'] },
  ],
  hello(c) {
    if (c.G.cond < 35) return 'Maşınınız gələndən əvvəl səsi gəldi. Kamala dəyin, mən də rahat yatım.';
    return c.storm ? 'Yola çıxmırsınız, hə? Bu, sual deyildi.' : turnS(c, ['Salam. Kəməriniz bağlı idi, qeyd etdim.', 'Buyurun. Mayor sizi gördü, oyanmadı. Etibar edir.', 'Gəldiniz? Qırxdan aşağı, kəmər bağlı. Gözəl.']);
  },
  tired: c => turnS(c, ['Ratsiya çağırır. Yenə kiminsə inəyi yoldadır.', 'Hesabat yazmalıyam. «Hər şey sakitdir», üç nüsxədə.']),
  work: c => {
    if (today(c) || c.hand) return null; const W = c.G.wx, n = W[1], h = Math.max(1, Math.round(W[0][1])), bad = n && /storm|fog|sleet/.test(n[0]), k = Math.round(c.G.cond);
    return { t: 'Yolda nə xəbər var?', steps: [
      c.storm ? `İndi çovğundur, hələ ${h} saat. Gözləyin, yol qaçmır.` : `İndi ${SKY[W[0][0]]}. Təxminən ${h} saat belə qalar.`, { run: came },
      ...(n ? [`Sonra ${SKY[n[0]]} gözlənilir.${n[0] === 'storm' ? ' Ona qədər damın altında olun, xahiş yox, əmr.' : n[0] === 'fog' ? ' Uzaq işığı yandırmayın, öz gözünüzə vurur.' : n[0] === 'sleet' || n[0] === 'rain' ? ' Axşam buz bağlayacaq, körpülərdə yavaş.' : ' Rahat gedin.'}`] : []),
      k < 50 ? ['shrug', `Maşınınızın halı ${k} faizdir. Bu hal ilə uzağa buraxmaq istəmirəm.`] : bad ? 'Fənəriniz, kürəyiniz, termosunuz yerindədir? Yaxşı.' : ['yes', 'Maşınınız da yaxşı görünür. Yaxşı yol.']] };
  },
  bye: 'Sağ olun, rəis.',
  farewell: c => c.storm ? 'Getsəniz, hər dayanacaqdan mənə siqnal verin. Eşidərəm.' : turnS(c, ['Qırxa qədər. Görüşənədək.', 'Yaxşı yol. Pəncərədən baxıram.']),
};
// ---------- The three filling stations: Elçin in the town, Turanə in the east, Nadir in the west. T.al counts the days we filled up with them.
// What one can ask at the counter: fuel for the car outside, coffee for the cup, a chair while the weather passes.
const pump = W => c => {
  if (c.hand) return null; const f = c.fuel, A = [];
  if (f.need >= 1 && (f.cost || f.now < 10)) A.push({ t: !f.cost ? 'Yanacaq lazımdır, pulum yoxdur.' : f.short ? `${f.cost} manatlıq doldurun, çoxuna pulum çatmır.` : `${f.what} doldurun, ${f.cost} manat.`, again: true, steps: c.car ? [f.short ? W.az : turnS(c, W.dol), { run: q => { q.fill(); if (!today(q)) came(q); } }, turnS(c, W.oldu)] : [W.uzaq] });
  if ((c.G.cup || 0) < 3 && c.G.money >= 4) A.push({ t: 'Stəkanıma qəhvə, 4 manat.', again: true, steps: [{ run: q => q.treat('kofe') }, W.kofe] });
  if (c.storm || c.fog || c.G.warm < 40) A.push({ t: 'Burada iki saat otursam olar?', steps: [W.otur, { run: q => q.rest() }, { end: true }] });
  return A;
};
// Elçin has three stars for now: the fourth and the fifth belong to the story
export const ELCIN = {
  who: 'Elçin', to: 'Elçinə', show: 2, bond: ({ T }) => starS(T, ['tanis', 'oskurek', 'stekan']),
  first: [
    { id: 'tanis', free: true, steps: () => [
      'Yanacaq?',
      { ask: [
        ['Hə, zəhmət olmasa.', ['Pistoleti özün tax. Sayğac məndədir.']],
        ['Salam. Mən təzə köçmüşəm.', ['Bilirəm. Qəsəbə balacadır.']],
      ] },
      'Elçin.',
      'Qapını ört, isti gedir.',
    ] },
    { id: 'oskurek', lv: 1, free: true, alone: true, when: c => dueS(c, 'ydm1', 2), steps: () => [
      'Səhər maşınımın səsini eşitdin?',
      { ask: [
        ['Öskürürdü.', [['yes', 'Öskürür. Amma gedir.']]],
        ['Kamala göstərin.', ['Göstərdim. Qulaq asdı, asdı, özü də öskürdü.']],
      ] },
      'On altı ildir sürürəm. Satsam, başqasının öskürəyini alacağam. Buna heç olmasa öyrəşmişəm.',
    ] },
    { id: 'stekan', lv: 2, free: true, alone: true, when: c => dueS(c, 'ydm1', 3), steps: () => [
      'Otur.',
      { ask: [
        ['Nə olub?', ['Heç nə. Çay artıq qalıb.']],
        ['Tələsirəm.', ['Çay da tələsir. Soyuyur.']],
      ] },
      'İki stəkan qoyuram hər səhər. Səhvən.',
      { ask: [
        ['Hər səhər səhvən?', [['shrug', 'Əl öyrəşib. Əllə mübahisə etmirəm.']]],
        ['(çayı içirəm)', ['Şəkər bankadadır. Bir dənə.']],
      ] },
      'İç, get. Axşama yol buz bağlayacaq.',
    ] },
  ],
  topics: [
    { id: 'saat', q: 'Həmişə buradasınız?', steps: () => ['Yeddidən ona. Bazar günü də.', ['shrug', 'Evdə də eyni divardır. Burada heç olmasa yol görünür.']] },
    { id: 'yol', q: 'Yolda nəyə diqqət edim?', steps: () => ['Yola.', { ask: [['Başqa?', ['Güzgüyə.']], ['Aydındır.', [['yes', 'Yaxşı. Çoxları üçüncünü də soruşur.']]]] }] },
    { id: 'bidon', lv: 1, q: 'Uzağa nə götürüm?', steps: () => ['Bidon. Kamal satır, mən doldururam.', 'Dolu bidon ağırdır. Boş bak ondan da ağırdır.'] },
    { id: 'radio', lv: 1, q: 'Radioda nəyə qulaq asırsınız?', steps: () => ['Havaya.', ['shrug', 'Sonra Aylin danışır. Onu da söndürmürəm.']] },
    { id: 'az', lv: 2, q: 'Az danışırsınız.', steps: () => ['Hə.', { ask: [['(mən də susuram)', [['laugh', 'Öyrənirsən.']]], ['Xoşuma gəlir.', ['Yaxşı.']]] }] },
  ],
  hello: c => c.fuel.now < 6 ? 'Bakın boşdur. Necə gəlib çatdın?' : c.storm ? 'Qapını ört. Tez.' : c.T.stekan ? turnS(c, ['Gəldin. Qapını ört.', 'Çay var. İstəsən.', 'Sol təkərinə bax bir ara. Yumşaqdır.']) : turnS(c, ['Yanacaq?', 'Hə.', 'Sənsən.']),
  tired: c => turnS(c, ['Hələ buradasan?', 'Sayğacı yazıram.']),
  work: pump({
    dol: ['Tax pistoleti. Açdım.', 'Dayan yanında, qapağı unudurlar.'], oldu: ['Doldu. Qapağını bağla.', 'Tamam.'], az: 'Çatdığı qədər. Evə çatmağa bəs edər.', uzaq: 'Maşın hanı? Nasosun yanına gətir.', kofe: 'Qaradır. Başqası yoxdur.', otur: 'Otur. Sobaya toxunma.' }),
  bye: 'Sağ olun.', farewell: c => c.storm ? 'Yavaş.' : turnS(c, ['Hə. Sağ ol.', 'Qapını ört.']),
};
export const TURANE = {
  who: 'Turanə', to: 'Turanəyə', show: 2, bond: ({ T }) => starS(T, ['tanis', 'qisqir', 'lovhe', 'ses', 'boya']),
  first: [
    { id: 'tanis', free: true, steps: () => [
      'Dayan! Mühərriki söndürdün?',
      { ask: [
        ['Söndürdüm.', [['yes', 'Afərin. Uzun yaşayacaqsan.']]],
        ['Bir dəqiqəliyə idi...', ['Məndə bir dəqiqəlik adamların siyahısı var. Uzundur.', ['laugh', 'Qorxma, hirsli deyiləm. Səsim belədir.']]],
      ] },
      'Turanəyəm. Şərq yolunda məndən sonra nə işıq var, nə adam. Ona görə baka burada baxırıq.',
      'Boş bakla buradan heç kim çıxmır. Pulun çatmasa da çıxmır, doldurub buraxıram.',
    ] },
    { id: 'qisqir', lv: 1, free: true, alone: true, when: c => dueS(c, 'ydm2', 2), steps: () => [
      'Gülnar xala deyir, mən müştəriyə qışqırıram. Düzdür?',
      { ask: [
        ['Bir az.', [['laugh', 'Bir az! Nəzakətli uşaqsan. Çox qışqırıram.']]],
        ['Mən eşitməmişəm.', [['laugh', 'Necə eşitməmisən? Yunus dağda eşidir!']]],
      ] },
      'Bir dəfə birinə qışqırmadım. Ayıb olar, dedim. Adam boş bakla çıxıb getdi.',
      'Gecə saat üçdə onu traktorla qardan çıxardıq. Üç barmağı ağarmışdı. Keçdi, amma mən o gecəni unutmadım.',
      ['yes', 'İndi qışqırıram. Ucuz başa gəlir.'],
    ] },
    { id: 'lovhe', lv: 2, free: true, alone: true, when: c => dueS(c, 'ydm2', 3), steps: () => [
      'Lövhəyə baxırsan? Bu, borc dəftəri deyil.',
      { ask: [
        ['Bəs nədir?', ['Yola çıxanlar. Gedəndə yazıram, çatanda silirəm.']],
        ['Adımı gördüm.', [['yes', 'Görərsən. Hər keçəndə yazıram, çatanda silirəm.']]],
      ] },
      'Gülnisə zəng edir, Fidan zəng edir, Yunus zəng edir. Hamısı bir söz deyir: «Keçdi». Mən də silirəm.',
      { ask: [
        ['Silinməyən olub?', ['Bir dəfə səhərə qədər qaldı. Səhər özü gəldi, yuxuya qalmışdı. Elə qışqırdım ki, şüşə titrədi.']],
        ['Bunu bilmirdim.', ['Bilməyə də bilərdin. Mən bilirəm, bəsdir.']],
      ] },
      'Axşam lövhə boş olanda işığı söndürüb gedirəm. Ən sevdiyim lövhə boş lövhədir.',
    ] },
    { id: 'ses', lv: 3, free: true, alone: true, when: c => dueS(c, 'ydm2', 4), steps: () => [
      'Bu gün pıçıldayıram. Səsim getdi.',
      { ask: [
        ['Çay, bal, limon.', ['Hamısını içdim. Dadlıdır, səs yoxdur.']],
        ['Qəribədir, sakitlik.', [['laugh', 'Güllərim də çaşıb. Yarpaqlarını dikəldiblər.']]],
      ] },
      'Mən bir il şəhərdə oxumuşam. Mahnı oxumaq oxumuşam, yəni. Müəllim deyirdi, səsin zala sığmır.',
      'Sonra atam xəstələndi, qayıtdım. O sağaldı, mən qaldım.',
      { ask: [
        ['Peşmansınız?', [['shrug', 'Hərdən, bazar günləri. Sonra biri boş bakla gəlir, keçir.']]],
        ['Burada zal böyükdür.', [['laugh', 'Böyükdür! Qapısı da yoxdur, heç kim yarımçıq çıxa bilmir.']]],
      ] },
      'Çovğunda yolu itirsən, pəncərəni aç. Səsimə gəl.',
    ] },
    { id: 'boya', lv: 4, free: true, alone: true, when: c => dueS(c, 'ydm2', 5), steps: () => [
      'Lövhəyə bax. Yox, aşağı küncə.',
      { ask: [
        ['Adım boya ilə yazılıb.', [['yes', 'Ağ boya. Kamaldan aldım, iki dəfə çəkdim.']]],
        ['Bu, silinmir?', ['Silinmir. Ona görə boya ilə yazmışam.']],
      ] },
      'Təbaşir gəlib-keçənlər üçündür. Sən isə gedib qayıdansan. Hər dəfə yazıb silməyə ehtiyac qalmadı.',
      { ask: [
        ['Çox sağ olun.', ['Sağ olma, çat. Mənə elə o lazımdır.']],
        ['Daha qışqırmayacaqsınız?', [['laugh', 'Qışqıracağam! Boyanın buna dəxli yoxdur.']]],
      ] },
    ] },
  ],
  topics: [
    { id: 'gul', q: 'Bu güllər burada necə yaşayır?', steps: () => ['Danışıram onlarla. Yavaş səslə.', ['laugh', 'Bir dəfə yanlarında müştəriyə qışqırdım, biri üç yarpaq tökdü.']] },
    { id: 'rekord', q: 'Ən boş bakla kim gəlib?', steps: () => ['Mübariz. Bakda bir stəkan qalmışdı.', ['shrug', 'Deyir, hesablamışdım. Dedim, stəkanla hesablama!']] },
    { id: 'elcin', lv: 1, q: 'Elçinlə danışırsınız?', steps: () => ['Hər səhər telefonda. Mən danışıram, o nəfəs alır.', 'Dünən iki söz dedi. Yanacaq gəlib. Bayram kimi idi.'] },
    { id: 'nadir', lv: 2, q: 'Nadir necə adamdır?', steps: () => ['Qızıl uşaqdır. Qarın səsini lentə yazır. Mənə də birini göndərdi.', ['laugh', 'Yarım saat qulaq asdım. Qar idi.']] },
    { id: 'canavar', lv: 3, q: 'Tək qorxmursunuz?', steps: () => ['Bir dəfə canavar gəldi, nasosun yanında dayandı.', 'Dedim, mühərriki söndür!', ['laugh', 'Getdi. Yəqin o da söndürür indi.']] },
  ],
  hello: c => c.fuel.now < 6 ? 'Ürəyim düşdü! Bu bakla hara gedirdin sən?!' : c.storm ? 'Keç içəri! Qapını ört! Bu havada kim yola çıxır?! Otur, isin.' : turnS(c, ['Söndürdün? Söndürdün. Keç.', 'Gəldin! Lövhədən silirəm.', 'Salam! Yavaş deyirəm, görürsən? Çalışıram.']),
  tired: c => turnS(c, ['Get, get, yolun işığını itirmə. Sonra danışarıq.', 'Telefon zəng çalır, kimsə çatıb. Silim gəlim.']),
  work: pump({
    dol: ['Axıra qədər! Yarımçıq bak yoxdur məndə.', 'Siqaret yox, telefon yox. Açdım!'], oldu: ['Doldu! İndi hara istəyirsən get.', 'Bax, belə olar. Qapağı da bağla!'], az: 'Pulu qoy cibinə qalsın bir az. Qalanını mən bilirəm.', uzaq: 'Maşınsız bak doldurum? Gətir, nasosun yanına çək!', kofe: 'Qaynardır! Üfür! Sonra demə, demədi.', otur: 'Otursan olar yox, oturmalısan! Keç sobanın yanına.' }),
  bye: 'Sağ olun, Turanə xanım.', farewell: c => c.storm ? 'Yavaş sür! Eşidirsən?! Yavaş!' : turnS(c, ['Adını yazdım. Çat, silim.', 'Kəmər! Kəməri unutma!']),
};
export const NADIR = {
  who: 'Nadir', to: 'Nadirə', show: 2, bond: ({ T }) => starS(T, ['tanis', 'lent', 'radio', 'duyme', 'gelis']),
  first: [
    { id: 'tanis', free: true, steps: () => [
      'Müştəri! Bir saniyə, papağımı düzəldim.',
      { ask: [
        ['Çoxdan müştəri olmayıb?', ['Çərşənbədən. O da yol soruşurdu.']],
        ['Tələsməyin.', [['laugh', 'Tələsmirəm, sevinirəm. Kənardan oxşayır.']]],
      ] },
      'Mən Nadirəm. Qərbin ən yaxşı yanacaqdoldurmasındasınız. Bir dənədir, amma yenə də.',
      'Gecə-gündüz açığam. Yuxum yüngüldür, zəngim ağır.',
    ] },
    { id: 'lent', lv: 1, free: true, alone: true, when: c => dueS(c, 'ydm3', 2), steps: () => [
      'Sizə bir şey qoyum, qulaq asın. Qulaqlığı taxın.',
      { ask: [
        ['Musiqidir?', ['Yox. Yanvarın üçü, səhər saat altı. Qar yağır.']],
        ['(taxıram)', ['Eşidirsiniz? Yox? Hə, bu hələ sakitlikdir. İndi başlayacaq.']],
      ] },
      'Hər qarın öz səsi var. Quru qar pıçıldayır. Yaş qar çeynəyir. Ən yaxşısı gecə qarıdır, o, nəfəs alır.',
      'Otuz səkkiz lentim var. Birində səhvən asqırmışam, onu da saxlayıram.',
    ] },
    { id: 'radio', lv: 2, free: true, alone: true, when: c => dueS(c, 'ydm3', 3), steps: () => [
      'Radioya bir lent göndərmişdim. Adımı yazmadım.',
      { ask: [
        ['Aylinə?', [['yes', 'Hə. Üstünə yazdım: «Qar, dəqiqə on iki». Vəssalam.']]],
        ['Niyə yazmadınız?', ['Utandım. Adam gül göndərir, mən qar göndərdim.']],
      ] },
      'Bir gecə efirdə dedi: «Naməlum dinləyici, qarınız yaxşı yağır».',
      ['laugh', 'Üç gün gülümsədim. Bir yük maşınına iki dəfə «xoş gəldiniz» demişəm.'],
      { ask: [
        ['Deyimmi ki, sizsiniz?', ['Yox, yox! Naməlum olmaq da gözəldir. Hər kəs ola bilərəm.']],
        ['Yenə göndərin.', [['yes', 'Göndərəcəyəm. Bu dəfə iki dəqiqə.']]],
      ] },
    ] },
    { id: 'duyme', lv: 3, free: true, alone: true, when: c => dueS(c, 'ydm3', 4), steps: () => [
      'Bu bankanı görürsünüz? Buradan keçən bir şey qoyur, qayıdanda götürür. Qayıtmaq üçün bəhanə.',
      'Babanız düymə qoyurdu.',
      { ask: [
        ['Qayıdıb götürürdü?', ['Qayıdırdı, amma götürmürdü. Təzəsini qoyurdu. On bir düymə var.']],
        ['Düymə?!', [['laugh', 'Cibində nə vardısa. Axırda pencəyini sancaqla bağlayırdı.']]],
      ] },
      'İstəsəniz, sizindir.',
      { ask: [
        ['Qoy burada qalsın.', ['Yaxşı. Onda o hələ yoldadır. Mən belə hesablayıram.']],
        ['Mən də birini qoyum.', [['thanks', 'On iki oldu. İndi ikiniz də qayıtmalısınız.']]],
      ] },
    ] },
    { id: 'gelis', lv: 4, free: true, alone: true, when: c => dueS(c, 'ydm3', 5), steps: () => [
      'Bir dəqiqə danışmayın. Lent fırlanır.',
      { ask: [
        ['(susuram)', ['Oldu. Söndürdüm.']],
        ['Nə yazırsınız?', [['laugh', 'İndi sizin «nə yazırsınız» sözünüz də oradadır. Lap yaxşı.']]],
      ] },
      'Qulaq asın. Təkər qarda, qapı, dörd addım, zəng. Bu, sizin gəlişinizdir.',
      'Bütün lentlərimdə qar yağır. Bu birincidir ki, qarın içində kimsə gəlir.',
      ['yes', 'Darıxanda bunu qoyacağam. Siz də yolda darıxsanız, bilin ki, burada həmişə gəlirsiniz.'],
    ] },
  ],
  topics: [
    { id: 'papaq', q: 'Papağınız yaraşır.', steps: () => ['Turanə göndərib. Dedi, qırmızı tax, uzaqdan görünəsən.', ['shrug', 'Dedim, kimə? Dedi, lazım olar.']] },
    { id: 'tek', q: 'Burada darıxmırsınız?', steps: () => ['Darıxıram. Saat dörddən beşə qədər. Sonra keçir.', 'Vaxtını bilirəm deyə o saata təmizlik saxlayıram. Ona görə bura bu qədər təmizdir.'] },
    { id: 'tulku', lv: 1, q: 'Ən qəribə müştəriniz kimdir?', steps: () => ['Tülkü. Hər axşam pəncərədən içəri baxır. Televizorum yoxdur, deməli, mənə baxır.', ['laugh', 'Axşamlar daha maraqlı olmağa çalışıram.']] },
    { id: 'turane', lv: 2, q: 'Turanə sizə də qışqırır?', steps: () => ['Telefonu qolumun uzunluğunda tuturam. Hər sözü aydın eşidilir.', ['yes', 'Ad günümdə də qışqırıb təbrik etdi. Ağladım bir az.']] },
    { id: 'gece', lv: 3, q: 'Gecələr nə edirsiniz?', steps: () => ['İşığı yandırıb yola baxıram. Uzaqda fara görünəndə çaydanı qoyuram.', 'Yarısı dayanmadan keçir. Çayı özüm içirəm, əl edirəm arxalarınca.'] },
  ],
  hello: c => c.fuel.now < 6 ? 'Bakınız boşalıb! Yaxşı ki, bura çatdınız. Yaxşı ki, mən buradayam.' : c.storm ? 'Bu havada gəldiniz? Keçin, keçin. Çaydan artıq üstdədir.' : c.hour >= 22 || c.hour < 6 ? turnS(c, ['Faranızı uzaqdan gördüm. Çay hazırdır.', 'Gecə müştərisi! Ən yaxşı müştəridir.']) : turnS(c, ['Xoş gəldiniz! Xoş gəldiniz. Bir dəfə bəs idi, bilirəm.', 'Siz! Əla. Gəlin, gəlin.', 'Təkərinizin səsindən tanıdım.']),
  tired: c => turnS(c, ['Bayırda külək dəyişdi. Mikrofonu qoyum, qayıdıram.', 'Piştaxtanı silim. Silinib, amma yenə silim.']),
  work: pump({
    dol: ['Buyurun, açdım! Mən saydıqca siz istiləşin.', 'Dərhal! Bu nasosun səsini sevirəm, qulaq asın.'], oldu: ['Doldu. Sonuncu damcını da silkələdim.', 'Hazırdır! Şüşənizi də sildim, pulsuzdur.'], az: 'Narahat olmayın, yola bəs edəcək qədər tökürəm.', uzaq: 'Maşınınız uzaqdadır. Nasosun yanına gətirin, gözləyirəm. Onsuz da gözləyirəm.', kofe: 'Buyurun. Bir az çox tökdüm, gecəniz uzundur.', otur: 'Olar?! Əlbəttə, olar! Hansı lenti qoyum?' }),
  bye: 'Sağ ol, Nadir.', farewell: c => c.storm ? 'Çovğun pisləşsə, qayıdın. İşıq yanılı olacaq.' : turnS(c, ['Yaxşı yol! Arxanızca əl edəcəyəm, baxmaya bilərsiniz.', 'Yenə gəlin. Tez gəlin. Yavaş sürün, amma tez gəlin.']),
};
// ---------- The post office. The fourth and fifth stars are kept for the mission of the letter that was never sent.
// Cards that wait for us at the counter, one a day, each once.
const KART = [
  ['Bakıdan açıqca. Keçmiş iş yoldaşın yazıb.', '«Sənin masana yeni adam gəldi. İkinci gün klaviaturana baxıb ah çəkdi. Ora necədir?»'],
  ['Bankdan. Qalındır, deməli, reklamdır.', '«Hörmətli müştəri, yay tətili üçün kredit!» Şəkildə palma var.'],
  ['Bu, göndərəni olmayan zərfdir. Uşaq xəttidir.', '«Maşınınız qəşəngdir. Siqnal verəndə mən əl edirəm. Siz görmürsünüz.»'],
  ['Kiçik bağlamadır. Keçmiş qonşundan.', '«Gülün bizdə qalıb, sağdır. Yarpağını göndərirəm ki, inanasan.»'],
  ['İş yerindən rəsmi kağız.', '«Otuz bir gün istifadə olunmamış məzuniyyətiniz yanmışdır.» Altında möhür var, çox gözəl möhür.'],
  ['Bunu özüm yazmışam. Oxu, utanma.', '«Hörmətli sürücü. Bu ay heç bir bağlama əzilməyib. Poçt sizə təşəkkür edir. V.»'],
];
export const VEFA = {
  who: 'Vəfa', to: 'Vəfaya', show: 2, bond: ({ T }) => starS(T, ['tanis', 'cirig', 'adsiz']),
  first: [
    { id: 'tanis', free: true, steps: () => [
      'Ayağını sil, sonra salamlaşarıq. Məktub nəmi sevmir.',
      { ask: [
        ['Sildim. Salam.', [['yes', 'Salam! Gördün, iki saniyə çəkdi.']]],
        ['Bu soyuqda şort geyinmisiniz?', [['laugh', 'Poçtalyon isti olur, çünki dayanmır. Mən on ildir dayanmamışam.']]],
      ] },
      'Mən Vəfayam. Poçtun müdiri, poçtalyonu və gözətçisi. Yığıncaqlarımız qısa keçir.',
      'Dağlara yol bağlananda məktublar burada qalır. Maşının var, deyirlər. Bir gün lazım olacaqsan.',
    ] },
    { id: 'cirig', lv: 1, free: true, alone: true, when: c => dueS(c, 'poct', 2), steps: () => [
      'Bu qutuya bax. Küncü cırılıb. Kim belə göndərir?',
      { ask: [
        ['Yolda cırılıb yəqin.', ['Yol günahkar deyil. Lent günahkardır. Bir qat vurublar, bir qat!']],
        ['Kömək edim?', [['yes', 'Buranı tut. Barmağını çək... indi tut. Əla.']]],
      ] },
      'İlk ilim idi. Bir qutu cırıldı, içindən uşaq çəkməsinin bir tayı düşdü. Gecə qarın altında axtardım.',
      { ask: [
        ['Tapdınız?', [['yes', 'Səhərə yaxın. Uşağın ayağına özüm geyindirdim. Böyük gəldi, amma tapılmışdı.']]],
        ['Bir tay üçün bütün gecə?', ['Bir tay heç kimə lazım deyil. Ona görə də ikisi lazımdır.']],
      ] },
      'O vaxtdan hər bağlamanı iki dəfə bağlayıram. Gülürlər. Qoy gülsünlər, çəkmələri cütdür.',
    ] },
    { id: 'adsiz', lv: 2, free: true, alone: true, when: c => dueS(c, 'poct', 3), steps: () => [
      'Qapını ört. Sənə bir şey göstərim, heç kimə göstərməmişəm.',
      'Köhnə şkafı çəkəndə arxasından bu düşdü. Möhürü yoxdur, markası var. Otuz illik markadır.',
      { ask: [
        ['Kimə yazılıb?', ['Ünvan yaşdan silinib. Bircə söz qalıb: «Gözləyirəm».']],
        ['Açmısınız?', [['shrug', 'Yox! Başqasının məktubudur. Otuz il də keçsə, başqasınındır.']]],
      ] },
      'Deməli, otuz ildir kimsə cavab gözləyir, kimsə də elə bilir, cavab vermədilər.',
      { ask: [
        ['Sahibini tapaq.', ['Sən hamının qapısına gedirsən. Qulağın açıq olsun. Hələ tələsmə, mən də köhnə jurnalları vərəqləyirəm.']],
        ['Bəlkə elə yaxşısı belədir?', [['shrug', 'Bəlkə. Amma bunu mən yox, o deməlidir.']]],
      ] },
      'Siyirtmədə saxlayıram. Quru yerdədir.',
    ] },
  ],
  topics: [
    { id: 'mohur', q: 'Bu möhür nə üçündür?', steps: () => ['Tarix üçün. Hər səhər dəyişirəm, ona qədər gün başlamır.', ['laugh', 'Bir dəfə xəstələndim, qəsəbədə iki gün çərşənbə axşamı oldu.']] },
    { id: 'xerite', q: 'Xəritədəki saplar nədir?', steps: () => ['Poçt yolları. Mavi açıqdır, qırmızı çovğunda bağlanır.', 'Balıqçı gölünə sap çatmadı, şərfimdən çəkdim.'] },
    { id: 'kohne', lv: 1, q: 'İndi də məktub yazırlar?', steps: () => ['Yazırlar. Telefonda «yaxşıyam» deyirlər, məktubda düzünü.', { ask: [['Siz oxuyursunuz?', [['laugh', 'Oxumuram! Zərfin ağırlığından bilinir. Ağırdırsa, düzünü yazıb.']]], ['Gözəl deyirsiniz.', ['On ildir bunu deyirəm, ilk dəfə kimsə bəyəndi.']]] }] },
    { id: 'telefon', lv: 1, q: 'Köşkdəki telefon işləyir?', steps: () => ['İşləyir. Gülnisə kənddən enəndə oradan oğluna zəng edir. Cib telefonu var, amma köşkə inanır.', ['shrug', 'Qapını bağlayır, biz hamımız eşidirik.']] },
    { id: 'maas', lv: 2, q: 'Heç kimə məktub yazmısınız?', steps: () => ['Hər il özümə bir açıqca yazıram. Yanvarda atıram, yazda gəlib çatır.', ['laugh', 'Gecikməyə görə şikayət də yazmışam. Baxırıq.']] },
  ],
  hello: c => c.job === 'from' ? 'Hazırdır! Piştaxtadadır, möhürü hələ nəmdir.' : c.storm ? 'Yollar qırmızı sapdır bu gün. Otur, çıxma.' : turnS(c, ['Ayağını sildin? Əla. Salam!', 'Gəldin! Bu gün bir zərf səndən də tez gəlib.', 'Salam. Bir saniyə, bu düyünü bitirim.']),
  tired: c => turnS(c, ['İndi çeşidləyirəm, fikrim qarışar. Bir az sonra gəl.', 'Sayıram: on yeddi, on səkkiz... sonra danışarıq.']),
  work: c => { const n = c.T.kart || 0, L = [jobS(c, YUKS.poct)]; if (c.T.tanis && !today(c) && n < KART.length) L.push({ t: 'Mənə nəsə gəlib?', again: true, steps: [{ run: x => { came(x); x.T.kart = n + 1; } }, KART[n][0], KART[n][1]] }); return L; },
  bye: 'Sağ olun, Vəfa xanım.', farewell: c => c.storm ? 'Yavaş get. Sən bağlama deyilsən, səni ikiqat bağlaya bilmirəm.' : turnS(c, ['Yaxşı yol! Küncləri əzmə.', 'Sağ ol. Qapını ört, kağızlar uçur.']),
};
// ---------- The clothes shop: four warm things, each bought once, and a stove to dry by
const GEY = {
  papaq: ['Yun papaq', ['İyirmi beş manat. Qulağını örtür, fikrini örtmür.', 'Anam toxuyub. Üstündəki topa görə sifariş ayrıca gəlir.'], 'Gözəl! İndi başın da evdədir.'],
  serf: ['Toxunma şərf', ['Otuz manat. Xardal rəngi, qarda uzaqdan görünür.', 'İki dəfə dola, üçüncüyə ehtiyac yoxdur. Üçüncü dəfə boğur.'], 'Bax belə. Bir ucu arxada, bir ucu qabaqda. Külək çaşacaq.'],
  cekme: ['Qış çəkməsi', ['Yetmiş manat. İçi qoyun yunudur, altı buzda sürüşmür.', 'Ayaq isti olanda adam tələsmir. Tələsməyən yıxılmır.'], 'Yeri bir az. Cırıldayır? Yaxşı çəkmə ilk gün cırıldayır.'],
  palto: ['Qoyun dərisi palto', ['Yüz qırx manat. Mağazanın ən yaxşı şeyidir, gizlətmirəm.', 'Bunu bir qış tikmişəm. Cibləri dərindir, içinə termos yerləşir.'], 'Çiyinləri düz oturdu... Bilirdim. Səni görən kimi bu paltonu qırağa qoymuşdum.'],
};
const geyS = c => {
  const left = Object.keys(GEY).filter(k => !c.G.wear?.[k]), P = { papaq: 25, serf: 30, cekme: 70, palto: 140 }; if (!left.length || !c.T.tanis) return null;
  const one = k => [...GEY[k][1], { ask: [...(c.G.money >= P[k] ? [[`Götürürəm, ${P[k]} manat.`, [{ run: x => x.wear(k) }, ['yes', GEY[k][2]]]]] : []), [c.G.money >= P[k] ? 'Fikirləşim.' : 'Hələ pulum çatmır.', ['Tələsmə. Asılqanda qalır, üstünə adını yazıram.']]] }];
  return { t: 'İsti bir şey axtarıram.', again: true, steps: [turnS(c, ['Düz yerə gəlmisən. Nədən başlayaq?', 'Gözəl. Dayan, baxım sənə... Hə. Nə istəyirsən?']), { ask: [...left.slice(0, 4).map(k => [`${GEY[k][0]}, ${P[k]} manat`, one(k)])] }] };
};
export const KENAN = {
  who: 'Kənan', to: 'Kənana', show: 2, bond: ({ T }) => starS(T, ['tanis', 'duyme', 'guzgu', 'olcu', 'yamaq']),
  first: [
    { id: 'tanis', free: true, steps: () => [
      'Dayan, tərpənmə... Yaxşı sviterdir. Rombları əllə toxunub.',
      { ask: [
        ['Nənəm toxuyub.', [['yes', 'Bilinir. Sol qolunda bir ilmə qaçıb, düzəltməyib. Deməli, tələsib ki, tez geyinəsən.']]],
        ['Şəhərdən almışam demək istəyirdim.', [['laugh', 'Demə. Şəhərdə belə şey satmırlar, satsalar, qiymətini deməzlər.']]],
      ] },
      'Mən Kənanam. Geyim satıram, düymə tikirəm, adamlara güzgüdə yalan demirəm.',
      'Amma bu sviterlə qışı çıxmazsan. Burada soyuq adamın əvvəl boynunu tapır.',
    ] },
    { id: 'duyme', lv: 1, free: true, alone: true, when: c => dueS(c, 'geyim', 2), steps: () => [
      'Cibində düymə var? Yerdən tapdığın, tullamadığın?',
      { ask: [
        ['Bir dənə var, deyəsən.', [['thanks', 'Ver! Bilirdim. Yaxşı adamın cibində düymə olur.']]],
        ['Niyə soruşursunuz?', ['Hər kəsin itən düyməsi başqasının cibindədir. Mən onları tanış edirəm.']],
      ] },
      'Bankada üç yüz on altı düymə var. Hərəsinin yanında kağız: kim, haçan, hansı paltodan.',
      ['laugh', 'Keçən həftə Əjdər dayı pencəyinin düyməsini burada tapdı. Doqquz il sonra. Pencək artıq yox idi.'],
      { ask: [
        ['Bəs nə etdi?', ['Düyməni götürdü. Dedi, pencəyi tikdirmək asandır, düyməni tapmaq çətin idi.']],
        ['Nadirdə də düymə bankası var.', ['Bilirəm. Hərdən dəyişirik. O, mənə mis verir, mən ona hekayə.']],
      ] },
    ] },
    { id: 'guzgu', lv: 2, free: true, alone: true, when: c => dueS(c, 'geyim', 3), steps: () => [
      'Güzgünün qabağında dur. Yox, çiyinlərini düzəltmə. Necə gəlmisən, elə dur.',
      { ask: [
        ['Yorğun görünürəm.', ['Yorğun yox. Gələndə boz idin. İndi yanaqların qırmızıdır.']],
        ['Bu, mənəm?', [['yes', 'Sənsən. Kostyumun içindəki başqası idi.']]],
      ] },
      'Mən şəhərdə vitrin bəzəyirdim. Böyük mağaza, böyük şüşə. Manekenləri hər gün geyindirirdim.',
      'Bir axşam baxdım, şüşədə maneken var, mən varam, ikimiz də eyni dururuq.',
      { ask: [
        ['Sonra nə etdiniz?', [['shrug', 'Manekeni götürüb çıxdım. Pəncərədəki odur. Adı Cəfərdir.']]],
        ['Mən də belə çıxmışam.', ['Bilirəm. Çiyinlərindən. Birinci gün hələ stulda oturan kimi yeriyirdin.']],
      ] },
    ] },
    { id: 'olcu', lv: 3, free: true, alone: true, when: c => dueS(c, 'geyim', 4), steps: () => [
      'Qolunu qaldır. Ölçü götürürəm. Soruşma, sadəcə qaldır.',
      { ask: [
        ['(qolumu qaldırıram)', ['Hə... belə. Altmış iki.']],
        ['Mən heç nə sifariş verməmişəm.', [['laugh', 'Sən verməmisən. Qolunu qaldır.']]],
      ] },
      'Köhnə dəftərdə bir ölçü var. Məndən əvvəlki dərzi yazıb. Çiyin qırx səkkiz, qol altmış iki. Yanında ad: babanın adı.',
      { ask: [
        ['Mənimki neçədir?', ['Çiyin qırx səkkiz. Qol altmış iki.']],
        ['(susuram)', ['Üç dəfə ölçdüm. Eynidir.']],
      ] },
      ['yes', 'Ona bir pencək tikilibmiş. Kağızda yazıb: «Dar olmasın, nəvəni qucağa alır».'],
    ] },
    { id: 'yamaq', lv: 4, free: true, alone: true, when: c => dueS(c, 'geyim', 5), steps: () => [
      'Gəldin. Gözünü yum. Yaxşı, yumma, onsuz da tikişi görəcəksən.',
      'Bu parça babanın pencəyindəndir. Nənən gətirdi. Dedi, sandıqda yatır, qoy gəzsin.',
      { ask: [
        ['Nə tikmisiniz?', ['Yamaq. Sənin qolunun içinə, ürək tərəfə. Çöldən görünmür.']],
        ['Nənəm sizə gəlmişdi?', ['Üç dəfə. Birincidə çay içdi, ikincidə susdu, üçüncüdə parçanı verdi.']],
      ] },
      'Sol qolunda qaçan ilməyə də toxunmadım. Nənən xahiş etdi. Dedi, onu tanıyıram.',
      { ask: [
        ['Nə deyim bilmirəm.', [['shrug', 'Demə. Gey, get, əyninə yaraşır.']]],
        ['Çox sağ olun, Kənan.', [['thanks', 'Sağlıqla geyin. Bu sözü hər gün deyirəm, bu gün ilk dəfə düz yerinə düşdü.']]],
      ] },
    ] },
  ],
  topics: [
    { id: 'maneken', q: 'Pəncərədəki maneken kimdir?', steps: () => ['İşçimdir. Səhər birinci gəlir, axşam axırıncı gedir.', ['laugh', 'Çay içmir. Maaş da istəmir. Bir az soyuqdur, amma dinləyir.']] },
    { id: 'reng', q: 'Mənə hansı rəng yaraşır?', steps: () => ['Yaşıl. Səndə artıq var.', { ask: [['Qırmızı?', ['Qırmızı qar üçündür. Səni axtaranda.']], ['Qara?', [['shrug', 'Qaranı şəhərdə geyinmisən, bəsdir.']]]] }] },
    { id: 'vefa', lv: 1, q: 'Vəfa həmişə şortda gəzir?', steps: () => ['Ona üç dəfə şalvar tikmişəm. Üçünü də kəsib şort elədi.', ['laugh', 'Qalan parçadan zərf kisəsi tikdi. Acığım tuta bilmədi.']] },
    { id: 'rovsen', lv: 2, q: 'Ən çətin müştəri kimdir?', steps: () => ['Rövşən. «Necədir?» soruşuram, «Hə» deyir. «Dardır?» soruşuram, yenə «Hə».', 'Axırda özüm geyinib baxdım. Dar idi.'] },
    { id: 'baki', lv: 3, q: 'Şəhər üçün darıxırsınız?', steps: () => ['İşıqlar üçün. Axşam yağışda vitrinlər asfalta düşür, bilirsən?', 'Burada qara düşür. Yaxşıdır. Sadəcə, kimsə gərək işığı yandırsın.'] },
  ],
  hello: c => c.G.warm < 40 ? 'Dodaqların göydür! Keç sobanın yanına, söz sonra.' : c.storm ? 'Bu havada çöldə yalnız Cəfər dayana bilər, o da şüşənin arxasında. Keç.' : Object.keys(c.G.wear || {}).length > 2 ? 'Bax, belə! İndi qışa sən baxırsan, qış sənə yox.' : turnS(c, ['Salam. Yaxandakı qarı silkələ, bax... indi yaxşıdır.', 'Gəl, gəl. Güzgü də səni gözləyir.', 'Salam! Çiyinlərin bu gün yüngüldür.']),
  tired: c => turnS(c, ['İynə ağzımdadır, danışa bilmirəm.', 'Bu tikişi bitirim, yoxsa əyri gedəcək.']),
  work: c => [geyS(c), c.T.tanis && !today(c) ? { t: 'Üstümü sobada quruda bilərəm?', again: true, steps: [{ run: x => { came(x); x.G.warm = 100; x.G.cozy = Math.max(x.G.cozy || 0, 1); } }, turnS(c, ['Əlbəttə. Sobanın yanında dur, əlcəkləri də ipdən as.', 'Ver, asım. On dəqiqəyə quruyur. Bu vaxt düyməni də möhkəmlədirəm.', 'Keç. Soba mağazanın ən yaxşı geyimidir.'])] } : null],
  bye: 'Sağ olun, Kənan.', farewell: c => c.storm ? 'Yaxanı qaldır. Külək boyundan başlayır.' : turnS(c, ['Sağlıqla get. Boynunu ört.', 'Sağ ol. Cəfərə də əl elə.']),
};
// ---------- The university and the dormitory: Zahid, Ulduz and Orxan share one hall, Səfər keeps the keys
// a small thing once a day, each of them told once
const daily = (c, q, k, L) => { const n = c.T[k] || 0; return c.T.tanis && !today(c) && n < L.length ? { t: q, again: true, steps: [{ run: x => { came(x); x.T[k] = n + 1; } }, ...L[n]] } : null; };
const GOY = { clear: 'açıq hava', snow: 'qar', fog: 'duman', storm: 'çovğun', rain: 'yağış', sleet: 'sulu qar' };
// Fourth and fifth stars wait for the mission under the ice.
export const ZAHID = {
  who: 'Zahid', to: 'Zahidə', show: 2, bond: ({ T }) => starS(T, ['tanis', 'nuve', 'sual']),
  first: [
    { id: 'tanis', free: true, steps: () => [
      'Bir saniyə. Gözlüyüm itib, sizi görə bilmirəm.',
      { ask: [
        ['Alnınızdadır, professor.', [['laugh', 'Hə! Budur. Hər gün itir, hər gün eyni yerdən çıxır.']]],
        ['Mən də axtarım.', ['Lazım deyil, tapdım. Alnımda imiş. Nəzəri olaraq, ora birinci baxmaq lazım idi.']],
      ] },
      'Mən Zahidəm. Buzlaqları öyrənirəm. Otuz ildir onlarla danışıram, yavaş cavab verirlər.',
      'Bütün universitet bu binadır. Zalda bir professor, iki tələbə və bir piano var.',
    ] },
    { id: 'nuve', lv: 1, free: true, alone: true, when: c => dueS(c, 'universitet', 2), steps: () => [
      'Bura yaxın gəlin. Yox, nəfəs almayın üstünə. Bu, buz nüvəsidir.',
      { ask: [
        ['İçində zolaqlar var.', [['yes', 'Hər zolaq bir ildir. Nazik olan quraq il, qalın olan qarlı.']]],
        ['Adi buza oxşayır.', ['Kitab da adi kağıza oxşayır. Gərək oxuyasan.']],
      ] },
      'Burada, baxın, tünd xətt. Bir yay meşə yanıb. Külü qalıb. Kənddə heç kim xatırlamır, buz xatırlayır.',
      { ask: [
        ['Mən doğulan il hansıdır?', ['Yuxarıdan... təxminən bura. Qalın zolaqdır. Siz doğulanda çox qar yağıb.']],
        ['Əriyəndə nə olur?', ['Yaddaşını itirir. Ona görə tələsirəm. Yavaş görünürəm, amma tələsirəm.']],
      ] },
    ] },
    { id: 'sual', lv: 2, free: true, alone: true, when: c => dueS(c, 'universitet', 3), steps: () => [
      'Sizə bir sual verim? Alim kimi yox, qoca kimi.',
      { ask: [
        ['Buyurun.', ['Tələbə idim, göldə bir ölçü apardım. «Buz qalındır» yazdım. Tələsirdim, üç yerdə ölçməli idim, birində ölçdüm.']],
        ['Çətin sualdır?', [['shrug', 'Sualı asandır. Tələbə vaxtı göldə bir ölçü apardım. Üç yerdə lazım idi, birində apardım.']]],
      ] },
      'Ertəsi gün oradan bir maşın keçdi. Keçdi, heç nə olmadı. Sahilə çıxanda arxasında buz çatladı.',
      'Qırx ildir o çatın səsini eşidirəm. Mənə kim deyər, bu, səhv sayılır, ya yox?',
      { ask: [
        ['Səhvdir. Amma düzəltmisiniz.', [['yes', 'Hə. O gündən hər yeri üç dəfə ölçürəm. Yatağımı da.']]],
        ['Maşın keçib, professor.', ['Keçib. Mən isə hələ oradayam. Yaxşı, çaya keçək.']],
      ] },
    ] },
  ],
  topics: [
    { id: 'buz', q: 'Göldə maşınla getmək olar?', steps: () => ['Buz səs verirsə, sağdır. Susursa, qorxun.', ['shrug', 'Adamlar da belədir, amma bunu məqalədə yazmadılar.']] },
    { id: 'qlobus', q: 'Qlobus niyə yapışdırılıb?', steps: () => ['Orxan avtostopla hara gedəcəyini göstərirdi. Çox həvəslə göstərdi.', ['laugh', 'İndi Afrika bir az şimaldadır.']] },
    { id: 'aylin', lv: 1, q: 'Meteostansiya ilə işləyirsiniz?', steps: () => ['Aylin mənə hər gün rəqəm göndərir. Bir dəfə «yaxşıyam» da yazmışdı, cədvələ saldım.', 'Sonra sildim. Ölçü vahidi yox idi.'] },
    { id: 'piano', lv: 2, q: 'Piano kimindir?', steps: () => ['Universitetin. Axşamlar kimsə çalır, pəncərələr bağlı olanda.', ['shrug', 'Kim olduğunu bilirəm. Alim hər bildiyini yazmır.']] },
  ],
  hello: c => c.storm ? 'Maraqlı havadır! Yəni pis havadır. Bağışlayın, mənim üçün eyni sözdür.' : turnS(c, ['Salam. Oturun, kitabı da götürün stuldan... ya da hər ikinizə yer var.', 'Hə, gəldiniz. Yoxsa dünən idi?', 'Salam! Çayımı hara qoyduğumu görməmisiniz ki?']),
  tired: c => turnS(c, ['Hesablayıram, rəqəm başımdan çıxar. Bir az sonra.', 'Bir dəqiqə. Mənim dəqiqəm buzlaq dəqiqəsidir, bağışlayın.']),
  work: c => c.T.tanis && !today(c) ? { t: 'Hava dəyişəcək?', again: true, steps: [{ run: came }, (w => { const h = Math.max(1, Math.round(w[0][1])); return w[1] ? `Barometr deyir: təxminən ${h} saata ${GOY[w[1][0]] || 'dəyişkən hava'}.` : 'Barometr susur. Deməli, hələ belə qalacaq.'; })(c.G.wx), turnS(c, ['Dizim də eyni şeyi deyir. Elmdə buna iki müstəqil mənbə deyilir.', 'Səhv etsə, mənə yox, barometrə deyin. O, xaricidir.', 'Yola çıxanda termosu unutmayın. Mən həmişə unuduram, oradan bilirəm.'])] } : null,
  bye: 'Sağ olun, professor.', farewell: c => c.storm ? 'Qalın bir az. Buzlaq gözləyir, yol da gözləyər.' : turnS(c, ['Sağ olun. Qapı o biri tərəfdədir... yox, düz gedirsiniz.', 'Yaxşı yol. Yavaş. Yavaşlıq elmi üsuldur.']),
};
// One for each clear night; the fifth star is kept for the hill and the old observatory.
const GOYLER = [
  ['Böyük Ayı. Çömçəyə oxşayır, nənən də ona «Çömçə» deyəcək, mərc gəlirəm.', 'Ucundakı iki ulduzdan düz xətt çək, Qütb ulduzuna çatırsan. Yolu itirsən, şimal oradadır.'],
  ['Orion. Üç ulduz bir sırada, kəmər kimi. Qışın ən səliqəli adamıdır.', 'Sol çiynindəki qırmızı ulduz qocadır. Partlasa, gündüz də görəcəyik. Mən hər səhər yoxlayıram.'],
  ['Ülkər. Kiçik topadır, barmaqla örtmək olur. Çoxu altı ulduz sayır.', 'Yeddincini görən göz yaxşı gözdür. Say, sonra mənə de. Aldatma.'],
  ['Kassiopeya. Göydə böyük bir M hərfi. Tərs dönəndə W olur, ona görə iki dildə yazılıb.', 'Bu, zarafat idi. Orxan gülmüşdü. Bir az.'],
  ['Bu axşam planet var: Yupiter. Titrəmirsə, planetdir. Ulduz titrəyir, çünki uzaqdan gəlib yorulub.', 'Elmi səbəb havadır. Amma mən birincini daha çox sevirəm.'],
  ['Süd yolu. Lampaları söndür, on dəqiqə gözlə, göz öyrəşsin.', 'Şəhərdə onu görmək olmur. Sən illərlə altında yaşamısan, sadəcə işıqdan görməmisən.'],
];
export const ULDUZ = {
  who: 'Ulduz', to: 'Ulduza', show: 2, bond: ({ T }) => starS(T, ['tanis', 'xerite', 'ad', 'mektub']),
  first: [
    { id: 'tanis', free: true, steps: () => [
      'Ehtiyatlı! Ayağının altında Andromeda var. Xəritədir, quruyur.',
      { ask: [
        ['Bağışla, görmədim.', [['laugh', 'Eybi yox. İki milyon il gözləyib, bir ayaqqabıya dözər.']]],
        ['Hamısını sən çəkmisən?', [['yes', 'Hə. Üçünü səhv, birini düz. Düzünü yuxarı asmışam.']]],
      ] },
      'Mən Ulduzam. Həqiqətən adım belədir. Birinci kurs, astronomiya. Anam deyir, günah özündədir.',
      'Gecə oyaq oluram, səhər dərsdə yatıram. Professor görmür, çünki gözlüyü alnındadır.',
    ] },
    { id: 'xerite', lv: 1, free: true, alone: true, when: c => dueS(c, 'ulduz', 2), steps: () => [
      'Bu xəritədə boş yer görürsən? Bilərəkdən boşdur.',
      { ask: [
        ['Orada ulduz yoxdur?', ['Var! Hələ özüm görməmişəm. Görmədiyimi çəkmirəm.']],
        ['Kitabdan köçürə bilərsən.', [['shrug', 'Onda kitabın xəritəsi olar. Mənə öz gözümünkü lazımdır.']]],
      ] },
      'Yüz qırx iki ulduz görmüşəm. Hərəsinin yanında tarix var, bir də nə geyindiyim.',
      { ask: [
        ['Niyə geyim?', ['Soyuğu xatırlamaq üçün. Üç cüt corab, minus iyirmi, Veqa. Unudulmur.']],
        ['Mən birini tapsam?', [['yes', 'Mənə de. Tarixi və corabın sayını da.']]],
      ] },
    ] },
    { id: 'ad', lv: 2, free: true, alone: true, when: c => dueS(c, 'ulduz', 3), steps: () => [
      'Dünən kənddən zəng etdilər. Atam soruşur: «Ulduza baxmaqdan çörək çıxır?»',
      { ask: [
        ['Nə cavab verdin?', [['shrug', 'Dedim, xətt pisdir. Xətt əla idi.']]],
        ['Çıxır?', ['Hələ yox. Kitabxanada kitab düzürəm, ondan çıxır.']],
      ] },
      'Adımı o qoyub, bilirsən? Mən doğulan gecə işıqlar sönüb. Atam məni pəncərəyə tutub ki, üzümü görsün.',
      'Deyir, üzünü görmədim, arxandakı göyü gördüm. Ona görə Ulduz.',
      { ask: [
        ['Ona bunu xatırlat.', ['...Hə. Zəng edib bunu deyəcəyəm. Xətt yaxşı olanda.']],
        ['O, səni başa düşür.', [['yes', 'Yəqin. Sadəcə, çörəklə deyir.']]],
      ] },
    ] },
    { id: 'mektub', lv: 3, free: true, alone: true, when: c => dueS(c, 'ulduz', 4), steps: () => [
      'Atam gəlmişdi! Qardan keçib, iki avtobusla. Əlində çörək.',
      { ask: [
        ['Çörək?', [['laugh', 'Çörək! Dedi, budur, çıxdı çörək. Zarafatı yol boyu hazırlayıb.']]],
        ['Teleskopa baxdı?', [['yes', 'Baxdı. Səsi çıxmadı. Sonra dedi: «Bu, o gecəki göydür».']]],
      ] },
      'Yüz qırx üçüncü ulduzu o tapdı. Xəritəyə yazmışam: atam, papaqsız, bir cüt corab.',
      { ask: [
        ['Boş yer azaldı.', ['Bir nöqtə. Amma ən yaxşı nöqtə.']],
        ['Sənə görə sevindim.', [['thanks', 'Sən dedin axı, zəng et. Yəni demədin, amma üzündə yazılmışdı.']]],
      ] },
      'Yuxarıda köhnə bir rəsədxana var. Qapısı qarla bağlıdır. Yaza yaxın sənə göstərəcəyəm.',
    ] },
  ],
  topics: [
    { id: 'teleskop', q: 'Teleskop nəyi göstərir?', steps: () => ['Gecə Ayı, gündüz Gülnar xalanın bacasını. Düşbərə günü birinci mən bilirəm.', ['laugh', 'Elm faydalı olmalıdır.']] },
    { id: 'yuxu', q: 'Nə vaxt yatırsan?', steps: () => ['Buludlu gecələrdə. Bu qış az yatmamışam, yəni hava pisdir.', { ask: [['Özünə fikir ver.', ['Verirəm. Cibimdə peçenye var.']], ['Mən də gecə sürürəm.', ['Bilirəm, fənərlərini görürəm. Xəritədə səni çəkə bilmirəm, tərpənirsən.']]] }] },
    { id: 'sefer', lv: 1, q: 'Komendant gec gəlməyə icazə verir?', steps: () => ['Gecə on birdə fit çalır. Mən əl edirəm, o, jurnala «göydədir» yazır.'] },
    { id: 'meteor', lv: 2, q: 'Düşən ulduza arzu tutursan?', steps: () => ['O, ulduz deyil, qum boyda daşdır.', ['shrug', 'Tuturam. Qum da eşidə bilər.']] },
    { id: 'aylin', lv: 2, q: 'Aylini tanıyırsan?', steps: () => ['Radiodan. Hərdən gecə «bulud yarım saata açılır» deyir. Başqa heç kimə lazım olmayan cümlədir.', 'Bilirəm ki, mənə deyir.'] },
  ],
  hello: c => c.storm ? 'Üç gecədir göy bağlıdır. Mən yatmışam, tanıya bilmirəm özümü.' : c.hour >= 19 || c.hour < 5 ? 'Yavaş danış, gözüm qaranlığa öyrəşir. Salam!' : turnS(c, ['Salam! Əsnəyirəm, sən də indi əsnəyəcəksən. Gör?', 'Hə, gəl! Qələmi görməmisən? Saçımdadır, tapdım.', 'Salam! Bu gün xəritəyə bir nöqtə də qoymuşam.']),
  tired: c => turnS(c, ['İndi sayıram, qarışar. Bir azdan gəl.', 'Mürəkkəb quruyana kimi danışmıram, üfürülür.']),
  work: c => daily(c, 'Bu axşam göydə nəyə baxım?', 'goy', GOYLER),
  bye: 'Sağ ol, Ulduz.', farewell: c => c.storm ? 'Yavaş sür. Buludun üstündə hamısı yerindədir, narahat olma.' : turnS(c, ['Yolda hərdən yuxarı bax. Amma əyləcdən sonra.', 'Sağ ol! Andromedanın üstündən keçmə.']),
};
// Campus FM before it is on the air; the fifth star is its first evening.
const EFIR = [
  ['Yaxşı, yazıram! Sual: səhər yola çıxanda birinci nə edirsən?', { ask: [['Maşını isidirəm.', ['«Səbirli sürücü.» Yazdım. Gözəl başlıqdır.']], ['Qəhvə içirəm.', [['laugh', '«Səmimi sürücü.» Bu daha çox dinlənəcək.']]]] }],
  ['Mikrofon yoxlanışı! De: «Qar, qar, qar».', { ask: [['Qar, qar, qar.', [['yes', 'Əla! Səsin radio üçündür. Üzün də pis deyil, amma radioda lazım olmur.']]], ['Bunu demək məcburidir?', ['Dedin artıq, yazıldı. Qar sözü çıxmadı, amma təbii alındı.']]] }],
  ['Rubrika: «Yolda tapılan şey». Son dəfə nə tapmısan?', { ask: [['Bir tay əlcək.', ['Elan edəcəyəm! Sol, ya sağ? Yaxşı, deyərəm: biri.']], ['Özümü.', ['...Bunu axıra saxlayıram. Musiqi də qoyacağam altına.']]] }],
  ['Dinləyici sualı. Yəni mənim sualım: qorxanda nə edirsən?', { ask: [['Yavaşlayıram.', [['yes', 'Mən də! Fərqi odur ki, mən piyadayam.']]], ['Radionu açıram.', ['Deməli, tez başlamalıyam. Adam qorxur axı.']]] }],
  ['Reklam lazımdır. «Ocaq» üçün nə deyək?', { ask: [['Düşbərə qaynardır.', ['Qısa və doğru. Gülnar xala pulunu düşbərə ilə verəcək.']], ['Gəl, üşümə.', [['yes', 'Oho. Bunu divara da yazmaq olar.']]]] }],
  ['Axırıncı sual. Birinci verilişdə hansı mahnı çalsın?', { ask: [['Sakit bir şey.', ['Qar kimi. Başa düşdüm.']], ['Yol mahnısı.', ['Yazdım. Birinci mahnını sən seçmisən, heç kimə demə.']]] }],
];
export const ORXAN = {
  who: 'Orxan', to: 'Orxana', show: 2, bond: ({ T }) => starS(T, ['tanis', 'barmaq', 'ev', 'dalga']),
  first: [
    { id: 'tanis', free: true, steps: () => [
      'Dayan! Səni tanıyıram. Yəni maşınını tanıyıram! İki dəfə yanımdan keçmisən.',
      { ask: [
        ['Əl etmisən?', ['Etmişəm. Çovğun idi, mən də ağ papaqda idim. Öz səhvimdir.']],
        ['Saxlamalı idim.', [['yes', 'Növbəti dəfə. Mən gözləməyi bacarıram, peşəmdir.']]],
      ] },
      'Mən Orxanam. Avtostopla gəzirəm, arada oxuyuram. Professor deyir, əksinə olmalıdır.',
      'Bel çantamı çıxarmıram. Heç vaxt bilmirsən, kim hara gedir.',
    ] },
    { id: 'barmaq', lv: 1, free: true, alone: true, when: c => dueS(c, 'orxan', 2), steps: () => [
      'Bilirsən avtostopda ən vacib şey nədir? Baş barmaq deyil.',
      { ask: [
        ['Səbir?', ['Yaxındır. Amma yox.']],
        ['Yaxşı hava?', [['laugh', 'Burada? Yox.']]],
      ] },
      'Hekayə! Sürücü səni pulsuz aparır, sən ona yol boyu hekayə verirsən. Dürüst ticarətdir.',
      'Mübariz iki saat susdu. Axırda «balıqdan danış» dedi. Mən balıqdan heç nə bilmirdim!',
      { ask: [
        ['Nə danışdın?', [['laugh', 'Uydurdum. Balığın adı Kərim idi. İndi məni görəndə Kərimi soruşur.']]],
        ['Düşürtmədi?', ['Yox. Üstəlik çörəyini böldü. Yaxşı adamdır, səssiz radiodur.']],
      ] },
    ] },
    { id: 'ev', lv: 2, free: true, alone: true, when: c => dueS(c, 'orxan', 3), steps: () => [
      'Əlli iki maşına minmişəm. Dəftərdə hamısı var. Sonuncu sətirə bax.',
      { ask: [
        ['Boşdur.', ['Boşdur. Bilirsən niyə? Birinci dəfədir, hara getmək istədiyimi bilmirəm.']],
        ['Əlli üçüncü mənəm?', [['yes', 'Yerini saxlamışam. Amma bu dəfə hara deyim, bilmirəm.']]],
      ] },
      'Mən hər yerdən gedirdim. Uşaqlıqda beş dəfə köçmüşük. Gedən olmaq qalandan asan idi.',
      'Burada isə Səfər kapitan açarın üstünə adımı yazıb. Karandaşla yox. Həkk edib.',
      { ask: [
        ['Xoşuna gəlir?', [['shrug', 'Qorxuram. Xoşuma gəlir. İkisi də.']]],
        ['Açar getməyə mane olmur.', ['...Hə. Açarla gedən qayıdır. Bunu dəftərə yazıram.']],
      ] },
    ] },
    { id: 'dalga', lv: 3, free: true, alone: true, when: c => dueS(c, 'orxan', 4), steps: () => [
      'Dinlə. Yox, mənə yox. Cızıltıya. Eşidirsən?',
      { ask: [
        ['Xışıltı eşidirəm.', [['yes', 'O xışıltı mənimdir! Öz dalğamdır. Dünən gecə tutdum.']]],
        ['Xarabdır?', [['laugh', 'Xarab deyil, yenidir! Yeni radio əvvəl xarab kimi səslənir.']]],
      ] },
      'Aylin tezliyi verdi, Nadir köhnə ötürücünü, Kamal anten üçün borunu. Mənə bircə danışmaq qalır.',
      { ask: [
        ['Adı nə olacaq?', ['Kampus FM. «Yoldakılar üçün.» Çünki qalanlar da bir vaxt yolda olub.']],
        ['Həyəcanlısan?', [['yes', 'Əlim əsir. Əlli iki yad adamla danışmışam, mikrofonla danışa bilmirəm.']]],
      ] },
      'Efir hələ bu zaldan o yana çatmır. Çatanda radionu aç. Birinci sözü sənə deyəcəyəm.',
    ] },
  ],
  topics: [
    { id: 'canta', q: 'Çantada nə var?', steps: () => ['Yuxu tutqacı, üç corab, lampa, bir daş.', { ask: [['Daş nə üçündür?', ['İlk getdiyim yerdəndir. Ağırdır, atmıram. Hər səfərdə peşman oluram.']], ['Yaxşı yığmısan.', [['laugh', 'Təcrübə. Birinci dəfə ütü götürmüşdüm.']]]] }] },
    { id: 'uzaq', q: 'Ən uzaq hara getmisən?', steps: () => ['Dənizə. Üç gün, yeddi maşın, bir toyuq furqonu.', ['shrug', 'Toyuqlar yaxşı dinləyicidir. Hekayəni kəsmirlər.']] },
    { id: 'ulduz', lv: 1, q: 'Ulduzla dostsunuz?', steps: () => ['O, yuxarı baxır, mən yola. Birlikdə gedəndə ikimiz də yıxılırıq.', 'Amma heç vaxt azmırıq.'] },
    { id: 'nerd', lv: 1, q: 'Nərd oynayırsan?', steps: () => ['Yataqxanada məni hamı udur. Komendant bir dəfə ayaqüstə uddu, çay süzə-süzə.'] },
    { id: 'imtahan', lv: 2, q: 'İmtahanlar necədir?', steps: () => ['Coğrafiyadan əla. Hər yerdə olmuşam.', ['shrug', 'Kimyadan zəif. Oraya maşın getmir.']] },
  ],
  hello: c => c.storm ? 'Bu havada mən də yola çıxmıram. Mən! Otur, hekayə var.' : turnS(c, ['Salam! Hara gedirsən? Yox, yox, sadəcə vərdişdir.', 'Gəldin! Dəftərdə sənin səhifən var artıq.', 'Yavaş danış, yazıram... yox, danış, danış, dayandırdım.']),
  tired: c => turnS(c, ['Montaj edirəm, öz səsimdən yoruldum. Sonra gəl.', 'Bir az sonra! Kabel əlimdədir, tərpənsəm, itirəcəyəm.']),
  work: c => daily(c, 'Radio üçün bir şey yazaq?', 'efir', EFIR),
  bye: 'Sağ ol, Orxan.', farewell: c => c.storm ? 'Yolda ağ papaqlı birini görsən, saxla. Mən olmasam da.' : turnS(c, ['Yaxşı yol! Hekayəni yadda saxla.', 'Sağ ol! Əl edəndə gör məni.']),
};
// The captain: an empty bunk for the night, and a word a day about his crew
const HEYET = [
  ['Ulduz damda yatmışdı. Yorğan apardım. Sübh tezdən özü düşdü, yorğanı bükmüşdü.', ['yes', 'Dəniz qaydası ilə bükmüşdü. Öyrənib.']],
  ['Orxan mətbəxdə makaron bişirib. Qazanı üç gündür isladırıq.', 'Çapanın zənciri belə yapışmırdı. Hörmət elədim.'],
  ['Birinci mərtəbədə isitmə fit çalır. Uşaqlar deyir, mənə oxşayır.', ['laugh', 'Cavab verdim. Yarım saat fitləşdik.']],
  ['İmtahan həftəsidir. Gecə ikidə hamının işığı yanır.', 'Fit çalmadım. Çay dəmlədim, hər qapıya bir stəkan qoydum. Tıqqıldatmadım.'],
  ['Biri evi üçün darıxır. Kim olduğunu demirəm.', 'Açarları parıldatmağa verdim. Əli iş görəndə ürək sakitləşir. Gəmidə də belə idi.'],
  ['Dünən otaqları yoxladım. Hamısı yerində, hamısı yatıb.', ['yes', 'Jurnala yazdım: «Dəniz sakitdir». Ən sevdiyim sətirdir.']],
];
export const SEFER = {
  who: 'Səfər', to: 'Səfərə', show: 2, bond: ({ T }) => starS(T, ['tanis', 'fit', 'acar', 'liman', 'kayut']),
  first: [
    { id: 'tanis', free: true, steps: () => [
      'Dayan! Gəmiyə kim qalxır?',
      { ask: [
        ['Sürücüyəm, kapitan.', [['yes', 'Kapitan deyən birinci adamsan ki, mən bunu öyrətməmişəm. Keç.']]],
        ['Bura yataqxana deyil?', ['Yataqxanadır. Göyərtəsi var, heyəti var, mətbəxi yanır. Gəmidir.']],
      ] },
      'Mən Səfərəm. İyirmi altı il dənizdə olmuşam, indi iyirmi altı tələbəyə baxıram. Dəniz asan idi.',
      'Gecə yolda qalsan, boş çarpayı var. On manat, səhər çayı içində. Ayaqqabı qapıda qalır.',
    ] },
    { id: 'fit', lv: 1, free: true, alone: true, when: c => dueS(c, 'yataqxana', 2), steps: () => [
      'Bu fiti görürsən? Bir dəfə çalıram: yatmaq vaxtıdır. İki dəfə: mətbəxdə tüstü var.',
      { ask: [
        ['Üç dəfə?', ['Üç dəfə heç vaxt çalmamışam. Üç dəfə «adam suya düşüb» deməkdir.']],
        ['Çox çalırsınız?', [['laugh', 'İkini? Orxan gələndən bəri hər gün.']]],
      ] },
      'Dənizdə bir dəfə lazım oldu. Fit ağzımda donmuşdu. Dodağımın dərisi qaldı, amma çaldım.',
      { ask: [
        ['Xilas etdiniz?', [['yes', 'Etdik. İndi yeddi nəvəsi var, hər bayram yazır.']]],
        ['Ağrıdı?', [['shrug', 'O vaxt hiss eləmədim. Yadıma düşəndə ağrıyır.']]],
      ] },
      'Ona görə fiti sinəmdə saxlayıram. Həmişə isti olsun.',
    ] },
    { id: 'acar', lv: 2, free: true, alone: true, when: c => dueS(c, 'yataqxana', 3), steps: () => [
      'Lövhəyə bax. İyirmi altı açar. Hərəsinin adı var, nömrəsi yox.',
      { ask: [
        ['Niyə nömrə yox?', ['Nömrə otağındır. Açar adamındır.']],
        ['Aşağıda köhnə açarlar var.', [['yes', 'Gedənlərindir. Həkim, müəllim, biri pilot. Otaqları başqasınındır, açarları qalıb.']]],
      ] },
      'Soruşurlar, niyə saxlayırsan, qıfıllar dəyişib. Deyirəm, qapını açmaq üçün deyil.',
      { ask: [
        ['Bəs nə üçündür?', ['Bilsinlər ki, yerləri var. Adam limanı olanda uzağa üzür.']],
        ['(açarlara baxıram)', ['Toz görürsən? Yoxdur. Hər şənbə silirəm.']],
      ] },
    ] },
    { id: 'liman', lv: 3, free: true, alone: true, when: c => dueS(c, 'yataqxana', 4), steps: () => [
      'Bu gün dənizdən bir məktub aldım. Gəmimi hurdaya veriblər.',
      { ask: [
        ['Təəssüf edirəm, kapitan.', ['Hə. Dəmirdir, bilirəm. Amma iyirmi altı il məni qucağında yatırıb.']],
        ['Adı nə idi?', ['«Səhər». Gecə növbəsində adını demək xoş idi.']],
      ] },
      'Uşaqlar bilib. Kim deyib, bilmirəm. Dünən gecə fit çaldım, yatmadılar.',
      'Düşdüm aşağı. Ağ parçadan yelkən asıblar, lampalar yanır. Orxan dəniz səsi çıxarır, yaman pis çıxarır.',
      { ask: [
        ['Neylədiniz?', [['shrug', 'Nizamı pozdular. Cəza verdim: sabaha kimi üzməliyik. Üzdük.']]],
        ['Gəminiz buradadır.', [['yes', 'Hə. Sükanı da divardadır, görürsən? O gəmidəndir. Mən yox, onlar tapıb gətiriblər.']]],
      ] },
    ] },
    { id: 'kayut', lv: 4, free: true, alone: true, when: c => dueS(c, 'yataqxana', 5), steps: () => [
      'Əlini uzat. Gözünü yumma, mən sürpriz sevmirəm.',
      { ask: [
        ['Açar?', ['Açar. Üstündə adın var.']],
        ['Nə verirsiniz?', ['Açar. Oxu, nə yazılıb.']],
      ] },
      'Yuxarıda, axırıncı qapı. Çarpayı tələbənin deyil, sənindir. Bir daha pul söhbəti də olmasın.',
      { ask: [
        ['Mənim evim var, kapitan.', ['Bilirəm. Adamın bir evi, bir neçə limanı olur. Bu, limandır.']],
        ['Nə deyim bilmirəm.', [['shrug', 'Jurnala yaz. «Gəldim.» Bəsdir.']]],
      ] },
      ['yes', 'Ayaqqabı yenə qapıda qalır. Dostluq ayrı, göyərtə ayrı.'],
    ] },
  ],
  topics: [
    { id: 'qayda', q: 'Yataqxananın qaydaları nədir?', steps: () => ['Bir: ayaqqabı qapıda. İki: qazanı özün yu. Üç: gecikən zəng edir.', { ask: [['Zəng etməyən?', ['Mən özüm axtarmağa çıxıram. Ona görə hamı zəng edir.']], ['Ağıllı qaydalardır.', ['Dənizin qaydalarıdır. Mən sadəcə qazanı əlavə etmişəm.']]] }] },
    { id: 'deniz', q: 'Dəniz üçün darıxırsınız?', steps: () => ['Çovğunda yox. Çovğunda dağ da dənizdir, bina da yırğalanır.', ['shrug', 'Sakit havada darıxıram.']] },
    { id: 'qar', lv: 1, q: 'Qapıdakı qar adamını kim düzəldib?', steps: () => ['Heyət. Papağı mənimdir. İcazə almayıblar.', ['laugh', 'Hər səhər mənə hesabat vermir, tək intizamsız odur.']] },
    { id: 'zahid', lv: 2, q: 'Professorla söhbətiniz tutur?', steps: () => ['O, buzdan danışır, mən sudan. Eyni şeydir, sadəcə biri tələsmir.'] },
    { id: 'nerd', lv: 2, q: 'Nərddə sizi udan olub?', steps: () => ['Dalğada, bir dəfə. Daşlar sürüşdü.', ['shrug', 'Onu saymıram. Dəniz oynadı, rəqib yox.']] },
  ],
  hello: c => c.storm ? 'Keç içəri, qapını bağla! Fırtınada gəmi heç kimi göyərtədə qoymur.' : c.hour >= 22 || c.hour < 6 ? 'Pıçılda. Heyət yatır.' : turnS(c, ['Ayaqqabı. Yaxşı, sən keç.', 'Salam. Göyərtə yaşdır, sürüşmə.', 'Gəldin. Jurnala yazıram: bir qonaq, əhvalı yaxşı.']),
  tired: c => turnS(c, ['Yoxlamadayam. Sonra.', 'Açarları sayıram, kəsmə.']),
  work: c => { const e = c.hour >= 19 || c.hour < 5, free = !!c.T.kayut, L = [daily(c, 'Heyət necədir, kapitan?', 'heyet', HEYET)];
    if (e && c.T.tanis && (free || c.G.money >= 10)) L.push({ t: free ? 'Bu gecə öz kayutumda yatıram.' : 'Boş çarpayı, 10 manat.', again: true, steps: [free ? 'Yorğan sobanın yanında isinib. Get.' : 'Üçüncü qapı. Yorğanı silkələ, əyri bükülüb.', ['yes', 'Səhər səkkizdə oyadıram. Fitlə yox, çayla.'], { run: x => { if (!free) x.spend(10); x.sleep(); } }, { end: true }] }); return L; },
  bye: 'Sağ olun, kapitan.', farewell: c => c.storm ? 'Yavaş gəmi gec çatır. Sürətli gəmi heç çatmır. Get.' : turnS(c, ['Yolun açıq olsun. Gecikəndə zəng et.', 'Sağ ol. Ayaqqabını başqasınınki ilə qarışdırma.']),
};
// ---------- The army post at the end of the mountain road. Major Tahir: few words, exact ones. His fourth and fifth stars wait for the night convoy.
const MERUZE = [
  ['Məruzə edin. Qısa.', { ask: [['Yol açıqdır, yük yerindədir.', [['yes', 'Dörd söz. Qəbul edildi.']]], ['Yaxşıyam. Siz necəsiniz?', ['Mən? ...Normal. Sual gözləmirdim. Qeyd edirəm.']]] }],
  ['Görmə məsafəsi?', { ask: [['Təxminən iki yüz metr.', ['«Təxminən» silindi. İki yüz metr. Qəbul edildi.']], ['Dağları görürəm.', [['yes', 'Üç min dörd yüz metr. Yaxşı nəticədir.']]]] }],
  ['Yolda nə müşahidə etdiniz?', { ask: [['Bir maral.', ['Say: bir. Status: maral. Qəbul edildi.', ['laugh', 'Ötən həftə serjant «çoxlu quş» yazmışdı.']]], ['Heç nə.', ['Ən yaxşı məruzədir. Uzun olsun belə günlər.']]] }],
  ['Texnikanın vəziyyəti?', { ask: [['Maşın işləyir.', ['Yaxşı. Bizdə biri işləmir. Ona «strateji ehtiyat» deyirik.']], ['Səs çıxarır.', ['Səs çıxarır, deməli, sağdır. Texnikada da, serjantda da belədir.']]] }],
  ['Şəxsi heyət?', { ask: [['Mən və itim.', [['yes', 'İki nəfər. İkincisi nizam-intizamlıdır. Salam çatdırın.']]], ['Tək mən.', ['Mənfi. Siz buradasınız, mən buradayam. İki.']]] }],
  ['Əlavə məlumat?', { ask: [['Xeyr, mayor.', ['Mənim var. Bu ay bu qapıya ən çox siz gəlmisiniz.', ['shrug', 'Cədvəldir. Hiss deyil. Amma cədvəl yaxşıdır.']]], ['Aşağıda sizi soruşurdular.', ['Kim? ...Lazım deyil. Yox, yazın. Kim?']]] }],
];
const dueH = (c, n, t) => !c.job && (c.T.al || 0) + (c.T.yuk || 0) >= n && c.G.trips >= t;
export const TAHIR = {
  who: 'Tahir', to: 'Tahirə', show: 2, bond: ({ T }) => starS(T, ['tanis', 'say', 'cicek']),
  first: [
    { id: 'tanis', free: true, steps: () => [
      'Dayanın. Ad, məqsəd, yükün çəkisi.',
      { ask: [
        ['Sürücüyəm. Yük daşıyıram.', ['Ad yoxdur. Çəki yoxdur. Məqsəd aydındır. Üçdən bir.']],
        ['Yolu azmışam.', ['Bu yol bir yerə gedir: bura. Azmamısınız, gəlmisiniz.']],
      ] },
      'Mayor Tahir. Bu postda otuz bir nəfər, dörd maşın, bir pişik var. Pişik qeydiyyatda yoxdur.',
      'Buraxılış vəsiqəniz. Yazdım: «sürücü, etibarlı görünür». İkinci hissəni yoxlayacağam.',
      ['yes', 'Yanacağınız azalsa, deyin. Bu yolda qalan maşını onsuz da mən çıxarıram.'],
    ] },
    { id: 'say', lv: 1, free: true, alone: true, when: c => dueH(c, 2, 8), steps: () => [
      'Gözləyin. Sayıram. ...İyirmi doqquz, otuz, otuz bir. Yaxşı. Danışın.',
      { ask: [
        ['Hər gün sayırsınız?', ['Hər axşam. İki dəfə.']],
        ['Niyə iki dəfə?', [['yes', 'Düzgün sualdır.']]],
      ] },
      'Bir qış axşamı otuz çıxdı. Altı saat axtardıq. Çovğun, fənər, it. Səsim batdı.',
      { ask: [
        ['Tapdınız?', ['Səhər altıda. Mətbəxdə, kartof kisələrinin arxasında. Yatmışdı. Üstünə kisə çəkmişdi.']],
        ['(gözləyirəm)', ['Mətbəxdə idi. Kartof kisələrinin arxasında yatmışdı. Xoruldayırdı.']],
      ] },
      ['laugh', 'Ona bir ay kartof soydurdum. Bir ay da yanında oturdum. Nəzarət üçün.'],
      'Altı saat, on iki dəqiqə. Hər axşam iki dəfə sayıram ki, bir də yazmayım.',
    ] },
    { id: 'cicek', lv: 2, free: true, alone: true, when: c => dueH(c, 4, 20), steps: () => [
      'Pəncərədəki obyekti görürsünüz? Siyahıda adı belədir: «cihaz, yaşıl, bir ədəd».',
      { ask: [
        ['Bu, güldür.', ['Sakit. Siyahıda gül yoxdur.']],
        ['Cihaz nə iş görür?', [['yes', 'Havanı ölçür. Yarpaqları sallananda serjantlar yavaş danışır. Dəqiq işləyir.']]],
      ] },
      'Solmaz xanım göndərib. Dörd il əvvəl. Kağızda yazmışdı: «Otuz iki olun». Otuz bir idik.',
      { ask: [
        ['Onu da sayırsınız?', [['shrug', 'İkinci sayımda. Birinci rəsmidir.']]],
        ['Cavab yazdınız?', ['«Qəbul edildi.» Bir ay fikirləşdim, başqa söz tapmadım.']],
      ] },
      'Siz aşağı gedirsiniz. Deyin ki, cihaz sazdır. Təzə yarpaq açıb. Saat yeddi sıfır dörddə.',
    ] },
  ],
  topics: [
    { id: 'post', q: 'Burada nə edirsiniz?', steps: () => ['Yolu açırıq, uçqunu izləyirik, itəni axtarırıq. Silah şkafdadır, kürək əldədir.', ['yes', 'Qırx iki kürək. Hamısı nömrəli.']] },
    { id: 'pisik', q: 'Pişik niyə qeydiyyatda yoxdur?', steps: () => ['Ad yazmaq lazımdır. Heyət yeddi ad təklif edib, səsvermə dörd ildir davam edir.', ['shrug', 'Mən ona «Yoldaş» deyirəm. Gəlir.']] },
    { id: 'aylin', lv: 1, q: 'Hər səhər Aylinə zəng edirsiniz?', steps: () => ['Yeddi sıfır-sıfırda. «Vəziyyət?» «Qar.» «Aydındır.»', 'Bir dəfə xətt kəsildi. Maşını işə saldım. Çatanda məlum oldu, telefonu çay stəkanı basıb.'] },
    { id: 'yunus', lv: 1, q: 'Yunusla birlikdə işləyirsiniz?', steps: () => ['O, izi tapır. Biz yolu açırıq. Söhbət etmirik.', ['yes', 'Ən yaxşı əməkdaşlıqdır.']] },
    { id: 'istirahet', lv: 2, q: 'İstirahət edirsiniz?', steps: () => ['Bazar günü, on dörd sıfır-sıfırdan on beş sıfır-sıfıradək.', { ask: [['Nə edirsiniz?', ['Otururam. Pəncərəyə baxıram. Plan üzrə.']], ['Bir saat azdır.', ['Əvvəl yarım saat idi. Artırdım.']]] }] },
  ],
  hello(c) {
    if (c.job === 'here') return turnS(c, ['Gəliş qeydə alındı. Yük masadadır. Görürəm.', 'Vaxtında. Bir dəqiqə tez. Yazdım.', 'Mühərriki döngədən eşitdim. Məruzə edin.']);
    return c.storm ? 'Bu havada yola çıxmaq qadağandır. Siz artıq çıxmısınız. Çay içərisindədir.' : turnS(c, ['Salam. Vəsiqə? Lazım deyil. Üzünüz vəsiqədir.', 'Gəldiniz. Jurnalda yeriniz var.', 'Sərbəst. Yəni, oturun.']);
  },
  tired: c => turnS(c, ['Məşğulam. On beş dəqiqə.', 'Söhbət limiti dolub. Sabah yenilənir.']),
  work(c) {
    const t = takeIn(c, { say: { mektub: 'Vəfa poçtu göndərib.', erzaq: 'Səmayə ərzaq göndərib.', derman: 'Nigar dərman göndərib.' },
      got: { mektub: 'Otuz bir nəfər, on dörd məktub. Almayanların yanında bu gün yavaş danışacağıq.', erzaq: 'Kartof var? Var. Mətbəx xilas oldu. Kimin soyacağını artıq bilirəm.', derman: 'Öskürən üç nəfərdir. Ləyaqətlə öskürürlər. İndi dayanacaqlar.', any: 'Qəbul edildi.' },
      bad: 'İtki var. Siz itki deyilsiniz. Birincisi budur.', meh: 'Cüzi zədə. Yol belədir. Qeyd edirəm, qınamıram.', good: ['yes', 'Tam. Zədəsiz. Nümunə kimi göstərəcəyəm.'], pay: n => `Haqqınız ${n} manat. Sayın.`, less: ' Zərər çıxılıb. Hesab dəqiqdir.', more: ' Hava əlavəsi daxildir. Qayda yazmışam.' });
    if (t) return t; const L = [daily(c, 'Məruzə edim, mayor?', 'meruze', MERUZE)];
    if (c.T.tanis && c.car && c.T.yan !== c.G.day && c.fuel?.now < 20) L.push({ t: 'Yanacağım azalıb.', again: true, steps: ['Serjant! On litr. Tökməyin, sayın.', { run: x => { x.T.yan = x.G.day; x.litres(10); } }, 'Pul lazım deyil. Yolda qalsanız, daha baha başa gəlir. Mənə.'] });
    return L;
  },
  bye: 'Sağ olun, mayor.', farewell: c => c.storm ? 'Yavaş. İyirmi kilometr saatda. Çatanda Aylinə deyin, mənə desin.' : turnS(c, ['Yol açıqdır. Yoxlamışam.', 'Sərbəstsiniz. Kəməri bağlayın.']),
};
