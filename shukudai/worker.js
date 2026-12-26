// 画像の中のQRコードを、いちどに全部さがす係（画面が止まらないように別に動かす）
importScripts('lib/zxing-reader.js');
ZXingWASM.prepareZXingModule({
  overrides: { locateFile: (p) => new URL('lib/' + p, self.location.href).href },
  fireImmediately: true
}).then(() => postMessage({ ready: true }), (e) => postMessage({ fatal: String(e) }));

self.onmessage = async (ev) => {
  const { id, buf, w, h } = ev.data;
  try {
    const res = await ZXingWASM.readBarcodes(new ImageData(new Uint8ClampedArray(buf), w, h), {
      formats: ['QRCode'], tryHarder: true, tryRotate: true, tryInvert: false, tryDownscale: true, maxNumberOfSymbols: 255
    });
    postMessage({ id, codes: res.filter((r) => r.isValid).map((r) => ({
      text: r.text,
      p: [r.position.topLeft, r.position.topRight, r.position.bottomRight, r.position.bottomLeft].map((q) => [q.x, q.y])
    })) });
  } catch (e) {
    postMessage({ id, codes: [], error: String(e) });
  }
};
