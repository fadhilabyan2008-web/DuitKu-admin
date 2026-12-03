/* DuitKu Feedback — nilai, saran kritik, dan kuesioner dikirim ke pengembang.
   Jalur 1: Firestore (koleksi "duitku_feedback") bila Firebase aktif dan pengguna masuk.
   Jalur 2: email ke pengembang (tombol di lembar konfirmasi) — selalu tersedia, tanpa server.
   ISI alamat email pengembang di firebase-config.js:  window.DUITKU_DEV_EMAIL = "emailkamu@contoh.com";  */
(function () {
  'use strict';
  if (typeof A === 'undefined' || !A.sendFeedback || !A.sendSurvey) return;
  var DEV = function () { return window.DUITKU_DEV_EMAIL || ''; };
  function dev(o) { return Object.assign({ app: 'DuitKu', at: new Date().toISOString(), rating: (D.settings && D.settings.rating) || null, ua: navigator.userAgent, lang: navigator.language, name: P && P.name || '' }, o); }
  function toCloud(doc) {
    try { if (typeof CLOUD !== 'undefined' && CLOUD && fbDb && CU) { doc.uid = CU.uid; doc.email = CU.email || ''; doc.status = 'baru'; return fbDb.collection('duitku_feedback').add(doc).then(function () { return true; }, function () { return false; }); } } catch (e) {}
    return Promise.resolve(false);
  }
  function text(doc) {
    var L = ['DuitKu — masukan pengguna', 'Waktu: ' + doc.at, 'Nama: ' + doc.name, 'Nilai: ' + (doc.rating ? doc.rating + '/5' : '-'), ''];
    if (doc.kind === 'saran') L.push('Saran/kritik:', doc.text);
    else { var s = doc.survey || {}; L.push('Kuesioner:', 'Kemudahan: ' + s.ease, 'Manfaat: ' + s.usefulness, 'Desain: ' + s.design, 'Insight/AI: ' + s.ai, 'Rekomendasi: ' + s.recommend, 'Fitur dipakai: ' + (s.used || []).join(', '), 'Fitur kurang: ' + s.missing, 'Bug: ' + s.bug, 'Lainnya: ' + s.extra); }
    L.push('', 'Perangkat: ' + doc.ua);
    return L.join('\n');
  }
  function deliver(doc) {
    var body = text(doc), email = DEV();
    var cl = Promise.race([toCloud(Object.assign({}, doc)), new Promise(function (r) { setTimeout(function () { r(false); }, 3500); })]);
    cl.then(function (ok) {
      var subj = 'Masukan DuitKu (' + doc.kind + ')'; var gm = 'https://mail.google.com/mail/?view=cm&fs=1&to=' + encodeURIComponent(email) + '&su=' + encodeURIComponent(subj) + '&body=' + encodeURIComponent(body.slice(0, 1800)); var href = 'mailto:' + email + '?subject=' + encodeURIComponent('Masukan DuitKu (' + doc.kind + ')') + '&body=' + encodeURIComponent(body);
      openModal('Kirim ke pengembang',
        '<p class="muted">Terima kasih! Masukanmu sudah tersimpan di perangkat' + (ok ? ' dan <b>terkirim ke pengembang</b>.' : '.') + '</p>' +
        (ok ? '' : '<p class="muted sm">Agar sampai ke pengembang, kirim lewat email di bawah.</p>') +
        '<div class="fb-act"><a class="btn ghost" href="' + href + '">Aplikasi email</a><button type="button" class="btn ghost" id="fbCopy">Salin teks</button><a class="btn fb-gm" href="' + gm + '" target="_blank" rel="noopener">Buka Gmail</a></div>' + '<p class="muted sm">Tujuan: ' + (email || '-') + '</p>' +
        (email ? '' : '<small class="muted">Alamat email pengembang belum diatur (window.DUITKU_DEV_EMAIL di firebase-config.js).</small>'));
      var c = document.getElementById('fbCopy');
      if (c) c.onclick = function () { var ok2 = false; try { var t = document.createElement('textarea'); t.value = body; t.style.cssText = 'position:fixed;opacity:0'; document.body.appendChild(t); t.select(); ok2 = document.execCommand('copy'); t.remove(); } catch (e) {} if (!ok2) { try { navigator.clipboard.writeText(body); ok2 = true; } catch (e) {} } toast(ok2 ? 'Teks disalin' : 'Gagal menyalin', ok2 ? undefined : 'err'); };
    });
  }
  var sf = A.sendFeedback, ss = A.sendSurvey;
  A.sendFeedback = function () {
    var el = document.getElementById('appFeedback'), v = el && el.value.trim(), n = ((D.settings.feedbacks || []).length);
    var r = sf.apply(this, arguments);
    if (v && (D.settings.feedbacks || []).length > n) deliver(dev({ kind: 'saran', text: v }));
    return r;
  };
  A.sendSurvey = function () {
    var root = document.getElementById('appSurvey'), n = ((D.settings.surveys || []).length);
    var r = ss.apply(this, arguments);
    var list = D.settings.surveys || [];
    if (list.length > n) deliver(dev({ kind: 'kuesioner', survey: list[list.length - 1] }));
    return r;
  };
})();
