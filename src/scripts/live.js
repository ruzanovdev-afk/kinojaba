/*
 * Автообновление live-матчей. Встраивается в HTML как есть, без сборки,
 * поэтому написан на ES5: работает в Chrome 49 / Firefox 52 (Windows XP) и iOS 15.
 *
 * - раз в 15 секунд берёт /api/live.json (его кеширует CDN);
 * - обновляет счёт у элементов [data-score="<id>"] и подсвечивает изменение;
 * - если появились новые live-матчи, показывает плашку «обновить»;
 * - во фоновой вкладке не опрашивает;
 * - переводит <time data-local> в часовой пояс пользователя.
 */
(function () {
  var INTERVAL = 15000;
  var timer = null;
  var known = {};

  function each(selector, fn) {
    var list = document.querySelectorAll(selector);
    for (var i = 0; i < list.length; i++) fn(list[i]);
  }

  function pad(n) {
    return n < 10 ? '0' + n : String(n);
  }

  function localTimes() {
    var months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    var now = new Date();
    var tomorrow = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
    each('time[data-local]', function (el) {
      var d = new Date(el.getAttribute('datetime'));
      if (isNaN(d.getTime())) return;
      var day;
      if (d.toDateString() === now.toDateString()) day = 'Today';
      else if (d.toDateString() === tomorrow.toDateString()) day = 'Tomorrow';
      else day = months[d.getMonth()] + ' ' + d.getDate();
      el.textContent = day + ', ' + pad(d.getHours()) + ':' + pad(d.getMinutes());
    });
  }

  function flash(el) {
    el.className = el.className.replace(/\s*is-changed/g, '') + ' is-changed';
    setTimeout(function () {
      el.className = el.className.replace(/\s*is-changed/g, '');
    }, 2000);
  }

  function apply(data) {
    var byId = {};
    for (var i = 0; i < data.matches.length; i++) byId[data.matches[i].id] = data.matches[i];

    each('[data-score]', function (el) {
      var m = byId[el.getAttribute('data-score')];
      if (!m) return;
      var text = m.score[0] + ' : ' + m.score[1];
      if (el.textContent !== text) {
        el.textContent = text;
        flash(el);
      }
    });

    each('[data-status]', function (el) {
      var m = byId[el.getAttribute('data-status')];
      if (m && m.status === 'finished') el.style.display = 'none';
    });

    var fresh = false;
    for (var j = 0; j < data.live.length; j++) if (!known[data.live[j]]) fresh = true;
    var bar = document.getElementById('live-refresh');
    if (bar && fresh) bar.removeAttribute('hidden');
  }

  function poll() {
    if (document.hidden) return;
    var xhr = new XMLHttpRequest();
    xhr.open('GET', '/api/live.json', true);
    xhr.onload = function () {
      if (xhr.status !== 200) return;
      try {
        apply(JSON.parse(xhr.responseText));
      } catch (e) {
        /* битый ответ — подождём следующего опроса */
      }
    };
    xhr.send();
  }

  function start() {
    if (!timer) timer = setInterval(poll, INTERVAL);
  }

  function stop() {
    clearInterval(timer);
    timer = null;
  }

  each('[data-live-id]', function (el) {
    known[el.getAttribute('data-live-id')] = true;
  });
  localTimes();

  if (document.querySelector('[data-score]')) {
    start();
    document.addEventListener('visibilitychange', function () {
      if (document.hidden) {
        stop();
      } else {
        poll();
        start();
      }
    });
  }

  // Плеер: по клику на превью подменяем ссылку на iframe. В старых браузерах,
  // где плееры площадок не работают, ссылка просто открывает трансляцию.
  var modern = typeof Promise !== 'undefined' && typeof fetch !== 'undefined' && 'IntersectionObserver' in window;
  each('[data-embed]', function (a) {
    if (!modern) return;
    a.addEventListener('click', function (e) {
      e.preventDefault();
      var frame = document.createElement('iframe');
      var src = a.getAttribute('data-embed');
      // Twitch пускает плеер только на домен из parent — берём реальный хост страницы,
      // сервер за CDN или прокси может знать его неверно.
      if (src.indexOf('player.twitch.tv') !== -1) {
        src = src.replace(/([?&]parent=)[^&]*/, '$1' + encodeURIComponent(location.hostname));
      }
      frame.src = src;
      frame.className = a.getAttribute('data-frame-class') || '';
      frame.setAttribute('allowfullscreen', '');
      frame.setAttribute('allow', 'autoplay; fullscreen; encrypted-media; picture-in-picture');
      frame.title = a.getAttribute('aria-label') || 'Stream';
      // После replaceChild у ссылки уже нет родителя, поэтому берём его заранее.
      var wrap = a.parentNode.parentNode;
      a.parentNode.replaceChild(frame, a);
      // Свечение плавно гаснет при запуске видео: оно считается по постеру, а не по кадру.
      var glow = wrap && wrap.querySelector ? wrap.querySelector('.player-glow') : null;
      if (glow) {
        glow.style.webkitTransition = 'opacity 0.8s';
        glow.style.transition = 'opacity 0.8s';
        glow.style.opacity = '0';
        setTimeout(function () {
          if (glow.parentNode) glow.parentNode.removeChild(glow);
        }, 900);
      }
    });
  });
})();
