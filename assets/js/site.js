(function () {

        var lightbox = document.getElementById('lightbox');
        var lbImg = document.getElementById('lightbox-img');
        var lbCap = document.getElementById('lightbox-caption');

        function openLightbox(src, alt, caption) {
          if (!lightbox || !lbImg || !lbCap) return;
          lbImg.src = src;
          lbImg.alt = alt || '';
          lbCap.textContent = caption || '';
          lightbox.classList.add('open');
          document.body.style.overflow = 'hidden';
        }
        function closeLightbox() {
          if (!lightbox) return;
          lightbox.classList.remove('open');
          document.body.style.overflow = '';
        }
        var lbClose = document.getElementById('lightbox-close');
        if (lbClose) lbClose.addEventListener('click', closeLightbox);
        if (lightbox) lightbox.addEventListener('click', function (e) {
          if (e.target === lightbox) closeLightbox();
        });
        document.addEventListener('keydown', function (e) {
          if (e.key === 'Escape') closeLightbox();
        });

        // Thumbnail switching inside each dog card
        var buttons = document.querySelectorAll('.thumbs button');
        buttons.forEach(function (btn) {
          btn.addEventListener('click', function () {
            var target = btn.getAttribute('data-target');
            var main = document.getElementById('photo-' + target);
            var cap = document.getElementById('caption-' + target);
            if (main) {
              main.src = btn.getAttribute('data-src');
              main.alt = btn.getAttribute('data-alt') || '';
            }
            if (cap) cap.textContent = btn.getAttribute('data-caption') || '';
            var siblings = btn.parentElement.querySelectorAll('button');
            siblings.forEach(function (b) { b.classList.remove('active'); });
            btn.classList.add('active');
          });
        });

        // Breed catalogue filter (in-memory only)
        var filterBtns = document.querySelectorAll('.breed-nav button[data-filter]');
        var breedCards = document.querySelectorAll('.breed-card[data-size]');
        var breedGroups = document.querySelectorAll('.breed-group[data-group]');
        filterBtns.forEach(function (fb) {
          fb.addEventListener('click', function () {
            var f = fb.getAttribute('data-filter');
            filterBtns.forEach(function (b) { b.classList.toggle('active', b === fb); });
            breedCards.forEach(function (card) {
              card.hidden = !(f === 'all' || card.getAttribute('data-size') === f);
            });
            breedGroups.forEach(function (g) {
              g.style.display = (f === 'all' || g.getAttribute('data-group') === f) ? '' : 'none';
            });
          });
        });
        // Breed jump links: clear the size filter so the target card is visible
        function showBreedFromHash() {
          var id = location.hash.slice(1);
          if (!id || id.indexOf('breed-') !== 0) return;
          var card = document.getElementById(id);
          if (!card || !card.classList.contains('breed-card')) return;
          filterBtns.forEach(function (b) {
            b.classList.toggle('active', b.getAttribute('data-filter') === 'all');
          });
          breedCards.forEach(function (c) { c.hidden = false; });
          breedGroups.forEach(function (g) { g.style.display = ''; });
          card.scrollIntoView({ behavior: 'instant', block: 'start' });
        }
        window.addEventListener('hashchange', showBreedFromHash);
        showBreedFromHash();
        // Header nav: if it overflows sideways (mobile), bring the current page into view
        var headerNav = document.querySelector('.site-header nav');
        if (headerNav && headerNav.scrollWidth > headerNav.clientWidth) {
          var currentLink = headerNav.querySelector('a[aria-current="page"]');
          if (currentLink) {
            var navRect = headerNav.getBoundingClientRect();
            var linkRect = currentLink.getBoundingClientRect();
            headerNav.scrollLeft += linkRect.left - navRect.left - 12;
          }
        }

        // ----- Accordions for long tabs (care / life / health) -----
        // Content stays in the DOM; only display is toggled.
        var accordionCounter = 0;
        function setPanelState(header, panel, open) {
          panel.hidden = !open;
          header.setAttribute('aria-expanded', open ? 'true' : 'false');
          var ind = header.querySelector('.accordion-indicator');
          if (ind) ind.textContent = open ? '△' : '▽';
        }
        function setupAccordionHeader(header, panel, initiallyOpen) {
          accordionCounter += 1;
          if (!panel.id) panel.id = 'accordion-panel-' + accordionCounter;
          header.classList.add('accordion-header');
          header.setAttribute('role', 'button');
          header.setAttribute('tabindex', '0');
          header.setAttribute('aria-controls', panel.id);
          var ind = document.createElement('span');
          ind.className = 'accordion-indicator';
          ind.setAttribute('aria-hidden', 'true');
          ind.textContent = initiallyOpen ? '△' : '▽';
          header.appendChild(ind);
          header._accordionPanel = panel;
          panel._accordionHeader = header;
          setPanelState(header, panel, !!initiallyOpen);
          function toggle() {
            setPanelState(header, panel, panel.hidden);
          }
          header.addEventListener('click', toggle);
          header.addEventListener('keydown', function (e) {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              toggle();
            }
          });
        }
        function ensureOpenForTarget(target) {
          if (!target) return;
          // FAQ: open the containing (or targeted) question
          if (target.tagName === 'DETAILS') { target.open = true; }
          else if (target.closest) {
            var det = target.closest('details.faq');
            if (det) det.open = true;
          }
          if (target.id === 'faq-general') {
            var firstFaq = document.querySelector('#faq details.faq');
            if (firstFaq) firstFaq.open = true;
          }
          // Target is an accordion header itself (e.g. #care-general, #life-welcome, #life-age)
          if (target.classList && target.classList.contains('accordion-header') && target._accordionPanel) {
            setPanelState(target, target._accordionPanel, true);
            return;
          }
          // Target contains a panel (e.g. health cards #health-gene, #health-hospital)
          if (target.querySelector) {
            var innerPanels = target.querySelectorAll('.accordion-panel');
            for (var i = 0; i < innerPanels.length; i++) {
              if (innerPanels[i]._accordionHeader) {
                setPanelState(innerPanels[i]._accordionHeader, innerPanels[i], true);
              }
            }
            if (innerPanels.length) return;
          }
          // Target sits inside a panel (e.g. #care-cuts, #life-step4, #life-step5)
          if (target.closest) {
            var panel = target.closest('.accordion-panel');
            if (panel && panel._accordionHeader) {
              setPanelState(panel._accordionHeader, panel, true);
            }
          }
        }

        // Care & Life: group by .care-section-title headings
        ['care', 'life'].forEach(function (sectionId) {
          var sec = document.getElementById(sectionId);
          if (!sec) return;
          var headers = Array.prototype.slice.call(sec.querySelectorAll(':scope > .care-section-title'));
          headers.forEach(function (header, idx) {
            var panel = document.createElement('div');
            panel.className = 'accordion-panel';
            var next = header.nextElementSibling;
            while (next && !(next.classList && next.classList.contains('care-section-title'))) {
              var cur = next;
              next = next.nextElementSibling;
              panel.appendChild(cur);
            }
            sec.insertBefore(panel, next);
            setupAccordionHeader(header, panel, idx === 0);
          });
        });

        // Health: group by cards / gene-mech blocks, heading is the inner h3
        (function () {
          var healthSec = document.getElementById('health');
          if (!healthSec) return;
          var items = Array.prototype.slice.call(
            healthSec.querySelectorAll(':scope > .gene-mech, :scope > .card')
          ).filter(function (it) { return it.id && it.id.indexOf('health-') === 0; });
          items.forEach(function (item, idx) {
            var h3 = item.querySelector(':scope > h3, :scope > h2');
            if (!h3) return;
            var panel = document.createElement('div');
            panel.className = 'accordion-panel';
            var child = h3.nextElementSibling;
            while (child) {
              var curChild = child;
              child = child.nextElementSibling;
              panel.appendChild(curChild);
            }
            item.appendChild(panel);
            setupAccordionHeader(h3, panel, idx === 0);
          });
  
        // Cross-page anchors: when arriving with a #hash (or on hashchange),
        // open the accordion / details containing the target, then scroll to it.
        function scrollToHashTarget() {
          var id = window.location.hash ? window.location.hash.slice(1) : '';
          if (!id) return;
          var target = document.getElementById(id);
          if (!target) return;
          ensureOpenForTarget(target);
          setTimeout(function () {
            target.scrollIntoView({ block: 'start', behavior: 'instant' });
          }, 60);
        }
        if (window.location.hash) {
          scrollToHashTarget();
          // Late-loading images can shift the layout; correct once more.
          window.addEventListener('load', function () {
            setTimeout(scrollToHashTarget, 150);
          });
        }
        window.addEventListener('hashchange', scrollToHashTarget);
      })();

        // FAQ: first question open, the rest closed (details elements are native accordions)
        (function () {
          var faqs = document.querySelectorAll('#faq details.faq');
          faqs.forEach(function (d, i) { d.open = (i === 0); });
  
        // Cross-page anchors: when arriving with a #hash (or on hashchange),
        // open the accordion / details containing the target, then scroll to it.
        function scrollToHashTarget() {
          var id = window.location.hash ? window.location.hash.slice(1) : '';
          if (!id) return;
          var target = document.getElementById(id);
          if (!target) return;
          ensureOpenForTarget(target);
          setTimeout(function () {
            target.scrollIntoView({ block: 'start', behavior: 'instant' });
          }, 60);
        }
        if (window.location.hash) {
          scrollToHashTarget();
          // Late-loading images can shift the layout; correct once more.
          window.addEventListener('load', function () {
            setTimeout(scrollToHashTarget, 150);
          });
        }
        window.addEventListener('hashchange', scrollToHashTarget);
      })();

        // Health sub-navigation: open the target section, then scroll
        document.querySelectorAll('.subnav a[href^="#"]').forEach(function (a) {
          a.addEventListener('click', function (e) {
            var target = document.getElementById(a.getAttribute('href').slice(1));
            if (!target) return;
            e.preventDefault();
            ensureOpenForTarget(target);
            setTimeout(function () {
              target.scrollIntoView({ behavior: 'smooth', block: 'start' });
            }, 40);
          });
        });


        // Tap main photo to enlarge
        document.querySelectorAll('[data-lightbox]').forEach(function (btn) {
          btn.addEventListener('click', function () {
            var key = btn.getAttribute('data-lightbox');
            var main = document.getElementById('photo-' + key);
            var cap = document.getElementById('caption-' + key);
            if (main) openLightbox(main.src, main.alt, cap ? cap.textContent : '');
          });
        });

        // Postcards: tap to enlarge (uses the shared lightbox)
        document.querySelectorAll('.postcard img').forEach(function (img) {
          var fig = img.closest ? img.closest('figure') : null;
          var titleEl = fig ? fig.querySelector('.pc-title') : null;
          var noteEl = fig ? fig.querySelector('.pc-note') : null;
          var caption = (titleEl ? titleEl.textContent : '') +
            (noteEl ? ' ― ' + noteEl.textContent : '');
          img.tabIndex = 0;
          img.setAttribute('role', 'button');
          img.setAttribute('aria-label', (titleEl ? titleEl.textContent : 'ポストカード') + 'を大きく表示');
          function openPostcard() { openLightbox(img.src, img.alt, caption); }
          img.addEventListener('click', openPostcard);
          img.addEventListener('keydown', function (e) {
            if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openPostcard(); }
          });
        });

        // Back to top: floating button appears after scrolling, both buttons
        // scroll smoothly to the very top without changing the active tab.
        var backToTopFloat = document.getElementById('back-to-top-float');
        var BACK_TO_TOP_THRESHOLD = 600;
        function updateBackToTopVisibility() {
          if (!backToTopFloat) return;
          var show = window.scrollY > BACK_TO_TOP_THRESHOLD;
          backToTopFloat.classList.toggle('visible', show);
          backToTopFloat.setAttribute('aria-hidden', show ? 'false' : 'true');
          backToTopFloat.tabIndex = show ? 0 : -1;
        }
        var backToTopTicking = false;
        window.addEventListener('scroll', function () {
          if (backToTopTicking) return;
          backToTopTicking = true;
          requestAnimationFrame(function () {
            updateBackToTopVisibility();
            backToTopTicking = false;
          });
        }, { passive: true });
        updateBackToTopVisibility();
        document.querySelectorAll('[data-back-to-top]').forEach(function (btn) {
          btn.addEventListener('click', function () {
            var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
            window.scrollTo({ top: 0, behavior: reduceMotion ? 'auto' : 'smooth' });
          });
        });

        // Cross-page anchors: when arriving with a #hash (or on hashchange),
        // open the accordion / details containing the target, then scroll to it.
        function scrollToHashTarget() {
          var id = window.location.hash ? window.location.hash.slice(1) : '';
          if (!id) return;
          var target = document.getElementById(id);
          if (!target) return;
          ensureOpenForTarget(target);
          setTimeout(function () {
            target.scrollIntoView({ block: 'start', behavior: 'instant' });
          }, 60);
        }
        if (window.location.hash) {
          scrollToHashTarget();
          // Late-loading images can shift the layout; correct once more.
          window.addEventListener('load', function () {
            setTimeout(scrollToHashTarget, 150);
          });
        }
        window.addEventListener('hashchange', scrollToHashTarget);
      })();

      // Age converter (index page)
      (function () {
        var btn = document.getElementById('age-calc');
        if (!btn) return;
        btn.addEventListener('click', function () {
          var result = document.getElementById('age-result');
          var size = document.getElementById('age-size').value;
          var birth = document.getElementById('age-birth').value;
          var years;
          if (birth) {
            var b = new Date(birth + 'T00:00:00');
            var now = new Date();
            years = (now - b) / (365.25 * 24 * 3600 * 1000);
            if (isNaN(years) || years < 0) { result.textContent = '生年月日を確認してください。'; return; }
          } else {
            var y = parseFloat(document.getElementById('age-years').value) || 0;
            var m = parseFloat(document.getElementById('age-months').value) || 0;
            years = y + m / 12;
            if (years <= 0) { result.textContent = '生年月日か年齢を入れてください。'; return; }
          }
          var human;
          if (size === 'large') {
            human = years <= 1 ? 12 * years : 12 + 7 * (years - 1);
          } else if (years <= 1) human = 15 * years;
          else if (years <= 2) human = 15 + 9 * (years - 1);
          else human = 24 + 4 * (years - 2);
          var seniorFrom = size === 'small' ? 10 : size === 'medium' ? 8 : 7;
          var stage = years < 1 ? '子犬期' : years >= seniorFrom ? 'シニア期' : '成犬期';
          var ageText = years < 1 ? '生後' + Math.round(years * 12) + 'か月' : Math.floor(years) + '歳' + (Math.round((years % 1) * 12) ? Math.round((years % 1) * 12) + 'か月' : '');
          result.textContent = ageText + 'は、人間に換算すると約' + Math.round(human) + '歳。ライフステージは「' + stage + '」です。';
        });
      })();

      // Monthly care (index page)
      (function () {
        var body = document.getElementById('monthly-care-body');
        if (!body) return;
        var notes = [
          '寒さが厳しい時期です。室内の暖かさと乾燥に気を配り、散歩は足先の冷えにも注意しましょう。',
          'まだ寒い日が続きます。換毛が始まる犬もいるので、ブラッシングをこまめに。',
          '暖かくなり、ノミ・マダニの活動が始まります。予防の開始時期をかかりつけと相談しましょう。狂犬病予防注射の案内が届く時期でもあります。',
          '狂犬病予防注射と登録の時期です。フィラリア予防の開始も、地域の蚊の発生に合わせて準備しましょう。',
          'フィラリア予防が始まる時期です。気温が上がるので、散歩は涼しい時間帯に。',
          '梅雨の時期です。湿気で皮膚や耳のトラブルが増えやすいので、シャンプー後の乾燥をしっかりと。',
          '暑さ対策が大切な時期です。散歩は早朝や夕方にし、水分補給と熱中症に注意しましょう。',
          '真夏です。アスファルトの熱さで肉球をやけどしないよう、散歩の時間帯と路面の温度を確認しましょう。',
          '暑さが残る時期です。台風への備えも含め、防災用品の点検をしておくと安心です。',
          '涼しくなり、散歩しやすい時期です。食欲が増える犬もいるので、体重の変化を見ながら食事量を調整しましょう。',
          '寒さが始まります。フィラリア予防は、蚊がいなくなってから1か月後まで続けるのが目安とされます。',
          '冬のケアの時期です。室内の乾燥と、湯たんぽやこたつでの低温やけどに注意しましょう。'
        ];
        var month = new Date().getMonth();
        var title = document.getElementById('monthly-care-title');
        if (title) title.textContent = '今月のケア（' + (month + 1) + '月）';
        body.textContent = notes[month];
      })();

      // Breed compare (breeds page) — reads the cards on this page
      (function () {
        var selA = document.getElementById('compare-a');
        var selB = document.getElementById('compare-b');
        if (!selA || !selB) return;
        var cards = Array.prototype.slice.call(document.querySelectorAll('.breed-card'));
        function cardName(card) { var h = card.querySelector('h4'); return h ? h.textContent.trim() : card.id; }
        cards.forEach(function (card) {
          [selA, selB].forEach(function (sel) {
            var opt = document.createElement('option');
            opt.value = card.id; opt.textContent = cardName(card);
            sel.appendChild(opt);
          });
        });
        var poodle = document.getElementById('breed-poodle');
        if (poodle) selA.value = 'breed-poodle';
        if (cards.length > 1) selB.value = cards[0].id === selA.value ? cards[1].id : cards[0].id;
        function field(card, label) {
          var dts = card.querySelectorAll('.breed-rows dt');
          for (var i = 0; i < dts.length; i++) {
            if (dts[i].textContent.trim() === label) {
              var dd = dts[i].nextElementSibling;
              return dd ? dd.textContent.trim() : '';
            }
          }
          return '';
        }
        function stats(card) {
          var el = card.querySelector('.breed-stats');
          return el ? el.textContent.trim().replace(/\s+/g, ' ') : '';
        }
        function sizeLabel(card) {
          var el = card.querySelector('.size-chip');
          return el ? el.textContent.trim() : '';
        }
        document.getElementById('compare-btn').addEventListener('click', function () {
          var a = document.getElementById(selA.value);
          var b = document.getElementById(selB.value);
          var out = document.getElementById('compare-result');
          if (!a || !b) return;
          var rows = [
            ['大きさ', sizeLabel(a), sizeLabel(b)],
            ['体高・体重', stats(a), stats(b)],
            ['性格', field(a, '性格'), field(b, '性格')],
            ['運動量', field(a, '運動量'), field(b, '運動量')],
            ['お手入れの手間', field(a, 'お手入れの手間'), field(b, 'お手入れの手間')],
            ['暮らしのポイント', field(a, '暮らしのポイント'), field(b, '暮らしのポイント')]
          ];
          var html = '<table class="compare-table"><tr><th></th><th>' + cardName(a) + '</th><th>' + cardName(b) + '</th></tr>';
          rows.forEach(function (r) {
            html += '<tr><th>' + r[0] + '</th><td>' + r[1] + '</td><td>' + r[2] + '</td></tr>';
          });
          html += '</table>';
          out.innerHTML = html;
        });
      })();

      // Cost simulator (life page)
      (function () {
        var btn = document.getElementById('cost-calc');
        if (!btn) return;
        function num(id) { return parseFloat(document.getElementById(id).value) || 0; }
        btn.addEventListener('click', function () {
          var monthly = num('cost-food') + num('cost-trim-price') * num('cost-trim-freq') + num('cost-medical') / 12 + num('cost-other');
          var years = num('cost-years') || 13;
          var lifetime = monthly * 12 * years;
          function yen(n) { return Math.round(n).toLocaleString('ja-JP') + '円'; }
          document.getElementById('cost-result').textContent =
            '月額の目安は約' + yen(monthly) + '、' + years + '年間の合計は約' + yen(lifetime) + 'です。';
        });
      })();
