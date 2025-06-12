document.addEventListener('DOMContentLoaded', () => {
    // Add smooth scrolling to all cards
    const cards = document.querySelectorAll('.language-card');
    
    cards.forEach(card => {
        card.addEventListener('click', () => {
            card.style.transform = 'scale(1.02)';
            setTimeout(() => {
                card.style.transform = 'translateY(-5px)';
            }, 200);
        });

        // Add hover effect for touch devices
        card.addEventListener('touchstart', () => {
            card.style.transform = 'scale(1.02)';
        });

        card.addEventListener('touchend', () => {
            card.style.transform = 'translateY(-5px)';
        });
    });

    // Add a subtle animation when the page loads
    cards.forEach((card, index) => {
        card.style.opacity = '0';
        card.style.transform = 'translateY(20px)';
        
        setTimeout(() => {
            card.style.transition = 'opacity 0.5s ease, transform 0.5s ease';
            card.style.opacity = '1';
            card.style.transform = 'translateY(0)';
        }, 100 * index);
    });
}); 