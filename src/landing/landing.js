// ==================== CURSOR GLOW ====================
const cursorGlow = document.querySelector('.cursor-glow');

document.addEventListener('mousemove', (e) => {
    cursorGlow.style.left = e.clientX + 'px';
    cursorGlow.style.top = e.clientY + 'px';
});

// ==================== NAVBAR SCROLL ====================
const nav = document.querySelector('.nav');
const navProgress = document.querySelector('.nav-progress');

let lastScroll = 0;

window.addEventListener('scroll', () => {
    const currentScroll = window.pageYOffset;

    // Add scrolled class
    if (currentScroll > 50) {
        nav.classList.add('scrolled');
    } else {
        nav.classList.remove('scrolled');
    }

    // Update progress bar
    const windowHeight = document.documentElement.scrollHeight - window.innerHeight;
    const scrolled = (currentScroll / windowHeight) * 100;
    navProgress.style.width = scrolled + '%';

    lastScroll = currentScroll;
});

// ==================== SMOOTH SCROLL ====================
document.querySelectorAll('a[href^="#"]').forEach(anchor => {
    anchor.addEventListener('click', function (e) {
        e.preventDefault();
        const target = document.querySelector(this.getAttribute('href'));

        if (target) {
            const offsetTop = target.offsetTop - 100;
            window.scrollTo({
                top: offsetTop,
                behavior: 'smooth'
            });
        }
    });
});

// ==================== MAGNETIC BUTTONS ====================
const magneticElements = document.querySelectorAll('.btn-primary, .btn-secondary, .btn-nav');

magneticElements.forEach(el => {
    el.addEventListener('mousemove', (e) => {
        const rect = el.getBoundingClientRect();
        const x = e.clientX - rect.left - rect.width / 2;
        const y = e.clientY - rect.top - rect.height / 2;

        el.style.transform = `translate(${x * 0.2}px, ${y * 0.2}px) translateY(-2px)`;
    });

    el.addEventListener('mouseleave', () => {
        el.style.transform = '';
    });
});

// ==================== NAV LINK MAGNETIC EFFECT ====================
const navLinks = document.querySelectorAll('.nav-link');

navLinks.forEach(link => {
    link.addEventListener('mouseenter', function (e) {
        const bg = this.querySelector('.nav-link-bg');
        if (bg) {
            bg.style.opacity = '1';
            bg.style.transform = 'scale(1)';
        }
    });

    link.addEventListener('mouseleave', function (e) {
        const bg = this.querySelector('.nav-link-bg');
        if (bg) {
            bg.style.opacity = '0';
            bg.style.transform = 'scale(0.95)';
        }
    });
});

// ==================== SCROLL ANIMATIONS ====================
const observerOptions = {
    threshold: 0.1,
    rootMargin: '0px 0px -100px 0px'
};

const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
        if (entry.isIntersecting) {
            entry.target.style.opacity = '1';
            entry.target.style.transform = 'translateY(0)';
        }
    });
}, observerOptions);

// Observe elements with data-animate attribute
document.querySelectorAll('[data-animate]').forEach(el => {
    observer.observe(el);
});

// ==================== APP CARDS HOVER ====================
const appCards = document.querySelectorAll('.app-card');

appCards.forEach((card, index) => {
    card.addEventListener('mouseenter', () => {
        appCards.forEach((otherCard, otherIndex) => {
            if (otherIndex !== index) {
                otherCard.style.opacity = '0.5';
            }
        });
    });

    card.addEventListener('mouseleave', () => {
        appCards.forEach(otherCard => {
            otherCard.style.opacity = '1';
        });
    });
});

// ==================== BROWSER MOCKUP TILT ====================
const browserMockup = document.querySelector('.browser-mockup');

if (browserMockup) {
    browserMockup.addEventListener('mousemove', (e) => {
        const rect = browserMockup.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;

        const centerX = rect.width / 2;
        const centerY = rect.height / 2;

        const rotateX = (y - centerY) / 20;
        const rotateY = (centerX - x) / 20;

        browserMockup.style.transform = `perspective(1000px) rotateX(${rotateX}deg) rotateY(${rotateY}deg) translateY(-4px)`;
    });

    browserMockup.addEventListener('mouseleave', () => {
        browserMockup.style.transform = '';
    });
}

// ==================== PERFORMANCE OPTIMIZATIONS ====================
// Debounce function for scroll events
function debounce(func, wait) {
    let timeout;
    return function executedFunction(...args) {
        const later = () => {
            clearTimeout(timeout);
            func(...args);
        };
        clearTimeout(timeout);
        timeout = setTimeout(later, wait);
    };
}

// Use passive event listeners for better scroll performance
window.addEventListener('scroll', debounce(() => {
    // Additional scroll animations can go here
}, 10), { passive: true });

// ==================== PAGE LOAD ANIMATION ====================
window.addEventListener('load', () => {
    document.body.style.opacity = '1';
});

// Set initial opacity
document.body.style.opacity = '0';
document.body.style.transition = 'opacity 0.3s ease-in';

console.log('✨ JobTracker landing page loaded');
