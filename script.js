document.addEventListener('DOMContentLoaded', () => {
    
    // =========================================
    // Tab Switching Logic
    // =========================================
    const navItems = document.querySelectorAll('.nav-item[data-tab]');
    const tabContents = document.querySelectorAll('.dash-content');

    function switchTab(tabId, activeElement) {
        // 1. Hide all tab contents
        tabContents.forEach(content => {
            content.classList.remove('active-tab');
        });

        // 2. Show the selected tab content
        const activeContent = document.getElementById('tab-' + tabId);
        if (activeContent) {
            activeContent.classList.add('active-tab');
        }

        // 3. Update sidebar active state
        navItems.forEach(item => {
            item.classList.remove('active');
        });
        if (activeElement) {
            activeElement.classList.add('active');
        }
    }

    // Attach click listeners to sidebar items
    navItems.forEach(item => {
        item.addEventListener('click', function() {
            const tabId = this.getAttribute('data-tab');
            switchTab(tabId, this);
        });
    });

    // =========================================
    // Chart Timeframe Toggle (Visual only)
    // =========================================
    const chartBtns = document.querySelectorAll('.chart-btn');
    
    chartBtns.forEach(btn => {
        btn.addEventListener('click', function() {
            // Remove active class from all buttons
            chartBtns.forEach(b => b.classList.remove('active'));
            // Add active class to clicked button
            this.classList.add('active');
            
            // In a real app, you would fetch new data here
            console.log(`Switched chart timeframe to: ${this.textContent}`);
        });
    });

    // =========================================
    // Simple Transaction Row Click Alert
    // =========================================
    const txItems = document.querySelectorAll('.tx-item');
    txItems.forEach(item => {
        item.addEventListener('click', function() {
            const name = this.querySelector('.tx-name').textContent;
            const amount = this.querySelector('.tx-amount').textContent;
            alert(`Transaction Details:\nMerchant: ${name}\nAmount: ${amount}`);
        });
    });

});
