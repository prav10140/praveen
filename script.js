document.addEventListener('DOMContentLoaded', () => {
    // 0. GSAP PLUGIN REGISTRATION
    if (typeof gsap !== 'undefined' && typeof ScrollTrigger !== 'undefined') {
        gsap.registerPlugin(ScrollTrigger);
    }

    // 1. THEME TOGGLE (Light / Dark)
    const root = document.documentElement;
    const themeBtns = [
        document.getElementById('theme-toggle'),
        document.getElementById('theme-toggle-mobile')
    ].filter(Boolean);

    const applyTheme = (theme) => {
        root.setAttribute('data-theme', theme);
        const label = theme === 'dark' ? '[ LIGHT ]' : '[ DARK ]';
        themeBtns.forEach(btn => {
            btn.textContent = label;
            btn.setAttribute('aria-label', theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode');
        });
    };

    const savedTheme = localStorage.getItem('portfolio-theme');
    if (savedTheme === 'dark' || savedTheme === 'light') {
        applyTheme(savedTheme);
    }

    themeBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            const next = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
            applyTheme(next);
            localStorage.setItem('portfolio-theme', next);
        });
    });

    // 2. SCROLL PROGRESS BAR & NAVBAR AUTO-HIDE
    const progressBar = document.querySelector('.scroll-progress');
    const navbar = document.querySelector('.navbar');
    const updateOnScroll = () => {
        const y = window.scrollY;
        if (progressBar) {
            const docHeight = document.documentElement.scrollHeight - window.innerHeight;
            const scrolled = docHeight > 0 ? (y / docHeight) * 100 : 0;
            progressBar.style.width = `${scrolled}%`;
        }
        if (navbar) {
            const menuOpen = document.getElementById('mobile-menu')?.classList.contains('open');
            navbar.classList.toggle('navbar-hidden', y > 80 && !menuOpen);
        }
    };
    window.addEventListener('scroll', updateOnScroll, { passive: true });
    updateOnScroll();

    // 3. CUSTOM CURSOR (Desktop fine pointer only)
    const dot = document.querySelector('.cursor-dot');
    const circle = document.querySelector('.cursor-circle');
    if (dot && circle && window.matchMedia('(pointer: fine)').matches) {
        window.addEventListener('mousemove', (e) => {
            dot.style.left = `${e.clientX}px`;
            dot.style.top = `${e.clientY}px`;
            circle.animate(
                { left: `${e.clientX}px`, top: `${e.clientY}px` },
                { duration: 450, fill: 'forwards' }
            );
        });

        const hoverTargets = document.querySelectorAll('.hover-target, a, button');
        hoverTargets.forEach(target => {
            target.addEventListener('mouseenter', () => document.body.classList.add('hovering'));
            target.addEventListener('mouseleave', () => document.body.classList.remove('hovering'));
        });
    }

    // 4. MOBILE MENU
    const hamburger = document.querySelector('.hamburger');
    const mobileMenu = document.getElementById('mobile-menu');
    const mobileLinks = document.querySelectorAll('.mobile-link');

    const closeMenu = () => {
        if (!hamburger || !mobileMenu) return;
        hamburger.classList.remove('active');
        hamburger.setAttribute('aria-expanded', 'false');
        mobileMenu.classList.remove('open');
        mobileMenu.setAttribute('aria-hidden', 'true');
        document.body.style.overflow = '';
    };

    if (hamburger && mobileMenu) {
        hamburger.addEventListener('click', () => {
            const isOpen = mobileMenu.classList.toggle('open');
            hamburger.classList.toggle('active', isOpen);
            hamburger.setAttribute('aria-expanded', String(isOpen));
            mobileMenu.setAttribute('aria-hidden', String(!isOpen));
            document.body.style.overflow = isOpen ? 'hidden' : '';
        });

        mobileLinks.forEach(link => link.addEventListener('click', closeMenu));
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape') closeMenu();
        });
    }

    // 5. PROJECT CATEGORY FILTER & CINEMATIC TRANSITION
    const filterBtns = document.querySelectorAll('.filter-btn');
    const projectRows = document.querySelectorAll('.project-table .table-row');

    filterBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            const filter = btn.dataset.filter;
            filterBtns.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');

            projectRows.forEach(row => {
                const match = filter === 'all' || row.dataset.category === filter;
                row.classList.toggle('is-hidden', !match);
            });

            if (typeof ScrollTrigger !== 'undefined') {
                ScrollTrigger.refresh();
            }
        });
    });

    const transitionEl = document.getElementById('project-transition');
    const ptKicker = document.getElementById('pt-kicker');
    const ptTitle = document.getElementById('pt-title');
    let transitionBusy = false;
    let curtainTimers = [];

    const clearCurtainTimers = () => {
        curtainTimers.forEach(id => clearTimeout(id));
        curtainTimers = [];
    };

    const resetTransition = () => {
        clearCurtainTimers();
        if (!transitionEl) return;
        // Disable transition while snapping back to bottom so it never flashes across screen
        transitionEl.classList.add('no-transition');
        transitionEl.classList.remove('active', 'exit');
        transitionEl.setAttribute('aria-hidden', 'true');
        void transitionEl.offsetWidth;
        transitionEl.classList.remove('no-transition');
        transitionBusy = false;
    };

    const runCurtain = ({ kicker, title, duration = 700, exitDelay = 160, onMid }) => {
        if (!transitionEl || transitionBusy) return;
        transitionBusy = true;
        clearCurtainTimers();

        if (ptKicker) ptKicker.textContent = kicker;
        if (ptTitle) ptTitle.textContent = title;
        transitionEl.style.setProperty('--pt-duration', `${duration}ms`);

        // Ensure clean starting position at bottom
        transitionEl.classList.add('no-transition');
        transitionEl.classList.remove('active', 'exit');
        transitionEl.setAttribute('aria-hidden', 'false');
        void transitionEl.offsetWidth;
        transitionEl.classList.remove('no-transition');

        // Trigger upward slide-in
        requestAnimationFrame(() => {
            transitionEl.classList.add('active');
        });

        // Wait until curtain fully covers screen & bar finishes
        curtainTimers.push(setTimeout(() => {
            if (typeof onMid === 'function') onMid();

            // Hold briefly so new section/tab paints cleanly, then exit upward
            curtainTimers.push(setTimeout(() => {
                transitionEl.classList.remove('active');
                transitionEl.classList.add('exit');

                // Snap invisibly back to bottom after exit finishes (0.45s)
                curtainTimers.push(setTimeout(resetTransition, 500));
            }, exitDelay));
        }, duration));
    };

    const instantJumpTo = (hash, target) => {
        const htmlEl = document.documentElement;
        const prevBehavior = htmlEl.style.scrollBehavior;
        htmlEl.style.scrollBehavior = 'auto';
        const top = hash === '#home' ? 0 : Math.max(0, target.getBoundingClientRect().top + window.scrollY);
        window.scrollTo(0, top);
        if (typeof updateOnScroll === 'function') updateOnScroll();
        // Force GSAP entrance elements at/above scroll position to be visible
        if (typeof ScrollTrigger !== 'undefined') ScrollTrigger.refresh();
        requestAnimationFrame(() => {
            htmlEl.style.scrollBehavior = prevBehavior;
        });
    };

    if (transitionEl) {
        projectRows.forEach(row => {
            row.addEventListener('click', (e) => {
                if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
                if (transitionBusy) {
                    e.preventDefault();
                    return;
                }

                e.preventDefault();
                const url = row.getAttribute('href');
                const idx = row.querySelector('.col-idx')?.textContent?.trim() || '';
                const name = row.querySelector('.col-name h3')?.textContent?.trim() || 'Project';
                const isGithub = url && url.includes('github.com');

                runCurtain({
                    kicker: `${idx ? idx + ' · ' : ''}${isGithub ? 'OPENING REPOSITORY' : 'OPENING LIVE APP'} ↗`,
                    title: name,
                    duration: 750,
                    exitDelay: 220,
                    onMid: () => {
                        const newTab = window.open(url, '_blank');
                        if (newTab) {
                            newTab.opener = null;
                        } else {
                            window.location.href = url;
                        }
                    }
                });
            });
        });

        // Apply same curtain transition to navbar, logo, mobile menu & back-to-top links
        const sectionMeta = {
            '#home': { kicker: '00 · OVERVIEW', title: 'My Dimension' },
            '#projects': { kicker: '01 · SECTION', title: 'Selected Works' },
            '#about': { kicker: '02 · SECTION', title: 'Profile' },
            '#highlights': { kicker: '03 · SECTION', title: 'Highlights' },
            '#contact': { kicker: '04 · SECTION', title: "Let's Talk" }
        };

        const navSectionLinks = document.querySelectorAll('.navbar a[href^="#"], .mobile-link[href^="#"], .back-to-top[href^="#"]');
        navSectionLinks.forEach(link => {
            link.addEventListener('click', (e) => {
                const hash = link.getAttribute('href');
                const target = document.querySelector(hash);
                if (!target) return;

                e.preventDefault();
                closeMenu();

                const meta = sectionMeta[hash] || { kicker: 'NAVIGATING', title: link.textContent.trim() };
                runCurtain({
                    kicker: meta.kicker,
                    title: meta.title,
                    duration: 620,
                    exitDelay: 180,
                    onMid: () => instantJumpTo(hash, target)
                });
            });
        });

        window.addEventListener('pageshow', resetTransition);
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape' && transitionBusy) resetTransition();
        });
    }

    // 6. COPY EMAIL BUTTON
    const copyBtn = document.getElementById('copy-email-btn');
    if (copyBtn) {
        const label = copyBtn.querySelector('.copy-label');
        copyBtn.addEventListener('click', async () => {
            const email = copyBtn.dataset.email;
            try {
                await navigator.clipboard.writeText(email);
            } catch {
                const temp = document.createElement('textarea');
                temp.value = email;
                document.body.appendChild(temp);
                temp.select();
                document.execCommand('copy');
                temp.remove();
            }
            copyBtn.classList.add('copied');
            if (label) label.textContent = 'COPIED ✓';
            setTimeout(() => {
                copyBtn.classList.remove('copied');
                if (label) label.textContent = 'COPY EMAIL';
            }, 2000);
        });
    }

    // 7. GSAP ENTRANCE ANIMATIONS
    if (typeof gsap !== 'undefined') {
        gsap.from('.hero-title h1', {
            y: 80,
            opacity: 0,
            duration: 1.2,
            ease: 'power4.out',
            delay: 0.1
        });

        gsap.from('.table-row', {
            scrollTrigger: {
                trigger: '.project-table',
                start: 'top 85%',
                once: true
            },
            y: 32,
            opacity: 0,
            stagger: 0.06,
            duration: 0.65,
            ease: 'power3.out',
            clearProps: 'transform'
        });

        gsap.from('.about-grid', {
            scrollTrigger: {
                trigger: '.about-section',
                start: 'top 80%',
                once: true
            },
            y: 40,
            opacity: 0,
            duration: 0.8,
            ease: 'power3.out',
            clearProps: 'transform'
        });

        gsap.from('.stat-item', {
            scrollTrigger: {
                trigger: '.highlights-section',
                start: 'top 85%',
                once: true
            },
            y: 28,
            opacity: 0,
            stagger: 0.08,
            duration: 0.6,
            ease: 'power3.out',
            clearProps: 'transform'
        });
    }
});
