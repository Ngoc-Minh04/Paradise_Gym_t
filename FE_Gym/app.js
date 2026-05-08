const API_BASE_URL = 'http://localhost:3000/api';

/**
 * Hàm hỗ trợ gọi API có đính kèm Token
 */
async function apiFetch(endpoint, options = {}) {
    const token = localStorage.getItem('auth_token');
    if (!token) {
        window.location.href = 'dangnhap.html';
        return;
    }

    const headers = {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`,
        ...options.headers
    };

    try {
        const response = await fetch(`${API_BASE_URL}${endpoint}`, { ...options, headers });
        const result = await response.json();
        
        if (response.status === 401) {
            localStorage.removeItem('auth_token');
            window.location.href = 'dangnhap.html';
            return;
        }
        
        return result;
    } catch (error) {
        console.error(`🔴 API Error (${endpoint}):`, error);
        return { success: false, message: 'Lỗi kết nối server' };
    }
}

document.addEventListener('DOMContentLoaded', () => {
    // Toast Notification System
    window.showToast = function(title, message, type = 'success') {
        const container = document.getElementById('toast-container');
        if (!container) return;

        const toast = document.createElement('div');
        toast.className = `toast ${type}`;
        
        let icon = 'check_circle';
        if (type === 'error') icon = 'error';
        if (type === 'warning') icon = 'warning';

        toast.innerHTML = `
            <span class="material-symbols-outlined toast-icon">${icon}</span>
            <div class="toast-content">
                <span class="toast-title">${title}</span>
                <span class="toast-message">${message}</span>
            </div>
        `;

        container.appendChild(toast);

        // Animate in
        setTimeout(() => toast.classList.add('show'), 10);

        // Auto remove
        setTimeout(() => {
            toast.classList.remove('show');
            toast.classList.add('hiding');
            setTimeout(() => {
                if(toast.parentElement) toast.remove();
            }, 300);
        }, 3000);
    };

    initTheme();
    initSidebar();
    renderContent('tong-quan'); // Default view
});

function initTheme() {
    const savedTheme = localStorage.getItem('theme') || 'light';
    document.documentElement.setAttribute('data-theme', savedTheme);
    const themeToggle = document.getElementById('theme-toggle');
    if (themeToggle) {
        themeToggle.setAttribute('aria-pressed', savedTheme === 'dark' ? 'true' : 'false');
    }
}

function initSidebar() {
    const dropdownHeaders = document.querySelectorAll('.nav-dropdown-header');
    dropdownHeaders.forEach(header => {
        const dropdown = header.parentElement;
        header.setAttribute('aria-expanded', dropdown.classList.contains('open') ? 'true' : 'false');
        header.addEventListener('click', (e) => {
            dropdown.classList.toggle('open');
            header.setAttribute('aria-expanded', dropdown.classList.contains('open') ? 'true' : 'false');
        });
        header.addEventListener('keydown', (e) => {
            if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                header.click();
            }
        });
    });

    const navItems = document.querySelectorAll('.nav-item[data-page], .sub-item[data-page]');
    navItems.forEach(item => {
        item.addEventListener('click', (e) => {
            e.preventDefault();
            const page = item.getAttribute('data-page');
            
            // Remove active class from all
            document.querySelectorAll('.nav-item, .sub-item').forEach(el => el.classList.remove('active'));
            item.classList.add('active');
            
            renderContent(page);
        });
    });

    // Mobile Sidebar Logic
    const mobileBtn = document.getElementById('mobile-menu-btn');
    const aside = document.querySelector('aside');
    const overlay = document.getElementById('sidebar-overlay');

    if (mobileBtn && aside && overlay) {
        mobileBtn.addEventListener('click', () => {
            aside.classList.add('active');
            overlay.classList.add('active');
            mobileBtn.setAttribute('aria-expanded', 'true');
        });

        overlay.addEventListener('click', () => {
            aside.classList.remove('active');
            overlay.classList.remove('active');
            mobileBtn.setAttribute('aria-expanded', 'false');
        });
    }

    // Keyboard Shortcuts (Ctrl + K, Escape)
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') {
            const modal = document.getElementById('detail-modal');
            if (modal && modal.classList.contains('show')) {
                closeModal();
            }

            if (notifDropdown && notifDropdown.classList.contains('show')) {
                notifDropdown.classList.remove('show');
                notifBtn?.setAttribute('aria-expanded', 'false');
            }

            if (aside && overlay && aside.classList.contains('active')) {
                aside.classList.remove('active');
                overlay.classList.remove('active');
                mobileBtn?.setAttribute('aria-expanded', 'false');
            }
        }

        if (e.ctrlKey && e.key === 'k') {
            e.preventDefault();
            const searchInput = document.getElementById('global-search-input');
            if (searchInput) searchInput.focus();
        }
    });

    // Global Search Logic
    const searchInput = document.getElementById('global-search-input');
    const searchDropdown = document.getElementById('search-results-dropdown');
    const searchList = document.getElementById('search-results-list');

    if (searchInput && searchDropdown && searchList) {
        searchInput.addEventListener('input', (e) => {
            const query = e.target.value.toLowerCase().trim();
            if (query.length < 2) {
                searchDropdown.classList.remove('show');
                return;
            }

            let results = [];

            // Search Members
            mockData.members.forEach(m => {
                if (m.name.toLowerCase().includes(query) || m.email.toLowerCase().includes(query)) {
                    results.push({
                        type: 'Hội viên',
                        name: m.name,
                        desc: m.package,
                        icon: 'person',
                        action: `showDetailModal('member', ${m.id})`
                    });
                }
            });

            // Search PTs
            mockData.personalTrainers.forEach(pt => {
                if (pt.name.toLowerCase().includes(query) || pt.specialty.toLowerCase().includes(query)) {
                    results.push({
                        type: 'Huấn luyện viên',
                        name: `HLV. ${pt.name}`,
                        desc: pt.specialty,
                        icon: 'fitness_center',
                        action: `showDetailModal('pt', ${pt.id})`
                    });
                }
            });

            // Search Inventory
            mockData.inventory.forEach(item => {
                if (item.name.toLowerCase().includes(query)) {
                    results.push({
                        type: 'Sản phẩm',
                        name: item.name,
                        desc: `Tồn kho: ${item.stock}`,
                        icon: 'inventory_2',
                        action: `renderContent('kho-hang')`
                    });
                }
            });

            if (results.length > 0) {
                searchList.innerHTML = results.map(r => `
                    <div class="search-result-item" onclick="${r.action}; document.getElementById('search-results-dropdown').classList.remove('show');">
                        <div class="search-result-icon">
                            <span class="material-symbols-outlined">${r.icon}</span>
                        </div>
                        <div class="search-result-content">
                            <p>${r.name}</p>
                            <span>${r.type} • ${r.desc}</span>
                        </div>
                    </div>
                `).join('');
                searchDropdown.classList.add('show');
            } else {
                searchList.innerHTML = `<div style="padding: 16px; text-align: center; color: gray;">Không tìm thấy kết quả phù hợp.</div>`;
                searchDropdown.classList.add('show');
            }
        });

        // Hide search when clicking outside
        document.addEventListener('click', (e) => {
            if (!searchInput.contains(e.target) && !searchDropdown.contains(e.target)) {
                searchDropdown.classList.remove('show');
            }
        });
    }

    // Notifications Logic
    const notifBtn = document.getElementById('notif-btn');
    const notifDropdown = document.getElementById('notif-dropdown');
    if (notifBtn && notifDropdown) {
        notifBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            notifDropdown.classList.toggle('show');
            notifBtn.setAttribute('aria-expanded', notifDropdown.classList.contains('show') ? 'true' : 'false');
            if(notifDropdown.classList.contains('show')) {
                renderNotifications();
            }
        });
        
        document.addEventListener('click', () => {
            notifDropdown.classList.remove('show');
            notifBtn.setAttribute('aria-expanded', 'false');
        });
        notifBtn.addEventListener('keydown', (e) => {
            if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                notifBtn.click();
            }
        });
    }


    const themeToggle = document.getElementById('theme-toggle');
    if (themeToggle) {
        themeToggle.addEventListener('click', () => {
            const currentTheme = document.documentElement.getAttribute('data-theme');
            const newTheme = currentTheme === 'dark' ? 'light' : 'dark';
            document.documentElement.setAttribute('data-theme', newTheme);
            localStorage.setItem('theme', newTheme);
            themeToggle.setAttribute('aria-pressed', newTheme === 'dark' ? 'true' : 'false');
        });
    }
}

function renderNotifications() {
    const list = document.getElementById('notif-list');
    const countBadge = document.getElementById('notif-count');
    if (!list) return;

    let notifs = [];

    // Expiring Members
    const expiringMembers = mockData.members.filter(m => m.isExpiringSoon);
    expiringMembers.forEach(m => {
        notifs.push({
            icon: 'warning',
            iconColor: 'var(--warning)',
            iconBg: 'rgba(251, 192, 45, 0.1)',
            title: `Hội viên sắp hết hạn`,
            desc: `${m.name} - Gói ${m.package} sẽ hết hạn vào ${m.expiryDate}`
        });
    });

    // Low Stock Inventory
    const lowStockItems = mockData.inventory.filter(i => i.status === 'Sắp hết' || i.status === 'Hết hàng');
    lowStockItems.forEach(i => {
        notifs.push({
            icon: 'inventory_2',
            iconColor: 'var(--error)',
            iconBg: 'rgba(186, 26, 26, 0.1)',
            title: `Cảnh báo kho hàng`,
            desc: `${i.name} hiện tại trạng thái: ${i.status} (Còn ${i.stock} SP)`
        });
    });

    // Mock PT Request
    notifs.push({
        icon: 'fitness_center',
        iconColor: 'var(--primary)',
        iconBg: 'rgba(0, 110, 42, 0.1)',
        title: `Yêu cầu đăng ký PT mới`,
        desc: `Hội viên mới Trần Anh Đức vừa gửi yêu cầu tập thử PT.`
    });

    if (countBadge) countBadge.innerText = notifs.length;

    list.innerHTML = notifs.map(n => `
        <div class="notif-item">
            <div class="notif-icon" style="background: ${n.iconBg}; color: ${n.iconColor};">
                <span class="material-symbols-outlined">${n.icon}</span>
            </div>
            <div class="notif-content">
                <p>${n.title}</p>
                <span>${n.desc}</span>
            </div>
        </div>
    `).join('');
}

function renderContent(page) {
    const pageContent = document.getElementById('page-content');
    if (!pageContent) return;

    // Scroll to top
    window.scrollTo(0, 0);

    // Close sidebar on mobile after navigation
    const aside = document.querySelector('aside');
    const overlay = document.getElementById('sidebar-overlay');
    if (aside && aside.classList.contains('active')) {
        aside.classList.remove('active');
        overlay.classList.remove('active');
    }

    pageContent.innerHTML = ''; // Clear current content

    // Sync Sidebar Active State
    document.querySelectorAll('.nav-item, .sub-item').forEach(el => {
        el.classList.remove('active');
        if (el.getAttribute('data-page') === page) {
            el.classList.add('active');
            
            // If it's a sub-item, make sure parent dropdown is open
            const dropdown = el.closest('.nav-dropdown');
            if (dropdown) dropdown.classList.add('open');
        }
    });

    switch (page) {
        case 'tong-quan':
            renderDashboard(pageContent);
            break;
        case 'danh-sach-hoi-vien':
            renderMemberList(pageContent);
            break;
        case 'vao-ra':
            renderCheckInOut(pageContent);
            break;
        case 'them-moi':
            renderAddMember(pageContent);
            break;
        case 'danh-sach-het-han':
            renderExpiredList(pageContent);
            break;
        case 'lich-dao-tao-pt':
            renderPTTraining(pageContent);
            break;
        case 'dang-ky-pt':
            renderPTRegistration(pageContent);
            break;
        case 'goi-tap':
            renderPackageList(pageContent);
            break;
        case 'sinh-nhat':
            renderBirthdays(pageContent);
            break;
        case 'kho-hang':
            renderInventory(pageContent);
            break;
        case 'doanh-thu':
            renderRevenue(pageContent);
            break;
        case 'cham-cong':
            renderAttendance(pageContent);
            break;
        case 'xoa-ho-so':
            renderDeleteRecords(pageContent);
            break;
        case 'cai-dat':
            renderSettings(pageContent);
            break;
        default:
            pageContent.innerHTML = `<h2>${page} - Giao diện đang được phát triển</h2>`;
    }
}

// --- Render Views ---

async function renderDashboard(container) {
    container.innerHTML = '<div class="flex items-center justify-center h-64"><p>Đang tải dữ liệu dashboard...</p></div>';
    
    const result = await apiFetch('/revenue/dashboard');
    if (!result || !result.success) {
        container.innerHTML = '<p class="text-error">Không thể tải dữ liệu dashboard</p>';
        return;
    }

    const { today, active_members, density } = result.data;

    container.innerHTML = `
        <div class="dashboard-grid">
            <div class="dashboard-main">
                <!-- Top Stats -->
                <div class="stats-row">
                    <div class="stat-card-small">
                        <div class="icon-box" style="background: rgba(0, 110, 42, 0.1); color: var(--primary);">
                            <span class="material-symbols-outlined">payments</span>
                        </div>
                        <div>
                            <p style="font-size: 0.75rem; color: gray;">Doanh thu hôm nay</p>
                            <h3 style="font-size: 1.25rem;">${(today.tong_tien || 0).toLocaleString()}đ</h3>
                        </div>
                    </div>
                    <div class="stat-card-small">
                        <div class="icon-box" style="background: rgba(255, 152, 0, 0.1); color: #ff9800;">
                            <span class="material-symbols-outlined">groups</span>
                        </div>
                        <div>
                            <p style="font-size: 0.75rem; color: gray;">Khách đang ở phòng</p>
                            <h3 style="font-size: 1.25rem;">${active_members || 0}</h3>
                        </div>
                    </div>
                    <div class="stat-card-small">
                        <div class="icon-box" style="background: rgba(156, 39, 176, 0.1); color: #9c27b0;">
                            <span class="material-symbols-outlined">receipt_long</span>
                        </div>
                        <div>
                            <p style="font-size: 0.75rem; color: gray;">Tổng đơn hàng</p>
                            <h3 style="font-size: 1.25rem;">${today.tong_don || 0}</h3>
                        </div>
                    </div>
                    <div class="stat-card-small">
                        <div class="icon-box" style="background: rgba(244, 67, 54, 0.1); color: #f44336;">
                            <span class="material-symbols-outlined">fitness_center</span>
                        </div>
                        <div>
                            <p style="font-size: 0.75rem; color: gray;">Tiền gói PT</p>
                            <h3 style="font-size: 1.25rem;">${(today.tien_goi_pt || 0).toLocaleString()}đ</h3>
                        </div>
                    </div>
                </div>

                <!-- Quick Actions Area -->
                <div style="display: grid; grid-template-columns: repeat(3, 1fr); gap: 16px;">
                    <div class="quick-action-card" onclick="renderContent('them-moi')">
                        <span class="material-symbols-outlined">person_add</span>
                        <p>Thêm hội viên</p>
                    </div>
                    <div class="quick-action-card" onclick="renderContent('dang-ky-pt')">
                        <span class="material-symbols-outlined">event_available</span>
                        <p>Xếp lịch PT</p>
                    </div>
                    <div class="quick-action-card" onclick="renderContent('doanh-thu')">
                        <span class="material-symbols-outlined">trending_up</span>
                        <p>Xem báo cáo</p>
                    </div>
                </div>

                <!-- Enhanced Revenue Chart -->
                <div class="chart-card">
                    <div class="chart-header">
                        <div class="chart-title">Xu hướng doanh thu (30 ngày)</div>
                    </div>
                    <div style="position: relative; height: 250px; width: 100%;">
                        <canvas id="revenueChart"></canvas>
                    </div>
                </div>

                <!-- Registration Packages & Hourly Stats -->
                <div style="display: grid; grid-template-columns: 1fr 1.5fr; gap: 24px;">
                    <div class="chart-card">
                        <div class="chart-title" style="margin-bottom: 20px;">Phổ biến gói tập</div>
                        <div style="display: flex; flex-direction: column; gap: 12px;">
                            <div style="display: flex; align-items: center; gap: 12px;">
                                <div style="width: 10px; height: 10px; border-radius: 50%; background: var(--primary);"></div>
                                <span style="font-size: 0.8rem; flex: 1;">Gói Gym</span>
                                <span style="font-weight: 700;">${((today.tien_goi_tap / (today.tong_tien || 1)) * 100).toFixed(0)}%</span>
                            </div>
                            <div style="display: flex; align-items: center; gap: 12px;">
                                <div style="width: 10px; height: 10px; border-radius: 50%; background: var(--secondary);"></div>
                                <span style="font-size: 0.8rem; flex: 1;">Gói PT</span>
                                <span style="font-weight: 700;">${((today.tien_goi_pt / (today.tong_tien || 1)) * 100).toFixed(0)}%</span>
                            </div>
                        </div>
                    </div>
                    <div class="chart-card">
                        <div class="chart-title" style="margin-bottom: 20px;">Mật độ khách hôm nay</div>
                        <div style="position: relative; height: 150px; width: 100%;">
                            <canvas id="trafficChart"></canvas>
                        </div>
                    </div>
                </div>
            </div>

            <!-- Side Member List (Fetch from Check-in history) -->
            <div id="side-checkin-list" class="member-side-list">
                <p>Đang tải danh sách...</p>
            </div>
        </div>
    `;

    initDashboardCharts(density);
    renderSideCheckInList();
}

async function renderSideCheckInList() {
    const container = document.getElementById('side-checkin-list');
    if (!container) return;

    const result = await apiFetch('/attendance/history?date=' + new Date().toISOString().split('T')[0]);
    if (!result || !result.success) return;

    container.innerHTML = `
        <div class="chart-title" style="margin-bottom: 24px; font-size: 1rem; color: var(--primary);">
            <span class="material-symbols-outlined">groups</span>
            Khách vào phòng hôm nay
        </div>
        <div class="scroll-list" style="max-height: none; flex: 1;">
            ${result.data.map(m => `
                <div class="member-side-item" style="padding: 16px 0;">
                    <img src="${m.avatar_url || 'https://via.placeholder.com/40'}" class="avatar" style="width: 40px; height: 40px; border: 2px solid var(--primary-container);">
                    <div style="flex: 1;">
                        <p style="font-size: 0.9rem; font-weight: 700;">${m.ho_ten || 'Khách vãng lai'}</p>
                        <p style="font-size: 0.75rem; color: var(--on-surface-variant);">${new Date(m.thoi_diem).toLocaleTimeString('vi-VN')}</p>
                    </div>
                    <span class="status-label ${m.loai === 'vao' ? 'status-active' : ''}" style="background: ${m.loai === 'vao' ? 'var(--primary-container)' : '#eee'}; color: ${m.loai === 'vao' ? 'var(--primary)' : '#666'}; padding: 4px 10px; border-radius: 12px;">
                        ${m.loai === 'vao' ? 'Đang tập' : 'Đã về'}
                    </span>
                </div>
            `).join('')}
        </div>
        <button class="btn" style="width: 100%; margin-top: 24px; font-weight: 700; color: var(--primary);" onclick="renderContent('vao-ra')">Xem lịch sử</button>
    `;
}

// Global variable to store chart instances to destroy them later if needed
let dashboardCharts = [];

async function initDashboardCharts(densityData) {
    // Destroy previous charts if they exist
    dashboardCharts.forEach(chart => chart.destroy());
    dashboardCharts = [];

    // Fetch Revenue 30 days
    const revResult = await apiFetch('/revenue');
    const revenueData = (revResult && revResult.success) ? revResult.data : [];

    // Revenue Chart
    const revCanvas = document.getElementById('revenueChart');
    if (revCanvas) {
        const revCtx = revCanvas.getContext('2d');
        const gradient = revCtx.createLinearGradient(0, 0, 0, 250);
        gradient.addColorStop(0, 'rgba(0, 110, 42, 0.5)'); 
        gradient.addColorStop(1, 'rgba(0, 110, 42, 0)');

        // Map data từ BE (ngay, tong_tien)
        const labels = revenueData.map(d => d.ngay.split('-').slice(1).join('/')).reverse();
        const dataValues = revenueData.map(d => d.tong_tien / 1000000).reverse();

        const revenueChart = new Chart(revCtx, {
            type: 'line',
            data: {
                labels: labels.length ? labels : ['-', '-', '-', '-', '-', '-', '-'],
                datasets: [{
                    label: 'Doanh thu (Triệu VNĐ)',
                    data: dataValues.length ? dataValues : [0, 0, 0, 0, 0, 0, 0],
                    borderColor: '#006e2a', 
                    backgroundColor: gradient,
                    borderWidth: 3,
                    pointBackgroundColor: '#006e2a',
                    pointBorderColor: '#fff',
                    pointBorderWidth: 2,
                    pointRadius: 4,
                    pointHoverRadius: 6,
                    fill: true,
                    tension: 0.4
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: { display: false },
                    tooltip: {
                        backgroundColor: '#191c1c',
                        titleFont: { size: 13 },
                        bodyFont: { size: 14, weight: 'bold' },
                        padding: 10,
                        cornerRadius: 8,
                        displayColors: false
                    }
                },
                scales: {
                    y: {
                        beginAtZero: true,
                        grid: { color: 'rgba(0,0,0,0.05)', drawBorder: false },
                        ticks: { font: { size: 11 } }
                    },
                    x: {
                        grid: { display: false, drawBorder: false },
                        ticks: { font: { size: 11 } }
                    }
                }
            }
        });
        dashboardCharts.push(revenueChart);
    }

    // Traffic Chart (Mật độ khách)
    const trafficCanvas = document.getElementById('trafficChart');
    if (trafficCanvas) {
        const trafficCtx = trafficCanvas.getContext('2d');
        
        const labels = densityData.map(d => d.gio + 'h');
        const dataValues = densityData.map(d => d.so_luot_vao);

        const trafficChart = new Chart(trafficCtx, {
            type: 'bar',
            data: {
                labels: labels.length ? labels : ['6h', '9h', '12h', '15h', '18h', '21h'],
                datasets: [{
                    label: 'Hội viên',
                    data: dataValues.length ? dataValues : [0, 0, 0, 0, 0, 0],
                    backgroundColor: '#006e2a',
                    borderRadius: 6,
                    borderSkipped: false,
                    barThickness: 24
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: { display: false },
                    tooltip: {
                        backgroundColor: '#191c1c',
                        padding: 10,
                        cornerRadius: 8,
                        displayColors: false
                    }
                },
                scales: {
                    y: { display: false }, 
                    x: {
                        grid: { display: false, drawBorder: false },
                        ticks: { font: { size: 11, weight: 'bold' } }
                    }
                }
            }
        });
        dashboardCharts.push(trafficChart);
    }
}

let tableState = {
    tab: 'member',
    page: 1,
    perPage: 5,
    sortCol: 'name',
    sortDir: 'asc'
};

window.changeTableTab = function(tab) {
    tableState.tab = tab;
    tableState.page = 1;
    renderMemberList(document.getElementById('page-content'), tab);
};

window.changeTablePage = function(page) {
    tableState.page = page;
    renderMemberList(document.getElementById('page-content'), tableState.tab);
};

window.exportDataToExcel = function(tab) {
    if (typeof XLSX === 'undefined') {
        showToast('Lỗi hệ thống', 'Đang tải thư viện xuất file, vui lòng thử lại sau.', 'error');
        return;
    }
    
    let dataList = tab === 'member' ? mockData.members : mockData.personalTrainers;
    
    // Format data for Excel
    const excelData = dataList.map(item => {
        if (tab === 'member') {
            return {
                'ID': `#PG-2024-${item.id.toString().padStart(3, '0')}`,
                'Họ tên': item.name,
                'Email': item.email,
                'Gói dịch vụ': item.package,
                'Ngày tham gia': item.joinDate,
                'Trạng thái': item.status === 'Active' ? 'Đang hoạt động' : (item.status === 'Expired' ? 'Đã hết hạn' : 'Chưa đăng ký')
            };
        } else {
            return {
                'Mã HLV': `NV-00${item.id}`,
                'Họ tên': item.name,
                'Chuyên môn': item.specialty,
                'Trạng thái': 'Đang làm việc'
            };
        }
    });

    // Create a new workbook and add the worksheet
    const worksheet = XLSX.utils.json_to_sheet(excelData);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, tab === 'member' ? "Hoi_Vien" : "Huan_Luyen_Vien");

    // Write to file
    const fileName = `Danh_Sach_${tab === 'member' ? 'Hoi_Vien' : 'HLV'}_${new Date().toISOString().split('T')[0]}.xlsx`;
    XLSX.writeFile(workbook, fileName);
    
    showToast('Xuất file thành công', `Đã lưu file ${fileName}`, 'success');
};

window.sortTable = function(col) {
    if (tableState.sortCol === col) {
        tableState.sortDir = tableState.sortDir === 'asc' ? 'desc' : 'asc';
    } else {
        tableState.sortCol = col;
        tableState.sortDir = 'asc';
    }
    renderMemberList(document.getElementById('page-content'), tableState.tab);
};

function getSortIcon(col) {
    if (tableState.sortCol !== col) return '<span class="material-symbols-outlined sort-icon">swap_vert</span>';
    return `<span class="material-symbols-outlined sort-icon">${tableState.sortDir === 'asc' ? 'arrow_upward' : 'arrow_downward'}</span>`;
}

async function renderMemberList(container, activeTab = tableState.tab) {
    tableState.tab = activeTab;
    container.innerHTML = '<div class="p-8 text-center">Đang tải danh sách...</div>';
    
    const result = await apiFetch('/members');
    if (!result || !result.success) {
        container.innerHTML = '<p class="text-error">Không thể tải danh sách hội viên</p>';
        return;
    }

    let dataList = result.data.filter(item => {
        if (activeTab === 'member') return item.loai_ho_so === 'hoi_vien' || item.ma_ho_so.startsWith('HV');
        if (activeTab === 'pt') return item.loai_ho_so === 'pt' || item.ma_ho_so.startsWith('PT');
        return true;
    });
    
    dataList.sort((a, b) => {
        let valA = String(a.ho_ten || '').toLowerCase();
        let valB = String(b.ho_ten || '').toLowerCase();
        if (valA < valB) return tableState.sortDir === 'asc' ? -1 : 1;
        if (valA > valB) return tableState.sortDir === 'asc' ? 1 : -1;
        return 0;
    });

    const totalCount = dataList.length;
    const totalPages = Math.ceil(totalCount / tableState.perPage) || 1;
    if (tableState.page > totalPages) tableState.page = totalPages;
    if (tableState.page < 1) tableState.page = 1;

    const startIndex = (tableState.page - 1) * tableState.perPage;
    const paginatedData = dataList.slice(startIndex, startIndex + tableState.perPage);
    const activeCount = dataList.filter(m => m.trang_thai_mau !== 'het_han').length;

    container.innerHTML = `
        <div style="max-width: 1200px; margin: 0 auto;">
            <section class="stats-row-3">
                <div class="card" style="display: flex; align-items: center; gap: 20px; padding: 24px;">
                    <div class="icon-circle" style="background: rgba(0, 110, 42, 0.1); color: var(--primary);">
                        <span class="material-symbols-outlined" style="font-size: 32px; font-variation-settings: 'FILL' 1;">groups</span>
                    </div>
                    <div>
                        <p style="font-size: 10px; text-transform: uppercase; letter-spacing: 1px; color: var(--on-surface-variant);">Tổng số ${activeTab === 'member' ? 'hội viên' : 'PT'}</p>
                        <p style="font-size: 1.5rem; font-weight: 700; margin-top: 4px;">${totalCount}</p>
                    </div>
                </div>
                <div class="card" style="display: flex; align-items: center; gap: 20px; padding: 24px;">
                    <div class="icon-circle" style="background: rgba(148, 239, 221, 0.2); color: #00695c;">
                        <span class="material-symbols-outlined" style="font-size: 32px; font-variation-settings: 'FILL' 1;">person_add</span>
                    </div>
                    <div>
                        <p style="font-size: 10px; text-transform: uppercase; letter-spacing: 1px; color: var(--on-surface-variant);">Đang hoạt động</p>
                        <p style="font-size: 1.5rem; font-weight: 700; margin-top: 4px;">${activeCount}</p>
                    </div>
                </div>
                <div class="card" style="display: flex; align-items: center; gap: 20px; padding: 24px;">
                    <div class="icon-circle" style="background: rgba(254, 214, 91, 0.2); color: #745c00;">
                        <span class="material-symbols-outlined" style="font-size: 32px; font-variation-settings: 'FILL' 1;">running_with_errors</span>
                    </div>
                    <div>
                        <p style="font-size: 10px; text-transform: uppercase; letter-spacing: 1px; color: var(--on-surface-variant);">Hết hạn</p>
                        <p style="font-size: 1.5rem; font-weight: 700; margin-top: 4px;">${totalCount - activeCount}</p>
                    </div>
                </div>
            </section>

            <div class="tabs-header">
                <div class="tab-item ${activeTab === 'member' ? 'active' : ''}" onclick="changeTableTab('member')">Hội viên</div>
                <div class="tab-item ${activeTab === 'pt' ? 'active' : ''}" onclick="changeTableTab('pt')">PT</div>
            </div>

            <div class="table-actions">
                <div class="search-container" style="max-width: 400px;">
                    <span class="material-symbols-outlined" style="color: gray;">search</span>
                    <input type="text" placeholder="Tìm kiếm ${activeTab === 'member' ? 'hội viên' : 'PT'} theo tên..." style="width: 100%;">
                </div>
                <div class="filter-group">
                    <button class="btn btn-primary" style="display: flex; align-items: center; gap: 8px;" onclick="renderContent('them-moi')">
                        <span class="material-symbols-outlined">add</span>
                        Thêm ${activeTab === 'member' ? 'hội viên' : 'PT'} mới
                    </button>
                </div>
            </div>

            <div class="card" style="padding: 0; overflow: hidden;">
                <div class="table-responsive">
                    <table class="member-table">
                        <thead>
                            <tr>
                                <th class="sortable-header" onclick="sortTable('ho_ten')">Họ tên ${getSortIcon('ho_ten')}</th>
                                <th>Mã số</th>
                                <th>Số điện thoại</th>
                                <th>Trạng thái</th>
                                <th style="text-align: right;">Thao tác</th>
                            </tr>
                        </thead>
                        <tbody>
                            ${paginatedData.map(item => `
                                <tr>
                                    <td>
                                        <div style="display: flex; align-items: center; gap: 12px;">
                                            <img src="${item.avatar_url || 'https://via.placeholder.com/40'}" style="width: 32px; height: 32px; border-radius: 50%; object-fit: cover;">
                                            <span style="font-weight: 600;">${item.ho_ten}</span>
                                        </div>
                                    </td>
                                    <td><code style="background: #f0f0f0; padding: 2px 6px; border-radius: 4px;">${item.ma_ho_so}</code></td>
                                    <td>${item.so_dien_thoai || '---'}</td>
                                    <td>
                                        <span class="status-label" style="background: ${getStatusColor(item.trang_thai_mau)}; color: white;">
                                            ${getStatusText(item.trang_thai_mau)}
                                        </span>
                                    </td>
                                    <td style="text-align: right;">
                                        <button class="btn-icon" onclick="showDetailModal('member', ${item.id})">
                                            <span class="material-symbols-outlined">visibility</span>
                                        </button>
                                    </td>
                                </tr>
                            `).join('')}
                        </tbody>
                    </table>
                </div>

                <div class="pagination" style="padding: 16px; border-top: 1px solid #eee; display: flex; justify-content: space-between; align-items: center;">
                    <p style="font-size: 0.85rem; color: gray;">
                        Hiển thị ${startIndex + 1}-${Math.min(startIndex + tableState.perPage, totalCount)} của ${totalCount}
                    </p>
                    <div style="display: flex; gap: 4px;">
                        <button class="page-item ${tableState.page === 1 ? 'disabled' : ''}" onclick="${tableState.page > 1 ? `changeTablePage(${tableState.page - 1})` : ''}">&lt;</button>
                        ${Array.from({length: totalPages}, (_, i) => i + 1).map(p => `
                            <button class="page-item ${tableState.page === p ? 'active' : ''}" onclick="changeTablePage(${p})">${p}</button>
                        `).join('')}
                        <button class="page-item ${tableState.page === totalPages ? 'disabled' : ''}" onclick="${tableState.page < totalPages ? `changeTablePage(${tableState.page + 1})` : ''}">&gt;</button>
                    </div>
                </div>
            </div>
        </div>
    `;
}

function getStatusColor(status) {
    switch(status) {
        case 'con_han': return 'var(--primary)';
        case 'sap_het_han': return '#fbc02d';
        case 'het_han': return 'var(--error)';
        default: return '#999';
    }
}

function getStatusText(status) {
    switch(status) {
        case 'con_han': return 'Còn hạn';
        case 'sap_het_han': return 'Sắp hết hạn';
        case 'het_han': return 'Hết hạn';
        case 'chua_dang_ky': return 'Chưa đăng ký';
        default: return 'Không xác định';
    }
}

function renderMembersTable(membersList = mockData.members) {
    return membersList.map(m => {
        let statusColor = 'var(--primary)';
        let statusText = 'Đang hoạt động';
        let dotColor = 'var(--primary)';
        let textColor = 'inherit';
        let bgColor = 'transparent';

        if (m.status === 'Expired') {
            statusColor = 'var(--error)';
            statusText = 'Đã hết hạn';
            dotColor = 'var(--error)';
        } else if (m.isExpiringSoon) {
            statusColor = 'var(--warning)';
            statusText = 'Sắp hết hạn';
            dotColor = 'var(--warning)';
        } else if (m.status === 'Unregistered') {
            statusColor = 'var(--on-surface-variant)';
            statusText = 'Chưa đăng ký';
            dotColor = '#ccc';
            textColor = 'var(--on-unregistered)';
            bgColor = 'var(--unregistered)';
        }

        return `
            <tr onclick="showDetailModal('member', ${m.id})" style="cursor: pointer; background: ${bgColor}; color: ${textColor};" class="member-row">
                <td>
                    <div style="display: flex; align-items: center; gap: 12px;">
                        <div style="position: relative;">
                            <img src="${m.image}" class="avatar" style="border: 2px solid ${m.isVIP ? '#fbc02d' : 'transparent'};">
                            ${m.isVIP ? '<span class="material-symbols-outlined" style="position: absolute; bottom: -4px; right: -4px; font-size: 14px; color: #fbc02d; background: white; border-radius: 50%; border: 1px solid #fbc02d; font-variation-settings: \'FILL\' 1;">stars</span>' : ''}
                        </div>
                        <div>
                            <p style="font-weight: 700; display: flex; align-items: center; gap: 4px;">
                                ${m.name}
                                ${m.hasPT ? '<span class="material-symbols-outlined" style="font-size: 16px; color: var(--primary); font-variation-settings: \'FILL\' 1;" data-tooltip="Có PT kèm riêng">verified</span>' : ''}
                            </p>
                            <p style="font-size: 0.75rem; color: var(--on-surface-variant);">ID: #PG-2024-${m.id.toString().padStart(3, '0')}</p>
                        </div>
                    </div>
                </td>
                <td>
                    <span style="padding: 4px 12px; border-radius: 20px; background: rgba(115, 92, 0, 0.1); color: var(--secondary); font-size: 13px; font-weight: 700; border: 1px solid rgba(115, 92, 0, 0.1);">
                        ${m.package}
                    </span>
                </td>
                <td style="font-size: 0.85rem; color: var(--on-surface-variant);">${m.joinDate}</td>
                <td>
                    <div style="display: flex; align-items: center; gap: 6px; color: ${statusColor};">
                        <span style="width: 8px; height: 8px; border-radius: 50%; background: ${dotColor};"></span>
                        <span style="font-size: 0.85rem; font-weight: 600;">${statusText}</span>
                    </div>
                </td>
                <td style="text-align: right;">
                    <div style="display: flex; justify-content: flex-end; gap: 8px;">
                        <button class="btn-icon" data-tooltip="Sửa" onclick="event.stopPropagation(); showDetailModal('member', ${m.id})"><span class="material-symbols-outlined">edit</span></button>
                        <button class="btn-icon" data-tooltip="Xem" onclick="event.stopPropagation(); showDetailModal('member', ${m.id})"><span class="material-symbols-outlined">visibility</span></button>
                        <button class="btn-icon" data-tooltip="Gia hạn" onclick="event.stopPropagation();"><span class="material-symbols-outlined">history</span></button>
                    </div>
                </td>
            </tr>
        `;
    }).join('');
}

function renderExpiredList(container) {
    const expiredMembers = mockData.members.filter(m => m.status === 'Expired' || m.isExpiringSoon);

    container.innerHTML = `
        <div style="max-width: 1200px; margin: 0 auto;">
            <div class="header-title" style="margin-bottom: 32px;">
                <h2 style="font-size: 1.75rem; font-weight: 700;">Danh sách hội viên hết hạn</h2>
                <p style="color: var(--on-surface-variant);">Theo dõi và quản lý gia hạn cho hội viên</p>
            </div>

            <!-- Table Actions -->
            <div class="table-actions">
                <div class="search-container" style="max-width: 400px;">
                    <span class="material-symbols-outlined" style="color: gray;">search</span>
                    <input type="text" placeholder="Tìm kiếm hội viên theo tên..." style="width: 100%;">
                </div>
                <div class="filter-group">
                    <select style="width: auto;">
                        <option>Tất cả trạng thái hết hạn</option>
                        <option>Đã hết hạn</option>
                        <option>Sắp hết hạn</option>
                    </select>
                </div>
            </div>

            <!-- Content Table -->
            <div class="card" style="padding: 0; overflow: hidden;">
                <div class="table-responsive">
                    <table class="member-table">
                        <thead>
                            <tr>
                                <th>Họ tên</th>
                                <th>Gói dịch vụ</th>
                                <th>Ngày tham gia</th>
                                <th>Trạng thái</th>
                                <th style="text-align: right;">Thao tác</th>
                            </tr>
                        </thead>
                        <tbody>
                            ${expiredMembers.length > 0 ? renderMembersTable(expiredMembers) : '<tr><td colspan="5" style="text-align: center; padding: 40px; color: gray;">Không có hội viên nào hết hạn.</td></tr>'}
                        </tbody>
                    </table>
                </div>

                <!-- Pagination -->
                <div class="pagination">
                    <p style="font-size: 0.85rem; color: var(--on-surface-variant);">
                        Hiển thị <span style="font-weight: 700;">${expiredMembers.length}</span> trong <span style="font-weight: 700;">${expiredMembers.length}</span> hội viên
                    </p>
                </div>
            </div>
        </div>
    `;
}

function renderPTTraining(container) {
    container.innerHTML = `
        <div style="max-width: 1200px; margin: 0 auto;">
            <div style="display: flex; justify-content: space-between; align-items: flex-end; margin-bottom: 32px;">
                <div class="header-title">
                    <h2 style="font-size: 1.75rem; font-weight: 700;">Lịch đào tạo PT (Interactive)</h2>
                    <p style="color: var(--on-surface-variant);">Quản lý lịch trình huấn luyện tương tác chuẩn Enterprise</p>
                </div>
                <button class="btn btn-primary" onclick="showToast('Thành công', 'Tính năng thêm lịch đang được phát triển', 'success')">
                    <span class="material-symbols-outlined">add</span>
                    Thêm Lịch Mới
                </button>
            </div>

            <div class="card" style="padding: 24px; background: white;">
                <div id="calendar" style="min-height: 600px;"></div>
            </div>
        </div>
    `;

    setTimeout(() => {
        const calendarEl = document.getElementById('calendar');
        if (calendarEl && window.FullCalendar) {
            const calendar = new FullCalendar.Calendar(calendarEl, {
                initialView: 'timeGridWeek',
                headerToolbar: {
                    left: 'prev,next today',
                    center: 'title',
                    right: 'dayGridMonth,timeGridWeek,timeGridDay'
                },
                locale: 'vi',
                buttonText: {
                    today: 'Hôm nay',
                    month: 'Tháng',
                    week: 'Tuần',
                    day: 'Ngày'
                },
                slotMinTime: '06:00:00',
                slotMaxTime: '22:00:00',
                allDaySlot: false,
                height: 650,
                events: mockData.trainingSchedules.map(s => ({
                    title: `${s.type} - PT: ${s.ptName} (HV: ${s.memberName})`,
                    start: `${s.date}T${convertAmPmTo24h(s.time)}`,
                    end: `${s.date}T${convertAmPmTo24h(s.endTime)}`,
                    backgroundColor: 'var(--primary)',
                    borderColor: 'var(--primary-container)'
                }))
            });
            calendar.render();
        }
    }, 200); // Wait for DOM to paint
}

function convertAmPmTo24h(timeStr) {
    if (!timeStr) return '00:00:00';
    const parts = timeStr.split(' ');
    if(parts.length !== 2) return timeStr; // fallback
    const [time, modifier] = parts;
    let [hours, minutes] = time.split(':');
    if (hours === '12') hours = '00';
    if (modifier === 'PM') hours = parseInt(hours, 10) + 12;
    return `${hours.toString().padStart(2, '0')}:${minutes}:00`;
}


window.reloadPTContent = function(btn) {
    const icon = btn.querySelector('.material-symbols-outlined');
    icon.style.transition = 'transform 0.5s ease';
    icon.style.transform = 'rotate(360deg)';
    
    // Simulate reloading
    setTimeout(() => {
        renderPTTraining(document.getElementById('page-content'));
    }, 500);
}

window.updateWards = function(district) {
    const wardSelect = document.getElementById('select-ward');
    if (!wardSelect) return;

    // Clear current options
    wardSelect.innerHTML = '<option value="">Chọn Phường/Xã</option>';

    if (district && mockData.addressData[district]) {
        mockData.addressData[district].forEach(ward => {
            const option = document.createElement('option');
            option.value = ward;
            option.textContent = ward;
            wardSelect.appendChild(option);
        });
    }
}

const ptTimeSlots = [
    { start: '06:00', end: '07:30', label: 'Sáng sớm' },
    { start: '08:00', end: '09:30', label: 'Buổi sáng' },
    { start: '09:45', end: '11:15', label: 'Buổi sáng' },
    { start: '13:30', end: '15:00', label: 'Đầu chiều' },
    { start: '15:15', end: '16:45', label: 'Xế chiều' },
    { start: '17:00', end: '18:30', label: 'Giờ cao điểm' },
    { start: '18:45', end: '20:15', label: 'Buổi tối' },
    { start: '20:15', end: '21:45', label: 'Tối muộn' }
];

window.selectTimeSlot = function(element) {
    document.querySelectorAll('.time-slot-item').forEach(el => el.classList.remove('selected'));
    element.classList.add('selected');
};

function renderPTRegistration(container) {
    container.innerHTML = `
        <div style="max-width: 1200px; margin: 0 auto;">
            <div class="header-title" style="margin-bottom: 32px;">
                <h2 style="font-size: 1.75rem; font-weight: 700;">Đăng ký lịch tập PT</h2>
                <p style="color: var(--on-surface-variant);">Sắp xếp và quản lý các buổi huấn luyện cá nhân</p>
            </div>

            <div style="display: grid; grid-template-columns: 1.5fr 1fr; gap: 32px; align-items: start;">
                <!-- Registration Form -->
                <div class="card" style="padding: 32px;">
                    <h3 style="margin-bottom: 24px; font-weight: 700;">Thông tin lịch tập mới</h3>
                    
                    <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 24px; margin-bottom: 32px;">
                        <!-- PT Selection -->
                        <div>
                            <label style="display: block; font-size: 0.85rem; font-weight: 600; margin-bottom: 12px;">1. Chọn Huấn luyện viên</label>
                            <div class="search-container" style="margin-bottom: 12px;">
                                <span class="material-symbols-outlined" style="font-size: 18px; color: gray;">search</span>
                                <input type="text" placeholder="Tìm tên PT..." style="font-size: 0.85rem; padding: 8px;">
                            </div>
                            <div style="max-height: 200px; overflow-y: auto; border: 1px solid var(--surface-variant); border-radius: 12px; padding: 8px;">
                                ${mockData.personalTrainers.map(pt => `
                                    <div class="nav-item" style="padding: 8px; font-size: 0.85rem; border-radius: 8px; margin-bottom: 4px; display: flex; align-items: center; gap: 10px; cursor: pointer;">
                                        <img src="${pt.image}" style="width: 28px; height: 28px; border-radius: 50%; object-fit: cover;">
                                        <span style="font-weight: 500;">${pt.name}</span>
                                    </div>
                                `).join('')}
                            </div>
                        </div>

                        <!-- Member Selection -->
                        <div>
                            <label style="display: block; font-size: 0.85rem; font-weight: 600; margin-bottom: 12px;">2. Chọn Hội viên</label>
                            <div class="search-container" style="margin-bottom: 12px;">
                                <span class="material-symbols-outlined" style="font-size: 18px; color: gray;">search</span>
                                <input type="text" placeholder="Tìm tên hội viên..." style="font-size: 0.85rem; padding: 8px;">
                            </div>
                            <div style="max-height: 200px; overflow-y: auto; border: 1px solid var(--surface-variant); border-radius: 12px; padding: 8px;">
                                ${mockData.members.map(m => `
                                    <div class="nav-item" style="padding: 8px; font-size: 0.85rem; border-radius: 8px; margin-bottom: 4px; display: flex; align-items: center; gap: 10px; cursor: pointer;">
                                        <img src="${m.image}" style="width: 28px; height: 28px; border-radius: 50%; object-fit: cover;">
                                        <span style="font-weight: 500;">${m.name}</span>
                                    </div>
                                `).join('')}
                            </div>
                        </div>
                    </div>

                    <!-- Details Selection -->
                    <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 24px; margin-bottom: 24px;">
                        <div class="form-group">
                            <label>3. Loại hình tập</label>
                            <select>
                                <option>Hatha Yoga</option>
                                <option>HIIT Intensity</option>
                                <option>Boxing Foundation</option>
                                <option>Weight Loss</option>
                            </select>
                        </div>
                        <div class="form-group">
                            <label>4. Chọn ngày</label>
                            <div class="input-with-icon">
                                <span class="material-symbols-outlined">calendar_today</span>
                                <input type="text" id="pt-date-picker" placeholder="Chọn ngày tập">
                            </div>
                        </div>
                    </div>

                    <div class="form-group">
                        <label style="display: block; font-size: 0.85rem; font-weight: 600; margin-bottom: 12px;">5. Chọn khung giờ tập</label>
                        <div class="time-slot-grid">
                            ${ptTimeSlots.map((slot, index) => `
                                <div class="time-slot-item ${index === 1 ? 'selected' : ''}" onclick="selectTimeSlot(this)">
                                    <span class="time-range">${slot.start} - ${slot.end}</span>
                                    <span class="slot-label">${slot.label}</span>
                                </div>
                            `).join('')}
                        </div>
                    </div>

                    <button class="btn btn-primary" style="width: 100%; margin-top: 40px; padding: 14px; font-weight: 700; display: flex; align-items: center; justify-content: center; gap: 10px;" onclick="alert('Đã xếp lịch huấn luyện thành công!')">
                        <span class="material-symbols-outlined">verified</span>
                        Xác nhận đặt lịch
                    </button>
                </div>

                <!-- Recent Summary -->
                <div class="card" style="padding: 32px; background: var(--surface-container-lowest);">
                    <h4 style="margin-bottom: 20px; font-weight: 700; display: flex; align-items: center; gap: 8px;">
                        <span class="material-symbols-outlined" style="color: var(--primary);">history</span>
                        Lịch đã đặt gần đây
                    </h4>
                    <div style="display: flex; flex-direction: column; gap: 12px;">
                        ${mockData.trainingSchedules.slice(0, 5).map(s => `
                            <div style="padding: 16px; background: white; border-radius: 12px; border: 1px solid var(--surface-variant); border-left: 4px solid var(--primary);">
                                <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 8px;">
                                    <span style="font-size: 0.75rem; font-weight: 700; color: var(--primary);">${s.type}</span>
                                    <span style="font-size: 0.7rem; color: gray;">${s.date.split('-').reverse().join('/')}</span>
                                </div>
                                <p style="font-weight: 600; font-size: 0.9rem; margin-bottom: 4px;">${s.memberName}</p>
                                <p style="font-size: 0.8rem; color: var(--on-surface-variant);">PT: ${s.ptName} | ${s.time}</p>
                            </div>
                        `).join('')}
                    </div>
                    <button class="btn" style="width: 100%; margin-top: 24px; font-size: 0.85rem; color: var(--primary); font-weight: 600; background: transparent; border: 1px dashed var(--primary);" onclick="renderContent('lich-dao-tao-pt')">
                        Xem tất cả lịch đào tạo
                    </button>
                </div>
            </div>
        </div>
    `;

    // Initialize Air Datepicker for PT Registration
    const localeVi = {
        days: ['Chủ nhật', 'Thứ hai', 'Thứ ba', 'Thứ tư', 'Thứ năm', 'Thứ sáu', 'Thứ bảy'],
        daysShort: ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'],
        daysMin: ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'],
        months: ['1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '11', '12'],
        monthsShort: ['1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '11', '12'],
        today: 'Hôm nay',
        clear: 'Xóa',
        dateFormat: 'dd/MM/yyyy',
        timeFormat: 'HH:mm',
        firstDay: 1
    };

    new AirDatepicker('#pt-date-picker', {
        locale: localeVi,
        autoClose: true,
        selectedDates: [new Date()],
        navTitles: {
            days: 'Tháng <i>M</i>&nbsp;năm <i>yyyy</i>',
            months: 'Năm <i>yyyy</i>'
        },
        onRenderCell({date, cellType}) {
            if (cellType === 'month') {
                return {
                    html: `<div style="font-size: 0.85rem;">Tháng</div><div style="font-size: 1.1rem; font-weight: 700;">${date.getMonth() + 1}</div>`
                }
            }
            if (cellType === 'year') {
                return {
                    html: `<div style="font-size: 1.1rem; font-weight: 700;">${date.getFullYear()}</div>`
                }
            }
        }
    });
}

function renderPTTable() {
    return mockData.personalTrainers.map(pt => `
        <tr onclick="showDetailModal('pt', ${pt.id})" style="cursor: pointer;">
            <td>
                <div style="display: flex; align-items: center; gap: 12px;">
                    <img src="${pt.image}" class="avatar">
                    <div>
                        <p style="font-weight: 700; color: var(--on-surface);">${pt.name}</p>
                        <p style="font-size: 0.75rem; color: var(--on-surface-variant);">ID: #PT-00${pt.id}</p>
                    </div>
                </div>
            </td>
            <td>
                <span style="padding: 4px 12px; border-radius: 20px; background: rgba(0, 110, 42, 0.1); color: var(--primary); font-size: 13px; font-weight: 700; border: 1px solid rgba(0, 110, 42, 0.1);">
                    ${pt.specialty}
                </span>
            </td>
            <td style="font-size: 0.85rem; color: var(--on-surface-variant);">NV-00${pt.id}</td>
            <td>
                <div style="display: flex; align-items: center; gap: 6px; color: var(--primary);">
                    <span style="width: 8px; height: 8px; border-radius: 50%; background: var(--primary);"></span>
                    <span style="font-size: 0.85rem; font-weight: 600;">Đang làm việc</span>
                </div>
            </td>
            <td style="text-align: right;">
                <div style="display: flex; justify-content: flex-end; gap: 8px;">
                    <button class="btn-icon" onclick="event.stopPropagation(); showDetailModal('pt', ${pt.id})"><span class="material-symbols-outlined">edit</span></button>
                    <button class="btn-icon" onclick="event.stopPropagation(); showDetailModal('pt', ${pt.id})"><span class="material-symbols-outlined">visibility</span></button>
                </div>
            </td>
        </tr>
    `).join('');
}

// --- Modal Functions ---

window.closeModal = function() {
    const modal = document.getElementById('detail-modal');
    if (modal) {
        modal.classList.remove('show');
        // Ensure it's hidden after transition
        setTimeout(() => {
            if (!modal.classList.contains('show')) {
                modal.style.display = 'none';
            }
        }, 300);
    }
}

window.switchModalTab = function(tabId) {
    document.querySelectorAll('.modal-tab-btn').forEach(btn => btn.classList.remove('active'));
    document.querySelectorAll('.tab-pane').forEach(pane => pane.classList.remove('active'));
    
    document.querySelector(`.modal-tab-btn[onclick*="${tabId}"]`).classList.add('active');
    document.getElementById(tabId).classList.add('active');
}

window.showDetailModal = function(type, id) {
    const modal = document.getElementById('detail-modal');
    const modalBody = document.getElementById('modal-body');
    const modalTitle = document.getElementById('modal-title');
    
    if (!modal || !modalBody) return;

    let data;
    if (type === 'member') {
        data = mockData.members.find(m => m.id === id);
        modalTitle.innerText = 'Hồ sơ Hội viên Nâng cao';
        modalBody.innerHTML = `
            <div style="display: flex; gap: 24px; margin-bottom: 24px; align-items: center;">
                <img src="${data.image}" style="width: 80px; height: 80px; border-radius: 20px; object-fit: cover; border: 2px solid var(--primary-container);">
                <div>
                    <h2 style="margin-bottom: 4px; display: flex; align-items: center; gap: 8px;">
                        ${data.name}
                        ${data.isVIP ? '<span class="material-symbols-outlined" style="color: #fbc02d; font-size: 20px; font-variation-settings: \'FILL\' 1;">stars</span>' : ''}
                    </h2>
                    <p style="color: var(--on-surface-variant); font-size: 0.85rem;">ID: #PG-2024-${data.id.toString().padStart(3, '0')} | ${data.email}</p>
                </div>
            </div>

            <div class="modal-tabs">
                <button class="modal-tab-btn active" onclick="switchModalTab('tab-info')">Thông tin Cá nhân</button>
                <button class="modal-tab-btn" onclick="switchModalTab('tab-package')">Gói tập & Thanh toán</button>
                <button class="modal-tab-btn" onclick="switchModalTab('tab-history')">Nhật ký Luyện tập</button>
            </div>

            <div id="tab-info" class="tab-pane active">
                <div class="detail-card-grid">
                    <div class="card" style="padding: 16px;">
                        <h4 style="margin-bottom: 16px; font-size: 0.9rem;">Thông tin cơ bản</h4>
                        <div class="detail-row"><span class="detail-label">Ngày sinh</span><span class="detail-value">15/08/1995</span></div>
                        <div class="detail-row"><span class="detail-label">Giới tính</span><span class="detail-value">Nam</span></div>
                        <div class="detail-row"><span class="detail-label">Điện thoại</span><span class="detail-value">090 123 4567</span></div>
                        <div class="detail-row"><span class="detail-label">Tham gia</span><span class="detail-value">${data.joinDate}</span></div>
                    </div>
                    <div class="card" style="padding: 16px;">
                        <h4 style="margin-bottom: 16px; font-size: 0.9rem;">Chỉ số InBody gần nhất</h4>
                        <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 12px;">
                            <div class="inbody-card">
                                <span style="font-size: 0.75rem; color: var(--on-surface-variant);">Cân nặng</span>
                                <span class="inbody-value">72 <small style="font-size: 0.75rem; font-weight: normal;">kg</small></span>
                            </div>
                            <div class="inbody-card">
                                <span style="font-size: 0.75rem; color: var(--on-surface-variant);">Tỉ lệ mỡ</span>
                                <span class="inbody-value">15 <small style="font-size: 0.75rem; font-weight: normal;">%</small></span>
                            </div>
                            <div class="inbody-card" style="grid-column: span 2;">
                                <span style="font-size: 0.75rem; color: var(--on-surface-variant);">Khối lượng cơ</span>
                                <span class="inbody-value">35.2 <small style="font-size: 0.75rem; font-weight: normal;">kg</small></span>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            <div id="tab-package" class="tab-pane">
                <div class="card" style="padding: 16px; margin-bottom: 16px;">
                    <div style="display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 16px;">
                        <div>
                            <h4 style="color: var(--primary); margin-bottom: 4px;">${data.package}</h4>
                            <p style="font-size: 0.8rem; color: var(--on-surface-variant);">Trạng thái: <strong style="color: ${data.status === 'Active' ? 'var(--primary)' : 'var(--error)'};">${data.status === 'Active' ? 'Đang hoạt động' : 'Hết hạn'}</strong></p>
                        </div>
                        <button class="btn btn-primary" style="padding: 6px 12px; font-size: 0.8rem;">Gia hạn ngay</button>
                    </div>
                    <div style="width: 100%; height: 6px; background: var(--surface-variant); border-radius: 3px; overflow: hidden; margin-bottom: 8px;">
                        <div style="width: 65%; height: 100%; background: var(--primary);"></div>
                    </div>
                    <div style="display: flex; justify-content: space-between; font-size: 0.75rem; color: gray;">
                        <span>Kích hoạt: ${data.joinDate}</span>
                        <span>Hết hạn: ${data.expiryDate}</span>
                    </div>
                </div>
            </div>

            <div id="tab-history" class="tab-pane">
                <h4 style="margin-bottom: 16px; font-size: 0.9rem;">Hoạt động gần đây</h4>
                <div style="display: flex; flex-direction: column; gap: 12px;">
                    <div style="display: flex; gap: 12px; align-items: center; padding: 12px; border: 1px solid var(--surface-variant); border-radius: 12px;">
                        <span class="material-symbols-outlined" style="color: var(--primary); background: rgba(0, 110, 42, 0.1); padding: 8px; border-radius: 8px;">login</span>
                        <div style="flex: 1;">
                            <p style="font-weight: 700; font-size: 0.85rem;">Check-in thành công</p>
                            <p style="font-size: 0.75rem; color: gray;">Cơ sở: Paradise Quận 1</p>
                        </div>
                        <span style="font-size: 0.75rem; font-weight: 600;">Hôm nay, 08:30 AM</span>
                    </div>
                    <div style="display: flex; gap: 12px; align-items: center; padding: 12px; border: 1px solid var(--surface-variant); border-radius: 12px;">
                        <span class="material-symbols-outlined" style="color: var(--warning); background: rgba(251, 192, 45, 0.1); padding: 8px; border-radius: 8px;">fitness_center</span>
                        <div style="flex: 1;">
                            <p style="font-weight: 700; font-size: 0.85rem;">Tập PT với Minh Hằng</p>
                            <p style="font-size: 0.75rem; color: gray;">Bài tập: Hatha Yoga</p>
                        </div>
                        <span style="font-size: 0.75rem; font-weight: 600;">Hôm qua, 18:00 PM</span>
                    </div>
                </div>
            </div>
        `;
    } else {
        data = mockData.personalTrainers.find(pt => pt.id === id);
        modalTitle.innerText = 'Chi tiết Huấn luyện viên';
        modalBody.innerHTML = `
            <div style="text-align: center; margin-bottom: 24px;">
                <img src="${data.image}" style="width: 100px; height: 100px; border-radius: 50%; object-fit: cover; border: 4px solid var(--primary-container);">
                <h2 style="margin-top: 16px;">HLV. ${data.name}</h2>
                <p style="color: gray;">Chuyên gia fitness</p>
            </div>
            <div class="detail-row"><span class="detail-label">Mã nhân viên</span><span class="detail-value">NV-00${data.id}</span></div>
            <div class="detail-row"><span class="detail-label">Chuyên môn</span><span class="detail-value">${data.specialty}</span></div>
            <div class="detail-row"><span class="detail-label">Trạng thái</span><span class="detail-value" style="color: var(--primary)">Đang làm việc</span></div>
            <div class="detail-row"><span class="detail-label">Kinh nghiệm</span><span class="detail-value">5 năm</span></div>
        `;
    }

    modal.style.display = 'flex';
    // Trigger reflow for transition
    modal.offsetHeight;
    modal.classList.add('show');
    
    // Close modal when clicking outside
    modal.onclick = function(event) {
        if (event.target == modal) closeModal();
    }
}


function renderAddMember(container, activeSection = 'info') {
    container.innerHTML = `
        <div style="max-width: 1200px; margin: 0 auto;">
            <div class="header-title" style="margin-bottom: 32px;">
                <h2 style="font-size: 1.75rem; font-weight: 700;">Thêm mới hội viên</h2>
                <p style="color: var(--on-surface-variant);">Tạo hồ sơ và đăng ký gói tập cho hội viên mới</p>
            </div>

            <div class="section-toggle">
                <div class="toggle-item ${activeSection === 'info' ? 'active' : ''}" onclick="renderAddMember(document.getElementById('page-content'), 'info')">Đăng ký hội viên</div>
                <div class="toggle-item ${activeSection === 'package' ? 'active' : ''}" onclick="renderAddMember(document.getElementById('page-content'), 'package')">Đăng ký gói tập</div>
            </div>

            <div class="card" style="padding: 32px;">
                <div style="display: flex; gap: 40px;">
                    <div class="profile-upload-container">
                        <input type="file" id="member-photo-input" accept="image/*" style="display: none;">
                        <div class="avatar-wrapper" onclick="document.getElementById('member-photo-input').click()" style="cursor: pointer;">
                            <div class="avatar-preview" id="photo-preview">
                                <span class="material-symbols-outlined" style="font-size: 48px; color: #ccc;">person</span>
                            </div>
                            <div class="camera-btn">
                                <span class="material-symbols-outlined" style="font-size: 20px;">photo_camera</span>
                            </div>
                        </div>
                        <p style="font-size: 0.8rem; color: var(--on-surface-variant); text-align: center; margin-top: 12px;">Tải lên ảnh chân dung</p>
                    </div>

                    ${activeSection === 'info' ? `
                        <div style="flex: 1;">
                            <div class="form-grid">
                                <div class="form-group"><label>Mã hội viên</label><input type="text" placeholder="HV-0001" readonly value="HV-${(mockData.members.length + 1).toString().padStart(4, '0')}"></div>
                                <div class="form-group"><label>Họ và tên <span style="color:red">*</span></label><input type="text" id="new-member-name" placeholder="Nhập tên hội viên"></div>
                                <div class="form-group">
                                    <label>Ngày sinh</label>
                                    <div class="input-with-icon">
                                        <span class="material-symbols-outlined">calendar_today</span>
                                        <input type="text" id="birthday-picker" placeholder="Chọn ngày sinh">
                                    </div>
                                </div>
                                <div class="form-group">
                                    <label>Giới tính</label>
                                    <select><option>Nam</option><option>Nữ</option><option>Khác</option></select>
                                </div>
                                <div class="form-group"><label>Số điện thoại <span style="color:red">*</span></label><input type="tel" id="new-member-phone" placeholder="0123 456 789"></div>
                                <div class="form-group"><label>Email</label><input type="email" id="new-member-email" placeholder="email@example.com"></div>
                                <div class="form-group"><label>Chi nhánh</label><select><option>Paradise Gym Quận 1</option><option>Paradise Gym Quận 7</option></select></div>
                                <div class="form-group"><label>Phòng tập</label><select><option>Phòng A</option><option>Phòng B</option></select></div>
                                <div class="form-group"><label>Loại hồ sơ</label><select><option>Hội viên mới</option><option>Chuyển nhượng</option></select></div>
                                <div class="form-group">
                                    <label>Ngày đăng ký</label>
                                    <div class="input-with-icon">
                                        <span class="material-symbols-outlined">event_available</span>
                                        <input type="text" id="join-date-picker" placeholder="Chọn ngày đăng ký">
                                    </div>
                                </div>
                                <div class="form-group"><label>Nơi sinh</label><input type="text" placeholder="Hồ Chí Minh"></div>
                                <div class="form-group"><label>Tỉnh/Thành phố</label><select><option>TP. Hồ Chí Minh</option><option>Hà Nội</option></select></div>
                                <div class="form-group">
                                    <label>Quận/Huyện</label>
                                    <select id="select-district" onchange="updateWards(this.value)">
                                        <option value="">Chọn Quận/Huyện</option>
                                        ${Object.keys(mockData.addressData).map(d => `<option value="${d}">${d}</option>`).join('')}
                                    </select>
                                </div>
                                <div class="form-group">
                                    <label>Phường/Xã</label>
                                    <select id="select-ward">
                                        <option value="">Chọn Phường/Xã</option>
                                    </select>
                                </div>
                                <div class="form-group" style="grid-column: span 2;"><label>Số nhà/Đường</label><input type="text"></div>
                            </div>
                            <button class="btn btn-primary" style="margin-top: 32px; width: 200px;" onclick="submitNewMember()">Lưu thông tin</button>
                        </div>
                    ` : `
                        <div style="flex: 1;">
                            <div class="form-grid">
                                <div class="form-group"><label>Tên gói tập</label><select><option>Platinum - 12 Tháng</option><option>Gold - 6 Tháng</option></select></div>
                                <div class="form-group"><label>Giá gói tập</label><input type="text" placeholder="5,000,000"></div>
                                <div class="form-group">
                                    <label>Từ ngày</label>
                                    <div class="input-with-icon">
                                        <span class="material-symbols-outlined">calendar_today</span>
                                        <input type="text" id="start-date-picker" placeholder="Chọn ngày bắt đầu">
                                    </div>
                                </div>
                                <div class="form-group">
                                    <label>Đến ngày</label>
                                    <div class="input-with-icon">
                                        <span class="material-symbols-outlined">event_busy</span>
                                        <input type="text" id="end-date-picker" placeholder="Chọn ngày kết thúc">
                                    </div>
                                </div>
                                <div class="form-group"><label>Trạng thái đăng ký</label><select><option>Chờ thanh toán</option><option>Đã kích hoạt</option></select></div>
                                <div class="form-group"><label>Mã giảm giá</label><input type="text"></div>
                                <div class="form-group"><label>Cần thanh toán</label><input type="text" readonly value="5,000,000"></div>
                                <div class="form-group"><label>Tiền khách đưa</label><input type="text"></div>
                                <div class="form-group">
                                    <label>Ngày thanh toán</label>
                                    <div class="input-with-icon">
                                        <span class="material-symbols-outlined">payments</span>
                                        <input type="text" id="payment-date-picker" placeholder="Chọn ngày thanh toán">
                                    </div>
                                </div>
                                <div class="form-group"><label>Khách nợ</label><input type="text" value="0"></div>
                                <div class="form-group" style="grid-column: span 3;"><label>Ghi chú</label><textarea rows="3"></textarea></div>
                            </div>
                            <button class="btn btn-primary" style="margin-top: 32px; width: 200px;">Hoàn tất đăng ký</button>
                        </div>
                    `}
                </div>
            </div>
        </div>
    `;

    // Initialize photo upload listener
    const photoInput = document.getElementById('member-photo-input');
    const photoPreview = document.getElementById('photo-preview');
    if (photoInput && photoPreview) {
        photoInput.addEventListener('change', function() {
            const file = this.files[0];
            if (file) {
                const reader = new FileReader();
                reader.onload = function(e) {
                    photoPreview.innerHTML = `<img src="${e.target.result}" style="width: 100%; height: 100%; border-radius: 50%; object-fit: cover;">`;
                }
                reader.readAsDataURL(file);
            }
        });
    }

    // Initialize Air Datepicker
    const localeVi = {
        days: ['Chủ nhật', 'Thứ hai', 'Thứ ba', 'Thứ tư', 'Thứ năm', 'Thứ sáu', 'Thứ bảy'],
        daysShort: ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'],
        daysMin: ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'],
        months: ['1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '11', '12'],
        monthsShort: ['1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '11', '12'],
        today: 'Hôm nay',
        clear: 'Xóa',
        dateFormat: 'dd/MM/yyyy',
        timeFormat: 'HH:mm',
        firstDay: 1
    };

    if (activeSection === 'info') {
        new AirDatepicker('#birthday-picker', {
            locale: localeVi,
            autoClose: true,
            navTitles: {
                days: 'Tháng <i>M</i>&nbsp;năm <i>yyyy</i>',
                months: 'Năm <i>yyyy</i>'
            },
            onRenderCell({date, cellType}) {
                if (cellType === 'month') {
                    return {
                        html: `<div style="font-size: 0.85rem;">Tháng</div><div style="font-size: 1.1rem; font-weight: 700;">${date.getMonth() + 1}</div>`
                    }
                }
                if (cellType === 'year') {
                    return {
                        html: `<div style="font-size: 1.1rem; font-weight: 700;">${date.getFullYear()}</div>`
                    }
                }
            }
        });
        
        new AirDatepicker('#join-date-picker', {
            locale: localeVi,
            autoClose: true,
            selectedDates: [new Date()],
            navTitles: {
                days: 'Tháng <i>M</i>&nbsp;năm <i>yyyy</i>',
                months: 'Năm <i>yyyy</i>'
            },
            onRenderCell({date, cellType}) {
                if (cellType === 'month') {
                    return {
                        html: `<div style="font-size: 0.85rem;">Tháng</div><div style="font-size: 1.1rem; font-weight: 700;">${date.getMonth() + 1}</div>`
                    }
                }
            }
        });
    }

    if (activeSection === 'package') {
        const commonConfig = {
            locale: localeVi,
            autoClose: true,
            navTitles: {
                days: 'Tháng <i>M</i>&nbsp;năm <i>yyyy</i>',
                months: 'Năm <i>yyyy</i>'
            },
            onRenderCell({date, cellType}) {
                if (cellType === 'month') {
                    return {
                        html: `<div style="font-size: 0.85rem;">Tháng</div><div style="font-size: 1.1rem; font-weight: 700;">${date.getMonth() + 1}</div>`
                    }
                }
                if (cellType === 'year') {
                    return {
                        html: `<div style="font-size: 1.1rem; font-weight: 700;">${date.getFullYear()}</div>`
                    }
                }
            }
        };

        new AirDatepicker('#start-date-picker', {
            ...commonConfig,
            selectedDates: [new Date()]
        });

        new AirDatepicker('#end-date-picker', commonConfig);
        
        new AirDatepicker('#payment-date-picker', {
            ...commonConfig,
            selectedDates: [new Date()]
        });
    }
}

window.submitNewMember = function() {
    const nameInput = document.getElementById('new-member-name');
    const phoneInput = document.getElementById('new-member-phone');
    const emailInput = document.getElementById('new-member-email');
    
    if (!nameInput || !phoneInput) return;

    const name = nameInput.value.trim();
    const phone = phoneInput.value.trim();
    const email = emailInput ? emailInput.value.trim() : '';

    if (!name || !phone) {
        showToast('Thiếu thông tin', 'Vui lòng nhập Họ tên và Số điện thoại (bắt buộc)', 'warning');
        return;
    }

    const newMember = {
        id: mockData.members.length + 1,
        name: name,
        email: email || 'user@example.com',
        phone: phone,
        package: 'Khách mời',
        status: 'Unregistered',
        joinDate: new Date().toLocaleDateString('vi-VN'),
        expiryDate: '--',
        image: 'https://images.unsplash.com/photo-1599566150163-29194dcaad36?w=100&h=100&fit=crop',
        isVIP: false,
        isExpiringSoon: false
    };

    // Add to mock data
    mockData.members.unshift(newMember); // add to top
    
    showToast('Thành công', `Đã tạo hồ sơ cho hội viên ${name}`, 'success');
    
    // Switch to member list view
    setTimeout(() => {
        changeTableTab('member');
    }, 500);
};

async function renderPackageList(container) {
    container.innerHTML = '<div class="p-8 text-center">Đang tải danh sách gói tập...</div>';
    
    const result = await apiFetch('/packages/gym');
    if (!result || !result.success) {
        container.innerHTML = '<p class="text-error">Không thể tải danh sách gói tập</p>';
        return;
    }

    const packages = result.data;

    container.innerHTML = `
        <div style="max-width: 1200px; margin: 0 auto;">
            <div class="header-title" style="margin-bottom: 40px;">
                <h2 style="font-size: 2rem; font-weight: 800; letter-spacing: -0.5px;">Gói dịch vụ cao cấp</h2>
                <p style="color: var(--on-surface-variant); font-size: 1.1rem;">Lựa chọn lộ trình tập luyện phù hợp nhất với mục tiêu của bạn</p>
            </div>
            
            <div class="card-grid" style="display: grid; grid-template-columns: repeat(auto-fill, minmax(300px, 1fr)); gap: 32px;">
                ${packages.map(p => {
                    const color = p.ten_goi.includes('Platinum') ? '#006e2a' : (p.ten_goi.includes('Gold') ? '#fbc02d' : '#607d8b');
                    const features = p.mo_ta ? p.mo_ta.split('\n') : ['Full Access', 'Gym & Pool'];
                    
                    return `
                        <div class="card pricing-card" style="padding: 40px 32px; display: flex; flex-direction: column; position: relative; overflow: hidden; border-top: 8px solid ${color}; background: white; border-radius: 24px; box-shadow: 0 10px 30px rgba(0,0,0,0.05);">
                            <div style="margin-bottom: 32px;">
                                <h3 style="font-size: 1.5rem; font-weight: 800; margin-bottom: 12px; color: var(--on-surface);">${p.ten_goi}</h3>
                                <div style="display: flex; align-items: baseline; gap: 6px;">
                                    <span style="font-size: 2.25rem; font-weight: 900; color: var(--on-surface);">${(p.gia || 0).toLocaleString()}đ</span>
                                    <span style="color: var(--on-surface-variant); font-size: 0.9rem; font-weight: 500;">/ ${p.thoi_han_thang} Tháng</span>
                                </div>
                            </div>
                            
                            <div style="flex: 1;">
                                <ul style="list-style: none; padding: 0;">
                                    ${features.map(f => `
                                        <li style="display: flex; align-items: center; gap: 14px; font-size: 0.95rem; margin-bottom: 16px; color: var(--on-surface);">
                                            <div style="min-width: 22px; height: 22px; border-radius: 50%; background: ${color}15; display: flex; align-items: center; justify-content: center;">
                                                <span class="material-symbols-outlined" style="font-size: 14px; color: ${color}; font-variation-settings: 'wght' 700;">check</span>
                                            </div>
                                            ${f}
                                        </li>
                                    `).join('')}
                                </ul>
                            </div>
                            
                            <button class="btn btn-primary" style="width: 100%; margin-top: 40px; background: ${color}; border: none; padding: 16px; border-radius: 16px; font-weight: 800; color: white;">
                                Cấu hình gói ngay
                            </button>
                        </div>
                    `;
                }).join('')}
            </div>
        </div>
    `;
}

function renderBirthdays(container) {
    const months = [
        "Tháng 1", "Tháng 2", "Tháng 3", "Tháng 4", "Tháng 5", "Tháng 6",
        "Tháng 7", "Tháng 8", "Tháng 9", "Tháng 10", "Tháng 11", "Tháng 12"
    ];

    const grouped = {};
    mockData.members.forEach(m => {
        if (m.birthday) {
            const mMonth = parseInt(m.birthday.split('-')[1]);
            if (!grouped[mMonth]) grouped[mMonth] = [];
            grouped[mMonth].push(m);
        }
    });

    container.innerHTML = `
        <div class="birthday-container">
            <!-- Confetti Rain Layer -->
            <div id="confetti-rain" class="confetti-container"></div>
            
            <!-- Glowing Background Blobs -->
            <div class="glow-blob blob-1"></div>
            <div class="glow-blob blob-2"></div>
            <div class="glow-blob blob-3"></div>

            <div class="stagger-up" style="position: relative; z-index: 1;">
                <div style="display: flex; justify-content: center; gap: 20px; margin-bottom: 20px;">
                    <span class="animated-balloon" style="font-size: 50px;">🎈</span>
                    <h1 class="bday-hero-title shimmer-text">Happy Celebration</h1>
                    <span class="animated-balloon" style="font-size: 50px; animation-delay: 0.5s;">🎈</span>
                </div>
                <p class="bday-hero-subtitle">Nơi tình thân và sức khỏe Paradise Gym hội ngộ</p>
            </div>
            
            <div class="timeline">
                ${months.map((name, index) => {
                    const mIndex = index + 1;
                    const members = grouped[mIndex] || [];
                    if (members.length === 0) return '';

                    return `
                        <div class="timeline-month stagger-up" style="animation-delay: ${index * 0.15}s">
                            <div class="timeline-node"></div>
                            <div class="timeline-month-label shimmer-text">${name}</div>
                            
                            <div class="card-grid" style="grid-template-columns: repeat(auto-fill, minmax(320px, 1fr)); gap: 32px;">
                                ${members.map((m, mIdx) => `
                                    <div class="glass-card stagger-up" style="animation-delay: ${(index * 0.2) + (mIdx * 0.1)}s; position: relative;">
                                        <div class="birthday-star">⭐</div>
                                        <div style="display: flex; gap: 20px; align-items: center; margin-bottom: 24px;">
                                            <div style="position: relative;">
                                                <img src="${m.image}" class="avatar" style="width: 75px; height: 75px; border: 3px solid white; box-shadow: 0 5px 15px rgba(0,0,0,0.2);">
                                                <div class="animated-cake" style="position: absolute; bottom: -8px; right: -8px; background: white; border-radius: 50%; width: 32px; height: 32px; display: flex; align-items: center; justify-content: center; box-shadow: 0 4px 10px rgba(0,0,0,0.15);">🍰</div>
                                            </div>
                                            <div>
                                                <h3 style="font-weight: 800; font-size: 1.25rem; color: var(--on-surface); margin-bottom: 4px;">${m.name}</h3>
                                                <p style="font-size: 0.95rem; color: var(--primary); font-weight: 700;">${m.birthday.split('-')[2]} ${name}</p>
                                            </div>
                                        </div>
                                        
                                        <div style="background: rgba(255,255,255,0.4); padding: 16px; border-radius: 16px; border: 1px dashed var(--primary-container);">
                                            <p style="font-size: 0.8rem; color: var(--on-surface-variant); font-weight: 600; margin-bottom: 10px; display: flex; align-items: center; gap: 5px;">
                                                <span class="animated-gift">🎁</span> Gửi lời chúc đặc biệt:
                                            </p>
                                            <textarea class="glass-input" rows="2" style="margin-top: 0;" placeholder="Chúc mừng sinh nhật ${m.name.split(' ').pop()}..."></textarea>
                                        </div>
                                        
                                        <button class="glass-btn" style="width: 100%; display: flex; align-items: center; justify-content: center; gap: 10px;" onclick="handleSendGreeting('${m.name}')">
                                            <span>Gửi Lời Chúc</span>
                                            <span class="material-symbols-outlined" style="font-size: 20px;">send</span>
                                        </button>
                                    </div>
                                `).join('')}
                            </div>
                        </div>
                    `;
                }).join('')}
            </div>
        </div>
    `;

    initGrandEffects();
}

function initGrandEffects() {
    const rainContainer = document.getElementById('confetti-rain');
    if (!rainContainer) return;

    const colors = ['#ffd700', '#ff4081', '#00c853', '#2196f3', '#ffeb3b'];
    
    // Create initial burst
    for (let i = 0; i < 50; i++) {
        createConfetti(rainContainer, colors);
    }

    // Continuous rain
    setInterval(() => {
        createConfetti(rainContainer, colors);
    }, 300);
}

function createConfetti(container, colors) {
    const piece = document.createElement('div');
    piece.className = 'confetti-piece';
    piece.style.left = Math.random() * 100 + 'vw';
    piece.style.backgroundColor = colors[Math.floor(Math.random() * colors.length)];
    piece.style.width = Math.random() * 10 + 5 + 'px';
    piece.style.height = piece.style.width;
    piece.style.animationDuration = Math.random() * 3 + 2 + 's';
    piece.style.borderRadius = Math.random() > 0.5 ? '50%' : '2px';
    
    container.appendChild(piece);
    setTimeout(() => piece.remove(), 5000);
}

window.handleSendGreeting = function(name) {
    // Spectacular alert logic
    const celebration = document.createElement('div');
    celebration.className = 'burst-effect';
    document.body.appendChild(celebration);
    setTimeout(() => celebration.remove(), 1000);
    alert(`💖 Lời chúc tuyệt vời đã được gửi tới hội viên ${name}!`);
}



function initSubtleAnimations() {
    const layer = document.getElementById('animation-layer');
    if (!layer) return;

    // Small subtle bubbles in background
    for (let i = 0; i < 10; i++) {
        const p = document.createElement('div');
        p.className = 'bubble';
        const size = Math.random() * 30 + 10;
        p.style.width = `${size}px`;
        p.style.height = `${size}px`;
        p.style.left = `${Math.random() * 100}%`;
        p.style.bottom = `-50px`;
        p.style.animationDuration = `${Math.random() * 12 + 8}s`;
        p.style.animationDelay = `${Math.random() * 5}s`;
        p.style.background = 'var(--primary-container)';
        p.style.opacity = '0.1';
        layer.appendChild(p);
    }
}

function initBirthdayAnimations() {
    const layer = document.getElementById('animation-layer');
    if (!layer) return;

    // Confetti
    const colors = ['#ff4081', '#ff80ab', '#ffd54f', '#4fc3f7', '#81c784'];
    for (let i = 0; i < 50; i++) {
        const confetti = document.createElement('div');
        confetti.className = 'confetti';
        confetti.style.left = `${Math.random() * 100}%`;
        confetti.style.background = colors[Math.floor(Math.random() * colors.length)];
        confetti.style.animationDelay = `${Math.random() * 4}s`;
        confetti.style.width = `${Math.random() * 8 + 5}px`;
        confetti.style.height = confetti.style.width;
        layer.appendChild(confetti);
    }

    // Bubbles
    for (let i = 0; i < 15; i++) {
        const bubble = document.createElement('div');
        bubble.className = 'bubble';
        const size = Math.random() * 40 + 20;
        bubble.style.width = `${size}px`;
        bubble.style.height = `${size}px`;
        bubble.style.left = `${Math.random() * 100}%`;
        bubble.style.animationDuration = `${Math.random() * 8 + 6}s`;
        bubble.style.animationDelay = `${Math.random() * 3}s`;
        layer.appendChild(bubble);
    }
}

function initBirthdayAnimations() {
    const layer = document.getElementById('animation-layer');
    if (!layer) return;

    // Bubbles
    for (let i = 0; i < 20; i++) {
        const bubble = document.createElement('div');
        bubble.className = 'bubble';
        const size = Math.random() * 60 + 20;
        bubble.style.width = `${size}px`;
        bubble.style.height = `${size}px`;
        bubble.style.left = `${Math.random() * 100}%`;
        bubble.style.animationDuration = `${Math.random() * 10 + 5}s`;
        bubble.style.animationDelay = `${Math.random() * 5}s`;
        layer.appendChild(bubble);
    }

    // Occasional Fireworks
    setInterval(() => {
        const x = Math.random() * 100;
        const y = Math.random() * 100;
        createFirework(x, y);
    }, 2000);
}

function createFirework(x, y) {
    const layer = document.getElementById('animation-layer');
    if (!layer) return;

    for (let i = 0; i < 12; i++) {
        const p = document.createElement('div');
        p.className = 'firework-particle';
        p.style.left = `${x}%`;
        p.style.top = `${y}%`;
        const angle = (i * 30) * (Math.PI / 180);
        const velocity = 50 + Math.random() * 50;
        p.style.transform = `translate(${Math.cos(angle) * velocity}px, ${Math.sin(angle) * velocity}px)`;
        layer.appendChild(p);
        setTimeout(() => p.remove(), 1000);
    }
}

// (Đã chuyển sang renderAttendance và renderDeleteRecords mới bên dưới)


function renderCheckInOut(container) {
    container.innerHTML = `
        <div style="max-width: 1200px; margin: 0 auto;">
            <div style="display: flex; justify-content: space-between; align-items: flex-end; margin-bottom: 32px;">
                <div class="header-title">
                    <h2 style="font-size: 1.75rem; font-weight: 700;">Nhật ký Vào - Ra</h2>
                    <p style="color: var(--on-surface-variant);">Theo dõi hoạt động check-in thời gian thực</p>
                </div>
                <div class="card" style="padding: 12px 24px; display: flex; align-items: center; gap: 16px; background: var(--primary); color: white; border-radius: 16px;">
                    <span class="material-symbols-outlined" style="font-size: 32px;">login</span>
                    <div>
                        <p style="font-size: 0.75rem; opacity: 0.8; text-transform: uppercase;">Tổng check-in hôm nay</p>
                        <h3 style="font-size: 1.5rem; font-weight: 800;">${mockData.checkIns.length} lượt</h3>
                    </div>
                </div>
            </div>

            <!-- Today's Check-ins Grid -->
            <div class="card" style="margin-bottom: 32px;">
                <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 20px;">
                    <h4 style="font-weight: 700; display: flex; align-items: center; gap: 8px;">
                        <span class="material-symbols-outlined" style="color: var(--primary);">person_pin_circle</span>
                        Hội viên vừa đến tập
                    </h4>
                    <span style="font-size: 0.85rem; color: var(--primary); font-weight: 600; cursor: pointer;">Xem tất cả nhật ký</span>
                </div>
                <div class="checkin-grid">
                    ${mockData.checkIns.map((c, index) => `
                        <div class="checkin-card-mini ${index < 2 ? 'pulse-recent' : ''}">
                            <img src="${c.image}" class="avatar" style="width: 44px; height: 44px; border: 2px solid #eee;">
                            <div style="flex: 1; min-width: 0;">
                                <p style="font-weight: 700; font-size: 0.9rem; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; color: var(--on-surface);">${c.memberName}</p>
                                <span class="checkin-time-badge">${c.time}</span>
                            </div>
                        </div>
                    `).join('')}
                </div>
            </div>

            <!-- Hourly Statistics Chart -->
            <div class="card">
                <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 24px;">
                    <h4 style="font-weight: 700; display: flex; align-items: center; gap: 8px;">
                        <span class="material-symbols-outlined" style="color: var(--primary);">bar_chart</span>
                        Thống kê lưu lượng theo giờ
                    </h4>
                    <div style="display: flex; align-items: center; gap: 12px;">
                        <p style="font-size: 0.85rem; color: var(--on-surface-variant);">Thống kê theo:</p>
                        <select style="padding: 6px 12px; font-size: 0.85rem; width: auto; border-radius: 8px;">
                            <option>Hôm nay</option>
                            <option>Tuần này</option>
                            <option>Tháng này</option>
                        </select>
                    </div>
                </div>
                
                <div class="horizontal-bar-container">
                    ${[
                        { hour: '06:00', count: 12 },
                        { hour: '08:00', count: 45 },
                        { hour: '10:00', count: 28 },
                        { hour: '12:00', count: 15 },
                        { hour: '14:00', count: 22 },
                        { hour: '16:00', count: 56 },
                        { hour: '18:00', count: 84 },
                        { hour: '20:00', count: 35 }
                    ].map(d => `
                        <div class="h-bar-row">
                            <div class="h-bar-label">${d.hour}</div>
                            <div class="h-bar-track">
                                <div class="h-bar-fill" style="width: ${(d.count / 90) * 100}%"></div>
                            </div>
                            <div class="h-bar-value">${d.count}</div>
                        </div>
                    `).join('')}
                </div>
                
                <div style="display: flex; justify-content: center; margin-top: 24px; padding-top: 20px; border-top: 1px solid var(--surface-container);">
                    <div style="display: flex; gap: 24px; font-size: 0.8rem; color: var(--on-surface-variant);">
                        <div style="display: flex; align-items: center; gap: 6px;">
                            <span style="width: 12px; height: 12px; background: var(--primary); border-radius: 3px;"></span>
                            Số người check-in
                        </div>
                        <div style="display: flex; align-items: center; gap: 6px;">
                            <span style="width: 12px; height: 12px; background: var(--surface-container); border-radius: 3px;"></span>
                            Sức chứa trung bình
                        </div>
                    </div>
                </div>
            </div>
        </div>
    `;
}


function renderInventory(container) {
    container.innerHTML = `
        <div style="max-width: 1200px; margin: 0 auto;">
            <div class="header-title" style="margin-bottom: 32px; display: flex; justify-content: space-between; align-items: flex-end;">
                <div>
                    <h2 style="font-size: 1.75rem; font-weight: 700;">Quản lý kho hàng</h2>
                    <p style="color: var(--on-surface-variant);">Theo dõi hàng hóa và vật tư tại phòng Gym</p>
                </div>
                <button class="btn btn-primary" style="display: flex; align-items: center; gap: 8px;">
                    <span class="material-symbols-outlined">add_box</span>
                    Thêm sản phẩm mới
                </button>
            </div>

            <div class="table-actions">
                <div class="search-container" style="max-width: 400px;">
                    <span class="material-symbols-outlined" style="color: gray;">search</span>
                    <input type="text" placeholder="Tìm kiếm sản phẩm...">
                </div>
                <div class="filter-group">
                    <select style="width: auto;">
                        <option>Tất cả danh mục</option>
                        <option>Đồ uống</option>
                        <option>Phụ kiện</option>
                        <option>Thực phẩm BS</option>
                    </select>
                </div>
            </div>

            <div class="card" style="padding: 0; overflow: hidden;">
                <div class="table-responsive">
                    <table class="member-table">
                        <thead>
                            <tr>
                                <th>Sản phẩm</th>
                                <th>Danh mục</th>
                                <th>Số lượng</th>
                                <th>Đơn giá</th>
                                <th>Trạng thái</th>
                                <th style="text-align: right;">Thao tác</th>
                            </tr>
                        </thead>
                        <tbody>
                            ${mockData.inventory.map(item => {
                                let statusColor = 'var(--primary)';
                                if (item.status === 'Sắp hết') statusColor = 'var(--warning)';
                                if (item.status === 'Hết hàng') statusColor = 'var(--error)';
                                return `
                                    <tr>
                                        <td style="font-weight: 700;">${item.name}</td>
                                        <td>${item.category}</td>
                                        <td>${item.stock}</td>
                                        <td>${item.price}</td>
                                        <td>
                                            <div style="display: flex; align-items: center; gap: 6px; color: ${statusColor};">
                                                <span style="width: 8px; height: 8px; border-radius: 50%; background: ${statusColor};"></span>
                                                <span style="font-size: 0.85rem; font-weight: 600;">${item.status}</span>
                                            </div>
                                        </td>
                                        <td style="text-align: right;">
                                            <button class="btn-icon"><span class="material-symbols-outlined">edit</span></button>
                                        </td>
                                    </tr>
                                `;
                            }).join('')}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    `;
}

function renderRevenue(container) {
    container.innerHTML = `
        <div style="max-width: 1200px; margin: 0 auto;">
            <div class="header-title" style="margin-bottom: 32px;">
                <h2 style="font-size: 1.75rem; font-weight: 700;">Báo cáo doanh thu</h2>
                <p style="color: var(--on-surface-variant);">Thống kê tài chính và các giao dịch gần đây</p>
            </div>

            <div class="stats-row-3" style="margin-bottom: 32px;">
                <div class="card" style="background: var(--primary); color: white;">
                    <p style="font-size: 0.8rem; opacity: 0.8;">Tổng doanh thu tháng này</p>
                    <h3 style="font-size: 1.75rem; margin: 8px 0;">45.200.000đ</h3>
                    <p style="font-size: 0.75rem;">+12% so với tháng trước</p>
                </div>
                <div class="card">
                    <p style="font-size: 0.8rem; color: gray;">Giao dịch từ Gói tập</p>
                    <h3 style="font-size: 1.75rem; margin: 8px 0;">38.000.000đ</h3>
                    <div style="width: 100%; height: 4px; background: var(--surface-variant); border-radius: 2px; margin-top: 10px;">
                        <div style="width: 85%; height: 100%; background: var(--primary); border-radius: 2px;"></div>
                    </div>
                </div>
                <div class="card">
                    <p style="font-size: 0.8rem; color: gray;">Giao dịch từ Cửa hàng</p>
                    <h3 style="font-size: 1.75rem; margin: 8px 0;">7.200.000đ</h3>
                    <div style="width: 100%; height: 4px; background: var(--surface-variant); border-radius: 2px; margin-top: 10px;">
                        <div style="width: 15%; height: 100%; background: var(--secondary); border-radius: 2px;"></div>
                    </div>
                </div>
            </div>

            <div class="card" style="padding: 0; overflow: hidden;">
                <div style="padding: 24px; border-bottom: 1px solid var(--surface-variant); font-weight: 700;">Lịch sử giao dịch gần đây</div>
                <div class="table-responsive">
                    <table class="member-table">
                        <thead>
                            <tr>
                                <th>Ngày</th>
                                <th>Hội viên</th>
                                <th>Loại</th>
                                <th>Số tiền</th>
                                <th style="text-align: right;">Trạng thái</th>
                            </tr>
                        </thead>
                        <tbody>
                            ${mockData.revenueData.map(r => `
                                <tr>
                                    <td style="color: gray;">${r.date.split('-').reverse().join('/')}</td>
                                    <td style="font-weight: 600;">${r.member}</td>
                                    <td>${r.type}</td>
                                    <td style="font-weight: 700; color: var(--primary);">${r.amount}</td>
                                    <td style="text-align: right;">
                                        <span style="font-size: 0.75rem; font-weight: 700; color: #2e7d32; background: #e8f5e9; padding: 4px 12px; border-radius: 20px;">Hoàn thành</span>
                                    </td>
                                </tr>
                            `).join('')}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    `;
}

function renderSettings(container, activeTab = 'general') {
    container.innerHTML = `
        <div style="max-width: 1000px; margin: 0 auto;">
            <div class="header-title" style="margin-bottom: 32px;">
                <h2 style="font-size: 1.75rem; font-weight: 700;">Cài đặt hệ thống</h2>
                <p style="color: var(--on-surface-variant);">Quản lý thông tin chung, bảo mật và phân quyền nhân sự</p>
            </div>

            <div class="section-toggle" style="margin-bottom: 24px;">
                <div class="toggle-item ${activeTab === 'general' ? 'active' : ''}" onclick="renderSettings(document.getElementById('page-content'), 'general')">Thông tin doanh nghiệp</div>
                <div class="toggle-item ${activeTab === 'security' ? 'active' : ''}" onclick="renderSettings(document.getElementById('page-content'), 'security')">Bảo mật</div>
                <div class="toggle-item ${activeTab === 'roles' ? 'active' : ''}" onclick="renderSettings(document.getElementById('page-content'), 'roles')">Phân quyền nhân sự</div>
            </div>

            <div class="card" style="padding: 32px;">
                ${activeTab === 'general' ? `
                    <h3 style="margin-bottom: 24px;">Cấu hình chung</h3>
                    <div class="form-grid">
                        <div class="form-group">
                            <label>Tên phòng Gym</label>
                            <input type="text" value="Paradise Gym - Center">
                        </div>
                        <div class="form-group">
                            <label>Số điện thoại Hotline</label>
                            <input type="text" value="0123 456 789">
                        </div>
                        <div class="form-group" style="grid-column: span 2;">
                            <label>Địa chỉ trụ sở</label>
                            <input type="text" value="123 Đường ABC, Quận 1, TP.HCM">
                        </div>
                        <div class="form-group">
                            <label>Email liên hệ</label>
                            <input type="email" value="admin@paradisegym.vn">
                        </div>
                        <div class="form-group">
                            <label>Giờ hoạt động</label>
                            <input type="text" value="06:00 - 22:00 (Tất cả các ngày)">
                        </div>
                    </div>
                ` : activeTab === 'security' ? `
                    <h3 style="margin-bottom: 24px;">Đổi mật khẩu & Bảo mật</h3>
                    <div style="max-width: 500px;">
                        <div class="form-group" style="margin-bottom: 16px;">
                            <label>Mật khẩu hiện tại</label>
                            <input type="password" placeholder="Nhập mật khẩu hiện tại">
                        </div>
                        <div class="form-group" style="margin-bottom: 16px;">
                            <label>Mật khẩu mới</label>
                            <input type="password" placeholder="Nhập mật khẩu mới">
                        </div>
                        <div class="form-group" style="margin-bottom: 24px;">
                            <label>Xác nhận mật khẩu mới</label>
                            <input type="password" placeholder="Nhập lại mật khẩu mới">
                        </div>
                        <div style="display: flex; align-items: center; justify-content: space-between; padding: 16px; background: var(--surface-container-lowest); border-radius: 12px; border: 1px solid var(--surface-variant);">
                            <div>
                                <p style="font-weight: 700;">Xác thực 2 bước (2FA)</p>
                                <p style="font-size: 0.8rem; color: gray;">Bảo vệ tài khoản bằng mã OTP gửi về điện thoại</p>
                            </div>
                            <div class="theme-toggle">
                                <div class="toggle-track" style="background: var(--primary);">
                                    <div class="toggle-thumb" style="left: calc(100% - 22px);"></div>
                                </div>
                            </div>
                        </div>
                    </div>
                ` : `
                    <h3 style="margin-bottom: 24px;">Quản lý Phân quyền</h3>
                    <p style="color: var(--on-surface-variant); font-size: 0.9rem; margin-bottom: 16px;">Thiết lập giới hạn quyền truy cập cho từng chức vụ.</p>
                    <div class="table-responsive">
                        <table class="member-table">
                            <thead>
                                <tr>
                                    <th>Chức vụ</th>
                                    <th>Quản lý Hội viên</th>
                                    <th>Quản lý PT</th>
                                    <th>Báo cáo Doanh thu</th>
                                    <th>Cài đặt hệ thống</th>
                                </tr>
                            </thead>
                            <tbody>
                                <tr>
                                    <td style="font-weight: 700;">Admin</td>
                                    <td><span class="material-symbols-outlined" style="color: var(--primary);">check_circle</span></td>
                                    <td><span class="material-symbols-outlined" style="color: var(--primary);">check_circle</span></td>
                                    <td><span class="material-symbols-outlined" style="color: var(--primary);">check_circle</span></td>
                                    <td><span class="material-symbols-outlined" style="color: var(--primary);">check_circle</span></td>
                                </tr>
                                <tr>
                                    <td style="font-weight: 700;">Quản lý cơ sở</td>
                                    <td><span class="material-symbols-outlined" style="color: var(--primary);">check_circle</span></td>
                                    <td><span class="material-symbols-outlined" style="color: var(--primary);">check_circle</span></td>
                                    <td><span class="material-symbols-outlined" style="color: var(--primary);">check_circle</span></td>
                                    <td><span class="material-symbols-outlined" style="color: var(--outline); opacity: 0.5;">cancel</span></td>
                                </tr>
                                <tr>
                                    <td style="font-weight: 700;">Lễ tân</td>
                                    <td><span class="material-symbols-outlined" style="color: var(--primary);">check_circle</span></td>
                                    <td><span class="material-symbols-outlined" style="color: var(--outline); opacity: 0.5;">cancel</span></td>
                                    <td><span class="material-symbols-outlined" style="color: var(--outline); opacity: 0.5;">cancel</span></td>
                                    <td><span class="material-symbols-outlined" style="color: var(--outline); opacity: 0.5;">cancel</span></td>
                                </tr>
                            </tbody>
                        </table>
                    </div>
                `}

                <div style="display: flex; justify-content: flex-end; gap: 12px; margin-top: 32px; padding-top: 24px; border-top: 1px solid var(--surface-variant);">
                    <button class="btn" style="background: var(--surface-container);">Hủy thao tác</button>
                    <button class="btn btn-primary" onclick="showToast('Thành công', 'Đã lưu cấu hình cài đặt hệ thống', 'success')">Lưu thay đổi</button>
                </div>
            </div>
        </div>
    `;
}

function renderAttendance(container) {
    if(!mockData.staffs) mockData.staffs = []; // Fallback

    container.innerHTML = `
        <div style="max-width: 1200px; margin: 0 auto;">
            <div class="header-title" style="margin-bottom: 32px; display: flex; justify-content: space-between; align-items: flex-end;">
                <div>
                    <h2 style="font-size: 1.75rem; font-weight: 700;">Chấm công Nhân sự</h2>
                    <p style="color: var(--on-surface-variant);">Bảng theo dõi giờ làm việc của nhân viên trong tuần qua</p>
                </div>
                <button class="btn btn-primary" style="display: flex; align-items: center; gap: 8px;" onclick="showToast('Thành công', 'Đã xuất file bảng chấm công Excel', 'success')">
                    <span class="material-symbols-outlined">download</span>
                    Xuất bảng chấm công
                </button>
            </div>

            <div class="card" style="padding: 0; overflow: hidden;">
                <div class="table-responsive">
                    <table class="member-table" style="min-width: 900px;">
                        <thead>
                            <tr>
                                <th>Nhân viên</th>
                                <th>Chức vụ</th>
                                <th style="text-align: center;">T2</th>
                                <th style="text-align: center;">T3</th>
                                <th style="text-align: center;">T4</th>
                                <th style="text-align: center;">T5</th>
                                <th style="text-align: center;">T6</th>
                                <th style="text-align: center;">T7</th>
                                <th style="text-align: center;">CN</th>
                            </tr>
                        </thead>
                        <tbody>
                            ${mockData.staffs.map(staff => `
                                <tr>
                                    <td>
                                        <div style="display: flex; align-items: center; gap: 12px;">
                                            <img src="${staff.image}" style="width: 32px; height: 32px; border-radius: 50%; object-fit: cover;">
                                            <div>
                                                <div style="font-weight: 700;">${staff.name}</div>
                                                <div style="font-size: 0.75rem; color: gray;">${staff.idCode}</div>
                                            </div>
                                        </div>
                                    </td>
                                    <td><span style="background: var(--surface-container-highest); padding: 4px 8px; border-radius: 8px; font-size: 0.8rem; font-weight: 600;">${staff.role}</span></td>
                                    ${staff.attendance.map(status => `
                                        <td style="text-align: center;">
                                            ${status === 'present' ? '<span class="material-symbols-outlined" style="color: var(--primary);">check_circle</span>' : 
                                              status === 'late' ? '<span class="material-symbols-outlined" style="color: var(--warning);">schedule</span>' : 
                                              status === 'absent' ? '<span class="material-symbols-outlined" style="color: var(--error);">cancel</span>' : 
                                              '<span class="material-symbols-outlined" style="color: var(--outline); opacity: 0.3;">horizontal_rule</span>'}
                                        </td>
                                    `).join('')}
                                </tr>
                            `).join('')}
                        </tbody>
                    </table>
                </div>
                <div style="padding: 16px 24px; background: var(--surface-container-lowest); display: flex; gap: 24px; font-size: 0.85rem;">
                    <div style="display: flex; align-items: center; gap: 8px;"><span class="material-symbols-outlined" style="color: var(--primary); font-size: 16px;">check_circle</span> Có mặt</div>
                    <div style="display: flex; align-items: center; gap: 8px;"><span class="material-symbols-outlined" style="color: var(--warning); font-size: 16px;">schedule</span> Đi trễ</div>
                    <div style="display: flex; align-items: center; gap: 8px;"><span class="material-symbols-outlined" style="color: var(--error); font-size: 16px;">cancel</span> Vắng mặt</div>
                    <div style="display: flex; align-items: center; gap: 8px;"><span class="material-symbols-outlined" style="color: var(--outline); opacity: 0.3; font-size: 16px;">horizontal_rule</span> Ngày nghỉ</div>
                </div>
            </div>
        </div>
    `;
}

function renderDeleteRecords(container) {
    const deletableMembers = mockData.members.filter(m => m.status === 'Expired' || m.status === 'Unregistered');
    container.innerHTML = `
        <div style="max-width: 1000px; margin: 0 auto;">
            <div class="header-title" style="margin-bottom: 32px;">
                <h2 style="font-size: 1.75rem; font-weight: 700;">Xóa hồ sơ</h2>
                <p style="color: var(--on-surface-variant);">Quản lý và xóa vĩnh viễn hồ sơ hội viên đã nghỉ hoặc hết hạn</p>
            </div>

            <div style="display: flex; align-items: center; gap: 16px; padding: 16px 24px; background: rgba(186,26,26,0.08); border: 1px solid rgba(186,26,26,0.2); border-radius: 16px; margin-bottom: 24px;">
                <span class="material-symbols-outlined" style="color: var(--error); font-size: 32px; font-variation-settings: 'FILL' 1;">warning</span>
                <div>
                    <p style="font-weight: 700; color: var(--error);">Cảnh báo: Thao tác không thể hoàn tác!</p>
                    <p style="font-size: 0.85rem; color: var(--on-surface-variant);">Khi xóa hồ sơ, toàn bộ lịch sử tập luyện và thông tin thanh toán sẽ bị xóa vĩnh viễn.</p>
                </div>
            </div>

            <div class="table-actions" style="margin-bottom: 16px;">
                <div class="search-container" style="max-width: 400px;">
                    <span class="material-symbols-outlined" style="color: gray;">search</span>
                    <input type="text" placeholder="Tìm hội viên theo tên hoặc email..." style="width: 100%;">
                </div>
                <div class="filter-group">
                    <select style="width: auto;">
                        <option>Tất cả trạng thái</option>
                        <option>Đã hết hạn</option>
                        <option>Chưa đăng ký gói</option>
                    </select>
                </div>
            </div>

            <div class="card" style="padding: 0; overflow: hidden;">
                <div class="table-responsive">
                    <table class="member-table">
                        <thead>
                            <tr>
                                <th><input type="checkbox" style="width: 16px; height: 16px; cursor: pointer;"></th>
                                <th>Hội viên</th>
                                <th>Gói tập</th>
                                <th>Ngày hết hạn</th>
                                <th>Trạng thái</th>
                                <th style="text-align: right;">Thao tác</th>
                            </tr>
                        </thead>
                        <tbody>
                            ${deletableMembers.length > 0 ? deletableMembers.map(m => `
                                <tr>
                                    <td><input type="checkbox" style="width: 16px; height: 16px; cursor: pointer;"></td>
                                    <td>
                                        <div style="display: flex; align-items: center; gap: 12px;">
                                            <img src="${m.image}" class="avatar">
                                            <div>
                                                <p style="font-weight: 700;">${m.name}</p>
                                                <p style="font-size: 0.75rem; color: var(--on-surface-variant);">${m.email}</p>
                                            </div>
                                        </div>
                                    </td>
                                    <td>${m.package}</td>
                                    <td style="font-size: 0.85rem; color: gray;">${m.expiryDate || '--'}</td>
                                    <td>
                                        <span style="padding: 4px 12px; border-radius: 20px; font-size: 0.75rem; font-weight: 700; background: rgba(186,26,26,0.1); color: var(--error);">
                                            ${m.status === 'Expired' ? 'Hết hạn' : 'Chưa đăng ký'}
                                        </span>
                                    </td>
                                    <td style="text-align: right;">
                                        <button class="btn-icon" style="color: var(--error);" onclick="showToast('Cảnh báo', 'Vui lòng xác nhận xóa hồ sơ: ${m.name}', 'warning')">
                                            <span class="material-symbols-outlined">delete</span>
                                        </button>
                                    </td>
                                </tr>
                            `).join('') : `
                                <tr><td colspan="6" style="text-align: center; padding: 48px; color: gray;">
                                    <span class="material-symbols-outlined" style="font-size: 48px; display: block; margin-bottom: 8px; opacity: 0.3;">check_circle</span>
                                    Không có hồ sơ nào cần xóa!
                                </td></tr>
                            `}
                        </tbody>
                    </table>
                </div>
                <div style="padding: 16px 24px; display: flex; justify-content: space-between; align-items: center; border-top: 1px solid var(--surface-variant);">
                    <p style="font-size: 0.85rem; color: gray;">Chọn nhiều hồ sơ để xóa hàng loạt</p>
                    <button class="btn" style="background: var(--error); color: white; display: flex; align-items: center; gap: 8px;" onclick="showToast('Cảnh báo', 'Vui lòng chọn ít nhất 1 hồ sơ để thực hiện xóa hàng loạt', 'warning')">
                        <span class="material-symbols-outlined">delete_sweep</span>
                        Xóa đã chọn
                    </button>
                </div>
            </div>
        </div>
    `;
}
