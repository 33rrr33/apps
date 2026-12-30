/* 体育ボード：画像素材の設定
   このフォルダ（pe-board/sozai/）に画像（png・jpg・webp・svg）を入れて、下の [ ] の中に1行ずつ書きます。
   画像の名前は半角の英数字にしてください。背景が透明のpngがおすすめです。

   ■ 今ある絵を画像に差し替える（replace に素材の記号を書く）
     { replace:'cone', file:'cone.png' },
   ■ 色ちがいを、色ごとの画像に差し替える（書いていない色は、今の絵のまま）
     { replace:'p_run', colors:{ red:'run-red.png', blue:'run-blue.png' } },
   ■ 新しい素材を足す（id は半角英数字で、あとから変えない。width はボードでの横はば。人の高さが約110）
     { id:'tablet2', name:'タブレット', cat:'body', file:'tablet2.png', width:80 },

   cat（分類）：body 体つくり / app 器械運動 / fix 固定施設 / field 陸上 / swim 水泳 / goal ゴール型 / net ネット型
                base ベースボール型 / game ゲーム・鬼遊び / dance 表現 / snow 雪・氷 / fes 運動会 / people 人 / mark しるし
   色：red blue yellow green orange purple pink white black
   素材の記号は items.js の add('ここ', …) にあります。画像が見つからないときは、今の絵が出ます。 */
'use strict';
const SOZAI = [
];
