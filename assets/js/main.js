// 配置信息，统一管理所有API和服务端地址
const CONFIG = {
    BING_WALLPAPER_URL: window.innerWidth <= 600 
        ? 'https://api.imlazy.ink/img-phone' 
        : 'https://api.imlazy.ink/img', // 手机端用 img-phone
    BING_FALLBACK_URL: 'https://img.nanxi.tech/file/1755239756606_o8AiA01CiKLiAPierbIAquAD2pgf3l9OABJEcB_tplv-dy-aweme-images_q75.webp', // 备用壁纸API
    HITOKOTO_API: 'https://v1.hitokoto.cn/', // hitokoto一言API
    FRIEND_LINK_API: 'http://10.0.0.107/link.php' // 友链推送API地址
};

// 清理旧的服务工作者（仅在安全上下文或 localhost 才执行，避免 file:// 导致的 SecurityError）
(function unregisterServiceWorkersSafely() {
    if (!('serviceWorker' in navigator)) return;

    var isSecure = location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1';
    if (!isSecure) {
        console.warn('[main.js] 跳过在非安全上下文注销 serviceWorker：', location.protocol);
        return;
    }

    try {
        navigator.serviceWorker.getRegistrations().then(registrations => {
            for (let registration of registrations) {
                registration.unregister().then(() => {
                    console.log('已注销服务工作者:', registration);
                }).catch(err => {
                    console.warn('注销 serviceWorker 失败：', err);
                });
            }
        }).catch(err => {
            console.warn('获取 serviceWorker 注册信息失败：', err);
        });
    } catch (e) {
        // 某些环境访问可能直接抛出，静默处理并记录
        console.warn('[main.js] 访问 navigator.serviceWorker 时发生异常：', e);
    }
})();

// 性能优化：使用防抖函数
function debounce(func, delay = 300) {
    let timer;
    return function(...args) {
        clearTimeout(timer);
        timer = setTimeout(() => func.apply(this, args), delay);
    };
}

// 设置初始渐变背景
function setInitialBackground() {
    const gradients = [
        'linear-gradient(to right, #4568dc, #b06ab3)',
        'linear-gradient(to right, #2980b9, #6dd5fa)',
        'linear-gradient(to right, #403b4a, #e7e9bb)',
        'linear-gradient(to right, #334d50, #cbcaa5)',
        'linear-gradient(to right, #5f2c82, #49a09d)'
    ];
    
    // 随机选择一个渐变
    const randomGradient = gradients[Math.floor(Math.random() * gradients.length)];
    
    document.body.style.backgroundImage = randomGradient;
    document.body.style.backgroundSize = 'cover';
    document.body.style.backgroundPosition = 'center';
    document.body.style.backgroundRepeat = 'no-repeat';
    document.body.style.backgroundAttachment = 'fixed';
    document.body.style.transition = 'background-image 1.5s ease-in-out';
}

// 获取必应每日壁纸
function getBingWallpaper() {
    // 先设置渐变背景
    setInitialBackground();
    
    const img = new Image();
    
    // 设置加载和错误处理
    img.onload = () => {
        // 使用requestAnimationFrame和setTimeout组合优化渲染性能
        requestAnimationFrame(() => {
            setTimeout(() => {
                document.body.style.backgroundImage = `url(${img.src})`;
            }, 300); // 给渐变背景一点展示时间
        });
    };
    
    img.onerror = () => {
        console.error('获取壁纸失败，尝试备用API');
        tryFallbackWallpaper();
    };

    // 添加缓存破坏参数
    const timestamp = new Date().getTime();
    img.src = `${CONFIG.BING_WALLPAPER_URL}?t=${timestamp}`;
    
    // 设置超时，5秒后如果图片还未加载则尝试备用
    setTimeout(() => {
        if (!img.complete) {
            console.warn('获取壁纸超时，尝试备用API');
            tryFallbackWallpaper();
        }
    }, 5000);
}

// 尝试使用备用壁纸API
function tryFallbackWallpaper() {
    const backupImg = new Image();
    
    backupImg.onload = () => {
        requestAnimationFrame(() => {
            document.body.style.backgroundImage = `url(${backupImg.src})`;
        });
    };
    
    backupImg.onerror = () => {
        console.error('备用壁纸API也失败，保留渐变背景');
    };
    
    const timestamp = new Date().getTime();
    backupImg.src = `${CONFIG.BING_FALLBACK_URL}?t=${timestamp}`;
    
    // 设置超时
    setTimeout(() => {
        if (!backupImg.complete) {
            console.warn('备用壁纸API超时，保留渐变背景');
        }
    }, 3000);
}

let lastHitokotoTime = 0;

// 获取一言
async function getHitokoto() {
    try {
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 3000);

        const response = await fetch(CONFIG.HITOKOTO_API, {
            signal: controller.signal
        });
        clearTimeout(timeoutId);

        if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);

        const data = await response.json();

        const hitokotoText = document.querySelector('.hitokoto-text');
        const hitokotoFrom = document.querySelector('.hitokoto-from');

        hitokotoText.style.opacity = '0';
        hitokotoFrom.style.opacity = '0';

        hitokotoText.textContent = data.hitokoto || '获取失败';
        hitokotoFrom.textContent = data.from ? `- [${data.from}]` : '- [未知]';

        setTimeout(() => {
            hitokotoText.style.transition = 'opacity 0.8s ease';
            hitokotoFrom.style.transition = 'opacity 0.8s ease';
            hitokotoText.style.opacity = '1';
            hitokotoFrom.style.opacity = '1';
        }, 100);

        lastHitokotoTime = Date.now();
    } catch (error) {
        console.error('获取一言失败:', error);
        fallbackHitokoto();
    }
}

// 一言API失败时的备用显示
function fallbackHitokoto() {
    // 设置默认一言
    document.querySelector('.hitokoto-text').textContent = '哪有什么岁月静好，不过是有人在替你负重前行。';
    document.querySelector('.hitokoto-from').textContent = '- [网络]';
}

// 已删除未使用的formatDate函数



// 页面加载后主入口
// 包含：自动设置年份、返回按钮处理、表单处理、导航高亮等

document.addEventListener('DOMContentLoaded', function() {
    // 并行加载资源
    Promise.all([
        new Promise(resolve => {
            getBingWallpaper();
            resolve();
        }),
        getHitokoto()
    ]).catch(err => console.error('资源加载错误:', err));

    // 自动设置年份
    var yearSpan = document.getElementById('current-year');
    if(yearSpan) yearSpan.textContent = new Date().getFullYear();

    // 统一处理所有返回按钮，点击后清空hash，返回主页
    document.querySelectorAll('.back-btn').forEach(function(btn){
        btn.addEventListener('click', function(e){
            e.preventDefault();
            window.location.hash = '';
        });
    });

    // 设置当前活动的导航项
    setActiveNavItem();

    // 监听hash变化
    window.addEventListener('hashchange', setActiveNavItem);


    
    // 添加窗口大小变化监听，使用防抖优化性能
    window.addEventListener('resize', debounce(() => {
        // 可以在这里添加响应窗口大小变化的逻辑
    }, 200));
    
    // 不再定期更新一言，仅在页面刷新时获取新内容
    
    // 等待字体和背景图片都加载好后再移除 loading
    setTimeout(() => {
        document.getElementById('global-loading').classList.add('hide');
        setTimeout(() => {
            document.getElementById('global-loading').style.display = 'none';
        }, 500);
    }, 300); // 可根据实际情况调整延迟

    // 友链表单提交处理
    var form = document.getElementById('friend-link-form');
    if(form) {
        form.onsubmit = async function(e) {
            e.preventDefault();
            let logo = form.logo.value.trim();
            const url = form.url.value.trim();
            // 自动获取favicon，主接口+备用接口
            function getFaviconUrls(domain) {
                return [
                    `https://www.faviconextractor.com/favicon/${domain}`,
                    `https://api.iowen.cn/favicon/${domain}.png`
                ];
            }
            if (!logo) {
                try {
                    const u = new URL(url);
                    const domain = u.hostname;
                    // 默认用主接口
                    logo = getFaviconUrls(domain)[0];
                } catch {
                    logo = '';
                }
            }
            const data = {
                name: form.name.value,
                url: url,
                logo: logo,
                desc: form.desc.value,
                pushType: form.pushType.value
            };
            try {
                await fetch(CONFIG.FRIEND_LINK_API, {
                    method: 'POST',
                    headers: {'Content-Type': 'application/json'},
                    body: JSON.stringify(data)
                });
                document.getElementById('friend-link-result').textContent = '感谢您的提交！我们会尽快审核。';
                form.reset();
            } catch {
                document.getElementById('friend-link-result').textContent = '提交失败，请稍后重试。';
            }
        };
    }

    // 自动播放APlayer音乐（需用户首次交互后）
    function tryPlay() {
        var meting = document.querySelector('meting-js');
        if (meting && meting.aplayer && meting.aplayer.audio && meting.aplayer.audio.paused) {
            meting.aplayer.audio.play();
        }
        document.removeEventListener('click', tryPlay);
        document.removeEventListener('touchstart', tryPlay);
    }
    document.addEventListener('click', tryPlay);
    document.addEventListener('touchstart', tryPlay);

    // 一言点击刷新（10秒限制）
    const hitokotoDiv = document.querySelector('.hitokoto');
    if (hitokotoDiv) {
        hitokotoDiv.style.cursor = 'pointer';
        hitokotoDiv.addEventListener('click', function () {
            const now = Date.now();
            if (now - lastHitokotoTime < 10000) {
                hitokotoDiv.title = '请稍后再试（10秒内仅可刷新一次）';
                hitokotoDiv.style.opacity = '0.5';
                setTimeout(() => {
                    hitokotoDiv.title = '点击可刷新一言';
                    hitokotoDiv.style.opacity = '1';
                }, 1000);
                return;
            }
            getHitokoto();
        });
    }

    // 初始化主题
    const savedTheme = localStorage.getItem('theme');
    setTheme(savedTheme || detectSystemTheme());

});

// 从 index.html 移动过来的函数
// 设置当前活动的导航项
function setActiveNavItem() {
    const navItems = document.querySelectorAll('.nav-item');
    const hash = window.location.hash;

    // 移除所有active类
    navItems.forEach(item => item.classList.remove('active'));

    // 根据当前hash设置active类
    if (hash) {
        const activeItem = document.querySelector(`.nav-item[href="${hash}"]`);
        if (activeItem) {
            activeItem.classList.add('active');
        }
    }
    // 如果没有hash，则不设置任何活动项
}

document.addEventListener('click', function(e) {
  // 排除按钮、链接、输入框等交互元素
  if (
    e.target.closest('a, button, input, textarea, select, .back-btn, .nav-item')
  ) return;

  const ripple = document.createElement('div');
  ripple.className = 'ripple-effect';
  const size = 120;
  ripple.style.width = ripple.style.height = size + 'px';
  ripple.style.left = (e.clientX - size / 2) + 'px';
  ripple.style.top = (e.clientY - size / 2) + 'px';
  document.body.appendChild(ripple);

  ripple.addEventListener('animationend', () => {
    ripple.remove();
  });
});

// 预加载音效
const soundBlank = new Audio('/assets/sounds/click-blank.wav');
soundBlank.preload = 'auto';
soundBlank.volume = 0.6;

const soundBtn = new Audio('/assets/sounds/click-btn.wav');
soundBtn.preload = 'auto';
soundBtn.volume = 0.7;

const soundBack = new Audio('/assets/sounds/click-back.wav');
soundBack.preload = 'auto';
soundBack.volume = 0.6;

// 安全播放音效：处理未交互被拒绝、重复播放、传入非音频对象等情况
function playSound(audio) {
    try {
        if (!audio) return;
        // 仅接受 HTMLMediaElement（Audio/Video）
        if (!(audio instanceof HTMLMediaElement)) return;

        // 确保从头开始播放（支持重复点击）
        try {
            audio.pause();
            audio.currentTime = 0;
        } catch (e) {
            // 某些环境对 currentTime 设置可能有限制，忽略错误
        }

        const playPromise = audio.play();
        if (playPromise && typeof playPromise.then === 'function') {
            playPromise.catch(err => {
                // 常见原因：自动播放策略阻止（NotAllowedError）等，静默处理以避免抛出
                console.debug('[playSound] play() rejected:', err && err.message);
            });
        }
    } catch (err) {
        console.warn('[playSound] unexpected error:', err);
    }
}

// 示例：统一点击使用空音效或根据 data-sound 属性播放对应音效（保留原有逻辑可替换）
document.addEventListener('click', function (e) {
    try {
        const el = e.target;
        const type = el && el.closest ? (el.closest('[data-sound]') && el.closest('[data-sound]').getAttribute('data-sound')) : null;
        if (type === 'btn') {
            playSound(soundBtn);
        } else if (type === 'back') {
            playSound(soundBack);
        } else {
            playSound(soundBlank);
        }
    } catch (e) {
        // 避免影响页面其他逻辑
    }
});

// 主题切换
function setTheme(theme) {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('theme', theme);
    // 切换按钮图标
    const btn = document.getElementById('theme-toggle');
    if (btn) btn.textContent = theme === 'light' ? '☀️' : '🌙';
}

// 自动检测系统主题
function detectSystemTheme() {
    return window.matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark';
}
