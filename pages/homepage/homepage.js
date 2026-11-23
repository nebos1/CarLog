if (window.lucide) {
    window.lucide.createIcons();
}

const navItems = document.querySelectorAll('.nav-item');
navItems.forEach((item) => {
    item.addEventListener('click', () => {
        navItems.forEach((navItem) => {
            navItem.classList.remove('active');
            navItem.removeAttribute('aria-current');
        });

        item.classList.add('active');
        item.setAttribute('aria-current', 'page');
    });
});