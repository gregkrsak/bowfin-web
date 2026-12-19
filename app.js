(function () {
      'use strict';

      // ---------- Data ----------
      const CANONICAL_BATTERY_TEXT = [
        '// This example models a battery whose charge is a percentage from 0 through 100.',
        '// A consumption request must not exceed the stored charge, and the verifier',
        '// proves the exact amount remaining under that precondition.',
        '',
        '// Charge values use a percentage domain from 0 through 100.',
        'type Percent = range 0..100;',
        '',
        '// A battery records its remaining charge in that bounded domain.',
        'record Battery {',
        '    charge: Percent',
        '}',
        '',
        '// Reduce the recorded charge by an amount already available.',
        'verified function consume(battery: &mutable Battery, amount: Percent)',
        '    requires amount <= battery.charge',
        '    ensures battery.charge == old(battery.charge) - amount',
        '{',
        '    battery.charge -= amount;',
        '}'
      ].join('\n');

      const BATTERY_PARTS = {
        percent: {
          title: '1. Domain Range Type — type Percent = range 0..100;',
          desc: 'Instead of using a raw integer and hoping nobody passes -5 or 140, you teach the compiler what a valid percentage actually is. Anything outside 0..100 is impossible for a Percent value.'
        },
        record: {
          title: '2. Bounded Record — record Battery { charge: Percent }',
          desc: 'Every Battery carries that domain guarantee inside its field type. You do not need defensive runtime checks scattered across every caller.'
        },
        contract: {
          title: '3. First-Class Contract — verified function + requires / ensures',
          desc: 'Marking a function verified asks the compiler to prove two things statically: callers must supply an amount that fits within battery.charge, and the body must leave exactly old(battery.charge) - amount behind.'
        },
        body: {
          title: '4. Ordinary Systems Code — battery.charge -= amount;',
          desc: 'Inside the body, you write clean, direct systems code. Because the precondition guarantees amount <= battery.charge, subtraction can never underflow out of 0..100.'
        }
      };

      const ASSURANCE_RUNGS = {
        safe: {
          color: 'var(--accent-cyan)',
          title: 'SAFE — Ownership + Memory Safety',
          desc: 'Every ordinary Bowfin function starts here: single-owner moves, path-sensitive borrows, domain range types, and deterministic cleanup with zero garbage collector.'
        },
        checked: {
          color: 'var(--accent-blue)',
          title: 'CHECKED — Contracts Enforced',
          desc: 'Add requires and ensures contracts where invariants matter, enforcing them cleanly at runtime boundaries without paying full formal-proof ceremony up front.'
        },
        verified: {
          color: 'var(--accent-violet)',
          title: 'VERIFIED — Static Proof',
          desc: 'Shown on the right in examples/battery.bow: the verifier proves requires and ensures before the binary ever runs, rejecting invalid callers at compile time.'
        }
      };

      const OS_GUIDES = {
        mac: {
          name: 'macOS',
          keys: ['⌘ Command', 'Space'],
          instructions: 'Press <strong>⌘ Command + Space</strong> to open Spotlight, type <code class="font-mono text-xs px-1.5 py-0.5 rounded" style="background-color: var(--bg-surface-solid);">Terminal</code>, and press <strong>Return</strong>.',
          heading: 'Install Bowfin on macOS',
          plain: 'Paste this one line into your terminal and press Return. It downloads the standalone <code class="font-mono text-xs">bowfin</code> program straight onto your computer—no zip files or archives to unpack.',
          cmd: 'curl -fsSL https://bowfin-lang.com/install.sh | sh',
          note: '<strong style="color: var(--accent-amber);">Prototype heads-up:</strong> The one-line standalone installer (<code class="font-mono text-xs">install.sh</code>) is tracked in <a href="https://github.com/gregkrsak/bowfin/issues/168" target="_blank" rel="noopener noreferrer" class="underline" style="color: var(--accent-cyan);">GitHub Issue #168</a>. To build today\'s <code class="font-mono text-xs">0.0.1</code> compiler from source right now, open the fallback box below.',
          showFallback: true
        },
        linux: {
          name: 'Linux',
          keys: ['Ctrl', 'Alt', 'T'],
          instructions: 'Press <strong>Ctrl + Alt + T</strong> (or open <strong>Terminal</strong> from your applications menu).',
          heading: 'Install Bowfin on Linux',
          plain: 'Paste this one line into your terminal and press Enter. It downloads the standalone <code class="font-mono text-xs">bowfin</code> program straight into your user bin folder—no archive files to extract.',
          cmd: 'curl -fsSL https://bowfin-lang.com/install.sh | sh',
          note: '<strong style="color: var(--accent-amber);">Prototype heads-up:</strong> Standalone Linux x86-64 binaries via <code class="font-mono text-xs">install.sh</code> are tracked in <a href="https://github.com/gregkrsak/bowfin/issues/168" target="_blank" rel="noopener noreferrer" class="underline" style="color: var(--accent-cyan);">GitHub Issue #168</a>. To build today\'s <code class="font-mono text-xs">0.0.1</code> compiler from source right now, open the fallback box below.',
          showFallback: true
        },
        windows: {
          name: 'Windows',
          keys: ['⊞ Win'],
          instructions: 'Press the <strong>Windows</strong> key, type <code class="font-mono text-xs px-1.5 py-0.5 rounded" style="background-color: var(--bg-surface-solid);">Terminal</code> (or <code class="font-mono text-xs px-1.5 py-0.5 rounded" style="background-color: var(--bg-surface-solid);">PowerShell</code>), and press <strong>Enter</strong>.',
          heading: 'Install Bowfin on Windows',
          plain: 'Paste this command into Windows Terminal (requires <a href="https://rustup.rs" target="_blank" rel="noopener noreferrer" class="underline" style="color: var(--accent-cyan);">Rust</a> installed once). It compiles <code class="font-mono text-xs">bowfin.exe</code> cleanly on your own machine.',
          cmd: 'cargo install --git https://github.com/gregkrsak/bowfin --locked',
          note: '<strong style="color: var(--accent-amber);">Why Windows builds locally right now:</strong> Unsigned Windows downloads trigger scary SmartScreen warnings for first-time users. Building locally with <code class="font-mono text-xs">cargo install</code> avoids false-positive security popups until Bowfin ships signed Windows releases.',
          showFallback: false
        }
      };

      const RUST_CARDS = [
        {
          category: 'transfers',
          tag: 'Transfers Directly',
          title: 'Ownership & single-owner moves',
          body: 'Values have a clear owner, move semantics prevent use-after-move, and cleanup runs deterministically without a garbage collector.'
        },
        {
          category: 'transfers',
          tag: 'Transfers Directly',
          title: 'Shared & mutable borrowing',
          body: 'Path-sensitive shared and exclusive mutable borrows (&T and &mutable T) enforce aliasing rules statically before execution.'
        },
        {
          category: 'transfers',
          tag: 'Transfers Directly',
          title: 'Explicit Result error handling',
          body: 'Recoverable failures travel in Result values that must be handled or propagated—no hidden exceptions.'
        },
        {
          category: 'transfers',
          tag: 'Transfers Directly',
          title: 'Systems-grade explicitness',
          body: 'No hidden runtime, no implicit heap allocations behind your back, and clear diagnostics when a rule is violated.'
        },
        {
          category: 'different',
          tag: 'Different by Design',
          title: 'First-class range domain types',
          body: 'Instead of hand-rolling newtype wrappers and TryFrom boilerplate, write type Percent = range 0..100; and let the compiler track the domain.'
        },
        {
          category: 'different',
          tag: 'Different by Design',
          title: 'Built-in contracts & safe → verified',
          body: 'Preconditions (requires) and postconditions (ensures) are part of the core language—not external macros or bolt-on crates.'
        },
        {
          category: 'different',
          tag: 'Different by Design',
          title: 'Explicit effect upper bounds',
          body: 'Functions declare the effects they may perform so pure, non-allocating, and resource-free boundaries stay auditable in the signature.'
        },
        {
          category: 'different',
          tag: 'Different by Design',
          title: 'Visible trust boundaries',
          body: 'Bowfin explicitly separates known, proved, trusted, and unsafe claims—so you always know where mechanical proof stops and human trust begins.'
        }
      ];

      const TARGETS = [
        {
          num: 1,
          triple: 'x86_64-unknown-linux-gnu',
          category: 'hosted',
          status: 'Active Proving Ground (Stage N2A)',
          shortRole: 'Hosted Linux baseline',
          axis: '64-bit ELF, System V AMD64 ABI. Active proving ground for BED-038 dual backends (Direct LLVM via pinned llc-18 + Restricted C17 via GNU gcc) under 3-way parity with the reference interpreter.',
          ci: 'Native Linux host (pinned toolchain)'
        },
        {
          num: 2,
          triple: 'x86_64-pc-windows-gnu',
          category: 'hosted',
          status: 'Planned Hosted Target',
          shortRole: 'Hosted Windows native platform',
          axis: 'Holds the x86-64 ISA constant while flipping ABI, object format, and unwind model (System V/ELF to Win64/PE-COFF), isolating the multi-target seam while keeping Direct LLVM and C/GCC aligned.',
          ci: 'Windows host / MinGW-w64 cross-toolchain'
        },
        {
          num: 3,
          triple: 'thumbv7em-none-eabihf',
          category: 'freestanding',
          status: 'First Bare-Metal Target',
          shortRole: 'ARM Cortex-M4F / M7F',
          axis: 'First freestanding profile: 32-bit pointers, hard-float ABI, no OS or default allocator, static stack/flash/RAM budgets, startup, linker maps, and MMIO/interrupt boundaries.',
          ci: 'arm-none-eabi-gcc + LLVM, QEMU / Renode, commodity Cortex-M hardware'
        },
        {
          num: 4,
          triple: 'aarch64-unknown-linux-gnu',
          category: 'hosted',
          status: 'Planned 64-bit ARM Target',
          shortRole: 'ARM64 Linux',
          axis: 'First 64-bit non-x86 hosted target; covers modern servers, SBCs, flight computers, and future seL4 foundations, and validates weak memory ordering once concurrency arrives.',
          ci: 'Native ARM64 Linux or qemu-aarch64 / qemu-system-aarch64'
        },
        {
          num: 5,
          triple: 'riscv32imac-unknown-none-elf',
          category: 'freestanding',
          status: 'Planned Open-ISA Bare Metal',
          shortRole: 'RV32 bare metal',
          axis: 'Open-ISA 32-bit freestanding target; proves Bowfin\'s freestanding layer is genuinely target-independent and not ARM-specific.',
          ci: 'riscv32 GCC + LLVM, qemu-system-riscv32 / Renode, commodity RV32 MCUs'
        },
        {
          num: 6,
          triple: 'SPARC V8 / LEON',
          category: 'aerospace',
          status: 'Planned Aerospace Heritage',
          shortRole: 'LEON3 / LEON4 spaceflight',
          axis: 'Big-endian, strict-alignment, radiation-hardened spaceflight lineage (bare-metal or RTEMS). C/GCC (sparc-gaisler-elf-gcc / sparc-rtems-gcc) is expected to lead where upstream 32-bit SPARC LLVM is thin.',
          ci: 'qemu-system-sparc -M leon3_generic, RTEMS SIS, optional GRLIB FPGA soft-core'
        },
        {
          num: 7,
          triple: 'RV64 / HPSC',
          category: 'aerospace',
          status: 'Planned Next-Gen Spaceflight',
          shortRole: '64-bit RISC-V / PIC64-HPSC',
          axis: '64-bit RISC-V freestanding / RTEMS profile (riscv64gc baseline) aligned to NASA/Microchip High-Performance Spaceflight Computing (PIC64-HPSC / SiFive X280 ISA baseline).',
          ci: 'qemu-system-riscv64 (-machine virt), optional open RV64 FPGA/SBC; physical HPSC BSP remains partner-hardware-dependent'
        }
      ];

      // ---------- State ----------
      let currentView = 'home';
      let currentOs = 'mac';
      let currentRustFilter = 'all';
      let currentTargetFilter = 'all';
      let selectedTargetNum = 1;
      let firstProgramAmount = 50;
      let toastTimer = null;

      // ---------- Utilities ----------
      function showToast(message) {
        const el = document.getElementById('toast');
        if (!el) return;
        el.textContent = message;
        el.classList.remove('opacity-0', 'translate-y-2');
        el.classList.add('opacity-100', 'translate-y-0');
        if (toastTimer) clearTimeout(toastTimer);
        toastTimer = setTimeout(function () {
          el.classList.remove('opacity-100', 'translate-y-0');
          el.classList.add('opacity-0', 'translate-y-2');
        }, 2100);
      }

      function copyText(text, label) {
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(text).then(function () {
            showToast(label || 'Copied to clipboard');
          }).catch(function () {
            fallbackCopy(text, label);
          });
        } else {
          fallbackCopy(text, label);
        }
      }

      function fallbackCopy(text, label) {
        const ta = document.createElement('textarea');
        ta.value = text;
        ta.setAttribute('readonly', '');
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        try {
          document.execCommand('copy');
          showToast(label || 'Copied to clipboard');
        } catch (err) {
          showToast('Copy failed — please select text manually');
        }
        document.body.removeChild(ta);
      }

      // ---------- Navigation ----------
      function setView(viewName) {
        currentView = viewName;
        document.querySelectorAll('.view-section').forEach(function (sec) {
          sec.classList.toggle('active', sec.id === 'view-' + viewName);
        });
        document.querySelectorAll('[data-nav]').forEach(function (btn) {
          const isMatch = btn.getAttribute('data-nav') === viewName;
          btn.classList.toggle('active', isMatch);
          btn.style.color = isMatch ? 'var(--accent-cyan)' : 'var(--text-secondary)';
        });
        const drawer = document.getElementById('mobile-nav-drawer');
        const menuBtn = document.getElementById('mobile-menu-btn');
        if (drawer && !drawer.classList.contains('hidden')) {
          drawer.classList.add('hidden');
          if (menuBtn) menuBtn.setAttribute('aria-expanded', 'false');
        }
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }

      document.querySelectorAll('[data-nav]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          setView(btn.getAttribute('data-nav'));
        });
      });

      document.getElementById('brand-home-btn').addEventListener('click', function () {
        setView('home');
      });

      document.getElementById('mobile-menu-btn').addEventListener('click', function () {
        const drawer = document.getElementById('mobile-nav-drawer');
        const isHidden = drawer.classList.toggle('hidden');
        this.setAttribute('aria-expanded', String(!isHidden));
      });

      document.getElementById('hero-start-btn').addEventListener('click', function () {
        setView('start');
      });

      document.getElementById('horizon-start-btn').addEventListener('click', function () {
        setView('start');
      });

      document.getElementById('hero-explore-btn').addEventListener('click', function () {
        const target = document.getElementById('explore-section');
        if (target) target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      });

      document.getElementById('home-to-rust-btn').addEventListener('click', function () {
        setView('rust');
      });

      document.getElementById('home-to-roadmap-btn').addEventListener('click', function () {
        setView('roadmap');
      });

      // ---------- Theme Toggle ----------
      function applyTheme(isDark) {
        document.documentElement.classList.toggle('dark', isDark);
        document.getElementById('theme-icon').textContent = isDark ? '☀' : '☾';
        document.getElementById('theme-label').textContent = isDark ? 'Light' : 'Dark';
        try {
          localStorage.setItem('bowfin-theme', isDark ? 'dark' : 'light');
        } catch (e) { /* ignore storage limits */ }
      }

      document.getElementById('theme-toggle-btn').addEventListener('click', function () {
        applyTheme(!document.documentElement.classList.contains('dark'));
      });

      try {
        const savedTheme = localStorage.getItem('bowfin-theme');
        if (savedTheme === 'light') applyTheme(false);
      } catch (e) { /* default dark */ }

      // ---------- Home: Assurance Levels Ladder ----------
      function selectAssuranceRung(rungKey) {
        const info = ASSURANCE_RUNGS[rungKey];
        if (!info) return;
        document.querySelectorAll('.assurance-node').forEach(function (node) {
          node.classList.toggle('active-rung', node.getAttribute('data-rung') === rungKey);
        });
        const t = document.getElementById('rung-detail-title');
        const d = document.getElementById('rung-detail-desc');
        t.style.color = info.color;
        t.textContent = info.title;
        d.textContent = info.desc;
      }

      document.querySelectorAll('.assurance-node').forEach(function (node) {
        node.addEventListener('click', function () {
          selectAssuranceRung(node.getAttribute('data-rung'));
        });
      });

      // ---------- Home: Battery Explorer & Verifier Simulator ----------
      function selectBatteryPart(partKey) {
        const info = BATTERY_PARTS[partKey];
        if (!info) return;
        document.getElementById('part-title').textContent = info.title;
        document.getElementById('part-desc').textContent = info.desc;

        document.querySelectorAll('#battery-code-display .code-line.interactive').forEach(function (line) {
          line.classList.toggle('active-group', line.getAttribute('data-part') === partKey);
        });
        document.querySelectorAll('.part-pill').forEach(function (pill) {
          const active = pill.getAttribute('data-part') === partKey;
          pill.style.borderColor = active ? '#42DEEE' : 'var(--border-hairline)';
          pill.style.backgroundColor = active ? 'rgba(66,222,238,0.14)' : 'transparent';
          pill.style.color = active ? 'var(--accent-cyan)' : 'var(--text-secondary)';
        });
      }

      document.querySelectorAll('.part-pill').forEach(function (pill) {
        pill.addEventListener('click', function () {
          selectBatteryPart(pill.getAttribute('data-part'));
        });
      });

      document.querySelectorAll('#battery-code-display .code-line.interactive').forEach(function (line) {
        line.addEventListener('click', function () {
          selectBatteryPart(line.getAttribute('data-part'));
        });
      });

      document.getElementById('copy-battery-btn').addEventListener('click', function () {
        copyText(CANONICAL_BATTERY_TEXT, 'Copied examples/battery.bow');
      });

      function updateVerifierSim() {
        const charge = Number(document.getElementById('slider-charge').value);
        const amount = Number(document.getElementById('slider-amount').value);
        document.getElementById('val-charge').textContent = charge + '%';
        document.getElementById('val-amount').textContent = amount + '%';
        document.getElementById('call-charge').textContent = String(charge);
        document.getElementById('call-amount').textContent = String(amount);

        const box = document.getElementById('verify-output-box');
        const badge = document.getElementById('verify-status-badge');
        const diag = document.getElementById('verify-diagnostic');

        if (amount <= charge) {
          const remaining = charge - amount;
          box.style.backgroundColor = '#0D1B1E';
          box.style.borderColor = '#1F5B66';
          box.style.color = '#CCF4F9';
          badge.style.backgroundColor = 'rgba(66, 222, 238, 0.18)';
          badge.style.color = '#42DEEE';
          badge.textContent = '✓ VERIFIED BEFORE RUNTIME';
          diag.textContent =
            'ok: precondition established\n\n' +
            'checked:\n' +
            '    ' + amount + ' <= ' + charge + ' is true\n\n' +
            'proved postcondition:\n' +
            '    battery.charge == ' + remaining + ' (within Percent 0..100)';
        } else {
          box.style.backgroundColor = '#1A1116';
          box.style.borderColor = '#6B2D3E';
          box.style.color = '#F7D5DC';
          badge.style.backgroundColor = 'rgba(244, 63, 94, 0.2)';
          badge.style.color = '#FDA4AF';
          badge.textContent = '✕ REJECTED BEFORE RUNTIME';
          diag.textContent =
            'error: precondition cannot be established\n\n' +
            'required:\n' +
            '    amount <= battery.charge\n\n' +
            'known:\n' +
            '    amount == ' + amount + '\n' +
            '    battery.charge == ' + charge + '\n\n' +
            amount + ' <= ' + charge + ' is false';
        }
      }

      document.getElementById('slider-charge').addEventListener('input', updateVerifierSim);
      document.getElementById('slider-amount').addEventListener('input', updateVerifierSim);
      document.getElementById('preset-ok-btn').addEventListener('click', function () {
        document.getElementById('slider-charge').value = '80';
        document.getElementById('slider-amount').value = '50';
        updateVerifierSim();
      });
      document.getElementById('preset-fail-btn').addEventListener('click', function () {
        document.getElementById('slider-charge').value = '80';
        document.getElementById('slider-amount').value = '90';
        updateVerifierSim();
      });

      // ---------- Start in 5 Minutes: OS Switcher & Copy ----------
      function renderOs(osKey) {
        currentOs = osKey;
        const g = OS_GUIDES[osKey];
        if (!g) return;

        document.querySelectorAll('.os-tab-btn').forEach(function (btn) {
          const active = btn.getAttribute('data-os') === osKey;
          btn.setAttribute('aria-selected', String(active));
          btn.style.backgroundColor = active ? '#42DEEE' : 'transparent';
          btn.style.color = active ? '#081016' : 'var(--text-secondary)';
        });

        document.getElementById('os-name-inline').textContent = g.name;
        const keysEl = document.getElementById('terminal-keys');
        keysEl.innerHTML = g.keys.map(function (k) {
          return '<span class="kbd-cap">' + k + '</span>';
        }).join('<span class="text-xs font-mono" style="color: var(--text-muted);">+</span>');

        document.getElementById('terminal-instructions').innerHTML = g.instructions;
        document.getElementById('install-heading').textContent = g.heading;
        document.getElementById('install-plain-english').innerHTML = g.plain;
        document.getElementById('install-cmd-text').textContent = g.cmd;
        document.getElementById('install-honest-note').innerHTML = g.note;

        const fallbackWrap = document.getElementById('source-fallback-wrapper');
        fallbackWrap.classList.toggle('hidden', !g.showFallback);
      }

      document.querySelectorAll('.os-tab-btn').forEach(function (btn) {
        btn.addEventListener('click', function () {
          renderOs(btn.getAttribute('data-os'));
        });
      });

      document.getElementById('copy-install-btn').addEventListener('click', function () {
        copyText(OS_GUIDES[currentOs].cmd, 'Copied install command');
      });

      document.getElementById('toggle-source-fallback').addEventListener('click', function () {
        const panel = document.getElementById('source-fallback-panel');
        const hidden = panel.classList.toggle('hidden');
        this.setAttribute('aria-expanded', String(!hidden));
        document.getElementById('fallback-arrow').textContent = hidden ? '▸' : '▾';
      });

      document.getElementById('copy-source-btn').addEventListener('click', function () {
        copyText('cargo install --git https://github.com/gregkrsak/bowfin --locked', 'Copied source build command');
      });

      function getFirstProgramText() {
        return [
          'type Percent = range 0..100;',
          '',
          'record Battery { charge: Percent }',
          '',
          'verified function consume(battery: &mutable Battery, amount: Percent)',
          '    requires amount <= battery.charge',
          '    ensures battery.charge == old(battery.charge) - amount',
          '{',
          '    battery.charge -= amount;',
          '}',
          '',
          'let mutable battery = Battery { charge: 80 };',
          'consume(&mutable battery, ' + firstProgramAmount + ');'
        ].join('\n');
      }

      document.getElementById('copy-first-btn').addEventListener('click', function () {
        copyText(getFirstProgramText(), 'Copied first.bow');
      });

      document.getElementById('copy-verify-cmd-btn').addEventListener('click', function () {
        copyText('bowfin verify first.bow', 'Copied bowfin verify first.bow');
      });

      function setFirstPreview(amount) {
        firstProgramAmount = amount;
        document.getElementById('first-prog-amount').textContent = String(amount);
        const okBtn = document.getElementById('first-try-ok');
        const failBtn = document.getElementById('first-try-fail');
        const out = document.getElementById('first-output-preview');

        if (amount === 50) {
          okBtn.style.backgroundColor = 'rgba(66,222,238,0.16)';
          okBtn.style.color = 'var(--accent-cyan)';
          okBtn.style.borderColor = 'rgba(66,222,238,0.4)';
          failBtn.style.backgroundColor = 'transparent';
          failBtn.style.color = 'var(--text-secondary)';
          failBtn.style.borderColor = 'var(--border-hairline)';
          out.style.backgroundColor = '#0D1B1E';
          out.style.borderColor = '#1F5B66';
          out.style.color = '#CCF4F9';
          out.textContent = '✓ verified: consume (precondition satisfied: 50 <= 80; postcondition proved: battery.charge == 30)';
        } else {
          failBtn.style.backgroundColor = 'rgba(244,63,94,0.16)';
          failBtn.style.color = '#FDA4AF';
          failBtn.style.borderColor = 'rgba(244,63,94,0.45)';
          okBtn.style.backgroundColor = 'transparent';
          okBtn.style.color = 'var(--text-secondary)';
          okBtn.style.borderColor = 'var(--border-hairline)';
          out.style.backgroundColor = '#1A1116';
          out.style.borderColor = '#6B2D3E';
          out.style.color = '#F7D5DC';
          out.textContent = '✕ error: precondition cannot be established — 90 <= 80 is false (caught before the program ever runs)';
        }
      }

      document.getElementById('first-try-ok').addEventListener('click', function () { setFirstPreview(50); });
      document.getElementById('first-try-fail').addEventListener('click', function () { setFirstPreview(90); });

      // ---------- From Rust: BD-014 Spelling Toggle & Cards ----------
      function setSpellingMode(mode) {
        const isCanon = mode === 'canonical';
        const canonBtn = document.getElementById('spell-canonical-btn');
        const aliasBtn = document.getElementById('spell-alias-btn');
        const codeBlock = document.getElementById('bd014-code-block');
        const caption = document.getElementById('bd014-caption');

        canonBtn.style.backgroundColor = isCanon ? '#42DEEE' : 'transparent';
        canonBtn.style.color = isCanon ? '#081016' : 'var(--text-secondary)';
        aliasBtn.style.backgroundColor = !isCanon ? '#C0A2FF' : 'transparent';
        aliasBtn.style.color = !isCanon ? '#081016' : 'var(--text-secondary)';

        if (isCanon) {
          codeBlock.innerHTML =
            '<span class="tok-kw">public</span> <span class="tok-kw">constant</span> MAX_CHARGE: <span class="tok-type">Percent</span> = <span class="tok-num">100</span>;\n\n' +
            '<span class="tok-kw">public</span> <span class="tok-contract">verified</span> <span class="tok-kw">function</span> <span class="tok-fn">drain</span>(battery: &amp;<span class="tok-kw">mutable</span> <span class="tok-type">Battery</span>, amount: <span class="tok-type">Percent</span>)\n' +
            '    <span class="tok-contract">requires</span> amount &lt;= battery.charge\n' +
            '    <span class="tok-contract">ensures</span> battery.charge == <span class="tok-fn">old</span>(battery.charge) - amount\n' +
            '{\n' +
            '    battery.charge -= amount;\n' +
            '}';
          caption.innerHTML = 'Showing <strong>Canonical Bowfin</strong>: zero files in <code class="font-mono">examples/*.bow</code> use abbreviated keywords.';
        } else {
          codeBlock.innerHTML =
            '<span class="tok-kw">pub</span> <span class="tok-kw">const</span> MAX_CHARGE: <span class="tok-type">Percent</span> = <span class="tok-num">100</span>;\n\n' +
            '<span class="tok-kw">pub</span> <span class="tok-contract">verified</span> <span class="tok-kw">fn</span> <span class="tok-fn">drain</span>(battery: &amp;<span class="tok-kw">mut</span> <span class="tok-type">Battery</span>, amount: <span class="tok-type">Percent</span>)\n' +
            '    <span class="tok-contract">requires</span> amount &lt;= battery.charge\n' +
            '    <span class="tok-contract">ensures</span> battery.charge == <span class="tok-fn">old</span>(battery.charge) - amount\n' +
            '{\n' +
            '    battery.charge -= amount;\n' +
            '}';
          caption.innerHTML = 'Showing <strong>Rust-Style Aliases</strong>: identical AST and semantics under amended BD-014 for smooth muscle memory.';
        }
      }

      document.getElementById('spell-canonical-btn').addEventListener('click', function () { setSpellingMode('canonical'); });
      document.getElementById('spell-alias-btn').addEventListener('click', function () { setSpellingMode('alias'); });

      function renderRustCards(filter) {
        currentRustFilter = filter;
        document.querySelectorAll('.rust-filter-btn').forEach(function (btn) {
          const active = btn.getAttribute('data-rust-filter') === filter;
          btn.style.backgroundColor = active ? '#42DEEE' : 'transparent';
          btn.style.color = active ? '#081016' : 'var(--text-secondary)';
          btn.style.borderColor = active ? '#42DEEE' : 'var(--border-hairline)';
        });

        const grid = document.getElementById('rust-cards-grid');
        const items = RUST_CARDS.filter(function (c) {
          return filter === 'all' || c.category === filter;
        });

        grid.innerHTML = items.map(function (c) {
          const badgeColor = c.category === 'transfers' ? 'var(--accent-cyan)' : 'var(--accent-violet)';
          const badgeBg = c.category === 'transfers' ? 'rgba(66,222,238,0.12)' : 'rgba(192,162,255,0.14)';
          return (
            '<div class="surface-card rounded-2xl p-5 space-y-2.5">' +
              '<span class="inline-block px-2.5 py-0.5 rounded-md text-[11px] font-mono font-semibold" style="background-color:' + badgeBg + '; color:' + badgeColor + ';">' + c.tag + '</span>' +
              '<h3 class="font-bold text-base" style="color: var(--text-primary);">' + c.title + '</h3>' +
              '<p class="text-sm leading-relaxed" style="color: var(--text-secondary);">' + c.body + '</p>' +
            '</div>'
          );
        }).join('');
      }

      document.querySelectorAll('.rust-filter-btn').forEach(function (btn) {
        btn.addEventListener('click', function () {
          renderRustCards(btn.getAttribute('data-rust-filter'));
        });
      });

      // ---------- Roadmap: 7-Target Progression ----------
      function renderTargets(filter) {
        currentTargetFilter = filter;
        document.querySelectorAll('.target-filter-btn').forEach(function (btn) {
          const active = btn.getAttribute('data-target-filter') === filter;
          btn.style.backgroundColor = active ? '#42DEEE' : 'transparent';
          btn.style.color = active ? '#081016' : 'var(--text-secondary)';
          btn.style.borderColor = active ? '#42DEEE' : 'var(--border-hairline)';
        });

        const filtered = TARGETS.filter(function (t) {
          return filter === 'all' || t.category === filter;
        });

        if (!filtered.some(function (t) { return t.num === selectedTargetNum; }) && filtered.length > 0) {
          selectedTargetNum = filtered[0].num;
        }

        const listEl = document.getElementById('targets-list');
        listEl.innerHTML = filtered.map(function (t) {
          const isSel = t.num === selectedTargetNum;
          const borderCol = isSel ? '#42DEEE' : 'var(--border-hairline)';
          const pillColor = t.num === 1 ? 'var(--accent-cyan)' : (t.category === 'aerospace' ? 'var(--accent-amber)' : 'var(--accent-blue)');
          return (
            '<button type="button" data-target-num="' + t.num + '" class="target-row-btn w-full text-left surface-card rounded-xl p-4 transition-all flex items-center justify-between gap-4" style="border-color:' + borderCol + '; box-shadow:' + (isSel ? '0 0 0 1px #42DEEE' : 'none') + ';">' +
              '<div class="flex items-center gap-3.5 min-w-0">' +
                '<span class="w-8 h-8 shrink-0 rounded-lg flex items-center justify-center font-mono text-xs font-bold" style="background-color: var(--bg-elevated); color:' + pillColor + ';">#' + t.num + '</span>' +
                '<div class="min-w-0">' +
                  '<div class="font-mono text-sm font-semibold truncate" style="color: var(--text-primary);">' + t.triple + '</div>' +
                  '<div class="text-xs mt-0.5 truncate" style="color: var(--text-muted);">' + t.shortRole + '</div>' +
                '</div>' +
              '</div>' +
              '<span class="shrink-0 text-[11px] font-mono px-2.5 py-1 rounded-md hidden sm:inline-block" style="background-color: var(--bg-elevated); color:' + pillColor + ';">' + t.category + '</span>' +
            '</button>'
          );
        }).join('');

        listEl.querySelectorAll('.target-row-btn').forEach(function (btn) {
          btn.addEventListener('click', function () {
            selectedTargetNum = Number(btn.getAttribute('data-target-num'));
            renderTargets(currentTargetFilter);
          });
        });

        renderTargetDetail();
      }

      function renderTargetDetail() {
        const t = TARGETS.find(function (item) { return item.num === selectedTargetNum; }) || TARGETS[0];
        const card = document.getElementById('target-detail-card');
        const accent = t.num === 1 ? 'var(--accent-cyan)' : (t.category === 'aerospace' ? 'var(--accent-amber)' : 'var(--accent-blue)');
        card.innerHTML =
          '<div class="flex items-center justify-between gap-2">' +
            '<span class="text-xs font-mono uppercase tracking-wider font-semibold" style="color:' + accent + ';">Target #' + t.num + ' · ' + t.category + '</span>' +
            '<span class="text-[11px] font-mono px-2.5 py-0.5 rounded-full border" style="border-color: var(--border-strong); color: var(--text-secondary);">' + t.status + '</span>' +
          '</div>' +
          '<div>' +
            '<h3 class="font-mono text-lg font-bold break-all" style="color: var(--text-primary);">' + t.triple + '</h3>' +
            '<div class="text-sm font-medium mt-0.5" style="color: var(--text-secondary);">' + t.shortRole + '</div>' +
          '</div>' +
          '<div class="space-y-1.5 pt-2 border-t" style="border-color: var(--border-hairline);">' +
            '<div class="text-[11px] font-mono uppercase tracking-wider" style="color: var(--text-muted);">Architectural Axis</div>' +
            '<p class="text-sm leading-relaxed" style="color: var(--text-secondary);">' + t.axis + '</p>' +
          '</div>' +
          '<div class="space-y-1.5 pt-2 border-t" style="border-color: var(--border-hairline);">' +
            '<div class="text-[11px] font-mono uppercase tracking-wider" style="color: var(--text-muted);">Primary Open CI / Validation Route</div>' +
            '<p class="text-xs font-mono leading-relaxed" style="color: var(--text-primary);">' + t.ci + '</p>' +
          '</div>';
      }

      document.querySelectorAll('.target-filter-btn').forEach(function (btn) {
        btn.addEventListener('click', function () {
          renderTargets(btn.getAttribute('data-target-filter'));
        });
      });

      // ---------- Initial Render ----------
      updateVerifierSim();
      renderOs('mac');
      renderRustCards('all');
      renderTargets('all');
    })();
