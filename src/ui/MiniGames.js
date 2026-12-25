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
  TRAITS
} from '../data/content.js';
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
    const body = this._openShell(
      'Arena Mini-Game Seru',
      'Asah ketelitian membaca, menyimak audio, dan psikologi Peternak Nusantara',
      `
        <div class="modal-grid">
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
            <strong>Cerita & Dilema Psikologi</strong>
            <p>Pahami perasaan Ayam, Sapi, dan Kerbau serta pelajari kosakata baru.</p>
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
            <em>+${c.xp} XP & dampak psikologi tercatat di Jurnal.</em>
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

  openPsychJournal() {
    this.engine.state.missions.checkedJournal = true;
    this.engine.save();
    const s = this.engine.state;
    const lvlInfo = this.engine.getLevelInfo();
    const psychRows = [
      ['Empati terhadap Ternak', s.psychology.empati, '#2b9348'],
      ['Ketelitian Membaca Label', s.psychology.ketelitian, '#1e5631'],
      ['Keputusan Kritis', s.psychology.keputusan, '#c97a16'],
      ['Regulasi Emosi Saat Darurat', s.psychology.regulasiEmosi, '#2a7f9e']
    ];

    this._openShell(
      'Psikologi & Literasi Peternak',
      `${lvlInfo.badge} Level ${s.level}: ${lvlInfo.title} — ${lvlInfo.psychStage}`,
      `
        <div class="care-tip">
          <strong>Misi Saat Ini:</strong> ${esc(this.engine.getActiveMission())}
        </div>

        <div class="metric-grid">
          ${psychRows.map(([label, val, col]) => `
            <div class="metric-box">
              <div class="metric-head"><span>${esc(label)}</span><span>${val}/100</span></div>
              <div class="metric-bar"><i style="width:${val}%;background:${col};"></i></div>
            </div>
          `).join('')}
        </div>

        <div class="care-tip">
          <strong>Capaian Literasi Bahasa Indonesia:</strong><br/>
          Skor Membaca Label: <b>${s.literacy.membacaSkor}</b> &nbsp;|&nbsp;
          Skor Menyimak Audio: <b>${s.literacy.menyimakSkor}</b> &nbsp;|&nbsp;
          Cerita Psikologi: <b>${s.literacy.ceritaSelesai}</b>
        </div>

        <div>
          <strong style="display:block;font-size:13px;margin-bottom:6px;">5 Tingkatan Psikologi Peternak</strong>
          <div style="display:flex;flex-direction:column;gap:6px;">
            ${LEVELS.map((l) => `
              <div class="stage-row ${s.level >= l.level ? 'unlocked' : ''} ${s.level === l.level ? 'current' : ''}">
                <span style="font-size:20px;">${l.badge}</span>
                <div>
                  <strong style="font-size:13px;">Lv.${l.level} ${esc(l.title)} — ${esc(l.psychStage)}</strong>
                  <div style="font-size:12px;color:var(--ink-muted);">${esc(l.description)}</div>
                </div>
              </div>
            `).join('')}
          </div>
        </div>

        <div>
          <strong style="display:block;font-size:13px;margin-bottom:6px;">Kosakata Baru Dikuasai (${s.literacy.kosakataDikuasai.length})</strong>
          <div style="display:flex;flex-wrap:wrap;gap:6px;">
            ${s.literacy.kosakataDikuasai.length === 0
              ? '<span style="font-size:12px;color:var(--ink-muted);">Belum ada kosakata tercatat. Mainkan Mini-Game untuk mengumpulkannya!</span>'
              : s.literacy.kosakataDikuasai.map((v) => `<span class="vocab-chip"><b>${esc(v.word)}</b>: ${esc(v.meaning)}</span>`).join('')}
          </div>
        </div>

        <div>
          <strong style="display:block;font-size:13px;margin-bottom:6px;">Catatan Harian Peternak</strong>
          <div class="journal-list">
            ${s.journal.slice(0, 12).map((j) => `<div class="journal-item ${j.type}"><b>Hari ${j.day}:</b> ${esc(j.text)}</div>`).join('')}
          </div>
        </div>
      `
    );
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
          <strong style="font-size:17px;color:var(--emerald-dark);display:block;">${esc(levelInfo.psychStage)}</strong>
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
}
