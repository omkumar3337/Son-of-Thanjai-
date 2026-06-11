/* ============================================
   SON OF THANJAI — Script
   Frame Player · Gallery · GSAP · AOS
   ============================================ */
(function () {
    'use strict';

    /* ---------- Config ---------- */
    const FRAME_DIR  = 'assets-jpg/';
    const TOTAL      = 288;
    const FPS        = 24;

    /* ---------- Cached Elements ---------- */
    const $loading = document.getElementById('loading-screen');
    const $loadingBar = document.getElementById('loading-bar');
    const $heroCanvas = document.getElementById('hero-canvas');
    const $heroCtx = $heroCanvas ? $heroCanvas.getContext('2d') : null;
    const $navbar = document.getElementById('navbar');
    const $mobileToggle = document.getElementById('mobile-toggle');
    const $mobileOverlay = document.getElementById('mobile-overlay');
    const $galTrack = document.getElementById('gallery-track');
    const $galPrev = document.getElementById('gal-prev');
    const $galNext = document.getElementById('gal-next');
    const $galCurrent = document.getElementById('gal-current');

    /* ---------- Shared Frame Array ---------- */
    const frames = [];
    let heroIdx = 0;
    let heroRaf = null;

    function pad(n) {
        return n.toString().padStart(3, '0');
    }

    /* ============================================
       LOADING
       ============================================ */
    function boot() {
        document.body.style.overflow = 'hidden';
        let done = 0;

        for (let i = 1; i <= TOTAL; i++) {
            const img = new Image();
            img.onload = img.onerror = () => {
                done++;
                if ($loadingBar) $loadingBar.style.width = ((done / TOTAL) * 100) + '%';
                if (done >= TOTAL) finishLoading();
            };
            img.src = FRAME_DIR + 'ezgif-frame-' + pad(i) + '.jpg';
            frames.push(img);
        }

        // Safety timeout
        setTimeout(() => {
            if (!$loading.classList.contains('hidden')) finishLoading();
        }, 10000);
    }

    function finishLoading() {
        if ($loadingBar) $loadingBar.style.width = '100%';
        setTimeout(() => {
            $loading.classList.add('hidden');
            document.body.style.overflow = '';
            startHero();
            initGSAP();
        }, 500);
    }

    /* ============================================
       HERO CANVAS PLAYER
       ============================================ */
    function sizeCanvas(cvs) {
        if (!cvs) return;
        const parent = cvs.parentElement;
        cvs.width = parent.offsetWidth;
        cvs.height = parent.offsetHeight;
    }

    function drawFrame(ctx, cvs, idx) {
        if (!ctx || !frames[idx]) return;
        const img = frames[idx];
        if (!img.complete || !img.naturalWidth) return;
        const s = Math.max(cvs.width / img.naturalWidth, cvs.height / img.naturalHeight);
        const w = img.naturalWidth * s;
        const h = img.naturalHeight * s;
        ctx.drawImage(img, (cvs.width - w) / 2, (cvs.height - h) / 2, w, h);
    }

    let lastHeroT = 0;
    function tickHero(ts) {
        if (!lastHeroT) lastHeroT = ts;
        if (ts - lastHeroT >= 1000 / FPS) {
            heroIdx = (heroIdx + 1) % frames.length;
            drawFrame($heroCtx, $heroCanvas, heroIdx);
            lastHeroT = ts - ((ts - lastHeroT) % (1000 / FPS));
        }
        heroRaf = requestAnimationFrame(tickHero);
    }

    function startHero() {
        sizeCanvas($heroCanvas);
        if (frames.length) {
            drawFrame($heroCtx, $heroCanvas, 0);
            heroRaf = requestAnimationFrame(tickHero);
        }
    }



    /* ============================================
       GALLERY SLIDER
       ============================================ */
    let galSlide = 0;
    let galTotal = 0;
    let galAuto = null;

    function initGallery() {
        if (!$galTrack) return;
        galTotal = $galTrack.querySelectorAll('.gallery-slide').length;
        startGalAuto();
    }

    function goSlide(i) {
        if (i < 0) i = galTotal - 1;
        if (i >= galTotal) i = 0;
        galSlide = i;
        $galTrack.style.transform = `translateX(-${galSlide * 100}%)`;
        if ($galCurrent) $galCurrent.textContent = String(galSlide + 1).padStart(2, '0');
        resetGalAuto();
    }

    function startGalAuto() { galAuto = setInterval(() => goSlide(galSlide + 1), 5000); }
    function resetGalAuto() { clearInterval(galAuto); startGalAuto(); }

    if ($galPrev) $galPrev.addEventListener('click', () => goSlide(galSlide - 1));
    if ($galNext) $galNext.addEventListener('click', () => goSlide(galSlide + 1));

    // Touch
    let tx0 = 0;
    const $galSlider = document.getElementById('gallery-slider');
    if ($galSlider) {
        $galSlider.addEventListener('touchstart', e => { tx0 = e.changedTouches[0].screenX; }, { passive: true });
        $galSlider.addEventListener('touchend', e => {
            const dx = tx0 - e.changedTouches[0].screenX;
            if (Math.abs(dx) > 50) goSlide(galSlide + (dx > 0 ? 1 : -1));
        }, { passive: true });
    }

    document.addEventListener('keydown', e => {
        if (e.key === 'ArrowLeft') goSlide(galSlide - 1);
        if (e.key === 'ArrowRight') goSlide(galSlide + 1);
    });

    /* ============================================
       NAVIGATION
       ============================================ */
    let isScrolling = false;
    window.addEventListener('scroll', () => {
        if (!isScrolling) {
            window.requestAnimationFrame(() => {
                if ($navbar) $navbar.classList.toggle('scrolled', window.scrollY > 60);
                isScrolling = false;
            });
            isScrolling = true;
        }
    }, { passive: true });

    if ($mobileToggle) {
        $mobileToggle.addEventListener('click', () => {
            $mobileToggle.classList.toggle('active');
            $mobileOverlay.classList.toggle('active');
            document.body.style.overflow = $mobileOverlay.classList.contains('active') ? 'hidden' : '';
        });
    }

    document.querySelectorAll('.mobile-nav-links a').forEach(a => {
        a.addEventListener('click', () => {
            $mobileToggle.classList.remove('active');
            $mobileOverlay.classList.remove('active');
            document.body.style.overflow = '';
        });
    });

    /* Smooth scroll for anchors */
    document.querySelectorAll('a[href^="#"]').forEach(anchor => {
        anchor.addEventListener('click', function (e) {
            const id = this.getAttribute('href');
            if (id === '#') return;
            const el = document.querySelector(id);
            if (el) {
                e.preventDefault();
                const off = $navbar ? $navbar.offsetHeight : 0;
                window.scrollTo({ top: el.getBoundingClientRect().top + window.pageYOffset - off, behavior: 'smooth' });
            }
        });
    });

    /* ============================================
       GSAP ANIMATIONS — parallax & scrub only
       ============================================ */
    function initGSAP() {
        if (typeof gsap === 'undefined' || typeof ScrollTrigger === 'undefined') return;
        gsap.registerPlugin(ScrollTrigger);

        // Parallax hero gradient
        gsap.to('.hero-gradient', {
            opacity: 0.95,
            scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true }
        });

        // Scroll hint fade
        const scrollHint = document.getElementById('hero-scroll-hint');
        if (scrollHint) {
            gsap.to(scrollHint, {
                opacity: 0, y: 20,
                scrollTrigger: { trigger: '.hero', start: 'top top', end: '25% top', scrub: true }
            });
        }
    }


    /* ============================================
       AOS
       ============================================ */
    function initAOS() {
        if (typeof AOS !== 'undefined') {
            AOS.init({ duration: 800, easing: 'ease-out-cubic', once: true, offset: 80 });
        }
    }

    /* ============================================
       RESIZE
       ============================================ */
    let resizeT;
    window.addEventListener('resize', () => {
        clearTimeout(resizeT);
        resizeT = setTimeout(() => {
            sizeCanvas($heroCanvas);
            drawFrame($heroCtx, $heroCanvas, heroIdx);
            if (!trlPlay) {
                sizeCanvas($trailerCvs);
                drawFrame($trailerCtx, $trailerCvs, trlIdx);
            }
        }, 150);
    });

    /* ============================================
       INIT
       ============================================ */
    function init() {
        initGallery();
        initAOS();
        boot();
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }

})();
