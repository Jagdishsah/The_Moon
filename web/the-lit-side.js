/* ==========================================================================
   The Lit Side — interactions
   Vanilla JS, no dependencies. All effects degrade gracefully without JS.
   ========================================================================== */
(function () {
  'use strict';

  var root = document.documentElement;
  var reduceQuery = window.matchMedia('(prefers-reduced-motion: reduce)');

  function $(selector, context) {
    return (context || document).querySelector(selector);
  }

  function $$(selector, context) {
    return Array.prototype.slice.call((context || document).querySelectorAll(selector));
  }

  function clamp(value, min, max) {
    return Math.min(max, Math.max(min, value));
  }

  function scrollBehavior() {
    return reduceQuery.matches ? 'auto' : 'smooth';
  }

  /* ------------------------------------------------------------------------
     Scroll reveal
     ------------------------------------------------------------------------ */
  function initReveal() {
    var elements = $$('.reveal');
    if (!elements.length) return;

    if (!('IntersectionObserver' in window)) {
      elements.forEach(function (el) { el.classList.add('is-visible'); });
      return;
    }

    var observer = new IntersectionObserver(function (entries, obs) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          obs.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -6% 0px' });

    elements.forEach(function (el) { observer.observe(el); });
  }

  /* ------------------------------------------------------------------------
     Reading progress and movement rail
     ------------------------------------------------------------------------ */
  function initNav() {
    var railButtons = $$('.rail-btn');
    var progress = $('#progress');
    var ids = ['top', 'movement-1', 'movement-2', 'movement-3', 'movement-4', 'movement-5', 'movement-6'];
    var sections = ids.map(function (id) { return document.getElementById(id); });

    railButtons.forEach(function (btn) {
      btn.addEventListener('click', function () {
        var target = document.getElementById(btn.getAttribute('data-goto'));
        if (!target) return;
        target.scrollIntoView({ behavior: scrollBehavior(), block: 'start' });
      });
    });

    var ticking = false;

    function update() {
      ticking = false;
      var doc = document.documentElement;
      var maxScroll = Math.max(1, doc.scrollHeight - window.innerHeight);
      var y = window.scrollY || window.pageYOffset || 0;

      if (progress) {
        progress.style.transform = 'scaleX(' + clamp(y / maxScroll, 0, 1).toFixed(4) + ')';
      }

      var midpoint = window.innerHeight * 0.5;
      var active = 'top';
      for (var i = 1; i < sections.length; i++) {
        if (!sections[i]) continue;
        if (sections[i].getBoundingClientRect().top <= midpoint) active = ids[i];
      }

      railButtons.forEach(function (btn) {
        var isActive = btn.getAttribute('data-goto') === active;
        btn.classList.toggle('is-active', isActive);
        if (isActive) btn.setAttribute('aria-current', 'true');
        else btn.removeAttribute('aria-current');
      });
    }

    function requestUpdate() {
      if (ticking) return;
      ticking = true;
      window.requestAnimationFrame(update);
    }

    window.addEventListener('scroll', requestUpdate, { passive: true });
    window.addEventListener('resize', requestUpdate);
    update();
  }

  /* ------------------------------------------------------------------------
     Cursor spotlight and hero parallax
     ------------------------------------------------------------------------ */
  function initPointerFx() {
    var hero = $('#hero');
    var spot = $('#spotlight');
    var finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;

    function onMove(event) {
      if (hero && !reduceQuery.matches) {
        hero.style.setProperty('--px', ((event.clientX / window.innerWidth) - 0.5).toFixed(3));
        hero.style.setProperty('--py', ((event.clientY / window.innerHeight) - 0.5).toFixed(3));
      }
      if (spot && finePointer && !reduceQuery.matches) {
        spot.style.opacity = '1';
        spot.style.transform = 'translate3d(' + event.clientX + 'px,' + event.clientY + 'px,0)';
      }
    }

    window.addEventListener('pointermove', onMove, { passive: true });

    if (spot) {
      document.addEventListener('pointerleave', function () { spot.style.opacity = '0'; });
      window.addEventListener('blur', function () { spot.style.opacity = '0'; });
    }
  }

  /* ------------------------------------------------------------------------
     Starfield canvas
     ------------------------------------------------------------------------ */
  function initSky() {
    var canvas = $('#sky');
    if (!canvas) return;
    var ctx = canvas.getContext && canvas.getContext('2d');
    if (!ctx) return;

    var TAU = Math.PI * 2;
    var width = 0;
    var height = 0;
    var stars = [];
    var raf = null;
    var pointerX = 0;
    var pointerY = 0;
    var targetX = 0;
    var targetY = 0;
    var shooting = null;
    var now = function () { return window.performance && performance.now ? performance.now() : Date.now(); };
    var nextShoot = now() + 6500 + Math.random() * 6000;

    function makeStars() {
      stars = [];
      var count = clamp(Math.round((width * height) / 7000), 90, 270);
      for (var i = 0; i < count; i++) {
        var big = Math.random() > 0.88;
        stars.push({
          x: Math.random() * width,
          y: Math.random() * height,
          r: big ? 1.1 + Math.random() * 0.9 : 0.35 + Math.random() * 0.65,
          alpha: 0.25 + Math.random() * 0.55,
          speed: 0.5 + Math.random() * 1.5,
          phase: Math.random() * TAU,
          depth: 0.3 + Math.random() * 0.7,
          warm: Math.random() > 0.8
        });
      }
    }

    function draw(time) {
      ctx.clearRect(0, 0, width, height);
      var seconds = time * 0.001;
      var still = reduceQuery.matches;

      for (var i = 0; i < stars.length; i++) {
        var s = stars[i];
        var twinkle = still ? 1 : 0.68 + 0.32 * Math.sin(seconds * s.speed + s.phase);
        var alpha = s.alpha * twinkle;
        var x = s.x + pointerX * 12 * s.depth;
        var y = s.y + pointerY * 12 * s.depth;
        ctx.beginPath();
        ctx.arc(x, y, s.r, 0, TAU);
        ctx.fillStyle = s.warm
          ? 'rgba(255,235,198,' + alpha.toFixed(3) + ')'
          : 'rgba(231,240,255,' + alpha.toFixed(3) + ')';
        ctx.fill();
      }

      if (still) return;

      if (!shooting && time > nextShoot) {
        var startX = width * (0.22 + Math.random() * 0.6);
        var startY = height * (0.05 + Math.random() * 0.26);
        var angle = Math.PI * (0.73 + Math.random() * 0.11);
        shooting = {
          start: time,
          duration: 850 + Math.random() * 450,
          x: startX,
          y: startY,
          dx: Math.cos(angle) * 270,
          dy: Math.sin(angle) * 170
        };
      }

      if (shooting) {
        var p = (time - shooting.start) / shooting.duration;
        if (p >= 1) {
          shooting = null;
          nextShoot = time + 8000 + Math.random() * 8000;
        } else {
          var hx = shooting.x + shooting.dx * p;
          var hy = shooting.y + shooting.dy * p;
          var p0 = Math.max(0, p - 0.18);
          var tx = shooting.x + shooting.dx * p0;
          var ty = shooting.y + shooting.dy * p0;
          var gradient = ctx.createLinearGradient(tx, ty, hx, hy);
          gradient.addColorStop(0, 'rgba(255,240,214,0)');
          gradient.addColorStop(0.7, 'rgba(255,240,214,' + (0.55 * (1 - p)).toFixed(3) + ')');
          gradient.addColorStop(1, 'rgba(255,247,230,' + (0.9 * (1 - p)).toFixed(3) + ')');
          ctx.beginPath();
          ctx.moveTo(tx, ty);
          ctx.lineTo(hx, hy);
          ctx.strokeStyle = gradient;
          ctx.lineWidth = 1.4;
          ctx.lineCap = 'round';
          ctx.stroke();
        }
      }
    }

    function frame(time) {
      raf = null;
      if (document.hidden || reduceQuery.matches) return;
      pointerX += (targetX - pointerX) * 0.045;
      pointerY += (targetY - pointerY) * 0.045;
      draw(time);
      raf = window.requestAnimationFrame(frame);
    }

    function start() {
      if (raf || document.hidden) return;
      if (reduceQuery.matches) {
        draw(0);
      } else {
        raf = window.requestAnimationFrame(frame);
      }
    }

    function stop() {
      if (raf) {
        window.cancelAnimationFrame(raf);
        raf = null;
      }
    }

    function resize() {
      var dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      canvas.style.width = width + 'px';
      canvas.style.height = height + 'px';
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      makeStars();
      if (reduceQuery.matches) {
        stop();
        draw(0);
      } else {
        start();
      }
    }

    window.addEventListener('resize', resize);
    window.addEventListener('pointermove', function (event) {
      if (reduceQuery.matches) return;
      targetX = ((event.clientX / window.innerWidth) - 0.5) * 2;
      targetY = ((event.clientY / window.innerHeight) - 0.5) * 2;
    }, { passive: true });

    document.addEventListener('visibilitychange', function () {
      if (document.hidden) stop();
      else start();
    });

    if (reduceQuery.addEventListener) {
      reduceQuery.addEventListener('change', function () {
        if (reduceQuery.matches) {
          stop();
          draw(0);
        } else {
          start();
        }
      });
    }

    resize();
  }

  /* ------------------------------------------------------------------------
     Movement I — knock on the wall
     ------------------------------------------------------------------------ */
  function initWall() {
    var stage = $('#wallStage');
    if (!stage) return;
    var ripples = $('#wallRipples');
    var status = $('#wallStatus');
    var knockCount = 0;
    var knockedTimer = null;

    function setLight(clientX, clientY) {
      var rect = stage.getBoundingClientRect();
      var x = clamp((clientX - rect.left) / rect.width, 0, 1) * 100;
      var y = clamp((clientY - rect.top) / rect.height, 0, 1) * 100;
      stage.style.setProperty('--lx', x.toFixed(1) + '%');
      stage.style.setProperty('--ly', y.toFixed(1) + '%');
      stage.classList.add('is-lit');
    }

    function centerLight() {
      stage.style.setProperty('--lx', '50%');
      stage.style.setProperty('--ly', '44%');
      stage.classList.add('is-lit');
    }

    function knock(x, y) {
      if (!ripples) ripples = $('#wallRipples');
      if (ripples) {
        for (var i = 0; i < 3; i++) {
          var ring = document.createElement('span');
          ring.className = 'knock-ring';
          ring.style.left = x.toFixed(1) + 'px';
          ring.style.top = y.toFixed(1) + 'px';
          ripples.appendChild(ring);
          ring.addEventListener('animationend', function () {
            if (this.parentNode) this.parentNode.removeChild(this);
          });
          window.setTimeout((function (node) {
            return function () { if (node.parentNode) node.parentNode.removeChild(node); };
          })(ring), 1700);
        }
      }

      stage.classList.add('is-knocked');
      window.clearTimeout(knockedTimer);
      knockedTimer = window.setTimeout(function () { stage.classList.remove('is-knocked'); }, 540);

      knockCount += 1;
      if (status) {
        status.textContent = knockCount === 1
          ? 'You knocked on the wall.'
          : 'You knocked again. ' + knockCount + ' knocks.';
      }
    }

    stage.addEventListener('pointermove', function (event) {
      setLight(event.clientX, event.clientY);
    });

    stage.addEventListener('pointerdown', function (event) {
      setLight(event.clientX, event.clientY);
    });

    stage.addEventListener('pointerleave', function () {
      if (!stage.matches(':focus-visible')) stage.classList.remove('is-lit');
    });

    stage.addEventListener('click', function (event) {
      var rect = stage.getBoundingClientRect();
      if (event.detail > 0) {
        setLight(event.clientX, event.clientY);
        knock(event.clientX - rect.left, event.clientY - rect.top);
      } else {
        centerLight();
        knock(rect.width / 2, rect.height * 0.44);
      }
    });

    stage.addEventListener('focus', function () {
      if (stage.matches(':focus-visible')) centerLight();
    });

    stage.addEventListener('blur', function () {
      stage.classList.remove('is-lit', 'is-knocked');
    });
  }

  /* ------------------------------------------------------------------------
     Movement II — turn the moon
     ------------------------------------------------------------------------ */
  function initMoon() {
    var dial = $('#moonDial');
    if (!dial) return;
    var clipShape = $('#moonClipShape');
    var halo = $('#moonHalo');
    var stateLabel = $('#moonState');
    var toggle = $('#moonToggle');

    var CX = 200;
    var CY = 200;
    var R = 132;
    var turn = 0; // 0 = full lit side, 1 = far side
    var animId = null;
    var drag = null;

    function fractionFor(t) {
      return 0.5 - t * 0.485; // full -> very thin sliver near new moon
    }

    function moonPath(fraction) {
      var theta = 2 * Math.PI * fraction;
      var k = Math.cos(theta);
      var points = [[CX, CY - R]];
      var i, angle, y, x;

      if (fraction <= 0.5) {
        for (i = 1; i <= 48; i++) {
          angle = -Math.PI / 2 + Math.PI * i / 48;
          points.push([CX + R * Math.cos(angle), CY + R * Math.sin(angle)]);
        }
        for (i = 1; i <= 48; i++) {
          y = R - 2 * R * i / 48;
          x = CX + R * k * Math.sqrt(Math.max(0, 1 - Math.pow(y / R, 2)));
          points.push([x, CY + y]);
        }
      } else {
        for (i = 1; i <= 48; i++) {
          angle = -Math.PI / 2 - Math.PI * i / 48;
          points.push([CX + R * Math.cos(angle), CY + R * Math.sin(angle)]);
        }
        for (i = 1; i <= 48; i++) {
          y = R - 2 * R * i / 48;
          x = CX - R * k * Math.sqrt(Math.max(0, 1 - Math.pow(y / R, 2)));
          points.push([x, CY + y]);
        }
      }

      return 'M ' + points.map(function (p) {
        return p[0].toFixed(2) + ',' + p[1].toFixed(2);
      }).join(' L ') + ' Z';
    }

    function apply(t) {
      turn = clamp(t, 0, 1);
      var fraction = fractionFor(turn);
      if (clipShape) clipShape.setAttribute('d', moonPath(fraction));

      var illumination = (1 - Math.cos(2 * Math.PI * fraction)) / 2;
      if (halo) halo.style.opacity = (0.12 + 0.88 * illumination).toFixed(3);

      var far = turn >= 0.5;
      if (stateLabel) stateLabel.textContent = far ? 'the side I never saw' : 'the side I saw';
      dial.setAttribute('aria-valuenow', String(Math.round(turn * 100)));
      dial.setAttribute('aria-valuetext', far ? 'far side — the side never seen' : 'lit side — the side seen');
      if (toggle) toggle.textContent = far ? 'Turn back to the lit side' : 'Turn to the far side';
    }

    function animateTo(target) {
      if (animId) {
        window.cancelAnimationFrame(animId);
        animId = null;
      }
      if (reduceQuery.matches) {
        apply(target);
        return;
      }
      var from = turn;
      var start = null;
      var duration = 1150;

      function step(now) {
        if (start === null) start = now;
        var p = Math.min(1, (now - start) / duration);
        var eased = p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;
        apply(from + (target - from) * eased);
        if (p < 1) {
          animId = window.requestAnimationFrame(step);
        } else {
          animId = null;
          apply(target);
        }
      }

      animId = window.requestAnimationFrame(step);
    }

    if (toggle) {
      toggle.addEventListener('click', function () {
        animateTo(turn < 0.5 ? 1 : 0);
      });
    }

    dial.addEventListener('pointerdown', function (event) {
      if (event.button !== undefined && event.button !== 0) return;
      if (animId) {
        window.cancelAnimationFrame(animId);
        animId = null;
      }
      drag = { id: event.pointerId, x: event.clientX, turn: turn };
      if (dial.setPointerCapture) {
        try { dial.setPointerCapture(event.pointerId); } catch (err) { /* ignore */ }
      }
      dial.classList.add('is-dragging');
    });

    dial.addEventListener('pointermove', function (event) {
      if (!drag || event.pointerId !== drag.id) return;
      var dx = event.clientX - drag.x;
      var rect = dial.getBoundingClientRect();
      var range = Math.max(140, Math.min(window.innerWidth * 0.35, rect.width * 0.55));
      apply(drag.turn - dx / range);
    });

    function endDrag(event) {
      if (!drag) return;
      if (event && event.pointerId !== undefined && event.pointerId !== drag.id) return;
      drag = null;
      dial.classList.remove('is-dragging');
    }

    dial.addEventListener('pointerup', endDrag);
    dial.addEventListener('pointercancel', endDrag);
    dial.addEventListener('lostpointercapture', endDrag);

    dial.addEventListener('keydown', function (event) {
      var step = event.shiftKey ? 0.2 : 0.08;
      var next = null;
      var handled = true;

      switch (event.key) {
        case 'ArrowRight':
        case 'ArrowUp':
          next = turn + step;
          break;
        case 'ArrowLeft':
        case 'ArrowDown':
          next = turn - step;
          break;
        case 'Home':
          next = 0;
          break;
        case 'End':
          next = 1;
          break;
        default:
          handled = false;
      }

      if (!handled) return;
      event.preventDefault();
      if (animId) {
        window.cancelAnimationFrame(animId);
        animId = null;
      }
      apply(next);
    });

    apply(0);
  }

  /* ------------------------------------------------------------------------
     Movement III — the rough draft window
     ------------------------------------------------------------------------ */
  function initWindow() {
    var stage = $('#windowStage');
    if (!stage) return;
    var left = $('#windowLeft');
    var right = $('#windowRight');
    var fog = $('#windowFog');
    var toggle = $('#windowToggle');
    var note = $('#windowNote');
    var isOpen = false;

    function setOpen(next) {
      isOpen = !!next;
      stage.classList.toggle('is-open', isOpen);
      if (toggle) {
        toggle.setAttribute('aria-expanded', String(isOpen));
        toggle.textContent = isOpen ? 'Close the window' : 'Open the window';
      }
      if (note) note.textContent = isOpen ? 'one side open, one side shut' : 'one side stays shut';
    }

    if (toggle) {
      toggle.addEventListener('click', function () { setOpen(!isOpen); });
    }

    if (left) {
      left.addEventListener('click', function () { setOpen(!isOpen); });
    }

    function updateFog(event) {
      if (!right || !fog) return;
      var rect = right.getBoundingClientRect();
      var x = clamp((event.clientX - rect.left) / rect.width, 0, 1) * 100;
      var y = clamp((event.clientY - rect.top) / rect.height, 0, 1) * 100;
      fog.style.setProperty('--fog-x', x.toFixed(1) + '%');
      fog.style.setProperty('--fog-y', y.toFixed(1) + '%');
      fog.classList.add('glancing');
    }

    if (right && fog) {
      right.addEventListener('pointerenter', function (event) {
        if (event.pointerType !== 'touch') {
          updateFog(event);
        }
      });
      right.addEventListener('pointermove', updateFog);
      right.addEventListener('pointerdown', updateFog);
      right.addEventListener('pointerleave', function () { fog.classList.remove('glancing'); });
      right.addEventListener('pointercancel', function () { fog.classList.remove('glancing'); });
      right.addEventListener('pointerup', function (event) {
        if (event.pointerType === 'touch') fog.classList.remove('glancing');
      });
    }

    setOpen(false);
  }

  /* ------------------------------------------------------------------------
     Movement IV — lean on the door
     ------------------------------------------------------------------------ */
  function initDoor() {
    var stage = $('#doorStage');
    var button = $('#leanBtn');
    if (!stage || !button) return;
    var status = $('#doorStatus');
    var held = false;
    var resetTimer = null;
    var lastInteraction = 0;

    function setStatus(text) {
      if (status && status.textContent !== text) status.textContent = text;
    }

    function startLeaning() {
      window.clearTimeout(resetTimer);
      resetTimer = null;
      if (held) return;
      held = true;
      lastInteraction = Date.now();
      stage.classList.add('is-leaning');
      button.classList.add('is-held');
      setStatus('a crack of light');
    }

    function stopLeaning() {
      if (!held) return;
      held = false;
      lastInteraction = Date.now();
      stage.classList.remove('is-leaning');
      button.classList.remove('is-held');
      setStatus('it closes.');
      window.clearTimeout(resetTimer);
      resetTimer = window.setTimeout(function () {
        setStatus('barely open');
        resetTimer = null;
      }, 1500);
    }

    button.addEventListener('pointerdown', function (event) {
      if (event.button !== undefined && event.button !== 0 && event.pointerType !== 'touch') return;
      if (event.pointerType === 'touch') event.preventDefault();
      if (button.setPointerCapture) {
        try { button.setPointerCapture(event.pointerId); } catch (err) { /* ignore */ }
      }
      startLeaning();
    });

    button.addEventListener('pointerup', function (event) {
      if (event.pointerType === 'touch') event.preventDefault();
      stopLeaning();
    });
    button.addEventListener('pointercancel', stopLeaning);
    button.addEventListener('lostpointercapture', stopLeaning);
    window.addEventListener('pointerup', function () { if (held) stopLeaning(); });
    window.addEventListener('blur', stopLeaning);

    button.addEventListener('keydown', function (event) {
      if (event.key !== ' ' && event.key !== 'Enter' && event.key !== 'Spacebar') return;
      event.preventDefault();
      if (!event.repeat) startLeaning();
    });

    button.addEventListener('keyup', function (event) {
      if (event.key !== ' ' && event.key !== 'Enter' && event.key !== 'Spacebar') return;
      event.preventDefault();
      stopLeaning();
    });

    button.addEventListener('blur', stopLeaning);

    button.addEventListener('click', function (event) {
      event.preventDefault();
      // Assistive technology can activate the button without pointer/key events.
      if (!held && Date.now() - lastInteraction > 150) {
        startLeaning();
        window.setTimeout(stopLeaning, 750);
      }
    });
  }

  /* ------------------------------------------------------------------------
     Movement V — cathedral or exit
     ------------------------------------------------------------------------ */
  function initChoice() {
    var scene = $('#choiceScene');
    if (!scene) return;
    var stage = $('#choiceStage');
    var buttons = $$('.seg-btn', scene);
    var section = $('#movement-5');
    var lines = section ? $$('[data-choice-line]', section) : [];

    function setMode(mode) {
      var next = mode === 'exit' ? 'exit' : 'heart';
      scene.setAttribute('data-mode', next);
      buttons.forEach(function (button) {
        var active = button.getAttribute('data-choice') === next;
        button.classList.toggle('is-active', active);
        button.setAttribute('aria-pressed', String(active));
      });
      lines.forEach(function (line) {
        line.classList.toggle('is-lit', line.getAttribute('data-choice-line') === next);
      });
    }

    buttons.forEach(function (button) {
      button.addEventListener('click', function () {
        setMode(button.getAttribute('data-choice'));
      });
    });

    if (stage) {
      stage.addEventListener('click', function () {
        setMode(scene.getAttribute('data-mode') === 'heart' ? 'exit' : 'heart');
      });
    }

    setMode(scene.getAttribute('data-mode') || 'heart');
  }

  /* ------------------------------------------------------------------------
     Movement VI — distance of the moon
     ------------------------------------------------------------------------ */
  function initDistance() {
    var stage = $('#distanceStage');
    if (!stage) return;
    var label = $('#distanceLabel');
    var button = $('#distanceBtn');
    var distance = 0.42;
    var animId = null;
    var drag = null;
    var bands = [
      { max: 0.34, text: 'come closer', aria: 'near — come closer', button: 'near', value: 'near' },
      { max: 0.75, text: 'a light over there', aria: 'mid distance — a light over there', value: 'middle distance' },
      { max: 1.01, text: 'not a promise, not a plan', aria: 'far — a light over there, not a promise, not a plan', value: 'far' }
    ];

    function bandFor(value) {
      if (value < bands[0].max) return bands[0];
      if (value < bands[1].max) return bands[1];
      return bands[2];
    }

    function apply(value) {
      distance = clamp(value, 0, 1);
      var x = 24 + distance * 60;
      var y = 56 - distance * 22;
      var scale = 1.06 - distance * 0.28;
      stage.style.setProperty('--x', x.toFixed(2) + '%');
      stage.style.setProperty('--y', y.toFixed(2) + '%');
      stage.style.setProperty('--scale', scale.toFixed(3));
      stage.setAttribute('aria-valuenow', String(Math.round(distance * 100)));
      var band = bandFor(distance);
      stage.setAttribute('aria-valuetext', band.aria);
      if (label && label.textContent !== band.text) label.textContent = band.text;
      if (button) {
        var text = distance < 0.5 ? 'Let it drift' : 'Bring it near';
        if (button.textContent !== text) button.textContent = text;
      }
    }

    function animateTo(target) {
      if (animId) {
        window.cancelAnimationFrame(animId);
        animId = null;
      }
      target = clamp(target, 0, 1);
      if (reduceQuery.matches) {
        apply(target);
        return;
      }
      var from = distance;
      var start = null;
      var duration = 1500;

      function step(now) {
        if (start === null) start = now;
        var p = Math.min(1, (now - start) / duration);
        var eased = p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2;
        apply(from + (target - from) * eased);
        if (p < 1) {
          animId = window.requestAnimationFrame(step);
        } else {
          animId = null;
          apply(target);
        }
      }

      animId = window.requestAnimationFrame(step);
    }

    if (button) {
      button.addEventListener('click', function () {
        animateTo(distance < 0.5 ? 1 : 0);
      });
    }

    stage.addEventListener('pointerdown', function (event) {
      if (event.button !== undefined && event.button !== 0) return;
      if (animId) {
        window.cancelAnimationFrame(animId);
        animId = null;
      }
      drag = { id: event.pointerId, x: event.clientX, distance: distance };
      if (stage.setPointerCapture) {
        try { stage.setPointerCapture(event.pointerId); } catch (err) { /* ignore */ }
      }
      stage.classList.add('is-dragging');
    });

    stage.addEventListener('pointermove', function (event) {
      if (!drag || event.pointerId !== drag.id) return;
      var dx = event.clientX - drag.x;
      var rect = stage.getBoundingClientRect();
      var range = Math.max(150, Math.min(window.innerWidth * 0.5, rect.width * 0.75));
      apply(drag.distance + dx / range);
    });

    function endDrag(event) {
      if (!drag) return;
      if (event && event.pointerId !== undefined && event.pointerId !== drag.id) return;
      drag = null;
      stage.classList.remove('is-dragging');
    }

    stage.addEventListener('pointerup', endDrag);
    stage.addEventListener('pointercancel', endDrag);
    stage.addEventListener('lostpointercapture', endDrag);

    stage.addEventListener('keydown', function (event) {
      var step = event.shiftKey ? 0.2 : 0.07;
      var next = null;
      var handled = true;

      switch (event.key) {
        case 'ArrowRight':
        case 'ArrowUp':
          next = distance + step;
          break;
        case 'ArrowLeft':
        case 'ArrowDown':
          next = distance - step;
          break;
        case 'Home':
          next = 0;
          break;
        case 'End':
          next = 1;
          break;
        default:
          handled = false;
      }

      if (!handled) return;
      event.preventDefault();
      if (animId) {
        window.cancelAnimationFrame(animId);
        animId = null;
      }
      apply(next);
    });

    apply(distance);
  }

  try {
    root.classList.add('js');
    initReveal();
    initNav();
    initPointerFx();
    initSky();
    initWall();
    initMoon();
    initWindow();
    initDoor();
    initChoice();
    initDistance();
  } catch (error) {
    root.classList.remove('js');
    if (window.console && console.error) console.error('The Lit Side failed to initialise:', error);
  }
})();
