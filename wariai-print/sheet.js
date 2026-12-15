/* =========================================================
   割合 テスト対策プリント（日本語・スペイン語）共通データ
   print.html（印刷）と app.html（通訳アプリ）の両方で使う。
   日本語の文の [ことば|palabra] はタップで訳が出るところ。
   ========================================================= */

const SHEET = {
  title: { ja: '割合(2)　テスト対策プリント', es: 'Proporciones (2) — Hoja de repaso para el examen' },
  grade: { ja: '5年', es: '5.º curso' },
  name:  { ja: '名前', es: 'Nombre' },
  pages: { ja: ['1まいめ', '2まいめ'], es: ['Hoja 1', 'Hoja 2'] },

  // まとめ（上の囲み）
  sumTitle: { ja: 'おぼえよう', es: 'Recuerda' },
  sum: [
    { ja: '[割合|proporción] ＝ [くらべる量|cantidad comparada] ÷ [もとにする量|cantidad base]',
      es: 'proporción = cantidad comparada ÷ cantidad base', f: true },
    { ja: '[くらべる量|cantidad comparada] ＝ [もとにする量|cantidad base] × [割合|proporción]',
      es: 'cantidad comparada = cantidad base × proporción', f: true },
    { ja: '[もとにする量|cantidad base] ＝ [くらべる量|cantidad comparada] ÷ [割合|proporción]',
      es: 'cantidad base = cantidad comparada ÷ proporción', f: true },
    { ja: '「〇〇の[何倍|cuántas veces]？」「〇〇の何%？」の〇〇が、[もとにする量|cantidad base]（[1とみる量|la cantidad que vale 1]）。',
      es: 'En «¿cuántas veces ○○?» o «¿qué porcentaje de ○○?», ○○ es la cantidad base (la cantidad que vale 1).' },
    { ja: '[小数|decimal]の1 ＝ 100% ＝ 10[割|wari]　　0.1 ＝ 10% ＝ 1[割|wari]　　0.01 ＝ 1% ＝ 1[分|bu]',
      es: 'decimal 1 = 100 % = 10 wari　　0.1 = 10 % = 1 wari　　0.01 = 1 % = 1 bu' },
    { ja: '[関係図|diagrama]をかいてから、[式|operación]を立てよう。',
      es: 'Dibuja el diagrama y después escribe la operación.' },
    { ja: '', es: 'En Japón los decimales se escriben con punto: 1.5 = 1,5', esOnly: true },
  ],

  // 関係図・式・答えのことば
  word: {
    base: { ja: 'もとにする量', es: 'cantidad base' },
    comp: { ja: 'くらべる量', es: 'cantidad comparada' },
    times: { ja: '倍', es: 'veces' },
    shiki: { ja: '式', es: 'Operación' },
    ans: { ja: '答え', es: 'Respuesta' },
    hint: { ja: 'ヒント', es: 'Pista' },
    calc: { ja: 'けいさん', es: 'Cálculos' },
    what: { ja: 'なに', es: 'qué' },
    num: { ja: '数', es: 'número' },
    challenge: { ja: 'チャレンジ', es: 'Reto' },
  },

  problems: [
    /* ---------- 1 表 ---------- */
    {
      no: 1, table: true,
      ja: '下の表で、割合を表す[小数|decimal]・[百分率|porcentaje]・[歩合|buai]が、たてに同じになるように書きましょう。',
      es: 'Completa la tabla. En cada columna, escribe la misma proporción como decimal, como porcentaje y en buai.',
      noteEs: 'El buai es una forma japonesa de escribir proporciones: 0.1 = 1 wari, 0.01 = 1 bu.',
      rows: [
        { ja: '小数', es: 'decimal' },
        { ja: '百分率', es: 'porcentaje' },
        { ja: '歩合', es: 'buai' },
      ],
      // [小数, 百分率, 歩合]  null = 書くところ。 a = 答え
      cols: [
        { v: ['0.6', null, null], a: ['0.6', '60%', '6割'], aEs: ['0.6', '60 %', '6 wari'] },
        { v: [null, '25%', null], a: ['0.25', '25%', '2割5分'], aEs: ['0.25', '25 %', '2 wari 5 bu'] },
        { v: [null, null, '3割'], vEs: [null, null, '3 wari'], a: ['0.3', '30%', '3割'], aEs: ['0.3', '30 %', '3 wari'] },
        { v: ['1.2', null, null], a: ['1.2', '120%', '12割'], aEs: ['1.2', '120 %', '12 wari'] },
      ],
      steps: [
        { ja: '小数を百分率にするときは、100をかけます。0.6 は 60% です。', es: 'Para pasar de decimal a porcentaje, multiplica por 100. 0.6 es 60 %.' },
        { ja: '百分率を小数にするときは、100でわります。25% は 0.25 です。', es: 'Para pasar de porcentaje a decimal, divide entre 100. 25 % es 0.25.' },
        { ja: '歩合では、0.1 が 1割、0.01 が 1分 です。0.25 は 2割5分 です。', es: 'En buai, 0.1 es 1 wari y 0.01 es 1 bu. 0.25 es 2 wari 5 bu.' },
        { ja: '1 は 100% で、10割 です。だから 1.2 は 120%、12割 です。', es: '1 es 100 % y 10 wari. Por eso 1.2 es 120 % y 12 wari.' },
      ],
    },

    /* ---------- 2 割合 ---------- */
    {
      no: 2,
      ja: '[定員|plazas]が20人の[クラブ|club]に、30人の[希望者|niños que quieren entrar]がいます。[希望者|niños que quieren entrar]の数は、[定員|plazas]の[何倍|cuántas veces]ですか。',
      es: 'Un club tiene 20 plazas. 30 niños quieren entrar. ¿Cuántas veces el número de plazas es el número de niños que quieren entrar?',
      hint: { ja: '「定員の何倍？」→ もとにする量は 定員', es: '«¿Cuántas veces las plazas?» → la cantidad base son las plazas.' },
      dia: { b: { ja: '定員 20人', es: 'plazas: 20' }, c: { ja: '希望者 30人', es: 'quieren entrar: 30' }, r: '1.5' },
      shiki: '30÷20＝1.5', ans: { ja: '1.5倍', es: '1.5 veces' },
      steps: [
        { ja: '「定員の何倍？」と聞いているので、もとにする量は定員の20人です。', es: 'La pregunta es «¿cuántas veces las plazas?», así que la cantidad base son las plazas: 20.' },
        { ja: 'くらべる量は、希望者の30人です。', es: 'La cantidad comparada son los niños que quieren entrar: 30.' },
        { ja: '割合は、くらべる量わる、もとにする量。30わる20で、1.5です。', es: 'Proporción es cantidad comparada dividido entre cantidad base. 30 entre 20 es 1.5.' },
        { ja: '答えは、1.5倍です。', es: 'La respuesta es 1.5 veces.' },
      ],
    },

    /* ---------- 3 割合（百分率） ---------- */
    {
      no: 3,
      ja: '50問の[テスト|examen]で、あおいさんは40問[正解|acertar]しました。[正解|acertar]した問題は、[全体|todas las preguntas]の[何%|qué porcentaje]ですか。',
      es: 'En un examen de 50 preguntas, Aoi acertó 40. ¿Qué porcentaje de todas las preguntas acertó?',
      hint: { ja: '小数で出してから、100をかけると%になる', es: 'Primero calcula el decimal y después multiplica por 100.' },
      dia: { b: { ja: '全体 50問', es: 'todas: 50' }, c: { ja: '正解 40問', es: 'acertadas: 40' }, r: '0.8' },
      shiki: '40÷50＝0.8　→ 80%', ans: { ja: '80%', es: '80 %' },
      steps: [
        { ja: '「全体の何%？」なので、もとにする量は全体の50問です。', es: '«¿Qué porcentaje de todas?», así que la cantidad base son todas las preguntas: 50.' },
        { ja: 'くらべる量は、正解した40問です。', es: 'La cantidad comparada son las preguntas acertadas: 40.' },
        { ja: '40わる50で、0.8です。', es: '40 entre 50 es 0.8.' },
        { ja: '0.8に100をかけて、答えは80%です。', es: 'Multiplicamos 0.8 por 100. La respuesta es 80 %.' },
      ],
    },

    /* ---------- 4 くらべる量 ---------- */
    {
      no: 4,
      ja: '5年生は80人います。そのうち40%の人が[犬をかっています|tienen perro]。[犬をかっている人|alumnos que tienen perro]は何人ですか。',
      es: 'En 5.º curso hay 80 alumnos. El 40 % tiene perro. ¿Cuántos alumnos tienen perro?',
      hint: { ja: '40% を小数にすると 0.4', es: '40 % en decimal es 0.4.' },
      dia: { b: { ja: '5年生 80人', es: 'alumnos: 80' }, c: { ja: '犬 □人', es: 'perro: □' }, r: '0.4' },
      shiki: '80×0.4＝32', ans: { ja: '32人', es: '32 alumnos' },
      steps: [
        { ja: 'もとにする量は、5年生全体の80人です。', es: 'La cantidad base son todos los alumnos de 5.º: 80.' },
        { ja: '40%を小数にすると、0.4です。', es: '40 % en decimal es 0.4.' },
        { ja: 'くらべる量は、もとにする量かける割合。80かける0.4で、32です。', es: 'Cantidad comparada es cantidad base por proporción. 80 por 0.4 es 32.' },
        { ja: '答えは、32人です。', es: 'La respuesta es 32 alumnos.' },
      ],
    },

    /* ---------- 5 くらべる量 ---------- */
    {
      no: 5, pageBreak: true,
      ja: '[去年|el año pasado]150円だった[パン|pan]が、[ことし|este año]は[去年|el año pasado]の1.2倍の[ねだん|precio]になりました。[ことし|este año]の[ねだん|precio]は何円ですか。',
      es: 'El año pasado un pan costaba 150 yenes. Este año cuesta 1.2 veces lo que costaba el año pasado. ¿Cuánto cuesta este año?',
      hint: { ja: '「去年の1.2倍」→ もとにする量は 去年', es: '«1.2 veces lo del año pasado» → la cantidad base es el año pasado.' },
      dia: { b: { ja: '去年 150円', es: 'año pasado: 150' }, c: { ja: 'ことし □円', es: 'este año: □' }, r: '1.2' },
      shiki: '150×1.2＝180', ans: { ja: '180円', es: '180 yenes' },
      steps: [
        { ja: '「去年の1.2倍」なので、もとにする量は去年の150円です。', es: '«1.2 veces lo del año pasado», así que la cantidad base es el precio del año pasado: 150 yenes.' },
        { ja: '割合は1.2です。', es: 'La proporción es 1.2.' },
        { ja: '150かける1.2で、180です。', es: '150 por 1.2 es 180.' },
        { ja: '答えは、180円です。', es: 'La respuesta es 180 yenes.' },
      ],
    },

    /* ---------- 6 もとにする量 ---------- */
    {
      no: 6,
      ja: '[きょう|hoy][図書室|biblioteca]に来た人は24人で、[きのう|ayer]の1.2倍でした。[きのう|ayer]来た人は何人ですか。',
      es: 'Hoy han ido a la biblioteca 24 alumnos. Son 1.2 veces los que fueron ayer. ¿Cuántos alumnos fueron ayer?',
      hint: { ja: '□×1.2＝24 の式にすると考えやすい', es: 'Piensa: □ × 1.2 = 24.' },
      dia: { b: { ja: 'きのう □人', es: 'ayer: □' }, c: { ja: 'きょう 24人', es: 'hoy: 24' }, r: '1.2' },
      shiki: '□×1.2＝24　→ 24÷1.2＝20', ans: { ja: '20人', es: '20 alumnos' },
      steps: [
        { ja: '「きのうの1.2倍」なので、もとにする量はきのうの人数です。これがわからない数です。', es: '«1.2 veces los de ayer», así que la cantidad base es ayer. Es el número que no sabemos.' },
        { ja: 'わからない数を□にすると、□かける1.2は24です。', es: 'Si el número que no sabemos es □, entonces □ por 1.2 es 24.' },
        { ja: '□は、24わる1.2で、20です。', es: '□ es 24 entre 1.2, que es 20.' },
        { ja: '答えは、20人です。', es: 'La respuesta es 20 alumnos.' },
      ],
    },

    /* ---------- 7 もとにする量（百分率） ---------- */
    {
      no: 7,
      ja: '[花だん|jardín]の30%にあたる60m²に、[チューリップ|tulipanes]を[植えました|se plantaron]。[花だん全体|todo el jardín]は何m²ですか。',
      es: 'En el 30 % de un jardín se han plantado tulipanes. Esa parte mide 60 m². ¿Cuántos m² mide todo el jardín?',
      hint: { ja: '30% は 0.3。□×0.3＝60', es: '30 % es 0.3. Piensa: □ × 0.3 = 60.' },
      dia: { b: { ja: '花だん全体 □m²', es: 'jardín: □' }, c: { ja: 'チューリップ 60m²', es: 'tulipanes: 60' }, r: '0.3' },
      shiki: '□×0.3＝60　→ 60÷0.3＝200', ans: { ja: '200m²', es: '200 m²' },
      steps: [
        { ja: '「花だんの30%」なので、もとにする量は花だん全体です。これがわからない数です。', es: '«El 30 % del jardín», así que la cantidad base es todo el jardín. Es el número que no sabemos.' },
        { ja: '30%を小数にすると0.3。□かける0.3は60です。', es: '30 % en decimal es 0.3. □ por 0.3 es 60.' },
        { ja: '□は、60わる0.3で、200です。', es: '□ es 60 entre 0.3, que es 200.' },
        { ja: '答えは、200平方メートルです。', es: 'La respuesta es 200 metros cuadrados.' },
      ],
    },

    /* ---------- 8 ねびき ---------- */
    {
      no: 8,
      ja: '500円の[おかし|dulces]を、2[割引き|wari de descuento]で買います。[代金|lo que pagas]は何円ですか。',
      es: 'Unos dulces cuestan 500 yenes. Los compras con un descuento de 2 wari (20 %). ¿Cuánto pagas?',
      hint: { ja: '2割引き → もとのねだんの (1−0.2) 倍', es: 'Descuento de 2 wari → pagas (1 − 0.2) veces el precio.' },
      dia: { b: { ja: 'もとのねだん 500円', es: 'precio: 500' }, c: { ja: '代金 □円', es: 'pagas: □' }, r: '(1−0.2)' },
      shiki: '500×(1−0.2)＝500×0.8＝400', ans: { ja: '400円', es: '400 yenes' },
      steps: [
        { ja: 'もとにする量は、もとのねだんの500円です。', es: 'La cantidad base es el precio original: 500 yenes.' },
        { ja: '2割引きは、2割を引くことです。代金は、1ひく0.2で、もとのねだんの0.8倍です。', es: 'Un descuento de 2 wari quita 0.2. Pagas 1 menos 0.2, es decir, 0.8 veces el precio.' },
        { ja: '500かける0.8で、400です。', es: '500 por 0.8 es 400.' },
        { ja: '答えは、400円です。', es: 'La respuesta es 400 yenes.' },
      ],
    },

    /* ---------- 9 増量 ---------- */
    {
      no: 9,
      ja: '400mL入りの[ジュース|zumo]が、25%[増量|más cantidad]して売られています。[いま|ahora]は何mL入りですか。',
      es: 'Un zumo traía 400 mL. Ahora trae un 25 % más. ¿Cuántos mL trae ahora?',
      hint: { ja: '25%増量 → (1＋0.25) 倍', es: '25 % más → (1 + 0.25) veces.' },
      dia: { b: { ja: 'これまで 400mL', es: 'antes: 400' }, c: { ja: 'いま □mL', es: 'ahora: □' }, r: '(1＋0.25)' },
      shiki: '400×(1＋0.25)＝400×1.25＝500', ans: { ja: '500mL', es: '500 mL' },
      steps: [
        { ja: 'もとにする量は、これまでの400mLです。', es: 'La cantidad base es lo que traía antes: 400 mL.' },
        { ja: '25%増量は、25%を足すことです。1たす0.25で、1.25倍です。', es: '25 % más es sumar 0.25. 1 más 0.25 es 1.25 veces.' },
        { ja: '400かける1.25で、500です。', es: '400 por 1.25 es 500.' },
        { ja: '答えは、500ミリリットルです。', es: 'La respuesta es 500 mililitros.' },
      ],
    },

    /* ---------- 10 チャレンジ ---------- */
    {
      no: 10, challenge: true,
      ja: '300円の[パン|pan]を買います。2[割引き|wari de descuento]と50[円引き|yenes de descuento]では、どちらが[安く|más barato]なりますか。',
      es: 'Quieres comprar un pan de 300 yenes. ¿Qué es más barato: un descuento de 2 wari (20 %) o un descuento de 50 yenes?',
      hint: { ja: '2割引きの代金を出して、50円引きの代金とくらべよう', es: 'Calcula el precio con 2 wari de descuento y compáralo con el precio con 50 yenes menos.' },
      dia: { b: { ja: 'もとのねだん 300円', es: 'precio: 300' }, c: { ja: '代金 □円', es: 'pagas: □' }, r: '(1−0.2)' },
      shiki: '2割引き 300×0.8＝240　／　50円引き 300−50＝250',
      shikiEs: '2 wari: 300 × 0.8 = 240　／　50 yenes: 300 − 50 = 250',
      ans: { ja: '2割引きのほうが安い', es: 'el de 2 wari' },
      steps: [
        { ja: '2割引きの代金は、300かける0.8で、240円です。', es: 'Con 2 wari de descuento pagas 300 por 0.8, que es 240 yenes.' },
        { ja: '50円引きの代金は、300ひく50で、250円です。', es: 'Con 50 yenes de descuento pagas 300 menos 50, que es 250 yenes.' },
        { ja: '240円のほうが安いので、2割引きのほうが安くなります。', es: '240 yenes es menos, así que el descuento de 2 wari es más barato.' },
      ],
    },
  ],
};

/* ========== スペイン語 → 日本語 の単語帳 ==========
   長いことば（2〜4語）から先にさがす。 */
const DICT = {
  // ことばのまとまり
  'cantidad base': 'もとにする量', 'cantidad comparada': 'くらべる量', 'cantidad que vale 1': '1とみる量', 'vale': '〜にあたる', 'ml': 'mL（ミリリットル）', 'm': 'メートル', 'm²': '平方メートル（m²）',
  'quieren entrar': '入りたい', 'el año pasado': '去年', 'año pasado': '去年', 'este año': 'ことし',
  'lo que costaba': 'ねだんだったもの', 'cuántas veces': '何倍', 'qué porcentaje': '何%',
  'todas las preguntas': '全体の問題', 'tiene perro': '犬をかっている', 'tienen perro': '犬をかっている',
  'han ido': '行った（来た）', 'los que fueron': '来た人たち', 'se han plantado': '植えられた',
  'esa parte': 'その部分', 'todo el jardín': '花だん全体', 'un descuento de': '〜の値引き',
  'más barato': 'より安い', 'escriben con punto': '点（.）で書く', 'se escriben': '書かれる',
  'después escribe': 'それから書く', 'la misma': '同じ', 'en cada columna': 'それぞれのたての列で',
  'forma japonesa': '日本の表し方', 'número de': '〜の数', 'el número de': '〜の数',
  'hoja de repaso': 'ふくしゅうプリント', 'para el examen': 'テストのための',
  'metros cuadrados': '平方メートル（m²）', 'dividido entre': 'わる', 'compáralo con': '〜とくらべる',
  'primero calcula': 'まず計算する', 'multiplica por': '〜をかける', 'divide entre': '〜でわる',
  'cuánto cuesta': 'いくら？', 'cuánto pagas': '代金はいくら？', 'cuántos alumnos': '何人の児童',
  'cuántos ml': '何mL', 'cuántos m²': '何m²', 'en decimal': '小数で',
  // 1語
  'proporciones': '割合', 'proporción': '割合', 'cantidad': '量', 'base': 'もと', 'comparada': 'くらべる',
  'recuerda': 'おぼえよう', 'nombre': '名前', 'curso': '学年', 'hoja': 'プリント（1まい）',
  'decimal': '小数', 'decimales': '小数', 'porcentaje': '百分率（%）', 'buai': '歩合', 'wari': '割（0.1）', 'bu': '分（0.01）',
  'veces': '倍', 'vez': '倍', 'operación': '式', 'respuesta': '答え', 'pista': 'ヒント', 'cálculos': 'けいさん', 'reto': 'チャレンジ',
  'diagrama': '関係図', 'dibuja': 'かきなさい', 'escribe': '書きなさい', 'completa': 'うめなさい', 'tabla': '表',
  'columna': 'たての列', 'como': '〜として', 'misma': '同じ', 'forma': '表し方', 'japonesa': '日本の', 'japón': '日本',
  'proporciones.': '割合', 'escribir': '書く', 'punto': '点（小数点）', 'coma': 'コンマ',
  'club': 'クラブ', 'plazas': '定員（入れる人数）', 'niños': '子どもたち', 'entrar': '入る', 'quieren': 'したい',
  'número': '数', 'examen': 'テスト', 'preguntas': '問題', 'pregunta': '問題', 'acertó': '正解した', 'acertadas': '正解した',
  'todas': '全部の', 'todos': '全部の', 'todo': '全部の', 'aoi': 'あおい（名前）',
  'alumnos': '児童', 'perro': '犬', 'tiene': 'もっている', 'tienen': 'もっている', 'hay': '〜がいる・ある',
  'pan': 'パン', 'costaba': 'ねだんだった', 'cuesta': 'ねだんは〜', 'cuestan': 'ねだんは〜', 'yenes': '円', 'precio': 'ねだん',
  'hoy': 'きょう', 'ayer': 'きのう', 'biblioteca': '図書室', 'fueron': '来た（行った）', 'son': '〜である', 'es': '〜である',
  'jardín': '花だん', 'tulipanes': 'チューリップ', 'plantado': '植えた', 'parte': '部分', 'mide': '広さは〜',
  'dulces': 'おかし', 'compras': '買う', 'comprar': '買う', 'descuento': '値引き', 'pagas': 'はらう（代金）',
  'zumo': 'ジュース', 'traía': '入っていた', 'trae': '入っている', 'ahora': 'いま', 'más': 'もっと・より多い', 'menos': '少ない・ひく',
  'antes': 'これまで', 'barato': '安い', 'quieres': 'したい',
  'calcula': '計算しなさい', 'primero': 'まず', 'después': 'そのあと', 'multiplica': 'かけなさい', 'divide': 'わりなさい',
  'piensa': '考えよう', 'compáralo': 'くらべなさい', 'año': '年', 'pasado': '前の', 'este': 'この',
  'cuántas': 'いくつの', 'cuántos': 'いくつの', 'cuánto': 'いくら', 'qué': '何', 'cuál': 'どれ',
  'un': '1つの', 'una': '1つの', 'unos': 'いくつかの', 'el': '（その）', 'la': '（その）', 'los': '（その）', 'las': '（その）',
  'de': '〜の', 'del': '〜の', 'en': '〜で・〜に', 'y': 'そして', 'o': 'または', 'que': '〜という', 'lo': 'それ',
  'con': '〜で・〜といっしょに', 'para': '〜のために', 'por': '〜をかける・〜で', 'entre': '〜でわる', 'a': '〜へ', 'se': '（〜される）',
  'así': 'だから', 'eso': 'それ', 'esa': 'その', 'les': '彼らに',
};

/* ========== 説明するときのフレーズ（先生 → 子ども） ========== */
const PHRASES = [
  { cat: 'はじめ・はげまし', items: [
    { ja: 'いっしょにやってみよう', es: 'Vamos a hacerlo juntos.' },
    { ja: 'ゆっくりでいいよ', es: 'Tranquilo, sin prisa.' },
    { ja: 'わからないところはある？', es: '¿Hay algo que no entiendas?' },
    { ja: 'どこがわからない？指でさしてね', es: '¿Qué parte no entiendes? Señálala con el dedo.' },
    { ja: 'よくできました！', es: '¡Muy bien!' },
    { ja: 'おしい！もう一回やってみよう', es: '¡Casi! Inténtalo otra vez.' },
    { ja: 'せいかい！', es: '¡Correcto!' },
    { ja: 'つぎの問題にいこう', es: 'Vamos al siguiente problema.' },
  ]},
  { cat: '関係図', items: [
    { ja: 'もとにする量はどれ？', es: '¿Cuál es la cantidad base?' },
    { ja: 'くらべる量はどれ？', es: '¿Cuál es la cantidad comparada?' },
    { ja: '「〇〇の何倍」の〇〇が、もとにする量だよ', es: 'En «¿cuántas veces ○○?», ○○ es la cantidad base.' },
    { ja: 'もとにする量を1とみるよ', es: 'La cantidad base vale 1.' },
    { ja: '関係図をかいてみよう', es: 'Dibuja el diagrama.' },
    { ja: '左の箱に、もとにする量を書いてね', es: 'En la caja de la izquierda, escribe la cantidad base.' },
    { ja: '右の箱に、くらべる量を書いてね', es: 'En la caja de la derecha, escribe la cantidad comparada.' },
    { ja: '矢印の上の□に、何倍かを書いてね', es: 'En el cuadro encima de la flecha, escribe cuántas veces.' },
    { ja: 'わからない数は□にしよう', es: 'El número que no sabemos lo escribimos como □.' },
  ]},
  { cat: '式・計算', items: [
    { ja: '式を書いてね', es: 'Escribe la operación.' },
    { ja: 'これはわり算だよ', es: 'Esto es una división.' },
    { ja: 'これはかけ算だよ', es: 'Esto es una multiplicación.' },
    { ja: 'くらべる量 わる もとにする量', es: 'Cantidad comparada dividido entre cantidad base.' },
    { ja: 'もとにする量 かける 割合', es: 'Cantidad base por proporción.' },
    { ja: '%を小数にすると？', es: '¿Cómo se escribe este porcentaje en decimal?' },
    { ja: '%を小数にするときは、100でわるよ', es: 'Para pasar de porcentaje a decimal, divide entre 100.' },
    { ja: '小数を%にするときは、100をかけるよ', es: 'Para pasar de decimal a porcentaje, multiplica por 100.' },
    { ja: '1割は0.1だよ', es: '1 wari es 0.1.' },
    { ja: '小数点の位置に気をつけて', es: 'Cuidado con dónde pones el punto decimal.' },
    { ja: '日本では小数点を「.」で書くよ', es: 'En Japón el decimal se escribe con punto, no con coma.' },
    { ja: '答えに単位をつけてね', es: 'Pon la unidad en la respuesta.' },
    { ja: '2割引きは、のこりが0.8倍だよ', es: 'Con un descuento de 2 wari, pagas 0.8 veces el precio.' },
  ]},
  { cat: '教室で', items: [
    { ja: '名前を書いてね', es: 'Escribe tu nombre.' },
    { ja: 'あと5分です', es: 'Quedan 5 minutos.' },
    { ja: '終わったら見せてね', es: 'Cuando termines, enséñamelo.' },
    { ja: 'えんぴつを置いてください', es: 'Deja el lápiz, por favor.' },
    { ja: 'あしたはテストだよ', es: 'Mañana hay examen.' },
    { ja: 'よくがんばったね', es: 'Te has esforzado mucho.' },
  ]},
];

/* ========== 表示のための道具 ========== */
function escH(s) { return String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])); }

// 日本語：[ことば|palabra] → タップ用
function renderJa(text, tap) {
  return String(text).replace(/\[([^\]|]+)\|([^\]]+)\]/g, (m, ja, es) =>
    tap ? `<span class="w" data-l="ja" data-w="${escH(ja)}" data-g="${escH(es)}">${escH(ja)}</span>` : escH(ja));
}

// スペイン語：単語帳で長いまとまりから順にさがす
const WORD_RE = /[A-Za-zÁÉÍÓÚÜÑáéíóúüñ²]+/g;
function normEs(w) { return w.toLowerCase(); }
function renderEs(text, tap) {
  if (!tap) return escH(text);
  const s = String(text);
  const toks = []; let last = 0, m;
  WORD_RE.lastIndex = 0;
  while ((m = WORD_RE.exec(s))) {
    if (m.index > last) toks.push({ t: s.slice(last, m.index) });
    toks.push({ t: m[0], w: true }); last = m.index + m[0].length;
  }
  if (last < s.length) toks.push({ t: s.slice(last) });
  let out = '';
  for (let i = 0; i < toks.length; i++) {
    const tk = toks[i];
    if (!tk.w) { out += escH(tk.t); continue; }
    let done = false;
    for (let n = 4; n >= 2 && !done; n--) {
      // i, i+2, i+4 … がことば、そのあいだが空白だけのときにまとめる
      const idx = []; let ok = true;
      for (let k = 0; k < n; k++) {
        const j = i + k * 2;
        if (!toks[j] || !toks[j].w) { ok = false; break; }
        if (k > 0 && !/^\s+$/.test(toks[j - 1].t)) { ok = false; break; }
        idx.push(j);
      }
      if (!ok) continue;
      const phrase = idx.map(j => toks[j].t).join(' ');
      const g = DICT[normEs(phrase)];
      if (g) {
        const raw = toks.slice(i, idx[idx.length - 1] + 1).map(x => x.t).join('');
        out += `<span class="w" data-l="es" data-w="${escH(raw)}" data-g="${escH(g)}">${escH(raw)}</span>`;
        i = idx[idx.length - 1]; done = true;
      }
    }
    if (done) continue;
    const g = DICT[normEs(tk.t)];
    out += g ? `<span class="w" data-l="es" data-w="${escH(tk.t)}" data-g="${escH(g)}">${escH(tk.t)}</span>` : escH(tk.t);
  }
  return out;
}
function T(obj, lang, tap) { // {ja, es} → 表示用HTML
  return lang === 'es' ? renderEs(obj.es, tap) : renderJa(obj.ja, tap);
}
function plain(obj, lang) { return lang === 'es' ? obj.es : String(obj.ja).replace(/\[([^\]|]+)\|[^\]]+\]/g, '$1'); }

/* プリント1まい分（全体）のHTMLをつくる
   opt = { lang:'ja'|'es', ans:bool, tap:bool, tools:bool } */
function renderSheet(opt) {
  const L = opt.lang, W = SHEET.word, tap = !!opt.tap;
  const t = o => T(o, L, tap);
  const wordT = o => t({ ja: o.ja, es: o.es });
  let h = '';
  // 見出し
  h += `<div class="sheet-head">
    <div class="sh-title">${t(SHEET.title)}${opt.ans ? ` <span class="ans-badge">${L === 'es' ? 'Soluciones' : '答え'}</span>` : ''}</div>
    <div class="sh-meta"><span>${t(SHEET.grade)}</span><span class="sh-name">${t(SHEET.name)}<span class="blank-name"></span></span></div>
  </div>`;
  // まとめ
  h += `<div class="sumbox"><div class="sum-top"><span class="sum-t">${t(SHEET.sumTitle)}</span>${diagram(L, null, false, tap, true)}</div>`;
  SHEET.sum.forEach(s => {
    if (s.esOnly && L !== 'es') return;
    h += `<div class="sum-l${s.f ? ' f' : ''}${s.esOnly ? ' note' : ''}">${t(s)}</div>`;
  });
  h += `</div>`;
  // 問題
  SHEET.problems.forEach(p => {
    if (p.pageBreak) h += `<div class="pbreak"></div><div class="sheet-head small"><div class="sh-title">${t(SHEET.title)}</div><div class="sh-meta"><span class="sh-name">${t(SHEET.name)}<span class="blank-name"></span></span></div></div>`;
    h += `<div class="prob${p.challenge ? ' chal' : ''}" id="p${p.no}">`;
    h += `<div class="pq"><span class="pno">${p.no}</span>${p.challenge ? `<span class="chal-b">${wordT(W.challenge)}</span>` : ''}<span class="ptext">${t(p)}</span></div>`;
    if (p.noteEs && L === 'es') h += `<div class="pnote">${renderEs(p.noteEs, tap)}</div>`;
    if (p.table) {
      h += `<table class="ctab"><tbody>`;
      p.rows.forEach((r, ri) => {
        h += `<tr><th>${wordT(r)}</th>`;
        p.cols.forEach(c => {
          const given = (L === 'es' && c.vEs ? c.vEs : c.v)[ri];
          const ansV = (L === 'es' ? c.aEs : c.a)[ri];
          const shown = given != null ? (L === 'es' ? String(given).replace('%', ' %') : given) : '';
          h += `<td>${given != null ? escH(shown) : (opt.ans ? `<span class="ans">${escH(ansV)}</span>` : '')}</td>`;
        });
        h += `</tr>`;
      });
      h += `</tbody></table>`;
    } else {
      if (p.hint) h += `<div class="hint">💡 ${wordT(W.hint)}：${t(p.hint)}</div>`;
      h += `<div class="dia-row">${diagram(L, p, opt.ans, tap, false)}</div>`;
      const sh = L === 'es' ? (p.shikiEs || p.shiki.replace(/＝/g, ' = ').replace(/×/g, ' × ').replace(/÷/g, ' ÷ ').replace(/＋/g, '+').replace(/→/g, '→').replace(/(\d)%/g, '$1 %')) : p.shiki;
      h += `<div class="lines">
        <div class="ln shiki"><span class="lt">${wordT(W.shiki)}</span><span class="lv">${opt.ans ? `<span class="ans">${escH(sh)}</span>` : ''}</span></div>
        <div class="ln answer"><span class="lt">${wordT(W.ans)}</span><span class="lv">${opt.ans ? `<span class="ans">${escH(L === 'es' ? p.ans.es : p.ans.ja)}</span>` : ''}</span></div>
      </div>`;
    }
    if (opt.tools) h += `<div class="tools" data-no="${p.no}"></div>`;
    h += `</div>`;
  });
  return h;
}
// 関係図： [もとにする量] —□倍→ [くらべる量]
function diagram(L, p, ans, tap, isSum) {
  const W = SHEET.word;
  const t = o => T(o, L, tap);
  // 答え "定員 20人" / "plazas: 20" を「なに」と「数」に分ける
  const split = v => { const m = String(v).match(/^(.*?)[:：]?\s+(\S+)$/); return m ? [m[1], m[2]] : [v, '']; };
  const part = (o, i) => ans && p ? `<span class="ans">${escH(split(L === 'es' ? o.es : o.ja)[i])}</span>` : '';
  const rv = ans && p ? `<span class="ans">${escH(p.dia.r.replace('−', ' − ').replace('＋', ' + '))}</span>` : '';
  const box = (cls, label, o) => isSum
    ? `<div class="dbox ${cls}"><span class="dl">${label}</span></div>`
    : `<div class="dbox ${cls}"><span class="dl">${label}</span>
        <div class="wl"><span class="wk">${t(W.what)}</span><span class="wv">${o ? part(o, 0) : ''}</span></div>
        <div class="wl"><span class="wk">${t(W.num)}</span><span class="wv">${o ? part(o, 1) : ''}</span></div></div>`;
  const arrowTop = isSum
    ? `<span class="rw">× ${t({ ja: '[割合|proporción]', es: 'proporción' })}</span>`
    : `<span class="sq">${rv}</span><span class="tw">${t({ ja: '[倍|veces]', es: W.times.es })}</span>`;
  return `<div class="dia${isSum ? ' mini' : ''}">
    ${box('b', t({ ja: '[もとにする量|cantidad base]', es: W.base.es }), p && p.dia.b)}
    <div class="darr"><span class="dr">${arrowTop}</span><span class="dline"></span></div>
    ${box('c', t({ ja: '[くらべる量|cantidad comparada]', es: W.comp.es }), p && p.dia.c)}
  </div>`;
}

/* 印刷とアプリで同じ見た目にするCSS（プリントの形） */
const SHEET_CSS = `
.sheet{font-family:"Hiragino Maru Gothic ProN","Hiragino Kaku Gothic ProN","Yu Gothic","Noto Sans JP",sans-serif;color:#1d2522;line-height:1.45}
.sheet-head{display:flex;justify-content:space-between;align-items:flex-end;border-bottom:3px solid #1f9e86;padding-bottom:3px;margin-bottom:6px;gap:10px}
.sh-title{font-size:21px;font-weight:800}
.sheet-head.small .sh-title{font-size:13px;color:#555}
.sh-meta{display:flex;gap:14px;font-size:14px;align-items:flex-end;white-space:nowrap}
.blank-name{display:inline-block;width:150px;border-bottom:1.5px solid #333;margin-left:6px;height:1.2em}
.ans-badge{background:#e0534a;color:#fff;font-size:13px;padding:1px 10px;border-radius:999px;vertical-align:3px}
.sumbox{border:2px solid #1f9e86;border-radius:10px;padding:5px 12px;margin-bottom:4px;background:#f2fbf8}
.sum-top{display:flex;align-items:center;gap:14px;margin-bottom:2px}
.sum-t{font-weight:800;color:#1f9e86;font-size:14px}
.sum-l{font-size:14px}
.sum-l.f{font-size:16px;font-weight:800}
.sum-l.note{color:#b5443a;font-weight:700}
.prob{border-top:1.5px dashed #b9cfc8;padding:6px 0 7px;break-inside:avoid;page-break-inside:avoid}
.prob.chal{border:2px solid #f0a63e;border-radius:10px;padding:6px 10px;background:#fffaf0;margin-top:4px}
.pq{display:flex;gap:8px;align-items:flex-start;font-size:17px}
.pno{flex:0 0 auto;background:#1f9e86;color:#fff;border-radius:6px;min-width:26px;text-align:center;font-weight:800;line-height:24px;height:24px}
.chal-b{flex:0 0 auto;background:#f0a63e;color:#fff;border-radius:6px;padding:0 8px;font-weight:800;font-size:13px;line-height:24px}
.ptext{flex:1}
.pnote{font-size:13px;color:#555;margin:1px 0 0 34px}
.hint{font-size:13px;color:#6a6355;margin:1px 0 0 34px}
.dia-row{margin:6px 0 2px 34px;display:flex;align-items:center}
.calc{flex:1;border:1.5px dashed #c3cfcb;border-radius:8px;position:relative;min-width:90px}
.calc span{position:absolute;top:1px;left:6px;font-size:10.5px;color:#999}
.dia{display:inline-flex;align-items:flex-end;gap:4px}
.dbox{width:280px;border:2.5px solid #333;border-radius:10px;position:relative;padding:19px 12px 6px}
.dbox.b{background:#fff8dc}.dbox.c{background:#ffeef1}
.dl{position:absolute;top:2px;left:10px;font-size:13px;font-weight:800;color:#444}
.wl{display:flex;align-items:flex-end;gap:6px;height:31px}
.wk{font-size:12px;color:#777;white-space:nowrap;width:52px}
.wv{flex:1;border-bottom:1.5px solid #555;height:28px;display:flex;align-items:flex-end;justify-content:center;font-size:17px;font-weight:800;padding-bottom:2px;white-space:nowrap}
.dv{font-size:14.5px;font-weight:800;white-space:nowrap}
.darr{display:flex;flex-direction:column;align-items:center;width:190px;padding:0 6px}
.dr{font-weight:800;font-size:18px;display:flex;align-items:center;gap:5px;margin-bottom:5px;white-space:nowrap}
.sq{display:inline-flex;align-items:center;justify-content:center;min-width:110px;height:44px;border:2.5px solid #333;border-radius:6px;background:#fff;font-size:17px;padding:0 6px}
.dline{width:100%;height:3px;background:#333;position:relative}
.dline::after{content:"";position:absolute;right:-3px;top:-6px;border:7px solid transparent;border-left:11px solid #333}
.dia.mini{align-items:center}
.dia.mini .dbox{width:auto;height:auto;padding:2px 10px;display:flex;align-items:center}
.dia.mini .dl{font-size:12.5px;position:static}
.dia.mini .darr{width:auto;min-width:90px;padding:0 4px}
.dia.mini .dr{font-size:12px;margin-bottom:1px}
.lines{display:flex;gap:18px;margin:4px 0 0 34px;flex-wrap:nowrap}
.ln{display:flex;align-items:flex-end;gap:6px;font-weight:800}
.ln .lt{font-size:15px;white-space:nowrap}
.ln .lv{border-bottom:1.5px solid #333;min-height:34px;display:inline-flex;align-items:flex-end;padding:0 4px 2px;white-space:nowrap}
.ln.shiki{flex:1}.ln.shiki .lv{flex:1}.ln.answer .lv{width:200px}
.ln .lv .ans{font-size:16px}
.ctab{border-collapse:collapse;margin:8px 0 0 34px;font-size:17px}
.ctab th,.ctab td{border:1.5px solid #333;padding:4px 10px;text-align:center;height:42px}
.ctab th{background:#e2f4ef;width:110px;font-size:14px}
.ctab td{width:130px}
.ans{color:#e0534a;font-weight:800}
.pbreak{break-before:page;page-break-before:always;height:0}
`;
