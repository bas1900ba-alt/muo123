// متغيرات عامة
let currentUser = null;
let currentCategory = '';
let allFiles = {
    pdf: [],
    mp3: [],
    achievements: []
};
let currentAudio = null;
let isPlaying = false;

// متغيرات عارض PDF
let currentPDFData = null;
let currentZoom = 100;
let currentPageNum = 1;
let totalPagesNum = 1;

// تحميل البيانات عند بدء الصفحة
document.addEventListener('DOMContentLoaded', function() {
    loadStoredData();
    checkUserLogin();
    initializeAuthTabs();
    
    // عرض شريط المهام بعد 3 ثوان من الدخول
    setTimeout(() => {
        if (currentUser) {
            showTaskBar();
        }
    }, 3000);
});

// إدارة تبويبات تسجيل الدخول
function initializeAuthTabs() {
    const tabs = document.querySelectorAll('.auth-tab');
    const forms = document.querySelectorAll('.auth-form');
    
    tabs.forEach(tab => {
        tab.addEventListener('click', function() {
            const targetTab = this.getAttribute('data-tab');
            
            // إزالة الحالة النشطة من جميع التبويبات
            tabs.forEach(t => t.classList.remove('active'));
            forms.forEach(f => f.classList.remove('active'));
            
            // تفعيل التبويب المحدد
            this.classList.add('active');
            document.getElementById(targetTab + 'Form').classList.add('active');
        });
    });
}

// وظائف تسجيل الدخول
function login() {
    const email = document.getElementById('loginEmail').value.trim();
    const password = document.getElementById('loginPassword').value.trim();
    
    if (!email || !password) {
        showAlert('يرجى ملء جميع الحقول', 'warning');
        return;
    }
    
    // التحقق من بيانات المستخدم من Local Storage
    const users = JSON.parse(localStorage.getItem('musicLibraryUsers') || '[]');
    const user = users.find(u => u.email === email && u.password === password);
    
    if (user) {
        currentUser = user;
        localStorage.setItem('currentUser', JSON.stringify(user));
        
        // إخفاء واجهة تسجيل الدخول وإظهار الواجهة الرئيسية
        document.getElementById('authContainer').classList.add('d-none');
        document.getElementById('mainContainer').classList.remove('d-none');
        
        // تحديث اسم المستخدم
        document.getElementById('userNameDisplay').textContent = user.name;
        
        showAlert('تم تسجيل الدخول بنجاح', 'success');
        loadUserFiles();
        updateFileCounts();
        
        // عرض شريط المهام بعد 3 ثوان
        setTimeout(showTaskBar, 3000);
    } else {
        showAlert('بيانات تسجيل الدخول غير صحيحة', 'danger');
    }
}

// إنشاء حساب جديد
function register() {
    const name = document.getElementById('registerName').value.trim();
    const email = document.getElementById('registerEmail').value.trim();
    const password = document.getElementById('registerPassword').value.trim();
    const confirmPassword = document.getElementById('confirmPassword').value.trim();
    
    if (!name || !email || !password || !confirmPassword) {
        showAlert('يرجى ملء جميع الحقول', 'warning');
        return;
    }
    
    if (password !== confirmPassword) {
        showAlert('كلمة المرور غير متطابقة', 'danger');
        return;
    }
    
    if (password.length < 6) {
        showAlert('كلمة المرور يجب أن تكون 6 أحرف على الأقل', 'warning');
        return;
    }
    
    // التحقق من عدم وجود المستخدم مسبقاً
    const users = JSON.parse(localStorage.getItem('musicLibraryUsers') || '[]');
    if (users.find(u => u.email === email)) {
        showAlert('هذا البريد الإلكتروني مسجل مسبقاً', 'warning');
        return;
    }
    
    // إنشاء المستخدم الجديد
    const newUser = {
        id: Date.now(),
        name,
        email,
        password,
        createdAt: new Date().toISOString(),
        files: { pdf: [], mp3: [], achievements: [] }
    };
    
    users.push(newUser);
    localStorage.setItem('musicLibraryUsers', JSON.stringify(users));
    
    showAlert('تم إنشاء الحساب بنجاح! يمكنك تسجيل الدخول الآن', 'success');
    
    // التبديل إلى تبويب تسجيل الدخول
    document.querySelector('[data-tab="login"]').click();
    
    // ملء بيانات تسجيل الدخول
    document.getElementById('loginEmail').value = email;
    document.getElementById('loginPassword').value = password;
}

// إعادة تعيين كلمة المرور
function resetPassword() {
    const email = document.getElementById('forgotEmail').value.trim();
    
    if (!email) {
        showAlert('يرجى إدخال البريد الإلكتروني', 'warning');
        return;
    }
    
    const users = JSON.parse(localStorage.getItem('musicLibraryUsers') || '[]');
    const user = users.find(u => u.email === email);
    
    if (user) {
        // محاكاة إرسال رسالة إعادة تعيين كلمة المرور
        document.getElementById('resetMessage').style.display = 'block';
        
        // في التطبيق الحقيقي، سيتم إرسال رسالة إلى البريد الإلكتروني
        setTimeout(() => {
            document.getElementById('resetMessage').style.display = 'none';
        }, 5000);
    } else {
        showAlert('البريد الإلكتروني غير مسجل', 'danger');
    }
}

// تسجيل الخروج
function logout() {
    currentUser = null;
    localStorage.removeItem('currentUser');
    
    // إظهار واجهة تسجيل الدخول وإخفاء الواجهة الرئيسية
    document.getElementById('authContainer').classList.remove('d-none');
    document.getElementById('mainContainer').classList.add('d-none');
    
    // إخفاء شريط المهام ومشغل الصوت
    hideTaskBar();
    closePlayer();
    
    // مسح النماذج
    document.querySelectorAll('input').forEach(input => input.value = '');
    
    showAlert('تم تسجيل الخروج بنجاح', 'info');
}

// التحقق من حالة تسجيل الدخول عند تحميل الصفحة
function checkUserLogin() {
    const storedUser = localStorage.getItem('currentUser');
    if (storedUser) {
        currentUser = JSON.parse(storedUser);
        
        document.getElementById('authContainer').classList.add('d-none');
        document.getElementById('mainContainer').classList.remove('d-none');
        document.getElementById('userNameDisplay').textContent = currentUser.name;
        
        loadUserFiles();
        updateFileCounts();
    }
}

// عرض المعلومات الشخصية
function showProfile() {
    if (!currentUser) return;
    
    showAlert(`الاسم: ${currentUser.name}\nالبريد الإلكتروني: ${currentUser.email}\nتاريخ التسجيل: ${new Date(currentUser.createdAt).toLocaleDateString('ar-SA')}`, 'info');
}

// عرض الصفحة الرئيسية
function showHome() {
    // إغلاق أي نوافذ مفتوحة
    const modals = document.querySelectorAll('.modal');
    modals.forEach(modal => {
        const modalInstance = bootstrap.Modal.getInstance(modal);
        if (modalInstance) {
            modalInstance.hide();
        }
    });
    
    closePlayer();
    updateFileCounts();
}

// إدارة شريط المهام
function showTaskBar() {
    document.getElementById('taskBar').classList.add('show');
    
    // إخفاء شريط المهام بعد 10 ثوان
    setTimeout(hideTaskBar, 10000);
}

function hideTaskBar() {
    document.getElementById('taskBar').classList.remove('show');
}

// فتح فئة الملفات
function openCategory(category) {
    currentCategory = category;
    
    let modalTitle = '';
    let acceptedFiles = '';
    
    switch(category) {
        case 'pdf':
            modalTitle = 'إدارة ملفات PDF';
            acceptedFiles = '.pdf';
            break;
        case 'mp3':
            modalTitle = 'إدارة ملفات MP3';
            acceptedFiles = '.mp3,.wav,.ogg,.m4a';
            break;
        case 'achievements':
            modalTitle = 'إدارة ملفات الإنجازات';
            acceptedFiles = '.pdf,.jpg,.jpeg,.png,.doc,.docx';
            break;
    }
    
    document.getElementById('modalTitle').textContent = modalTitle;
    document.getElementById('fileUpload').setAttribute('accept', acceptedFiles);
    
    displayFiles(category);
    
    const modal = new bootstrap.Modal(document.getElementById('fileModal'));
    modal.show();
}

// رفع الملفات
function uploadFiles() {
    const fileInput = document.getElementById('fileUpload');
    const files = fileInput.files;
    
    if (files.length === 0) {
        showAlert('يرجى اختيار ملفات للرفع', 'warning');
        return;
    }
    
    for (let i = 0; i < files.length; i++) {
        const file = files[i];
        
        // التحقق من نوع الملف
        if (!isValidFileType(file, currentCategory)) {
            showAlert(`نوع الملف ${file.name} غير مدعوم لهذه الفئة`, 'warning');
            continue;
        }
        
        // إنشاء كائن الملف
        const fileObj = {
            id: Date.now() + i,
            name: file.name,
            size: file.size,
            type: file.type,
            uploadDate: new Date().toISOString(),
            data: null // في التطبيق الحقيقي، سيتم رفع الملف إلى الخادم
        };
        
        // قراءة الملف وحفظه
        const reader = new FileReader();
        reader.onload = function(e) {
            fileObj.data = e.target.result;
            
            // إضافة الملف إلى المصفوفة المناسبة
            if (!allFiles[currentCategory]) {
                allFiles[currentCategory] = [];
            }
            allFiles[currentCategory].push(fileObj);
            
            // حفظ البيانات
            saveUserFiles();
            displayFiles(currentCategory);
            updateFileCounts();
            
            showAlert(`تم رفع الملف ${file.name} بنجاح`, 'success');
        };
        
        if (currentCategory === 'mp3') {
            reader.readAsDataURL(file);
        } else {
            reader.readAsDataURL(file);
        }
    }
    
    // مسح حقل رفع الملفات
    fileInput.value = '';
}

// التحقق من نوع الملف
function isValidFileType(file, category) {
    const fileType = file.type.toLowerCase();
    const fileName = file.name.toLowerCase();
    
    switch(category) {
        case 'pdf':
            return fileType === 'application/pdf' || fileName.endsWith('.pdf');
        case 'mp3':
            return fileType.startsWith('audio/') || 
                   fileName.endsWith('.mp3') || 
                   fileName.endsWith('.wav') || 
                   fileName.endsWith('.ogg') || 
                   fileName.endsWith('.m4a');
        case 'achievements':
            return fileType.startsWith('image/') || 
                   fileType === 'application/pdf' ||
                   fileType.includes('document') ||
                   fileName.endsWith('.pdf') ||
                   fileName.endsWith('.jpg') ||
                   fileName.endsWith('.jpeg') ||
                   fileName.endsWith('.png') ||
                   fileName.endsWith('.doc') ||
                   fileName.endsWith('.docx');
        default:
            return false;
    }
}

// عرض الملفات
function displayFiles(category) {
    const filesList = document.getElementById('filesList');
    const files = allFiles[category] || [];
    
    if (files.length === 0) {
        filesList.innerHTML = `
            <div class="text-center text-muted py-5">
                <i class="bi bi-files display-1 d-block mb-3"></i>
                لم يتم رفع أي ملفات بعد
            </div>
        `;
        return;
    }
    
    let html = '';
    files.forEach(file => {
        const fileIcon = getFileIcon(file.type, category);
        const fileSize = formatFileSize(file.size);
        const uploadDate = new Date(file.uploadDate).toLocaleDateString('ar-SA');
        
        html += `
            <div class="file-item" data-file-id="${file.id}">
                <div class="file-info">
                    <div class="file-icon">
                        <i class="bi ${fileIcon}"></i>
                    </div>
                    <div class="file-details">
                        <h6>${file.name}</h6>
                        <small>الحجم: ${fileSize} - تاريخ الرفع: ${uploadDate}</small>
                    </div>
                </div>
                <div class="file-actions">
                    ${category === 'mp3' ? `<button class="btn btn-sm neumorphic-btn btn-success" onclick="playAudio('${file.id}', '${file.name}')">
                        <i class="bi bi-play-fill"></i>
                    </button>` : ''}
                    <button class="btn btn-sm neumorphic-btn btn-primary" onclick="viewFile('${file.id}', '${category}')">
                        <i class="bi bi-eye"></i>
                    </button>
                    <button class="btn btn-sm neumorphic-btn btn-danger" onclick="deleteFile('${file.id}', '${category}')">
                        <i class="bi bi-trash"></i>
                    </button>
                </div>
            </div>
        `;
    });
    
    filesList.innerHTML = html;
}

// الحصول على أيقونة الملف
function getFileIcon(fileType, category) {
    if (category === 'pdf') return 'bi-file-pdf text-danger';
    if (category === 'mp3') return 'bi-file-music text-info';
    
    if (fileType.startsWith('image/')) return 'bi-file-image text-success';
    if (fileType === 'application/pdf') return 'bi-file-pdf text-danger';
    if (fileType.includes('document')) return 'bi-file-word text-primary';
    
    return 'bi-file-earmark text-secondary';
}

// تنسيق حجم الملف
function formatFileSize(bytes) {
    if (bytes === 0) return '0 Bytes';
    
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
}

// تشغيل الصوت
function playAudio(fileId, fileName) {
    const file = allFiles.mp3.find(f => f.id == fileId);
    if (!file) return;
    
    // إيقاف أي صوت قيد التشغيل
    if (currentAudio) {
        currentAudio.pause();
    }
    
    // إنشاء عنصر صوت جديد
    currentAudio = new Audio(file.data);
    document.getElementById('audioElement').src = file.data;
    
    // تحديث مشغل الصوت
    document.getElementById('trackName').textContent = fileName;
    document.getElementById('audioPlayer').classList.remove('d-none');
    
    // تشغيل الصوت
    currentAudio.play();
    isPlaying = true;
    document.getElementById('playIcon').className = 'bi bi-pause-fill';
    
    // تحديث شريط التقدم
    currentAudio.addEventListener('timeupdate', updateProgress);
    currentAudio.addEventListener('ended', function() {
        isPlaying = false;
        document.getElementById('playIcon').className = 'bi bi-play-fill';
    });
}

// التحكم في تشغيل/إيقاف الصوت
function togglePlay() {
    if (!currentAudio) return;
    
    if (isPlaying) {
        currentAudio.pause();
        isPlaying = false;
        document.getElementById('playIcon').className = 'bi bi-play-fill';
    } else {
        currentAudio.play();
        isPlaying = true;
        document.getElementById('playIcon').className = 'bi bi-pause-fill';
    }
}

// تحديث شريط التقدم
function updateProgress() {
    if (!currentAudio) return;
    
    const progress = (currentAudio.currentTime / currentAudio.duration) * 100;
    document.getElementById('progressBar').value = progress || 0;
}

// إغلاق مشغل الصوت
function closePlayer() {
    if (currentAudio) {
        currentAudio.pause();
        currentAudio = null;
    }
    
    isPlaying = false;
    document.getElementById('audioPlayer').classList.add('d-none');
}

// عرض الملف
function viewFile(fileId, category) {
    const file = allFiles[category].find(f => f.id == fileId);
    if (!file) return;
    
    if (category === 'pdf' || (category === 'achievements' && file.type === 'application/pdf')) {
        // عرض PDF في العارض المحسن
        currentPDFData = file;
        document.getElementById('pdfModalTitle').textContent = file.name;
        
        // إظهار مؤشر التحميل
        document.getElementById('pdfLoading').classList.remove('d-none');
        
        const iframe = document.getElementById('pdfViewer');
        iframe.onload = function() {
            document.getElementById('pdfLoading').classList.add('d-none');
            
            currentZoom = 100;
            currentPageNum = 1;
            totalPagesNum = estimatePDFPages(file);
            
            updateZoomLevel();
            updatePageInfo();
            applyZoom();
        };
        
        iframe.onerror = function() {
            document.getElementById('pdfLoading').classList.add('d-none');
            showAlert('خطأ في تحميل ملف PDF', 'danger');
        };
        
        iframe.src = file.data;
        
        const pdfModal = new bootstrap.Modal(document.getElementById('pdfModal'));
        pdfModal.show();
        
        pdfModal._element.addEventListener('hidden.bs.modal', function() {
            currentPDFData = null;
            iframe.src = '';
        });
        
    } else if (file.type.startsWith('image/')) {
        // عرض الصورة في نافذة جديدة
        const newWindow = window.open();
        newWindow.document.write(`
            <html dir="rtl">
                <head>
                    <title>${file.name}</title>
                    <style>
                        body { 
                            margin: 0; 
                            padding: 20px; 
                            background: #f0f0f0; 
                            display: flex; 
                            justify-content: center; 
                            align-items: center;
                            min-height: 100vh;
                        }
                        img { 
                            max-width: 100%; 
                            max-height: 100%; 
                            border-radius: 10px;
                            box-shadow: 0 4px 20px rgba(0,0,0,0.3);
                        }
                    </style>
                </head>
                <body>
                    <img src="${file.data}" alt="${file.name}" />
                </body>
            </html>
        `);
    } else {
        showAlert('لا يمكن عرض هذا النوع من الملفات في المتصفح', 'warning');
    }
}

// حذف الملف
function deleteFile(fileId, category) {
    if (confirm('هل أنت متأكد من حذف هذا الملف؟')) {
        allFiles[category] = allFiles[category].filter(f => f.id != fileId);
        saveUserFiles();
        displayFiles(category);
        updateFileCounts();
        showAlert('تم حذف الملف بنجاح', 'success');
    }
}

// البحث في الملفات
function searchFiles() {
    const searchTerm = document.getElementById('searchInput').value.trim().toLowerCase();
    const files = allFiles[currentCategory] || [];
    
    if (!searchTerm) {
        displayFiles(currentCategory);
        return;
    }
    
    const filteredFiles = files.filter(file => 
        file.name.toLowerCase().includes(searchTerm)
    );
    
    // تحديث عرض الملفات
    const filesList = document.getElementById('filesList');
    
    if (filteredFiles.length === 0) {
        filesList.innerHTML = `
            <div class="text-center text-muted py-5">
                <i class="bi bi-search display-1 d-block mb-3"></i>
                لم يتم العثور على ملفات تحتوي على: "${searchTerm}"
            </div>
        `;
        return;
    }
    
    let html = '';
    filteredFiles.forEach(file => {
        const fileIcon = getFileIcon(file.type, currentCategory);
        const fileSize = formatFileSize(file.size);
        const uploadDate = new Date(file.uploadDate).toLocaleDateString('ar-SA');
        
        html += `
            <div class="file-item" data-file-id="${file.id}">
                <div class="file-info">
                    <div class="file-icon">
                        <i class="bi ${fileIcon}"></i>
                    </div>
                    <div class="file-details">
                        <h6>${file.name}</h6>
                        <small>الحجم: ${fileSize} - تاريخ الرفع: ${uploadDate}</small>
                    </div>
                </div>
                <div class="file-actions">
                    ${currentCategory === 'mp3' ? `<button class="btn btn-sm neumorphic-btn btn-success" onclick="playAudio('${file.id}', '${file.name}')">
                        <i class="bi bi-play-fill"></i>
                    </button>` : ''}
                    <button class="btn btn-sm neumorphic-btn btn-primary" onclick="viewFile('${file.id}', '${currentCategory}')">
                        <i class="bi bi-eye"></i>
                    </button>
                    <button class="btn btn-sm neumorphic-btn btn-danger" onclick="deleteFile('${file.id}', '${currentCategory}')">
                        <i class="bi bi-trash"></i>
                    </button>
                </div>
            </div>
        `;
    });
    
    filesList.innerHTML = html;
}

// تحديث عدادات الملفات
function updateFileCounts() {
    document.getElementById('pdfCount').textContent = (allFiles.pdf || []).length;
    document.getElementById('mp3Count').textContent = (allFiles.mp3 || []).length;
    document.getElementById('achievementsCount').textContent = (allFiles.achievements || []).length;
}

// حفظ ملفات المستخدم في Local Storage
function saveUserFiles() {
    if (!currentUser) return;
    
    const users = JSON.parse(localStorage.getItem('musicLibraryUsers') || '[]');
    const userIndex = users.findIndex(u => u.id === currentUser.id);
    
    if (userIndex !== -1) {
        users[userIndex].files = allFiles;
        localStorage.setItem('musicLibraryUsers', JSON.stringify(users));
        
        // تحديث المستخدم الحالي
        currentUser.files = allFiles;
        localStorage.setItem('currentUser', JSON.stringify(currentUser));
    }
}

// تحميل ملفات المستخدم
function loadUserFiles() {
    if (!currentUser || !currentUser.files) {
        allFiles = { pdf: [], mp3: [], achievements: [] };
        return;
    }
    
    allFiles = currentUser.files;
}

// تحميل البيانات المخزنة
function loadStoredData() {
    // تحميل بيانات المستخدم الحالي
    const storedUser = localStorage.getItem('currentUser');
    if (storedUser) {
        currentUser = JSON.parse(storedUser);
        loadUserFiles();
    }
}

// عرض التنبيهات
function showAlert(message, type = 'info') {
    // إنشاء عنصر التنبيه
    const alertDiv = document.createElement('div');
    alertDiv.className = `alert alert-${type} alert-dismissible fade show position-fixed`;
    alertDiv.style.cssText = `
        top: 20px;
        left: 50%;
        transform: translateX(-50%);
        z-index: 9999;
        min-width: 300px;
        text-align: center;
    `;
    
    alertDiv.innerHTML = `
        ${message}
        <button type="button" class="btn-close" onclick="this.parentElement.remove()"></button>
    `;
    
    document.body.appendChild(alertDiv);
    
    // إزالة التنبيه تلقائياً بعد 5 ثوان
    setTimeout(() => {
        if (alertDiv.parentElement) {
            alertDiv.remove();
        }
    }, 5000);
}

// إضافة مستمعي الأحداث للبحث
document.addEventListener('DOMContentLoaded', function() {
    // البحث عند الضغط على Enter
    document.getElementById('searchInput')?.addEventListener('keypress', function(e) {
        if (e.key === 'Enter') {
            searchFiles();
        }
    });
    
    // البحث الفوري أثناء الكتابة
    document.getElementById('searchInput')?.addEventListener('input', function() {
        clearTimeout(this.searchTimeout);
        this.searchTimeout = setTimeout(searchFiles, 500);
    });
    
    // التحكم في شريط التقدم
    document.getElementById('progressBar')?.addEventListener('input', function() {
        if (currentAudio) {
            const time = (this.value / 100) * currentAudio.duration;
            currentAudio.currentTime = time;
        }
    });
});

// وظائف التحكم في عارض PDF
function zoomIn() {
    currentZoom = Math.min(currentZoom + 25, 200);
    updateZoomLevel();
    applyZoom();
}

function zoomOut() {
    currentZoom = Math.max(currentZoom - 25, 50);
    updateZoomLevel();
    applyZoom();
}

function resetZoom() {
    currentZoom = 100;
    updateZoomLevel();
    applyZoom();
}

function updateZoomLevel() {
    document.getElementById('zoomLevel').textContent = currentZoom + '%';
}

function applyZoom() {
    const iframe = document.getElementById('pdfViewer');
    iframe.style.transform = `scale(${currentZoom / 100})`;
    iframe.style.transformOrigin = 'center top';
}

function nextPage() {
    if (currentPageNum < totalPagesNum) {
        currentPageNum++;
        updatePageInfo();
        navigateToPage();
    }
}

function prevPage() {
    if (currentPageNum > 1) {
        currentPageNum--;
        updatePageInfo();
        navigateToPage();
    }
}

function goToPage() {
    const pageInput = document.getElementById('pageInput');
    const pageNum = parseInt(pageInput.value);
    
    if (pageNum && pageNum >= 1 && pageNum <= totalPagesNum) {
        currentPageNum = pageNum;
        updatePageInfo();
        navigateToPage();
    } else {
        showAlert('رقم الصفحة غير صحيح', 'warning');
        pageInput.value = currentPageNum;
    }
}

function updatePageInfo() {
    document.getElementById('currentPage').textContent = currentPageNum;
    document.getElementById('totalPages').textContent = totalPagesNum;
    document.getElementById('pageInput').value = currentPageNum;
}

function navigateToPage() {
    const iframe = document.getElementById('pdfViewer');
    if (iframe.src.includes('#')) {
        iframe.src = iframe.src.split('#')[0] + '#page=' + currentPageNum;
    } else {
        iframe.src = iframe.src + '#page=' + currentPageNum;
    }
}

function downloadPDF() {
    if (!currentPDFData) {
        showAlert('لا يوجد ملف PDF للتحميل', 'warning');
        return;
    }
    
    const link = document.createElement('a');
    link.href = currentPDFData.data;
    link.download = currentPDFData.name;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    
    showAlert('تم بدء تحميل الملف', 'success');
}

function printPDF() {
    if (!currentPDFData) {
        showAlert('لا يوجد ملف PDF للطباعة', 'warning');
        return;
    }
    
    const printWindow = window.open(currentPDFData.data);
    printWindow.onload = function() {
        printWindow.print();
    };
}

function estimatePDFPages(file) {
    const sizeInMB = file.size / (1024 * 1024);
    return Math.max(1, Math.ceil(sizeInMB * 2));
}

// إضافة مستمعي الأحداث للتحكم بلوحة المفاتيح في PDF
document.addEventListener('keydown', function(e) {
    if (document.getElementById('pdfModal') && document.getElementById('pdfModal').classList.contains('show')) {
        switch(e.key) {
            case 'ArrowLeft':
                e.preventDefault();
                nextPage();
                break;
            case 'ArrowRight':
                e.preventDefault();
                prevPage();
                break;
            case 'PageUp':
                e.preventDefault();
                prevPage();
                break;
            case 'PageDown':
                e.preventDefault();
                nextPage();
                break;
            case 'Home':
                e.preventDefault();
                currentPageNum = 1;
                updatePageInfo();
                navigateToPage();
                break;
            case 'End':
                e.preventDefault();
                currentPageNum = totalPagesNum;
                updatePageInfo();
                navigateToPage();
                break;
            case '+':
            case '=':
                if (e.ctrlKey) {
                    e.preventDefault();
                    zoomIn();
                }
                break;
            case '-':
                if (e.ctrlKey) {
                    e.preventDefault();
                    zoomOut();
                }
                break;
            case '0':
                if (e.ctrlKey) {
                    e.preventDefault();
                    resetZoom();
                }
                break;
        }
    }
});

// وظائف إضافية للتفاعل
function addSampleData() {
    // إضافة بيانات تجريبية (اختيارية)
    if (!currentUser) return;
    
    // يمكن إضافة ملفات تجريبية هنا للاختبار
    console.log('يمكن إضافة بيانات تجريبية هنا');
}