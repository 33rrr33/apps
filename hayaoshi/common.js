/* 早押しボタン：親機・子機で共通の部品 */
var HY = (function(){
  var PREFIX = "hayaoshi33r-";

  function lsGet(k){ try { var v = localStorage.getItem(k); return v == null ? null : JSON.parse(v); } catch (e) { return null; } }
  function lsSet(k, v){ try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }

  // つなぎ役（シグナリング）はPeerJSの無料サーバー。ボタンの合図は端末どうしで直接送る
  function peerOpts(){
    var o = { debug: 0, config: { iceServers: [{ urls: "stun:stun.l.google.com:19302" }, { urls: "stun:stun1.l.google.com:19302" }] } };
    var h = lsGet("hy-peer-host"); if (h) for (var k in h) o[k] = h[k];   // テスト用
    return o;
  }
  function peerIdOf(code){ return PREFIX + code; }
  function newCode(){ return String(1000 + Math.floor(Math.random() * 9000)); }
  function cleanCode(s){ return String(s || "").replace(/[^0-9０-９]/g, "").replace(/[０-９]/g, function(c){ return String.fromCharCode(c.charCodeAt(0) - 0xFEE0); }).slice(0, 4); }
  function randId(){ var s = ""; for (var i = 0; i < 12; i++) s += "abcdefghijkmnpqrstuvwxyz23456789"[Math.floor(Math.random() * 32)]; return s; }
  function appBase(){ return location.href.replace(/[#?].*$/, "").replace(/[^/]*$/, ""); }
  function qrSvg(text){
    var q = qrcode(0, "M"); q.addData(text); q.make();
    return q.createSvgTag({ cellSize: 4, margin: 2, scalable: true });
  }
  function esc(s){ return String(s).replace(/[&<>"']/g, function(c){ return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }

  // 画面が暗くならないように（対応ブラウザのみ）
  var lock = null;
  function keepAwake(){
    if (!navigator.wakeLock || lock) return;
    navigator.wakeLock.request("screen").then(function(l){ lock = l; l.addEventListener("release", function(){ lock = null; }); }).catch(function(){});
  }
  document.addEventListener("visibilitychange", function(){ if (document.visibilityState === "visible" && window.__hyAwake) keepAwake(); });

  return { lsGet: lsGet, lsSet: lsSet, peerOpts: peerOpts, peerIdOf: peerIdOf, newCode: newCode, cleanCode: cleanCode,
           randId: randId, appBase: appBase, qrSvg: qrSvg, esc: esc, keepAwake: function(){ window.__hyAwake = true; keepAwake(); } };
})();
