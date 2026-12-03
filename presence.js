/* DuitKu Presence — mencatat akun yang masuk ke koleksi Firestore "duitku_users/{uid}" supaya admin
   (halaman terpisah admin.html) dapat melihat siapa saja yang memakai DuitKu.
   Yang dicatat HANYA data akun: uid, email, nama akun, penyedia login (Google/email), waktu daftar,
   login terakhir, jumlah login, terakhir aktif, bahasa, dan jenis perangkat. Data keuangan TIDAK dikirim.
   Hanya berjalan bila Firebase aktif dan pengguna masuk dengan akun. Tanpa pustaka tambahan. */
(function () {
  'use strict';
  if (typeof fbAuth === 'undefined' || !fbAuth || typeof fbDb === 'undefined' || !fbDb) return;
  var COL = 'duitku_users', PING = 5 * 60 * 1000, timer = 0, cur = null;
  function dev() {
    var u = navigator.userAgent || '';
    var os = /Android/.test(u) ? 'Android' : /iPhone|iPad|iPod/.test(u) ? 'iOS' : /Windows/.test(u) ? 'Windows' : /Mac OS X|Macintosh/.test(u) ? 'macOS' : /Linux/.test(u) ? 'Linux' : 'Lainnya';
    var br = /Edg\//.test(u) ? 'Edge' : /OPR\//.test(u) ? 'Opera' : /Firefox\//.test(u) ? 'Firefox' : /Chrome\//.test(u) ? 'Chrome' : /Safari\//.test(u) ? 'Safari' : '';
    return os + (br ? ' · ' + br : '') + (/Mobi|Android|iPhone/.test(u) ? ' (ponsel)' : ' (komputer)');
  }
  function provider(u) { var p = (u.providerData || []).map(function (x) { return x.providerId; }); return p.indexOf('google.com') >= 0 ? 'Google' : 'Email'; }
  function now() { return new Date().toISOString(); }
  function start(u) {
    var ref = fbDb.collection(COL).doc(u.uid), first = !sessionStorage.getItem('dk_presence_' + u.uid);
    var base = { uid: u.uid, email: u.email || '', name: u.displayName || '', provider: provider(u), lang: navigator.language || '', device: dev(), lastSeen: now() };
    if (first) {
      try { sessionStorage.setItem('dk_presence_' + u.uid, '1'); } catch (e) {}
      ref.get().then(function (s) {
        var d = Object.assign({}, base, { lastLogin: now(), logins: firebase.firestore.FieldValue.increment(1) });
        if (!s.exists) d.createdAt = (u.metadata && u.metadata.creationTime && new Date(u.metadata.creationTime).toISOString()) || now();
        return ref.set(d, { merge: true });
      }).catch(function () {});
    }
    clearInterval(timer);
    timer = setInterval(function () { if (!document.hidden) ref.set({ lastSeen: now() }, { merge: true }).catch(function () {}); }, PING);
  }
  fbAuth.onAuthStateChanged(function (u) { cur = u; clearInterval(timer); if (u) start(u); });
  document.addEventListener('visibilitychange', function () { if (!document.hidden && cur) fbDb.collection(COL).doc(cur.uid).set({ lastSeen: now() }, { merge: true }).catch(function () {}); });
})();
