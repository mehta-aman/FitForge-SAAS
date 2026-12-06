/**
 * Attaches lightweight pointer and scroll listeners so `.liquid-glass-nav`
 * floating bars dynamically shift their curved side-edge refraction,
 * specular highlights, and scroll frost density like Apple Liquid Glass.
 */
let initialized = false;

export function initLiquidGlassNav(): void {
    if (initialized || typeof window === 'undefined') return;
    initialized = true;

    let rafId: number | null = null;
    let pointerX = -1;
    let pointerY = -1;
    let hasPointer = false;

    const updateNavBars = () => {
        rafId = null;
        const navs = document.querySelectorAll<HTMLElement>('.liquid-glass-nav, .liquid-glass-bar');
        if (navs.length === 0) return;

        const scrollY = window.scrollY || window.pageYOffset || 0;
        const isScrolled = scrollY > 18;
        // Subtle periodic phase shift along the glass edges as the page scrolls
        const scrollShift = Math.sin(scrollY * 0.008) * 14;
        const scrollIntensity = Math.min(1, 0.55 + scrollY / 360);

        navs.forEach((nav) => {
            if (isScrolled) {
                nav.setAttribute('data-scrolled', 'true');
            } else {
                nav.removeAttribute('data-scrolled');
            }

            const rect = nav.getBoundingClientRect();
            if (rect.width <= 0) return;

            let gx = 50 + scrollShift;
            let gy = 18;
            let leftBoost = 0.55 + (scrollShift < 0 ? Math.abs(scrollShift) / 28 : 0.08);
            let rightBoost = 0.55 + (scrollShift > 0 ? Math.abs(scrollShift) / 28 : 0.08);

            if (hasPointer) {
                const insideY = pointerY >= rect.top - 96 && pointerY <= rect.bottom + 96;
                if (insideY) {
                    const relX = Math.max(0, Math.min(100, ((pointerX - rect.left) / rect.width) * 100));
                    const relY = Math.max(0, Math.min(100, ((pointerY - rect.top) / rect.height) * 100));
                    gx = relX;
                    gy = relY;

                    // Side caps intensify when the pointer approaches either rounded edge
                    leftBoost = Math.max(leftBoost, Math.max(0.45, 1 - relX / 48));
                    rightBoost = Math.max(rightBoost, Math.max(0.45, 1 - (100 - relX) / 48));
                }
            }

            nav.style.setProperty('--nav-gx', `${gx.toFixed(1)}%`);
            nav.style.setProperty('--nav-gy', `${gy.toFixed(1)}%`);
            nav.style.setProperty('--nav-edge-left', Math.min(1, leftBoost * scrollIntensity + 0.25).toFixed(2));
            nav.style.setProperty('--nav-edge-right', Math.min(1, rightBoost * scrollIntensity + 0.25).toFixed(2));
        });
    };

    const scheduleUpdate = () => {
        if (rafId !== null) return;
        rafId = window.requestAnimationFrame(updateNavBars);
    };

    window.addEventListener(
        'pointermove',
        (event) => {
            pointerX = event.clientX;
            pointerY = event.clientY;
            hasPointer = true;
            scheduleUpdate();
        },
        { passive: true },
    );

    window.addEventListener('scroll', scheduleUpdate, { passive: true });
    window.addEventListener('resize', scheduleUpdate, { passive: true });
    document.addEventListener('inertia:navigate', scheduleUpdate);

    // Initial calibration pass after mount
    scheduleUpdate();
}
