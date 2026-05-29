// =============================================
// SETUP AWAL
// =============================================
var canvas = document.getElementById('c');
var ctx    = canvas.getContext('2d');
var W      = canvas.width;   // 480
var H      = canvas.height;  // 520

// =============================================
// INPUT KEYBOARD
// =============================================
var keys = {};
document.addEventListener('keydown', function(e) {
    keys[e.code] = true;
    if (gameState === 'splash') {
        if (e.code === 'Enter' || e.code === 'Space') {
            e.preventDefault();
            restartGame();
        }
    } else if (gameState === 'playing') {
        if (e.code === 'Space') { e.preventDefault(); shoot(); }
        if (e.code === 'KeyP') { paused = !paused; }
    } else if (gameState === 'gameover') {
        if (e.code === 'KeyR') { restartGame(); }
    }
});
document.addEventListener('keyup', function(e) {
    keys[e.code] = false;
});

// =============================================
// VARIABEL GAME
// =============================================
var score       = 0;
var highScore   = parseInt(localStorage.getItem('shootHS') || '0');
var lives       = 3;
var gameState   = 'splash'; // splash, playing, gameover
var paused      = false;

// =============================================
// AUDIO (SFX Sederhana Web Audio API)
// =============================================
var audioCtx = new (window.AudioContext || window.webkitAudioContext)();
function playTone(freq, type, duration, vol=0.1) {
    if (audioCtx.state === 'suspended') audioCtx.resume();
    var osc = audioCtx.createOscillator();
    var gain = audioCtx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, audioCtx.currentTime);
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    gain.gain.setValueAtTime(vol, audioCtx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + duration);
    osc.start();
    osc.stop(audioCtx.currentTime + duration);
}
function sfxShoot() { playTone(440, 'square', 0.1, 0.05); }
function sfxExplode() { playTone(100, 'sawtooth', 0.3, 0.1); }
function sfxHit() { playTone(200, 'triangle', 0.2, 0.1); }

// Power-up state
var tripleShot       = false;
var tripleShotTimer  = 0;

// =============================================
// BINTANG (Bonus: Parallax Starfield)
// =============================================
var stars = [];
for (var s = 0; s < 120; s++) {
    stars.push({
        x:     Math.random() * W,
        y:     Math.random() * H,
        r:     Math.random() * 1.8 + 0.2,
        speed: Math.random() * 60 + 20,
        a: Math.random() * 0.7 + 0.2
    });
}

// =============================================
// PEMAIN (SHIP)
// =============================================
var ship = {
    x:     W / 2,
    y:     H - 60,
    r:     18,
    speed: 220,
    color: '#4facfe'
};

// =============================================
// PELURU
// =============================================
var bullets     = [];
var bulletSpeed = -480;   // ke atas (negatif)
var cooldown    = 0;
var cooldownMax = 0.18;   // detik antar tembakan

function shoot() {
    if (gameState !== 'playing') return;
    if (paused) return;
    if (cooldown > 0) return;
    cooldown = cooldownMax;
    sfxShoot();

    if (tripleShot) {
        // 3 peluru sekaligus
        bullets.push({ x: ship.x - 14, y: ship.y - ship.r, r: 5, vy: bulletSpeed, vx: -40 });
        bullets.push({ x: ship.x,      y: ship.y - ship.r, r: 5, vy: bulletSpeed, vx: 0   });
        bullets.push({ x: ship.x + 14, y: ship.y - ship.r, r: 5, vy: bulletSpeed, vx: 40  });
    } else {
        bullets.push({ x: ship.x, y: ship.y - ship.r, r: 5, vy: bulletSpeed, vx: 0 });
    }
}

// =============================================
// MUSUH
// =============================================
var enemies     = [];
var spawnTimer  = 0;
var spawnRate   = 1.2; // detik antar spawn

// --- BOSS VARIABEL ---
var boss = null;
var nextBossScore = 1000;
var enemyBullets = [];

function spawnEnemy() {
    var lv = 1 + Math.floor(score / 150);
    var zigzag = Math.random() < 0.35; // 35% musuh zig-zag (Bonus)
    enemies.push({
        x:       Math.random() * (W - 60) + 30,
        y:       -24,
        r:       22,
        speed:   Math.random() * 60 + 70,
        color:   zigzag ? '#ff6b6b' : '#a855f7',
        zigzag:  zigzag,
        phase:   Math.random() * Math.PI * 2,
        hp:      lv > 3 ? 2 : 1,
        powerup: Math.random() < 0.15 // 15% musuh drop power-up (Bonus)
    });
}

// =============================================
// POWERUP ITEMS
// =============================================
var powerups = [];

function spawnPowerup(x, y) {
    powerups.push({ x: x, y: y, r: 12, vy: 80 });
}

// =============================================
// PARTIKEL (Bonus: Explosion Effect)
// =============================================
var particles = [];
var floatingTexts = [];

function spawnFloat(x, y, text, color) {
    floatingTexts.push({x:x, y:y, text:text, color:color, life:1});
}

function explode(x, y, color, count) {
    if (!count) count = 18;
    sfxExplode();
    color = color || '#ffaa00';
    for (var i = 0; i < count; i++) {
        var angle = Math.random() * Math.PI * 2;
        var spd   = Math.random() * 120 + 40;
        particles.push({
            x:       x,
            y:       y,
            vx:      Math.cos(angle) * spd,
            vy:      Math.sin(angle) * spd,
            r:       Math.random() * 4 + 2,
            life:    Math.random() * 0.5 + 0.3,
            maxLife: 0,
            color:   color
        });
        particles[particles.length - 1].maxLife = particles[particles.length - 1].life;
    }
}

// =============================================
// GAME OVER - Ledakan Pemain (Bonus)
// =============================================
var playerDead   = false;
var deathTimer   = 0;

function killPlayer() {
    lives--;
    sfxHit();
    explode(ship.x, ship.y, '#4facfe');
    if (lives <= 0) {
        playerDead = true;
        deathTimer = 1.5;
    } else {
        // Reset posisi pemain
        ship.x = W / 2;
        ship.y = H - 60;
    }
}

// =============================================
// UPDATE (Logika per frame)
// =============================================
function update(dt) {
    if (gameState !== 'playing') return;
    if (paused) return;

    // --- Kurangi cooldown ---
    if (cooldown > 0) cooldown -= dt;

    // --- Triple shot timer ---
    if (tripleShot) {
        tripleShotTimer -= dt;
        if (tripleShotTimer <= 0) tripleShot = false;
    }

    // --- Death timer ---
    if (playerDead) {
        deathTimer -= dt;
        if (deathTimer <= 0) {
            gameState = 'gameover';
            if (score > highScore) {
                highScore = score;
                localStorage.setItem('shootHS', highScore);
            }
        }
        return;
    }

    // --- Gerak Pemain ---
    if (keys['ArrowLeft']  || keys['KeyA']) ship.x -= ship.speed * dt;
    if (keys['ArrowRight'] || keys['KeyD']) ship.x += ship.speed * dt;
    if (keys['ArrowUp']    || keys['KeyW']) ship.y -= ship.speed * dt;
    if (keys['ArrowDown']  || keys['KeyS']) ship.y += ship.speed * dt;

    // Hyperspace Effect (Teleport) - Bonus Challenge
    if (keys['KeyH']) {
        ship.x = Math.random() * W;
        ship.y = Math.random() * H;
        explode(ship.x, ship.y, '#fff', 20);
        keys['KeyH'] = false; // Reset key to prevent continuous teleportation
    }

    // Batasan layar
    if (ship.x < ship.r)      ship.x = ship.r;
    if (ship.x > W - ship.r)  ship.x = W - ship.r;
    if (ship.y < ship.r)      ship.y = ship.r;
    if (ship.y > H - ship.r)  ship.y = H - ship.r;

    // --- Update Bintang ---
    for (var s = 0; s < stars.length; s++) {
        stars[s].y += stars[s].speed * dt;
        if (stars[s].y > H) {
            stars[s].y = 0;
            stars[s].x = Math.random() * W;
        }
    }

    // --- Update Peluru ---
    for (var i = bullets.length - 1; i >= 0; i--) {
        bullets[i].y += bullets[i].vy * dt;
        bullets[i].x += bullets[i].vx * dt;
        if (bullets[i].y < -10 || bullets[i].x < -10 || bullets[i].x > W + 10) {
            bullets.splice(i, 1);
        }
    }

    // --- Spawn Boss atau Musuh Biasa ---
    if (!boss && score >= nextBossScore) {
        // Munculkan Boss
        boss = {
            x: W / 2,
            y: -80,
            targetY: 80,
            r: 45,
            maxHp: 50 + ((nextBossScore / 1000) - 1) * 30,
            hp: 50 + ((nextBossScore / 1000) - 1) * 30,
            speedX: 120,
            dirX: Math.random() < 0.5 ? 1 : -1,
            cooldown: 1.5,
            color: '#ff0055'
        };
        enemies = []; // Bersihkan musuh kecil
    }

    if (boss) {
        // --- Update Boss ---
        if (boss.y < boss.targetY) {
            boss.y += 100 * dt;
        } else {
            boss.x += boss.speedX * boss.dirX * dt;
            if (boss.x < boss.r) { boss.x = boss.r; boss.dirX = 1; }
            if (boss.x > W - boss.r) { boss.x = W - boss.r; boss.dirX = -1; }
            
            boss.cooldown -= dt;
            if (boss.cooldown <= 0) {
                boss.cooldown = 1.2;
                sfxShoot(); // Pinjam suara tembak
                enemyBullets.push({ x: boss.x, y: boss.y + boss.r, r: 6, vy: 250, vx: 0 });
                enemyBullets.push({ x: boss.x - 20, y: boss.y + boss.r, r: 6, vy: 250, vx: -80 });
                enemyBullets.push({ x: boss.x + 20, y: boss.y + boss.r, r: 6, vy: 250, vx: 80 });
            }
        }

        // Cek tabrakan Boss dengan Peluru Pemain
        for (var i = bullets.length - 1; i >= 0; i--) {
            var dxB = bullets[i].x - boss.x;
            var dyB = bullets[i].y - boss.y;
            if (Math.sqrt(dxB*dxB + dyB*dyB) < bullets[i].r + boss.r) {
                bullets.splice(i, 1);
                boss.hp--;
                explode(boss.x, boss.y + boss.r/2, '#ffffff', 8);
                if (boss.hp <= 0) {
                    explode(boss.x, boss.y, boss.color, 40);
                    spawnFloat(boss.x, boss.y, '+500', '#ffdd00');
                    score += 500;
                    nextBossScore += 1000;
                    boss = null;
                    spawnPowerup(W/2, H/3); 
                    break;
                }
            }
        }
        
        // Tabrakan Boss dengan Pemain
        if (boss && !playerDead) {
            var dxP = boss.x - ship.x;
            var dyP = boss.y - ship.y;
            if (Math.sqrt(dxP*dxP + dyP*dyP) < boss.r + ship.r) {
                killPlayer();
            }
        }
    } else {
        // --- Spawn Musuh Biasa ---
        spawnTimer -= dt;
        if (spawnTimer <= 0) {
            spawnEnemy();
            spawnTimer = spawnRate;
            // Tingkatkan kesulitan perlahan
            if (spawnRate > 0.5) spawnRate -= 0.005;
        }
    }

    // --- Update Peluru Musuh (Boss) ---
    for (var eb = enemyBullets.length - 1; eb >= 0; eb--) {
        enemyBullets[eb].y += enemyBullets[eb].vy * dt;
        enemyBullets[eb].x += enemyBullets[eb].vx * dt;
        
        if (!playerDead) {
            var dpx = enemyBullets[eb].x - ship.x;
            var dpy = enemyBullets[eb].y - ship.y;
            if (Math.sqrt(dpx*dpx + dpy*dpy) < enemyBullets[eb].r + ship.r) {
                enemyBullets.splice(eb, 1);
                killPlayer();
                continue;
            }
        }
        
        if (enemyBullets[eb] && (enemyBullets[eb].y > H + 10 || enemyBullets[eb].x < -10 || enemyBullets[eb].x > W + 10)) {
            enemyBullets.splice(eb, 1);
        }
    }

    // --- Update Musuh ---
    for (var j = enemies.length - 1; j >= 0; j--) {
        var e = enemies[j];
        e.y += e.speed * dt;

        // Zig-zag movement (Bonus)
        if (e.zigzag) {
            e.phase += dt * 2.5;
            e.x += Math.sin(e.phase) * 90 * dt;
        }

        // Musuh keluar layar
        if (e.y > H + e.r) {
            enemies.splice(j, 1);
            continue;
        }

        // Tabrakan musuh dengan pemain
        var dxP = e.x - ship.x;
        var dyP = e.y - ship.y;
        if (Math.sqrt(dxP*dxP + dyP*dyP) < e.r + ship.r) {
            explode(e.x, e.y, e.color);
            enemies.splice(j, 1);
            killPlayer();
            continue;
        }

        // Tabrakan musuh dengan peluru
        var hit = false;
        for (var i = bullets.length - 1; i >= 0; i--) {
            var dx = bullets[i].x - e.x;
            var dy = bullets[i].y - e.y;
            if (Math.sqrt(dx*dx + dy*dy) < bullets[i].r + e.r) {
                // Musuh kena tembak
                bullets.splice(i, 1);
                e.hp--;
                explode(e.x, e.y, e.color, 6); // Hit effect kecil
                if (e.hp <= 0) {
                    if (e.powerup) spawnPowerup(e.x, e.y); // drop power-up
                    explode(e.x, e.y, e.color, 14); // Ledakan besar
                    spawnFloat(e.x, e.y - 10, '+10', '#ffd166');
                    enemies.splice(j, 1);
                    score += 10;
                    hit = true;
                }
                break;
            }
        }
    }

    // --- Update Power-ups ---
    for (var p = powerups.length - 1; p >= 0; p--) {
        powerups[p].y += powerups[p].vy * dt;
        var dxpu = powerups[p].x - ship.x;
        var dypu = powerups[p].y - ship.y;
        if (Math.sqrt(dxpu*dxpu + dypu*dypu) < powerups[p].r + ship.r) {
            tripleShot      = true;
            tripleShotTimer = 5;
            powerups.splice(p, 1);
            continue;
        }
        if (powerups[p].y > H + 20) powerups.splice(p, 1);
    }

    // --- Update Floating Text ---
    for (var f = floatingTexts.length - 1; f >= 0; f--) {
        floatingTexts[f].y -= 20 * dt;
        floatingTexts[f].life -= dt;
        if (floatingTexts[f].life <= 0) floatingTexts.splice(f, 1);
    }

    // --- Update Partikel ---
    for (var pt = particles.length - 1; pt >= 0; pt--) {
        particles[pt].x    += particles[pt].vx * dt;
        particles[pt].y    += particles[pt].vy * dt;
        particles[pt].life -= dt;
        if (particles[pt].life <= 0) particles.splice(pt, 1);
    }
}

// =============================================
// RENDER (Gambar ke layar)
// =============================================
function render() {
    // Bersihkan layar
    ctx.fillStyle = '#050510';
    ctx.fillRect(0, 0, W, H);

    // --- Gambar Bintang ---
    for (var s = 0; s < stars.length; s++) {
        var alpha = stars[s].a;
        ctx.beginPath();
        ctx.arc(stars[s].x, stars[s].y, stars[s].r, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(255, 255, 255, ' + alpha + ')';
        ctx.fill();
    }

    if (gameState === 'splash') {
        ctx.save();
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        
        ctx.font = 'bold 52px Segoe UI';
        ctx.shadowColor = '#4facfe';
        ctx.shadowBlur  = 20;
        ctx.fillStyle   = '#4facfe';
        ctx.fillText('SPACE SHOOTER', W / 2, H / 2 - 60);

        ctx.shadowBlur  = 0;
        ctx.font = '18px Segoe UI';
        ctx.fillStyle = '#fff';
        ctx.fillText('Tekan ENTER atau SPACE untuk mulai', W / 2, H / 2 + 20);
        
        ctx.font = '14px Segoe UI';
        ctx.fillStyle = '#aaa';
        ctx.fillText('Panah/WASD: Gerak | Spasi: Tembak | P: Pause', W / 2, H / 2 + 60);
        ctx.restore();

    } else if (gameState === 'playing' || gameState === 'gameover') {
        // --- Gambar Pemain (Ship) ---
        if (!playerDead) {
            ctx.save();
            ctx.shadowColor = '#4facfe';
            ctx.shadowBlur  = 14;
            ctx.fillStyle   = '#4facfe';

            // Badan kapal - segitiga
            ctx.beginPath();
            ctx.moveTo(ship.x, ship.y - ship.r);
            ctx.lineTo(ship.x - ship.r, ship.y + ship.r);
            ctx.lineTo(ship.x, ship.y + ship.r * 0.5);
            ctx.lineTo(ship.x + ship.r, ship.y + ship.r);
            ctx.closePath();
            ctx.fill();

            // Sayap kiri
            ctx.beginPath();
            ctx.moveTo(ship.x - ship.r * 0.4, ship.y + ship.r * 0.2);
            ctx.lineTo(ship.x - ship.r * 1.6, ship.y + ship.r * 1.1);
            ctx.lineTo(ship.x - ship.r * 0.4, ship.y + ship.r * 0.9);
            ctx.fillStyle = '#00d4ff';
            ctx.fill();

            // Sayap kanan
            ctx.beginPath();
            ctx.moveTo(ship.x + ship.r * 0.4, ship.y + ship.r * 0.2);
            ctx.lineTo(ship.x + ship.r * 1.6, ship.y + ship.r * 1.1);
            ctx.lineTo(ship.x + ship.r * 0.4, ship.y + ship.r * 0.9);
            ctx.fillStyle = '#00d4ff';
            ctx.fill();

            ctx.shadowBlur = 0; // Matikan glow

            // Api knalpot berkedip (random)
            var fw = ship.r*0.25 + Math.random() * ship.r*0.15;
            ctx.fillStyle = 'rgba(255, 180, 40, ' + (0.6 + Math.random()*0.4) + ')';
            ctx.beginPath();
            ctx.arc(ship.x, ship.y + ship.r * 0.55, fw, 0, Math.PI * 2);
            ctx.fill();

            ctx.restore();

            // Indikator Triple Shot
            if (tripleShot) {
                ctx.save();
                ctx.font = 'bold 11px Segoe UI';
                ctx.fillStyle = '#ffdd00';
                ctx.textAlign = 'center';
                ctx.fillText('⚡ TRIPLE SHOT: ' + Math.ceil(tripleShotTimer) + 's', ship.x, ship.y - ship.r - 10);
                ctx.restore();
            }
        }

        // --- Gambar Boss ---
        if (boss) {
            ctx.save();
            ctx.shadowColor = boss.color;
            ctx.shadowBlur = 20;
            
            ctx.fillStyle = '#220011';
            ctx.beginPath();
            ctx.arc(boss.x, boss.y, boss.r, 0, Math.PI * 2);
            ctx.fill();
            
            ctx.lineWidth = 4;
            ctx.strokeStyle = boss.color;
            ctx.stroke();
            
            ctx.beginPath();
            ctx.arc(boss.x, boss.y, boss.r * 0.4, 0, Math.PI * 2);
            ctx.fillStyle = '#ffaaaa';
            ctx.fill();
            ctx.restore();
            
            // HP Bar Boss
            ctx.save();
            var hpW = W - 100;
            var hpH = 10;
            var hpx = 50;
            var hpy = 45;
            
            ctx.fillStyle = 'rgba(0,0,0,0.6)';
            ctx.fillRect(hpx - 2, hpy - 2, hpW + 4, hpH + 4);
            
            var hpPct = Math.max(0, boss.hp / boss.maxHp);
            ctx.fillStyle = boss.color;
            ctx.fillRect(hpx, hpy, hpW * hpPct, hpH);
            
            ctx.fillStyle = '#fff';
            ctx.font = 'bold 10px Segoe UI';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'top';
            ctx.fillText('BOSS WARNING', W/2, hpy + 1);
            ctx.restore();
        }

        // --- Gambar Peluru Musuh ---
        for (var eb = 0; eb < enemyBullets.length; eb++) {
            ctx.save();
            ctx.shadowColor = '#ff0055';
            ctx.shadowBlur  = 10;
            ctx.beginPath();
            ctx.arc(enemyBullets[eb].x, enemyBullets[eb].y, enemyBullets[eb].r, 0, Math.PI * 2);
            ctx.fillStyle = '#ff0055';
            ctx.fill();
            ctx.restore();
        }

        // --- Gambar Peluru ---
        for (var i = 0; i < bullets.length; i++) {
            ctx.save();
            ctx.shadowColor = '#00ffcc';
            ctx.shadowBlur  = 10;
            ctx.beginPath();
            ctx.arc(bullets[i].x, bullets[i].y, bullets[i].r, 0, Math.PI * 2);
            ctx.fillStyle = '#00ffcc';
            ctx.fill();
            ctx.restore();
        }

        // --- Gambar Musuh ---
        for (var j = 0; j < enemies.length; j++) {
            var e = enemies[j];
            ctx.save();
            ctx.shadowColor = e.color;
            ctx.shadowBlur  = 14;

            // Badan UFO
            ctx.beginPath();
            ctx.ellipse(e.x, e.y + 6, e.r, e.r * 0.45, 0, 0, Math.PI * 2);
            ctx.fillStyle = e.zigzag ? '#ff4444' : '#7c3aed';
            ctx.fill();

            // Kubah UFO
            ctx.beginPath();
            ctx.ellipse(e.x, e.y - 4, e.r * 0.5, e.r * 0.55, 0, Math.PI, 0);
            ctx.fillStyle = e.zigzag ? '#ff8888' : '#a855f7';
            ctx.fill();

            // Lampu UFO
            ctx.beginPath();
            ctx.arc(e.x, e.y + 6, 4, 0, Math.PI * 2);
            ctx.fillStyle = '#ffff00';
            ctx.fill();
            ctx.restore();
            
            if (e.hp > 1) {
                ctx.save();
                ctx.fillStyle = 'rgba(255, 255, 0, 0.7)';
                ctx.font = 'bold 10px Segoe UI';
                ctx.textAlign = 'center';
                ctx.fillText('HP:' + e.hp, e.x, e.y - e.r - 3);
                ctx.restore();
            }
        }

        // --- Gambar Power-ups ---
        for (var p = 0; p < powerups.length; p++) {
            var pu = powerups[p];
            ctx.save();
            ctx.shadowColor = '#ffdd00';
            ctx.shadowBlur  = 16;
            ctx.beginPath();
            ctx.arc(pu.x, pu.y, pu.r, 0, Math.PI * 2);
            ctx.fillStyle = '#ffdd00';
            ctx.fill();
            ctx.font = 'bold 12px Segoe UI';
            ctx.fillStyle = '#000';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText('⚡', pu.x, pu.y);
            ctx.restore();
        }

        // --- Gambar Partikel ---
        for (var pt = 0; pt < particles.length; pt++) {
            var par   = particles[pt];
            var alpha = par.life / par.maxLife;
            ctx.save();
            ctx.globalAlpha = alpha;
            ctx.beginPath();
            ctx.arc(par.x, par.y, par.r * alpha + 1, 0, Math.PI * 2);
            ctx.fillStyle = par.color;
            ctx.fill();
            ctx.restore();
        }

        // --- Floating Texts ---
        for(var ft=0; ft<floatingTexts.length; ft++) {
            ctx.save();
            ctx.globalAlpha = Math.max(0, floatingTexts[ft].life);
            ctx.fillStyle = floatingTexts[ft].color;
            ctx.font = 'bold 12px Segoe UI';
            ctx.textAlign = 'center';
            ctx.fillText(floatingTexts[ft].text, floatingTexts[ft].x, floatingTexts[ft].y);
            ctx.restore();
        }

        // --- HUD (Score & Lives) ---
        ctx.save();
        ctx.fillStyle = 'rgba(0,0,0,0.5)';
        ctx.fillRect(0, 0, W, 36);
        ctx.font = 'bold 16px Segoe UI';
        ctx.textBaseline = 'middle';

        // Score
        ctx.fillStyle = '#00ffcc';
        ctx.textAlign = 'left';
        ctx.fillText('SCORE: ' + score, 12, 18);

        // Lives
        ctx.fillStyle = '#ff6b6b';
        ctx.textAlign = 'right';
        var livesStr = '';
        for (var l = 0; l < lives; l++) livesStr += '♥ ';
        ctx.fillText(livesStr.trim(), W - 12, 18);

        ctx.restore();

    }
    
            if (paused) {
            ctx.save();
            ctx.fillStyle = 'rgba(0, 0, 0, 0.5)';
            ctx.fillRect(0, 0, W, H);
            ctx.font = 'bold 40px Segoe UI';
            ctx.fillStyle = '#fff';
            ctx.textAlign = 'center';
            ctx.fillText('PAUSED', W / 2, H / 2);
            ctx.restore();
        }

    // =============================================
    // LAYAR GAME OVER (Bonus)
    // =============================================
    if (gameState === 'gameover') {
        // Partikel masih jalan
        for (var pt = 0; pt < particles.length; pt++) {
            var par   = particles[pt];
            var alpha = par.life / par.maxLife;
            ctx.save();
            ctx.globalAlpha = alpha;
            ctx.beginPath();
            ctx.arc(par.x, par.y, par.r * alpha + 1, 0, Math.PI * 2);
            ctx.fillStyle = par.color;
            ctx.fill();
            ctx.restore();
        }

        // Overlay
        ctx.fillStyle = 'rgba(0,0,0,0.75)';
        ctx.fillRect(0, 0, W, H);

        ctx.save();
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';

        // Teks Game Over
        ctx.font = 'bold 52px Segoe UI';
        ctx.shadowColor = '#ff4444';
        ctx.shadowBlur  = 30;
        ctx.fillStyle   = '#ff4444';
        ctx.fillText('GAME OVER', W / 2, H / 2 - 60);

        // Skor Akhir
        ctx.shadowColor = '#ffaa00';
        ctx.shadowBlur  = 20;
        ctx.font = 'bold 26px Segoe UI';
        ctx.fillStyle = '#ffaa00';
        ctx.fillText('SKOR AKHIR: ' + score, W / 2, H / 2);

        // High Score
        ctx.font = '18px Segoe UI';
        ctx.shadowBlur = 0;
        ctx.fillStyle = '#aaa';
        ctx.fillText('HIGH SCORE: ' + highScore, W / 2, H / 2 + 30);

        // Instruksi restart
        ctx.font = '16px Segoe UI';
        ctx.fillText('Tekan R untuk main lagi', W / 2, H / 2 + 70);

        ctx.restore();
    }
}

// =============================================
// RESTART GAME
// =============================================
function restartGame() {
    score            = 0;
    lives            = 3;
    gameState        = 'playing';
    playerDead       = false;
    deathTimer       = 0;
    bullets          = [];
    enemies          = [];
    particles        = [];
    powerups         = [];
    floatingTexts    = [];
    
    // --- RESET BOSS ---
    boss             = null;
    nextBossScore    = 1000;
    enemyBullets     = [];
    
    paused           = false;
    cooldown         = 0;
    spawnTimer       = 0;
    spawnRate        = 1.2;
    tripleShot       = false;
    tripleShotTimer  = 0;
    ship.x = W / 2;
    ship.y = H - 60;
}

// =============================================
// GAME LOOP
// =============================================
var lastTime = null;

function loop(timestamp) {
    if (!lastTime) lastTime = timestamp;
    var dt = (timestamp - lastTime) / 1000;
    lastTime = timestamp;

    // Batasi dt agar tidak loncat terlalu jauh
    if (dt > 0.05) dt = 0.05;

    update(dt);
    render();

    requestAnimationFrame(loop);
}

requestAnimationFrame(loop);
