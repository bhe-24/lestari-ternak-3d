import {
  FEED_SORT_CARDS,
  LISTENING_EPISODES,
  PSYCH_DILEMMAS,
  EMERGENCY_SCENARIOS,
  LEVELS,
  ITEMS,
  CROPS,
  ADOPTABLE_ANIMALS,
  SPECIES_INFO,
  TRAITS,
  VOCAB_CATALOG,
  LITERACY_LETTERS,
  LETTER_MAP,
  STORY_CHAPTERS,
  STORY_MAP,
  PROBLEM_SCENARIOS,
  PROBLEM_MAP,
  COOKING_RECIPES,
  MARKET_GROCERIES,
  PRODUCT_MAP,
  ITEM_MAP
} from '../data/content.js';
import {
  DESIGN_THEMES,
  WALL_COLORS,
  ROOF_COLORS,
  FLOOR_STYLES,
  DOOR_COLORS,
  WINDOW_STYLES,
  RUG_COLORS
} from '../scene/BuildingModels.js';
import { audio } from '../game/AudioManager.js';

function esc(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export class ModalController {
  constructor(mountEl, engine, callbacks = {}) {
    this.mountEl = mountEl;
    this.engine = engine;
    this.callbacks = callbacks;
    this.currentModal = null;
    this._unsubSpeak = audio.onSpeakingChange((flag) => {
      const wave = this.mountEl.querySelector('.wave-bars');
      if (wave) wave.classList.toggle('playing', flag);
    });
  }

  close() {
    clearInterval(this._cookRefreshTimer);
    audio.stopSpeaking();
    this.currentModal = null;
    this.mountEl.innerHTML = '';
    this.engine.setModalOpen(false);
    if (this.callbacks.onClose) this.callbacks.onClose();
  }

  _openShell(title, subtitle, bodyHtml, theme = '') {
    this.engine.setModalOpen(true);
    this.mountEl.innerHTML = `
      <div class="modal-backdrop" role="dialog" aria-modal="true">
        <div class="modal-card">
          <div class="modal-header ${theme}">
            <div>
              <h2>${esc(title)}</h2>
              ${subtitle ? `<p>${esc(subtitle)}</p>` : ''}
            </div>
            <button type="button" class="sheet-close" id="modal-close-btn" aria-label="Tutup">&times;</button>
          </div>
          <div class="modal-body">${bodyHtml}</div>
        </div>
      </div>
    `;
    this.mountEl.querySelector('#modal-close-btn').addEventListener('click', () => {
      audio.play('click');
      this.close();
    });
    this.mountEl.querySelector('.modal-backdrop').addEventListener('click', (e) => {
      if (e.target.classList.contains('modal-backdrop')) {
        this.close();
      }
    });
    return this.mountEl.querySelector('.modal-body');
  }

  openMiniGameHub() {
    const poisoned = this.engine.state.animals.find((a) => a.status === 'poisoned');
    const solvedCount = (this.engine.state.literacy.masalahSelesai || []).length;
    const body = this._openShell(
      'Arena Literasi & Mini-Game',
      'Asah ketelitian membaca, menyimak audio, dan pemecahan masalah Peternak Nusantara',
      `
        <div class="modal-grid">
          <button type="button" class="mode-card" id="mg-problem">
            <span class="mode-icon">🧩</span>
            <strong>Kasus Lapangan (Adaptif)</strong>
            <p>Baca petunjuk nyata di peternakan dan pilih solusi terbaik sesuai levelmu.</p>
            <span class="item-stock">Tuntas: ${solvedCount}/${PROBLEM_SCENARIOS.length}</span>
          </button>
          <button type="button" class="mode-card" id="mg-sort">
            <span class="mode-icon">📖</span>
            <strong>Pilah Pakan Cerdas</strong>
            <p>Latihan membaca label Bahasa Indonesia: bedakan pakan aman dan pakan beracun!</p>
            <span class="item-stock">Skor Baca: ${this.engine.state.literacy.membacaSkor}</span>
          </button>
          <button type="button" class="mode-card" id="mg-radio">
            <span class="mode-icon">🎧</span>
            <strong>Radio drh. Sari</strong>
            <p>Latihan mendengarkan (menyimak) penyuluhan kesehatan ternak berbahasa Indonesia.</p>
            <span class="item-stock">Skor Simak: ${this.engine.state.literacy.menyimakSkor}</span>
          </button>
          <button type="button" class="mode-card" id="mg-dilemma">
            <span class="mode-icon">💚</span>
            <strong>Cerita & Dilema Desa</strong>
            <p>Pahami kebutuhan Ayam, Sapi, dan Kerbau serta pelajari kosakata baru.</p>
            <span class="item-stock">Cerita Selesai: ${this.engine.state.literacy.ceritaSelesai}</span>
          </button>
          <button type="button" class="mode-card" id="mg-emergency" ${poisoned ? 'style="border-color:#c62828;background:#fff5f5;"' : ''}>
            <span class="mode-icon">${poisoned ? '🚨' : '🧪'}</span>
            <strong>Tanggap Darurat Racun</strong>
            <p>${poisoned ? `DARURAT! Selamatkan ${esc(poisoned.name)} yang keracunan!` : 'Latihan 3 langkah protokol penyelamatan ternak keracunan.'}</p>
            <span class="item-stock">${poisoned ? 'Selamatkan Sekarang!' : 'Simulasi'}</span>
          </button>
        </div>
      `
    );
    body.querySelector('#mg-problem').addEventListener('click', () => this.openProblemSolving());
    body.querySelector('#mg-sort').addEventListener('click', () => this.openFeedSort());
    body.querySelector('#mg-radio').addEventListener('click', () => this.openListening());
    body.querySelector('#mg-dilemma').addEventListener('click', () => this.openDilemma());
    body.querySelector('#mg-emergency').addEventListener('click', () => this.openEmergency(poisoned?.id || null));
  }

  openFeedSort(idx = null) {
    const startIdx = idx !== null ? idx % FEED_SORT_CARDS.length : Math.floor(Math.random() * FEED_SORT_CARDS.length);
    const card = FEED_SORT_CARDS[startIdx];
    const body = this._openShell(
      'Pilah Pakan Cerdas (Membaca)',
      'Baca label dengan saksama sebelum memberikan ke ternak!',
      `
        <div class="label-paper">
          <div style="font-size:12px;font-weight:800;color:#6b3f07;margin-bottom:6px;">LABEL PEMERIKSAAN KANDANG</div>
          <strong style="font-size:16px;display:block;margin-bottom:8px;">${esc(card.title)}</strong>
          <div>${esc(card.label)}</div>
          <div style="margin-top:10px;">
            <span class="vocab-chip">Kosakata: <b>${esc(card.vocab)}</b> — ${esc(card.vocabMeaning)}</span>
          </div>
        </div>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;" id="sort-actions">
          <button type="button" class="btn btn-primary" id="btn-safe">✅ Aman Diberikan</button>
          <button type="button" class="btn btn-danger" id="btn-toxic">☠ Beracun / Bahaya</button>
        </div>
        <div id="sort-feedback"></div>
        <div style="display:flex;justify-content:space-between;gap:8px;">
          <button type="button" class="btn btn-soft" id="btn-hub">← Kembali ke Hub</button>
          <button type="button" class="btn btn-soft" id="btn-read-aloud">🔊 Bacakan Label</button>
        </div>
      `
    );

    body.querySelector('#btn-read-aloud').addEventListener('click', () => {
      audio.speakIndonesian(`${card.title}. ${card.label}`);
    });
    body.querySelector('#btn-hub').addEventListener('click', () => {
      audio.stopSpeaking();
      this.openMiniGameHub();
    });

    const answer = (pickedSafe) => {
      const correct = pickedSafe === card.safe;
      body.querySelector('#sort-actions').querySelectorAll('button').forEach((b) => (b.disabled = true));
      if (correct) {
        audio.play('correct');
        this.engine.rewardMiniGame({
          type: 'membaca',
          xp: 28,
          coins: 20,
          psych: { ketelitian: 6, keputusan: 4 },
          vocab: { word: card.vocab, meaning: card.vocabMeaning },
          items: { dedak_segar: 1, air_sumur: 1 },
          logText: `Pilah Pakan Cerdas berhasil: mengenali "${card.title}" (+Ketelitian & pakan bersih).`
        });
      } else {
        audio.play('wrong');
        this.engine.addPsych({ ketelitian: -2 });
        this.engine.learnVocab(card.vocab, card.vocabMeaning);
        this.engine.save();
      }
      body.querySelector('#sort-feedback').innerHTML = `
        <div class="feedback-box ${correct ? 'ok' : 'bad'}">
          <strong>${correct ? 'Benar sekali, Peternak Teliti!' : 'Hampir tepat — perhatikan lagi labelnya!'}</strong><br/>
          ${esc(card.explain)}
          ${correct ? '<br/><em>Bonus: +28 XP, +20 Koin, +1 Dedak Segar, +1 Air Sumur.</em>' : ''}
        </div>
        <button type="button" class="btn btn-primary" style="width:100%;margin-top:8px;" id="btn-next-sort">Kartu Berikutnya →</button>
      `;
      body.querySelector('#btn-next-sort').addEventListener('click', () => this.openFeedSort(startIdx + 1));
    };

    body.querySelector('#btn-safe').addEventListener('click', () => answer(true));
    body.querySelector('#btn-toxic').addEventListener('click', () => answer(false));
  }

  openListening(idx = null) {
    const startIdx = idx !== null ? idx % LISTENING_EPISODES.length : Math.floor(Math.random() * LISTENING_EPISODES.length);
    const ep = LISTENING_EPISODES[startIdx];
    const body = this._openShell(
      'Radio drh. Sari (Menyimak Audio)',
      ep.title,
      `
        <div style="background:#fff;border:1.5px solid rgba(30,86,49,0.22);border-radius:14px;padding:12px 14px;display:flex;flex-direction:column;gap:8px;">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;">
            <div style="flex:1;min-width:180px;">
              <strong style="font-size:14px;color:var(--emerald-dark);">${esc(ep.speaker)}</strong>
              <div style="font-size:12px;color:var(--ink-muted);">Tekan tombol <b>Putar Suara</b> untuk mendengarkan narasi Bahasa Indonesia.</div>
            </div>
            <button type="button" class="btn btn-amber" id="btn-play-ep" style="flex-shrink:0;">
              <span class="wave-bars"><i></i><i></i><i></i><i></i></span> Putar Suara
            </button>
          </div>
          <button type="button" class="btn btn-soft" id="btn-toggle-transcript" style="align-self:flex-start;min-height:36px;font-size:12px;">
            Tampilkan / Sembunyikan Teks Bantu
          </button>
          <div id="ep-transcript" style="display:none;" class="label-paper">${esc(ep.audioText)}</div>
        </div>

        <div>
          <strong style="display:block;font-size:14px;margin-bottom:8px;">${esc(ep.question)}</strong>
          <div class="option-list" id="listen-opts">
            ${ep.options.map((opt, i) => `<button type="button" class="option-btn" data-opt="${i}">${esc(opt)}</button>`).join('')}
          </div>
        </div>
        <div id="listen-feedback"></div>
        <button type="button" class="btn btn-soft" id="btn-hub" style="align-self:flex-start;">← Kembali ke Hub</button>
      `
    );

    const transcriptEl = body.querySelector('#ep-transcript');
    body.querySelector('#btn-toggle-transcript').addEventListener('click', () => {
      transcriptEl.style.display = transcriptEl.style.display === 'none' ? 'block' : 'none';
    });
    body.querySelector('#btn-play-ep').addEventListener('click', () => {
      audio.speakIndonesian(ep.audioText);
    });
    body.querySelector('#btn-hub').addEventListener('click', () => {
      audio.stopSpeaking();
      this.openMiniGameHub();
    });

    body.querySelectorAll('[data-opt]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const picked = Number(btn.getAttribute('data-opt'));
        const ok = picked === ep.correct;
        body.querySelectorAll('[data-opt]').forEach((b) => (b.disabled = true));
        audio.stopSpeaking();
        if (ok) {
          audio.play('correct');
          this.engine.rewardMiniGame({
            type: 'menyimak',
            xp: 35,
            coins: 28,
            psych: { ketelitian: 5, empati: 5, regulasiEmosi: 4 },
            vocab: { word: ep.vocab, meaning: ep.vocabMeaning },
            items: { penawar_racun: 1 },
            logText: `Menyimak ${ep.title} dengan tepat! (+1 Arang Aktif & Oralit)`
          });
        } else {
          audio.play('wrong');
          this.engine.learnVocab(ep.vocab, ep.vocabMeaning);
          this.engine.save();
        }
        transcriptEl.style.display = 'block';
        body.querySelector('#listen-feedback').innerHTML = `
          <div class="feedback-box ${ok ? 'ok' : 'bad'}">
            <strong>${ok ? 'Mantap! Daya simakmu luar biasa!' : 'Yuk dengarkan lagi narasinya.'}</strong><br/>
            <span class="vocab-chip" style="margin-top:6px;">Kosakata baru: <b>${esc(ep.vocab)}</b> — ${esc(ep.vocabMeaning)}</span>
            ${ok ? '<br/><br/><em>Bonus: +35 XP, +28 Koin, +1 Arang Aktif & Oralit.</em>' : ''}
          </div>
          <button type="button" class="btn btn-primary" style="width:100%;margin-top:8px;" id="btn-next-ep">Episode Berikutnya →</button>
        `;
        body.querySelector('#btn-next-ep').addEventListener('click', () => this.openListening(startIdx + 1));
      });
    });
  }

  openDilemma(idx = null) {
    const startIdx = idx !== null ? idx % PSYCH_DILEMMAS.length : Math.floor(Math.random() * PSYCH_DILEMMAS.length);
    const d = PSYCH_DILEMMAS[startIdx];
    const body = this._openShell(
      'Cerita & Dilema Psikologi',
      d.title,
      `
        <div class="label-paper" id="dilemma-story">${d.story}</div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;" id="vocab-tooltip">
          <span style="font-size:12px;color:var(--ink-muted);">Ketuk kata yang disorot kuning untuk melihat arti kosakata!</span>
        </div>
        <div class="option-list" id="dilemma-choices">
          ${d.choices.map((c, i) => `<button type="button" class="option-btn" data-c="${i}">${esc(c.text)}</button>`).join('')}
        </div>
        <div id="dilemma-feedback"></div>
        <div style="display:flex;justify-content:space-between;gap:8px;">
          <button type="button" class="btn btn-soft" id="btn-hub">← Kembali ke Hub</button>
          <button type="button" class="btn btn-soft" id="btn-read-story">🔊 Bacakan Cerita</button>
        </div>
      `
    );

    const vocabEntries = Object.entries(d.vocab || {});
    body.querySelectorAll('mark[data-vocab]').forEach((mk) => {
      mk.addEventListener('click', () => {
        const w = mk.getAttribute('data-vocab');
        const m = d.vocab[w] || '';
        this.engine.learnVocab(w, m);
        body.querySelector('#vocab-tooltip').innerHTML = `<span class="vocab-chip"><b>${esc(w)}</b>: ${esc(m)}</span>`;
        audio.play('click');
      });
    });
    body.querySelector('#btn-read-story').addEventListener('click', () => {
      const plain = body.querySelector('#dilemma-story').textContent;
      audio.speakIndonesian(plain);
    });
    body.querySelector('#btn-hub').addEventListener('click', () => {
      audio.stopSpeaking();
      this.openMiniGameHub();
    });

    body.querySelectorAll('[data-c]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const c = d.choices[Number(btn.getAttribute('data-c'))];
        body.querySelectorAll('[data-c]').forEach((b) => (b.disabled = true));
        const isGood = c.xp >= 30;
        audio.play(isGood ? 'correct' : 'wrong');
        this.engine.rewardMiniGame({
          type: 'cerita',
          xp: c.xp,
          coins: isGood ? 25 : 8,
          psych: c.delta,
          vocab: vocabEntries[0] ? { word: vocabEntries[0][0], meaning: vocabEntries[0][1] } : null,
          logText: `Dilema "${d.title}": ${isGood ? 'memilih sikap empatik dan bijaksana.' : 'pelajaran penting untuk lebih peka.'}`
        });
        body.querySelector('#dilemma-feedback').innerHTML = `
          <div class="feedback-box ${isGood ? 'ok' : 'bad'}">
            <strong>${isGood ? 'Pilihan Penuh Kebijaksanaan!' : 'Bahan Refleksi Psikologi'}</strong><br/>
            ${esc(c.feedback)}<br/>
            <em>+${c.xp} XP • pengalaman dan kosakata tercatat di Jurnal Literasi.</em>
          </div>
          <button type="button" class="btn btn-primary" style="width:100%;margin-top:8px;" id="btn-next-d">Cerita Berikutnya →</button>
        `;
        body.querySelector('#btn-next-d').addEventListener('click', () => this.openDilemma(startIdx + 1));
      });
    });
  }

  openEmergency(poisonedAnimalId = null, scenarioIdx = 0, stepIdx = 0) {
    const sc = EMERGENCY_SCENARIOS[scenarioIdx % EMERGENCY_SCENARIOS.length];
    const step = sc.steps[stepIdx];
    const targetAnimal = poisonedAnimalId ? this.engine.state.animals.find((a) => a.id === poisonedAnimalId) : null;

    const body = this._openShell(
      sc.title,
      targetAnimal ? `Menyelamatkan ${targetAnimal.name} — Langkah ${stepIdx + 1} dari 3` : `Simulasi Protokol — Langkah ${stepIdx + 1} dari 3`,
      `
        <div class="poison-banner">
          <strong>${targetAnimal ? `Laporan Darurat: ${esc(targetAnimal.name)}` : 'Laporan Kasus'}</strong>
          ${esc(targetAnimal?.poisonReason || sc.symptomText)}
        </div>
        <div>
          <strong style="display:block;font-size:14px;margin-bottom:8px;">${esc(step.prompt)}</strong>
          <div class="option-list">
            ${step.options.map((opt, i) => `<button type="button" class="option-btn" data-st="${i}">${esc(opt)}</button>`).join('')}
          </div>
        </div>
        <div id="em-feedback"></div>
        <button type="button" class="btn btn-soft" id="btn-hub" style="align-self:flex-start;">← Kembali ke Hub</button>
      `,
      'danger'
    );

    body.querySelector('#btn-hub').addEventListener('click', () => this.openMiniGameHub());

    body.querySelectorAll('[data-st]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const picked = Number(btn.getAttribute('data-st'));
        const ok = picked === step.correct;
        if (!ok) {
          audio.play('wrong');
          body.querySelector('#em-feedback').innerHTML = `
            <div class="feedback-box bad"><strong>Kurang tepat!</strong> Baca ulang gejala dan pilih langkah penyelamatan yang aman bagi lambung dan emosi ternak.</div>
          `;
          return;
        }
        audio.play('correct');
        if (stepIdx + 1 < sc.steps.length) {
          this.openEmergency(poisonedAnimalId, scenarioIdx, stepIdx + 1);
        } else {
          if (poisonedAnimalId) this.engine.curePoisonedFromDrill(poisonedAnimalId);
          this.engine.rewardMiniGame({
            type: 'membaca',
            xp: 45,
            coins: 32,
            psych: { keputusan: 10, regulasiEmosi: 8, ketelitian: 6 },
            items: { penawar_racun: 1 },
            logText: `Menuntaskan protokol penyelamatan darurat "${sc.title}".`
          });
          body.querySelector('#em-feedback').innerHTML = `
            <div class="feedback-box ok">
              <strong>Protokol Penyelamatan Berhasil!</strong><br/>
              ${targetAnimal ? `${esc(targetAnimal.name)} kini stabil dan berangsur pulih!` : 'Kamu siap menangani keadaan darurat di peternakan.'}
              <br/><em>Bonus: +45 XP, +32 Koin, +1 Arang Aktif & Oralit.</em>
            </div>
            <button type="button" class="btn btn-primary" style="width:100%;margin-top:8px;" id="btn-done-em">Selesai</button>
          `;
          body.querySelectorAll('[data-st]').forEach((b) => (b.disabled = true));
          body.querySelector('#btn-done-em').addEventListener('click', () => this.close());
        }
      });
    });
  }

  openPsychJournal(tab = 'progres') {
    return this.openLiteracyJournal(tab || 'progres');
  }

  openLiteracyJournal(initialTab = 'progres') {
    this.engine.state.missions.checkedJournal = true;
    this.engine.clearLiteracyNotification();
    this.engine.save();
    if (this.callbacks.onSyncDots) this.callbacks.onSyncDots();

    const s = this.engine.state;
    const lvlInfo = this.engine.getLevelInfo();
    const validTab = ['progres', 'kosakata', 'surat', 'cerita'].includes(initialTab) ? initialTab : 'progres';
    let vocabFilter = 'semua';

    const body = this._openShell(
      'Jurnal Literasi Peternak',
      `${lvlInfo.badge} Level ${s.level}: ${lvlInfo.title} — ${lvlInfo.literacyStage || lvlInfo.psychStage}`,
      `
        <div class="sheet-tabs tabs-4">
          <button type="button" class="tab-btn ${validTab === 'progres' ? 'active' : ''}" id="lj-tab-progres">📊 Progres</button>
          <button type="button" class="tab-btn ${validTab === 'kosakata' ? 'active' : ''}" id="lj-tab-kosakata">🔤 Kata</button>
          <button type="button" class="tab-btn ${validTab === 'surat' ? 'active' : ''}" id="lj-tab-surat">✉️ Surat</button>
          <button type="button" class="tab-btn ${validTab === 'cerita' ? 'active' : ''}" id="lj-tab-cerita">📜 Cerita</button>
        </div>
        <div id="lj-content" style="display:flex;flex-direction:column;gap:10px;margin-top:8px;"></div>
      `
    );

    const renderProgres = () => {
      const c = body.querySelector('#lj-content');
      const lit = this.engine._ensureLiteracy();
      const nextLvl = this.engine.getNextLevelInfo();
      const prevReq = lvlInfo.xpRequired || 0;
      const nextReq = nextLvl ? nextLvl.xpRequired : Math.max(prevReq + 100, s.xp);
      const xpPct = nextLvl ? Math.max(0, Math.min(100, Math.round(((s.xp - prevReq) / Math.max(1, nextReq - prevReq)) * 100))) : 100;
      const lettersClaimed = LITERACY_LETTERS.filter((l) => this.engine.getLetterStatus(l.id) === 'claimed').length;
      const readyLetter = LITERACY_LETTERS.find((l) => this.engine.getLetterStatus(l.id) === 'completed');

      c.innerHTML = `
        <div class="care-tip">
          <strong>Misi Saat Ini:</strong> ${esc(this.engine.getActiveMission())}
        </div>

        <div class="metric-box">
          <div class="metric-head">
            <span>${lvlInfo.badge} Progres Menuju ${nextLvl ? `Lv.${nextLvl.level} (${esc(nextLvl.title)})` : 'Puncak Peternak'}</span>
            <span>${s.xp}${nextLvl ? `/${nextLvl.xpRequired}` : ''} XP</span>
          </div>
          <div class="metric-bar"><i style="width:${xpPct}%;background:var(--emerald);"></i></div>
        </div>

        <div class="lit-stat-grid">
          <div class="lit-stat-card">
            <span class="lit-stat-icon">🔤</span>
            <strong>${lit.kosakataDikuasai.length}/${VOCAB_CATALOG.length}+</strong>
            <span>Kosakata</span>
          </div>
          <div class="lit-stat-card">
            <span class="lit-stat-icon">✉️</span>
            <strong>${lettersClaimed}/${LITERACY_LETTERS.length}</strong>
            <span>Surat &amp; Tugas</span>
          </div>
          <div class="lit-stat-card">
            <span class="lit-stat-icon">📜</span>
            <strong>${lit.ceritaTerbuka.length}/${STORY_CHAPTERS.length}</strong>
            <span>Cerita Desa</span>
          </div>
          <div class="lit-stat-card">
            <span class="lit-stat-icon">🧩</span>
            <strong>${lit.masalahSelesai.length}/${PROBLEM_SCENARIOS.length}</strong>
            <span>Kasus Lapangan</span>
          </div>
        </div>

        <div class="chip-wrap">
          <span class="stock-pill">📖 Baca Label: ${lit.membacaSkor || 0}</span>
          <span class="stock-pill">🎧 Simak Radio: ${lit.menyimakSkor || 0}</span>
          <span class="stock-pill">💬 Dialog Kontekstual: ${lit.dialogKontekstual || 0}</span>
        </div>

        <div class="inv-actions">
          <button type="button" class="btn btn-primary" id="lj-open-problem">🧩 Buka Kasus Lapangan</button>
          ${readyLetter ? `<button type="button" class="btn btn-amber" id="lj-jump-letter">✨ Klaim Surat</button>` : ''}
        </div>

        <div>
          <strong style="display:block;font-size:13px;margin-bottom:6px;">5 Tahap Kemahiran Literasi Peternak</strong>
          <div style="display:flex;flex-direction:column;gap:6px;">
            ${LEVELS.map((l) => `
              <div class="stage-row ${s.level >= l.level ? 'unlocked' : ''} ${s.level === l.level ? 'current' : ''}">
                <span style="font-size:20px;">${l.badge}</span>
                <div>
                  <strong style="font-size:13px;">Lv.${l.level} ${esc(l.title)} — ${esc(l.literacyStage || l.psychStage)}</strong>
                  <div style="font-size:12px;color:var(--ink-muted);">${esc(l.description)}</div>
                </div>
              </div>
            `).join('')}
          </div>
        </div>

        <div>
          <strong style="display:block;font-size:13px;margin-bottom:6px;">Catatan Harian Peternak</strong>
          <div class="journal-list">
            ${s.journal.slice(0, 12).map((j) => `<div class="journal-item ${j.type}"><b>Hari ${j.day}:</b> ${esc(j.text)}</div>`).join('')}
          </div>
        </div>
      `;

      c.querySelector('#lj-open-problem')?.addEventListener('click', () => {
        audio.play('click');
        this.openProblemSolving();
      });
      c.querySelector('#lj-jump-letter')?.addEventListener('click', () => {
        audio.play('click');
        setTab('surat');
      });
    };

    const renderKosakata = () => {
      const c = body.querySelector('#lj-content');
      const lit = this.engine._ensureLiteracy();
      const filters = [
        { key: 'semua', label: 'Semua' },
        { key: 'hewan', label: '🐄 Hewan' },
        { key: 'tanaman', label: '🌾 Tanaman' },
        { key: 'wilayah', label: '🗺️ Wilayah' },
        { key: 'perawatan', label: '📋 Perawatan' }
      ];
      const list = lit.kosakataDikuasai.filter((v) => vocabFilter === 'semua' || (v.category || 'perawatan') === vocabFilter);

      c.innerHTML = `
        <div class="care-tip">
          Temukan objek, hewan, tanaman, dan wilayah di dunia 3D untuk membuka kosakata baru lengkap dengan artinya! (<strong>${lit.kosakataDikuasai.length}</strong> kata tersimpan)
        </div>
        <div class="filter-row">
          ${filters.map((f) => `<button type="button" class="filter-chip ${vocabFilter === f.key ? 'active' : ''}" data-vf="${f.key}">${f.label}</button>`).join('')}
        </div>
        ${list.length === 0 ? `
          <div class="item-label">Belum ada kosakata di kategori ini. Dekati hewan ternak, tanam benih, atau baca surat warga untuk menambah koleksi katamu!</div>
        ` : list.map((v, i) => `
          <div class="vocab-card">
            <div class="inv-row-top">
              <strong>${esc(v.icon || '📖')} ${esc(v.word)}</strong>
              <button type="button" class="btn btn-soft" style="min-height:30px;padding:0 9px;font-size:12px;" data-speak-vocab="${i}" title="Bacakan kata">🔊</button>
            </div>
            <div class="item-label"><strong>Arti:</strong> ${esc(v.meaning)}</div>
            ${v.context ? `<div class="vocab-context">"${esc(v.context)}"</div>` : ''}
          </div>
        `).join('')}
      `;

      c.querySelectorAll('[data-vf]').forEach((btn) => {
        btn.addEventListener('click', () => {
          vocabFilter = btn.getAttribute('data-vf');
          audio.play('click');
          renderKosakata();
        });
      });
      c.querySelectorAll('[data-speak-vocab]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const item = list[Number(btn.getAttribute('data-speak-vocab'))];
          if (item) audio.speakIndonesian(`${item.word}. Artinya: ${item.meaning}. ${item.context || ''}`);
        });
      });
    };

    const renderSurat = () => {
      const c = body.querySelector('#lj-content');
      c.innerHTML = `
        <div class="care-tip">
          Baca surat warga, papan pengumuman, dan petunjuk perawatan untuk menjalankan aktivitas nyata di dunia 3D.
        </div>
        ${LITERACY_LETTERS.map((l) => {
          const unlocked = this.engine.isLetterUnlocked(l.id);
          const st = this.engine.getLetterStatus(l.id);
          const badge = !unlocked
            ? `🔒 Lv.${l.unlockLevel}`
            : st === 'claimed'
              ? 'Selesai ✓'
              : st === 'completed'
                ? 'Siap Klaim ✨'
                : st === 'active'
                  ? 'Aktif'
                  : 'Baru';
          const badgeCls = st === 'completed' ? 'ready' : st === 'claimed' ? 'done' : st === 'unread' && unlocked ? 'new' : '';
          return `
            <div class="letter-card">
              <div class="inv-row-top">
                <strong>${l.icon} ${esc(l.title)}</strong>
                <span class="status-pill ${badgeCls}">${esc(badge)}</span>
              </div>
              <div class="item-label"><strong>${esc(l.kindLabel)}</strong> • dari ${esc(l.sender)}<br/>${esc(l.taskText)}</div>
              <div class="inv-actions">
                <button type="button" class="btn btn-primary" data-read-letter="${l.id}" ${unlocked ? '' : 'disabled'}>📖 Baca</button>
                ${unlocked && st === 'completed' ? `<button type="button" class="btn btn-amber" data-claim-letter="${l.id}">✨ Klaim (+${l.rewardCoins})</button>` : ''}
                ${unlocked && l.guideTarget && st !== 'claimed' ? `<button type="button" class="btn btn-soft" data-guide-letter="${l.id}">🚶 Pandu</button>` : ''}
              </div>
            </div>
          `;
        }).join('')}
      `;

      c.querySelectorAll('[data-read-letter]').forEach((b) => {
        b.addEventListener('click', () => {
          audio.play('click');
          this.openLetterReader(b.getAttribute('data-read-letter'), true);
        });
      });
      c.querySelectorAll('[data-claim-letter]').forEach((b) => {
        b.addEventListener('click', () => {
          const res = this.engine.claimLetterReward(b.getAttribute('data-claim-letter'));
          if (this.callbacks.onToast) this.callbacks.onToast(res.message, res.ok ? 'good' : 'danger');
          if (this.callbacks.onSyncDots) this.callbacks.onSyncDots();
          renderSurat();
        });
      });
      c.querySelectorAll('[data-guide-letter]').forEach((b) => {
        b.addEventListener('click', () => {
          const l = LETTER_MAP[b.getAttribute('data-guide-letter')];
          if (l?.guideTarget && this.callbacks.onGuideTo) {
            this.callbacks.onGuideTo(l.guideTarget);
          }
        });
      });
    };

    const renderCerita = () => {
      const c = body.querySelector('#lj-content');
      const lit = this.engine._ensureLiteracy();
      c.innerHTML = `
        <div class="care-tip">
          Temukan prasasti cerita bercahaya emas saat menjelajahi wilayah &amp; puncak bukit 3D! (<strong>${lit.ceritaTerbuka.length}/${STORY_CHAPTERS.length}</strong> bab terbuka)
        </div>
        ${STORY_CHAPTERS.map((ch) => {
          const found = this.engine.isStoryDiscovered(ch.id);
          const regUnlocked = this.engine.isRegionUnlocked(ch.regionId);
          return `
            <div class="story-card ${found ? 'found' : ''}">
              <div class="inv-row-top">
                <strong>${found ? ch.icon : '🔒'} Bab ${ch.chapter}: ${found ? esc(ch.title) : 'Belum Ditemukan'}</strong>
                <span class="status-pill ${found ? 'done' : ''}">${esc(ch.regionName)}</span>
              </div>
              <div class="item-label">${found ? esc(ch.excerpt) : `Petunjuk lokasi: ${esc(ch.locationHint)}`}</div>
              <div class="inv-actions">
                ${found
                  ? `<button type="button" class="btn btn-primary" data-read-story="${ch.id}">📖 Baca Ulang</button>`
                  : regUnlocked
                    ? `<button type="button" class="btn btn-soft" data-guide-story="${ch.id}">🚶 Pandu ke Lokasi</button>`
                    : `<button type="button" class="btn btn-soft" disabled>Buka Wilayah ${esc(ch.regionName)}</button>`}
              </div>
            </div>
          `;
        }).join('')}
      `;

      c.querySelectorAll('[data-read-story]').forEach((b) => {
        b.addEventListener('click', () => {
          audio.play('click');
          this.openStoryReader(b.getAttribute('data-read-story'), true);
        });
      });
      c.querySelectorAll('[data-guide-story]').forEach((b) => {
        b.addEventListener('click', () => {
          const id = b.getAttribute('data-guide-story');
          const ch = STORY_MAP[id];
          if (ch && this.callbacks.onGuideTo) {
            this.callbacks.onGuideTo({ type: 'story', id, label: `Bab ${ch.chapter}` });
          }
        });
      });
    };

    const tabBtns = {
      progres: body.querySelector('#lj-tab-progres'),
      kosakata: body.querySelector('#lj-tab-kosakata'),
      surat: body.querySelector('#lj-tab-surat'),
      cerita: body.querySelector('#lj-tab-cerita')
    };
    const setTab = (k) => {
      Object.entries(tabBtns).forEach(([key, el]) => el.classList.toggle('active', key === k));
      if (k === 'progres') renderProgres();
      else if (k === 'kosakata') renderKosakata();
      else if (k === 'surat') renderSurat();
      else renderCerita();
    };
    tabBtns.progres.addEventListener('click', () => setTab('progres'));
    tabBtns.kosakata.addEventListener('click', () => setTab('kosakata'));
    tabBtns.surat.addEventListener('click', () => setTab('surat'));
    tabBtns.cerita.addEventListener('click', () => setTab('cerita'));
    setTab(validTab);
  }

  openLetterReader(letterId, fromJournal = false) {
    const res = this.engine.readLetter(letterId);
    if (!res.ok) {
      if (this.callbacks.onToast) this.callbacks.onToast(res.message, 'danger');
      return;
    }
    if (this.callbacks.onSyncDots) this.callbacks.onSyncDots();
    const { letter, status } = res;
    const statusText = status === 'claimed'
      ? 'Selesai & Hadiah Telah Diklaim ✓'
      : status === 'completed'
        ? 'Tugas Selesai! Siap klaim hadiah ✨'
        : 'Aktif — Jalankan aktivitas ini di dunia 3D';

    const body = this._openShell(
      `${letter.icon} ${letter.title}`,
      `${letter.kindLabel} • dari ${letter.sender}`,
      `
        <div class="label-paper" id="letter-body">${letter.bodyHtml}</div>
        <div id="letter-vocab-tip" style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;">
          <span style="font-size:12px;color:var(--ink-muted);">Ketuk kata disorot kuning untuk menyimpan arti kosakata!</span>
        </div>
        <div class="clue-box">
          <strong>Aktivitas di Dunia 3D:</strong><br/>
          ${esc(letter.taskText)}<br/>
          <span class="status-pill ${status === 'completed' ? 'ready' : status === 'claimed' ? 'done' : ''}" style="margin-top:6px;">${esc(statusText)}</span>
        </div>
        <div class="item-label">Hadiah: <strong>+${letter.rewardCoins} Koin</strong> • +${letter.rewardXp} XP</div>
        <div class="inv-actions">
          ${status === 'completed' ? `<button type="button" class="btn btn-amber" id="btn-letter-claim">✨ Klaim Hadiah</button>` : ''}
          ${letter.guideTarget && status !== 'claimed' ? `<button type="button" class="btn btn-primary" id="btn-letter-guide">🚶 Pandu ke ${esc(letter.guideTarget.label || 'Lokasi')}</button>` : ''}
        </div>
        <div style="display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap;">
          <button type="button" class="btn btn-soft" id="btn-letter-back">${fromJournal ? '← Kembali ke Jurnal' : 'Tutup'}</button>
          <button type="button" class="btn btn-soft" id="btn-letter-tts">🔊 Bacakan</button>
        </div>
      `
    );

    body.querySelectorAll('mark[data-vocab]').forEach((mk) => {
      mk.addEventListener('click', () => {
        const w = mk.getAttribute('data-vocab');
        const v = letter.vocab;
        if (v) {
          this.engine.learnVocab(v.word, v.meaning, v.context || '', 'perawatan', letter.icon);
          this.engine.save();
          body.querySelector('#letter-vocab-tip').innerHTML = `<span class="vocab-chip"><b>${esc(v.word || w)}</b>: ${esc(v.meaning)}</span>`;
        }
        audio.play('click');
      });
    });
    body.querySelector('#btn-letter-tts')?.addEventListener('click', () => {
      audio.speakIndonesian(`${letter.title}. ${body.querySelector('#letter-body').textContent}`);
    });
    body.querySelector('#btn-letter-claim')?.addEventListener('click', () => {
      const cr = this.engine.claimLetterReward(letter.id);
      if (this.callbacks.onToast) this.callbacks.onToast(cr.message, cr.ok ? 'good' : 'danger');
      if (this.callbacks.onSyncDots) this.callbacks.onSyncDots();
      this.openLetterReader(letter.id, fromJournal);
    });
    body.querySelector('#btn-letter-guide')?.addEventListener('click', () => {
      if (this.callbacks.onGuideTo) this.callbacks.onGuideTo(letter.guideTarget);
    });
    body.querySelector('#btn-letter-back')?.addEventListener('click', () => {
      audio.stopSpeaking();
      if (fromJournal) this.openLiteracyJournal('surat');
      else this.close();
    });
  }

  openStoryReader(storyId, fromJournal = false) {
    const res = this.engine.discoverStory(storyId);
    if (!res.ok || !res.story) return;
    if (this.callbacks.onSyncScene) this.callbacks.onSyncScene();
    if (this.callbacks.onSyncDots) this.callbacks.onSyncDots();
    const { story, isNew } = res;

    const body = this._openShell(
      `${story.icon} Bab ${story.chapter}: ${story.title}`,
      `${story.regionName} • ${story.locationHint}`,
      `
        ${isNew ? `<div class="feedback-box ok"><strong>✨ Bab Cerita Baru Ditemukan!</strong><br/>+${story.rewardXp} XP • +${story.rewardCoins} Koin • Kosakata "<b>${esc(story.vocab?.word || '')}</b>" tersimpan di Jurnal.</div>` : ''}
        <div class="label-paper" id="story-body">${story.bodyHtml}</div>
        <div id="story-vocab-tip" style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;">
          ${story.vocab ? `<span class="vocab-chip"><b>${esc(story.vocab.word)}</b>: ${esc(story.vocab.meaning)}</span>` : ''}
        </div>
        <div style="display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap;">
          <button type="button" class="btn btn-primary" id="btn-story-journal">📖 ${fromJournal ? 'Kembali ke Jurnal' : 'Simpan & Lihat Jurnal'}</button>
          <button type="button" class="btn btn-soft" id="btn-story-tts">🔊 Bacakan Cerita</button>
        </div>
      `,
      'amber'
    );

    body.querySelectorAll('mark[data-vocab]').forEach((mk) => {
      mk.addEventListener('click', () => {
        if (story.vocab) {
          this.engine.learnVocab(story.vocab.word, story.vocab.meaning, story.vocab.context || '', 'wilayah', story.icon);
          this.engine.save();
          body.querySelector('#story-vocab-tip').innerHTML = `<span class="vocab-chip"><b>${esc(story.vocab.word)}</b>: ${esc(story.vocab.meaning)}</span>`;
        }
        audio.play('click');
      });
    });
    body.querySelector('#btn-story-tts')?.addEventListener('click', () => {
      audio.speakIndonesian(`Bab ${story.chapter}, ${story.title}. ${body.querySelector('#story-body').textContent}`);
    });
    body.querySelector('#btn-story-journal')?.addEventListener('click', () => {
      audio.stopSpeaking();
      this.openLiteracyJournal('cerita');
    });
  }

  openProblemSolving(scenarioId = null) {
    const unlocked = this.engine.getUnlockedProblems();
    const sc = scenarioId ? PROBLEM_MAP[scenarioId] : this.engine.getNextAdaptiveProblem();
    if (!sc) return;
    const solved = this.engine.isProblemSolved(sc.id);

    const body = this._openShell(
      `${sc.icon} Kasus Lapangan`,
      `Adaptif untuk Level ${this.engine.state.level} • ${sc.tierLabel}`,
      `
        <div class="filter-row">
          ${unlocked.map((p) => `
            <button type="button" class="filter-chip ${p.id === sc.id ? 'active' : ''}" data-pick-prob="${p.id}">
              ${this.engine.isProblemSolved(p.id) ? '✓ ' : ''}${p.icon} Lv.${p.minLevel}
            </button>
          `).join('')}
        </div>
        <div class="clue-box">
          <div class="inv-row-top" style="margin-bottom:4px;">
            <strong>${esc(sc.title)}</strong>
            <span class="tier-pill">${esc(sc.tierLabel)}${solved ? ' • ✓' : ''}</span>
          </div>
          <div style="font-size:12.5px;margin-bottom:6px;">${esc(sc.context)}</div>
          <ul class="clue-list">
            ${sc.clues.map((cl) => `<li>${cl}</li>`).join('')}
          </ul>
        </div>
        <div id="prob-vocab-tip" style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;">
          <span style="font-size:12px;color:var(--ink-muted);">Ketuk kata disorot kuning pada petunjuk untuk melihat artinya!</span>
        </div>
        <strong style="font-size:13.5px;color:var(--emerald-dark);">${esc(sc.question)}</strong>
        <div class="option-list" id="prob-choices">
          ${sc.choices.map((ch, i) => `<button type="button" class="option-btn" data-prob-opt="${i}">${esc(ch.text)}</button>`).join('')}
        </div>
        <div id="prob-feedback"></div>
        <div style="display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap;">
          <button type="button" class="btn btn-soft" id="btn-prob-hub">← Kembali ke Hub</button>
          <button type="button" class="btn btn-soft" id="btn-prob-tts">🔊 Bacakan Laporan</button>
        </div>
      `
    );

    body.querySelectorAll('[data-pick-prob]').forEach((b) => {
      b.addEventListener('click', () => {
        audio.stopSpeaking();
        this.openProblemSolving(b.getAttribute('data-pick-prob'));
      });
    });
    body.querySelectorAll('mark[data-vocab]').forEach((mk) => {
      mk.addEventListener('click', () => {
        if (sc.vocab) {
          this.engine.learnVocab(sc.vocab.word, sc.vocab.meaning, sc.vocab.context || '', 'perawatan', sc.icon);
          this.engine.save();
          body.querySelector('#prob-vocab-tip').innerHTML = `<span class="vocab-chip"><b>${esc(sc.vocab.word)}</b>: ${esc(sc.vocab.meaning)}</span>`;
        }
        audio.play('click');
      });
    });
    body.querySelector('#btn-prob-tts')?.addEventListener('click', () => {
      const clueText = body.querySelector('.clue-box').textContent;
      audio.speakIndonesian(`${clueText} ${sc.question}`);
    });
    body.querySelector('#btn-prob-hub')?.addEventListener('click', () => {
      audio.stopSpeaking();
      this.openMiniGameHub();
    });

    body.querySelectorAll('[data-prob-opt]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const res = this.engine.solveProblemScenario(sc.id, Number(btn.getAttribute('data-prob-opt')));
        if (!res.ok) return;
        body.querySelectorAll('[data-prob-opt]').forEach((b) => (b.disabled = true));
        if (this.callbacks.onSyncDots) this.callbacks.onSyncDots();
        const nextProb = this.engine.getNextAdaptiveProblem();
        const hasNext = nextProb && nextProb.id !== sc.id;
        body.querySelector('#prob-feedback').innerHTML = `
          <div class="feedback-box ${res.isBest ? 'ok' : 'bad'}">
            <strong>${res.isBest ? 'Keputusan Tepat, Peternak!' : 'Mari Tinjau Petunjuknya Lagi'}</strong><br/>
            ${esc(res.feedback)}<br/>
            ${res.vocab ? `<span class="vocab-chip" style="margin-top:6px;"><b>${esc(res.vocab.word)}</b>: ${esc(res.vocab.meaning)}</span><br/>` : ''}
            <em>+${res.xpGain} XP • +${res.coinGain} Koin${res.isBest && !res.alreadySolved ? ' • Tercatat di Jurnal Literasi!' : ''}</em>
          </div>
          <div class="inv-actions" style="margin-top:8px;">
            ${hasNext ? `<button type="button" class="btn btn-primary" id="btn-prob-next">Kasus Berikutnya →</button>` : `<button type="button" class="btn btn-primary" id="btn-prob-retry">Ulangi / Pilih Kasus</button>`}
            <button type="button" class="btn btn-soft" id="btn-prob-journal">📖 Jurnal</button>
          </div>
        `;
        body.querySelector('#btn-prob-next')?.addEventListener('click', () => this.openProblemSolving(nextProb.id));
        body.querySelector('#btn-prob-retry')?.addEventListener('click', () => this.openProblemSolving(sc.id));
        body.querySelector('#btn-prob-journal')?.addEventListener('click', () => this.openLiteracyJournal('progres'));
      });
    });
  }

  openShop() {
    const safeItems = ITEMS.filter((it) => !it.isToxic);
    const body = this._openShell(
      'Toko & Adopsi Ternak',
      `Saldo Koin: ${this.engine.state.coins} koin — Belanja pakan, benih & adopsi ternak`,
      `
        <div class="sheet-tabs tabs-3">
          <button type="button" class="tab-btn active" id="tab-supplies">🌾 Pakan</button>
          <button type="button" class="tab-btn" id="tab-seeds">🌱 Benih</button>
          <button type="button" class="tab-btn" id="tab-adopt">🐾 Adopsi</button>
        </div>
        <div id="shop-content"></div>
      `,
      'amber'
    );

    const updateHeader = () => {
      const hdr = this.mountEl.querySelector('.modal-header p');
      if (hdr) hdr.textContent = `Saldo Koin: ${this.engine.state.coins} koin — Belanja pakan, benih & adopsi ternak`;
    };

    const renderSupplies = () => {
      const container = body.querySelector('#shop-content');
      container.innerHTML = `<div style="display:flex;flex-direction:column;gap:8px;margin-top:8px;">
        ${MARKET_GROCERIES.map((g) => `
          <div class="item-card">
            <div class="item-top">
              <strong>${g.icon} ${esc(g.name)} <span style="font-size:0.72rem;color:#b45309;">(Dapur)</span></strong>
              <span class="item-stock">Stok: ${this.engine.state.inventory[g.id] || 0}</span>
            </div>
            <div class="item-label">${esc(g.desc)}</div>
            <button type="button" class="btn btn-primary" data-buy-grocery="${g.id}">Beli (${g.cost} Koin)</button>
          </div>
        `).join('')}
        ${safeItems.map((it) => `
          <div class="item-card">
            <div class="item-top">
              <strong>${it.icon} ${esc(it.name)}</strong>
              <span class="item-stock">Stok: ${this.engine.state.inventory[it.id] || 0}</span>
            </div>
            <div class="item-label">${esc(it.labelText)}</div>
            <button type="button" class="btn btn-primary" data-buy="${it.id}">Beli (${it.cost} Koin)</button>
          </div>
        `).join('')}
      </div>`;
      container.querySelectorAll('[data-buy-grocery]').forEach((b) => {
        b.addEventListener('click', () => {
          const res = this.engine.buyGrocery(b.getAttribute('data-buy-grocery'), 1);
          if (this.callbacks.onToast) this.callbacks.onToast(res.message, res.ok ? 'good' : 'danger');
          updateHeader();
          renderSupplies();
        });
      });
      container.querySelectorAll('[data-buy]').forEach((b) => {
        b.addEventListener('click', () => {
          const res = this.engine.buyItem(b.getAttribute('data-buy'), 1);
          if (this.callbacks.onToast) this.callbacks.onToast(res.message, res.ok ? 'good' : 'danger');
          updateHeader();
          renderSupplies();
        });
      });
    };

    const renderSeeds = () => {
      const container = body.querySelector('#shop-content');
      container.innerHTML = `<div style="display:flex;flex-direction:column;gap:8px;margin-top:8px;">
        ${CROPS.map((c) => `
          <div class="item-card">
            <div class="item-top">
              <strong>${c.icon} ${esc(c.seedName)}</strong>
              <span class="item-stock">Stok: ${this.engine.state.inventory[c.seedId] || 0}</span>
            </div>
            <div class="item-label">Tumbuh ±${c.growSeconds} dtk • Panen ${c.yieldQty}x ${esc(c.name)} (jual di 🎒 Tas atau olah di Rumah Olah).</div>
            <button type="button" class="btn btn-primary" data-buy-seed="${c.id}">Beli (${c.seedCost} Koin)</button>
          </div>
        `).join('')}
      </div>`;
      container.querySelectorAll('[data-buy-seed]').forEach((b) => {
        b.addEventListener('click', () => {
          const res = this.engine.buySeed(b.getAttribute('data-buy-seed'), 1);
          if (this.callbacks.onToast) this.callbacks.onToast(res.message, res.ok ? 'good' : 'danger');
          updateHeader();
          renderSeeds();
        });
      });
    };

    const renderAdopt = () => {
      const container = body.querySelector('#shop-content');
      container.innerHTML = `<div style="display:flex;flex-direction:column;gap:8px;margin-top:8px;">
        ${ADOPTABLE_ANIMALS.map((a) => {
          const owned = this.engine.state.animals.some((x) => x.id === a.id && x.status !== 'dead');
          const locked = this.engine.state.level < a.unlockLevel;
          const tr = TRAITS[a.trait] || TRAITS.calm;
          return `
            <div class="item-card">
              <div class="item-top">
                <strong>${SPECIES_INFO[a.species].icon} ${esc(a.name)} — ${esc(a.breed)}</strong>
                <span class="item-stock">${owned ? 'Sudah Dimiliki' : locked ? `Level ${a.unlockLevel}` : `${a.cost} Koin`}</span>
              </div>
              <div class="id-strip" style="margin:2px 0;">
                <span class="id-chip stage">🌱 Baru Lahir</span>
                <span class="id-chip">${tr.icon} ${esc(tr.label)}</span>
              </div>
              <div class="item-label">Bergabung sebagai <strong>Baru Lahir</strong> (tumbuh bertahap). ${esc(a.personality)}. ${esc(SPECIES_INFO[a.species].careTip)}</div>
              <button type="button" class="btn btn-amber" data-adopt="${a.id}" ${(owned || locked) ? 'disabled' : ''}>
                ${owned ? 'Sudah di Peternakan' : locked ? `Terbuka di Level ${a.unlockLevel}` : `Adopsi (${a.cost} Koin)`}
              </button>
            </div>
          `;
        }).join('')}
      </div>`;
      container.querySelectorAll('[data-adopt]').forEach((b) => {
        b.addEventListener('click', () => {
          const res = this.engine.adoptAnimal(b.getAttribute('data-adopt'));
          if (this.callbacks.onToast) this.callbacks.onToast(res.message, res.ok ? 'good' : 'danger');
          if (this.callbacks.onSyncScene) this.callbacks.onSyncScene();
          updateHeader();
          renderAdopt();
        });
      });
    };

    const tabBtns = {
      supplies: body.querySelector('#tab-supplies'),
      seeds: body.querySelector('#tab-seeds'),
      adopt: body.querySelector('#tab-adopt')
    };
    const setTab = (key) => {
      Object.entries(tabBtns).forEach(([k, el]) => el.classList.toggle('active', k === key));
      if (key === 'supplies') renderSupplies();
      else if (key === 'seeds') renderSeeds();
      else renderAdopt();
    };
    tabBtns.supplies.addEventListener('click', () => setTab('supplies'));
    tabBtns.seeds.addEventListener('click', () => setTab('seeds'));
    tabBtns.adopt.addEventListener('click', () => setTab('adopt'));
    renderSupplies();
  }

  openLevelUp(levelInfo) {
    this._openShell(
      `Selamat! Naik ke Level ${levelInfo.level}`,
      `${levelInfo.badge} ${levelInfo.title}`,
      `
        <div style="text-align:center;padding:8px 0;">
          <div style="font-size:54px;margin-bottom:8px;">${levelInfo.badge}</div>
          <strong style="font-size:17px;color:var(--emerald-dark);display:block;">${esc(levelInfo.literacyStage || levelInfo.psychStage)}</strong>
          <p style="font-size:14px;line-height:1.5;color:var(--ink-muted);margin:10px 0 16px;">${esc(levelInfo.description)}</p>
          <div class="feedback-box ok"><strong>Hadiah Kenaikan Level:</strong> Bonus <b>+40 Koin</b> untuk membeli pakan sehat atau mengadopsi ternak baru!</div>
        </div>
        <button type="button" class="btn btn-primary" id="btn-lvl-ok" style="width:100%;">Lanjutkan Beternak</button>
      `,
      'amber'
    ).querySelector('#btn-lvl-ok').addEventListener('click', () => this.close());
  }

  openDeathReflection(animal) {
    const body = this._openShell(
      `Refleksi Peternak: ${animal.name} Telah Tiada`,
      'Mari belajar dengan penuh empati dan ketelitian',
      `
        <div class="poison-banner">
          <strong>Penyebab Kematian:</strong>
          ${esc(animal.deathReason)}
        </div>
        <div class="label-paper">
          Merasa sedih atau menyesal adalah reaksi psikologis yang wajar ketika kehilangan ternak yang kita rawat.
          Peternak yang tangguh mengubah pengalaman ini menjadi kebiasaan baik: <strong>selalu membaca label pakan/obat</strong>,
          <strong>rutin memeriksa air bersih</strong>, dan <strong>segera memberi Arang Aktif & Oralit saat gejala keracunan muncul</strong>.
        </div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;">
          <button type="button" class="btn btn-primary" id="btn-adopt-replacement" style="flex:1;">Mulai Baru dengan Ternak Pengganti (35 Koin)</button>
          <button type="button" class="btn btn-soft" id="btn-reflect-close">Tutup</button>
        </div>
      `,
      'danger'
    );
    body.querySelector('#btn-adopt-replacement').addEventListener('click', () => {
      this.engine.replaceDeadAnimal(animal.id);
      if (this.callbacks.onSyncScene) this.callbacks.onSyncScene();
      if (this.callbacks.onToast) this.callbacks.onToast('Lembaran baru dimulai. Mari rawat dengan lebih teliti!', 'good');
      this.close();
    });
    body.querySelector('#btn-reflect-close').addEventListener('click', () => this.close());
  }

  // ===== FASE 7: DAPUR MEMASAK, PENYIMPANAN RUMAH, KUSTOMISASI TEMA, & TRANSISI TIDUR =====

  openCookingModal() {
    this.currentModal = 'cooking';
    const render = () => {
      if (this.currentModal !== 'cooking') return;
      const st = this.engine.state;
      const energy = Math.round(st.playerEnergy ?? 100);
      const queue = st.cookingQueue || [];
      const cookedMeals = Object.entries(st.inventory || {})
        .filter(([id, qty]) => qty > 0 && PRODUCT_MAP[id]?.energyRestore)
        .map(([id, qty]) => ({ prod: PRODUCT_MAP[id], qty }));

      const body = this._openShell(
        '🍳 Dapur Peternak',
        `Energi Peternak: ${energy}% • Pilih resep & masak dari hasil peternakan`,
        `
          <div class="energy-strip">
            <span>⚡ Energi</span>
            <div class="energy-bar"><div class="energy-fill" style="width:${energy}%"></div></div>
            <strong>${energy}%</strong>
          </div>

          ${queue.length > 0 ? `
            <div class="section-mini-title">🔥 Sedang Dimasak</div>
            <div style="display:flex;flex-direction:column;gap:6px;margin-bottom:10px;">
              ${queue.map((j) => {
                const pct = Math.min(100, Math.round((j.progress / Math.max(1, j.duration)) * 100));
                return `
                  <div class="cook-card">
                    <div class="item-top">
                      <strong>${j.icon} ${esc(j.name)}</strong>
                      <span class="item-stock">${j.ready ? 'Matang!' : `${pct}%`}</span>
                    </div>
                    <div class="energy-bar" style="margin:4px 0;"><div class="energy-fill ${j.ready ? 'ready' : ''}" style="width:${pct}%"></div></div>
                    ${j.ready
                      ? `<button type="button" class="btn btn-primary" data-collect-cook="${j.id}">🍽️ Ambil Masakan</button>`
                      : `<span style="font-size:0.78rem;color:#64748b;">Aroma harum sedang mengepul...</span>`}
                  </div>
                `;
              }).join('')}
            </div>
          ` : ''}

          ${cookedMeals.length > 0 ? `
            <div class="section-mini-title">🍽️ Makanan Siap Santap</div>
            <div style="display:flex;flex-wrap:wrap;gap:6px;margin-bottom:10px;">
              ${cookedMeals.map(({ prod, qty }) => `
                <button type="button" class="btn btn-soft" data-eat-food="${prod.id}">
                  ${prod.icon} ${esc(prod.name)} (${qty}) · +${prod.energyRestore}⚡
                </button>
              `).join('')}
            </div>
          ` : ''}

          <div class="section-mini-title">📖 Buku Resep (7 Menu)</div>
          <div style="display:flex;flex-direction:column;gap:8px;">
            ${COOKING_RECIPES.map((r) => {
              const reqs = r.inputs.map((inp) => {
                const have = inp.anyOf.reduce((sum, id) => sum + (st.inventory[id] || 0), 0);
                const ok = inp.anyOf.some((id) => (st.inventory[id] || 0) >= inp.qty);
                return { label: inp.label, have, ok };
              });
              const canCook = reqs.every((x) => x.ok);
              return `
                <div class="cook-card">
                  <div class="item-top">
                    <strong>${r.icon} ${esc(r.name)}</strong>
                    <span class="item-stock">+${r.energyRestore}⚡ · ${r.duration} dtk</span>
                  </div>
                  <div class="item-label">
                    ${reqs.map((x) => `<span style="color:${x.ok ? '#15803d' : '#b91c1c'};margin-right:8px;">${x.ok ? '✓' : '✗'} ${esc(x.label)} (punya ${x.have})</span>`).join('')}
                  </div>
                  <button type="button" class="btn ${canCook ? 'btn-primary' : 'btn-soft'}" data-cook-recipe="${r.id}" ${canCook ? '' : 'disabled'}>
                    🔥 Masak ${esc(r.name)}
                  </button>
                </div>
              `;
            }).join('')}
          </div>
        `,
        'amber'
      );

      body.querySelectorAll('[data-cook-recipe]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const res = this.engine.startCooking(btn.getAttribute('data-cook-recipe'));
          if (this.callbacks.onToast) this.callbacks.onToast(res.message, res.ok ? 'good' : 'danger');
          if (this.callbacks.onSyncScene) this.callbacks.onSyncScene();
          render();
        });
      });
      body.querySelectorAll('[data-collect-cook]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const res = this.engine.collectCookedMeal(btn.getAttribute('data-collect-cook'));
          if (this.callbacks.onToast) this.callbacks.onToast(res.message, res.ok ? 'good' : 'danger');
          if (this.callbacks.onSyncScene) this.callbacks.onSyncScene();
          render();
        });
      });
      body.querySelectorAll('[data-eat-food]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const res = this.engine.eatFood(btn.getAttribute('data-eat-food'));
          if (this.callbacks.onToast) this.callbacks.onToast(res.message, res.ok ? 'good' : 'danger');
          render();
        });
      });
    };

    render();
    clearInterval(this._cookRefreshTimer);
    this._cookRefreshTimer = setInterval(() => {
      if (this.currentModal !== 'cooking') {
        clearInterval(this._cookRefreshTimer);
        return;
      }
      if ((this.engine.state.cookingQueue || []).length > 0) render();
    }, 1000);
  }

  openStorageModal() {
    this.currentModal = 'storage';
    const metaOf = (id) => PRODUCT_MAP[id] || ITEM_MAP[id] || { name: id, icon: '📦' };
    const render = () => {
      const invEntries = Object.entries(this.engine.state.inventory || {}).filter(([, q]) => q > 0);
      const storeEntries = Object.entries(this.engine.state.homeStorage || {}).filter(([, q]) => q > 0);
      const body = this._openShell(
        '📦 Penyimpanan Rumah',
        'Simpan atau ambil hasil panen, masakan, dan perlengkapan peternakan',
        `
          <div class="section-mini-title">🎒 Di Tas Peternak (Simpan →)</div>
          <div style="display:flex;flex-direction:column;gap:6px;margin-bottom:12px;">
            ${invEntries.length === 0 ? '<p class="muted-note">Tas sedang kosong.</p>' : invEntries.map(([id, qty]) => {
              const m = metaOf(id);
              return `
                <div class="storage-row">
                  <span>${m.icon} <strong>${esc(m.name)}</strong> ×${qty}</span>
                  <button type="button" class="btn btn-soft btn-xs" data-store-put="${id}">Simpan 1</button>
                </div>
              `;
            }).join('')}
          </div>
          <div class="section-mini-title">🗄️ Di Lemari Penyimpanan (← Ambil)</div>
          <div style="display:flex;flex-direction:column;gap:6px;">
            ${storeEntries.length === 0 ? '<p class="muted-note">Belum ada barang yang disimpan di rumah.</p>' : storeEntries.map(([id, qty]) => {
              const m = metaOf(id);
              return `
                <div class="storage-row">
                  <span>${m.icon} <strong>${esc(m.name)}</strong> ×${qty}</span>
                  <button type="button" class="btn btn-primary btn-xs" data-store-get="${id}">Ambil 1</button>
                </div>
              `;
            }).join('')}
          </div>
        `,
        'green'
      );
      body.querySelectorAll('[data-store-put]').forEach((b) => {
        b.addEventListener('click', () => {
          const res = this.engine.depositToStorage(b.getAttribute('data-store-put'), 1);
          if (this.callbacks.onToast) this.callbacks.onToast(res.message, res.ok ? 'good' : 'danger');
          render();
        });
      });
      body.querySelectorAll('[data-store-get]').forEach((b) => {
        b.addEventListener('click', () => {
          const res = this.engine.withdrawFromStorage(b.getAttribute('data-store-get'), 1);
          if (this.callbacks.onToast) this.callbacks.onToast(res.message, res.ok ? 'good' : 'danger');
          render();
        });
      });
    };
    render();
  }

  openHomeCustomizeModal(onStyleApplied) {
    this.currentModal = 'customize';
    const render = () => {
      const h = this.engine.state.home || {};
      const body = this._openShell(
        '🎨 Tema & Dekorasi Rumah',
        'Perubahan langsung tampil di eksterior & interior 3D Rumah Utama',
        `
          <div class="section-mini-title">✨ Tema Desain Cepat</div>
          <div class="theme-grid">
            ${DESIGN_THEMES.map((t) => `
              <button type="button" class="theme-card ${h.theme === t.id ? 'active' : ''}" data-theme-id="${t.id}">
                <span class="theme-ico">${t.icon}</span>
                <strong>${esc(t.name)}</strong>
                <small>${esc(t.desc)}</small>
              </button>
            `).join('')}
          </div>

          <div class="section-mini-title">🧱 Warna Dinding</div>
          <div class="swatch-row">
            ${WALL_COLORS.map((c) => `<button type="button" class="swatch-btn ${h.wallColor === c.id ? 'active' : ''}" style="background:${c.id}" title="${esc(c.label)}" data-style-key="wallColor" data-style-val="${c.id}"></button>`).join('')}
          </div>

          <div class="section-mini-title">🏠 Warna Atap</div>
          <div class="swatch-row">
            ${ROOF_COLORS.map((c) => `<button type="button" class="swatch-btn ${h.roofColor === c.id ? 'active' : ''}" style="background:${c.id}" title="${esc(c.label)}" data-style-key="roofColor" data-style-val="${c.id}"></button>`).join('')}
          </div>

          <div class="section-mini-title">🪵 Lantai Interior</div>
          <div class="swatch-row">
            ${FLOOR_STYLES.map((c) => `<button type="button" class="swatch-chip ${h.floorStyle === c.id ? 'active' : ''}" data-style-key="floorStyle" data-style-val="${c.id}">${esc(c.label)}</button>`).join('')}
          </div>

          <div class="section-mini-title">🚪 Warna Pintu</div>
          <div class="swatch-row">
            ${DOOR_COLORS.map((c) => `<button type="button" class="swatch-btn ${h.doorColor === c.id ? 'active' : ''}" style="background:${c.id}" title="${esc(c.label)}" data-style-key="doorColor" data-style-val="${c.id}"></button>`).join('')}
          </div>

          <div class="section-mini-title">🪟 Cahaya Jendela</div>
          <div class="swatch-row">
            ${WINDOW_STYLES.map((w) => `<button type="button" class="swatch-chip ${h.windowStyle === w.id ? 'active' : ''}" data-style-key="windowStyle" data-style-val="${w.id}">${esc(w.label)}</button>`).join('')}
          </div>

          <div class="section-mini-title">🧶 Warna Karpet</div>
          <div class="swatch-row">
            ${RUG_COLORS.map((c) => `<button type="button" class="swatch-btn ${h.rugColor === c.id ? 'active' : ''}" style="background:${c.id}" title="${esc(c.label)}" data-style-key="rugColor" data-style-val="${c.id}"></button>`).join('')}
          </div>
        `,
        'green'
      );

      body.querySelectorAll('[data-theme-id]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const res = this.engine.applyDesignTheme(btn.getAttribute('data-theme-id'));
          if (this.callbacks.onToast) this.callbacks.onToast(res.message, 'good');
          if (onStyleApplied) onStyleApplied(this.engine.state.home);
          if (this.callbacks.onSyncScene) this.callbacks.onSyncScene();
          render();
        });
      });

      body.querySelectorAll('[data-style-key]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const key = btn.getAttribute('data-style-key');
          const val = btn.getAttribute('data-style-val');
          this.engine.updateHomeStyle({ [key]: val });
          if (onStyleApplied) onStyleApplied(this.engine.state.home);
          if (this.callbacks.onSyncScene) this.callbacks.onSyncScene();
          render();
        });
      });
    };
    render();
  }

  playSleepTransition(onComplete) {
    let overlay = document.getElementById('sleep-overlay');
    if (!overlay) {
      overlay = document.createElement('div');
      overlay.id = 'sleep-overlay';
      overlay.innerHTML = `<div class="sleep-card"><div class="sleep-ico">🌙</div><div class="sleep-text">Beristirahat hingga pagi...</div></div>`;
      document.body.appendChild(overlay);
    }
    const ico = overlay.querySelector('.sleep-ico');
    const txt = overlay.querySelector('.sleep-text');
    ico.textContent = '🌙';
    txt.textContent = 'Beristirahat hingga pagi...';
    overlay.classList.add('active');

    setTimeout(() => {
      if (onComplete) onComplete();
      ico.textContent = '🌅';
      txt.textContent = `Selamat pagi, Hari ke-${this.engine.state.day}!`;
      audio.play('morning_rooster');
      setTimeout(() => {
        overlay.classList.remove('active');
      }, 650);
    }, 620);
  }
}
