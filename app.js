(function () {
  'use strict';

  // ---------- Constants & Verified Source Data ----------
  const VALID_VIEWS = ['home', 'start', 'rust', 'roadmap'];
  const OS_ORDER = ['mac', 'linux', 'windows'];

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

  const INSTALL_PRIMARY_CMD = [
    'rustup toolchain install 1.80.0',
    'cargo +1.80.0 install --git https://github.com/gregkrsak/bowfin --locked --bin bowfin'
  ].join('\n');

  const INSTALL_CLONE_CMD = [
    'git clone https://github.com/gregkrsak/bowfin.git',
    'cd bowfin',
    'cargo install --locked --path compiler --bin bowfin'
  ].join('\n');

  const OS_GUIDES = {
    mac: {
      name: 'macOS',
      keys: ['⌘ Command', 'Space'],
      instructions: 'Press <strong>⌘ Command + Space</strong> to open Spotlight, type <code class="font-mono text-xs px-1.5 py-0.5 rounded" style="background-color: var(--bg-surface-solid);">Terminal</code>, and press <strong>Return</strong>.',
      heading: 'Install Bowfin 0.0.1 on macOS',
      prereqHtml:
        '<div class="font-semibold" style="color: var(--text-primary);">One-time setup (if you don\'t already have Apple\'s C linker and Rust):</div>' +
        '<ol class="space-y-2">' +
          '<li><strong>1. C linker:</strong> Run <code class="font-mono text-xs px-1.5 py-0.5 rounded" style="background-color: var(--bg-surface-solid);">xcode-select --install</code> (if macOS says Command Line Tools are already installed, you\'re set).</li>' +
          '<li><strong>2. Official Rust manager (<code class="font-mono text-xs">rustup</code>):</strong> Run <code class="font-mono text-xs px-1.5 py-0.5 rounded" style="background-color: var(--bg-surface-solid);">curl --proto \'=https\' --tlsv1.2 -sSf https://sh.rustup.rs | sh</code>, press <strong>Return</strong> for option <code class="font-mono text-xs">1</code>, then put Cargo on your <code class="font-mono text-xs">zsh</code> <code class="font-mono text-xs">PATH</code>: <code class="font-mono text-xs px-1.5 py-0.5 rounded" style="background-color: var(--bg-surface-solid);">echo \'export PATH="$HOME/.cargo/bin:$PATH"\' &gt;&gt; ~/.zshrc &amp;&amp; source ~/.zshrc</code></li>' +
        '</ol>',
      plain: 'Now paste this command to install Bowfin\'s pinned <code class="font-mono text-xs">1.80.0</code> Rust toolchain and build the standalone <code class="font-mono text-xs">bowfin</code> <code class="font-mono text-xs">0.0.1</code> binary (takes 1–3 minutes the first time):',
      cmd: INSTALL_PRIMARY_CMD,
      createHint: 'macOS / Linux terminal paste writes <code class="text-[#CFE7F5]">./first.bow</code> via <code class="text-[#CFE7F5]">cat &lt;&lt; \'EOF\' &gt; first.bow</code>'
    },
    linux: {
      name: 'Linux',
      keys: ['Ctrl', 'Alt', 'T'],
      instructions: 'Press <strong>Ctrl + Alt + T</strong> (or open <strong>Terminal</strong> from your applications menu).',
      heading: 'Install Bowfin 0.0.1 on Linux',
      prereqHtml:
        '<div class="font-semibold" style="color: var(--text-primary);">One-time setup (C linker, Ubuntu/Debian <code class="font-mono text-xs">apt</code> check, and <code class="font-mono text-xs">~/.bashrc</code> <code class="font-mono text-xs">PATH</code>):</div>' +
        '<ol class="space-y-2">' +
          '<li><strong>1. Host C linker &amp; curl:</strong> On Ubuntu/Debian run <code class="font-mono text-xs px-1.5 py-0.5 rounded" style="background-color: var(--bg-surface-solid);">sudo apt update &amp;&amp; sudo apt install -y curl build-essential</code> (on Fedora: <code class="font-mono text-xs px-1.5 py-0.5 rounded" style="background-color: var(--bg-surface-solid);">sudo dnf install -y curl gcc</code>).</li>' +
          '<li><strong>2. Remove outdated <code class="font-mono text-xs">apt</code> Rust if present:</strong> System <code class="font-mono text-xs">apt</code> copies of Cargo/Rust (<code class="font-mono text-xs">&lt; 1.80</code>) ignore pinned toolchains and <code class="font-mono text-xs">~/.cargo/bin</code>. If installed, run <code class="font-mono text-xs px-1.5 py-0.5 rounded" style="background-color: var(--bg-surface-solid);">sudo apt remove cargo rustc</code> first.</li>' +
          '<li><strong>3. Official <code class="font-mono text-xs">rustup</code> + non-login desktop terminal <code class="font-mono text-xs">PATH</code>:</strong> Run <code class="font-mono text-xs px-1.5 py-0.5 rounded" style="background-color: var(--bg-surface-solid);">curl --proto \'=https\' --tlsv1.2 -sSf https://sh.rustup.rs | sh</code> (press <strong>Enter</strong> for <code class="font-mono text-xs">1</code>), then add Cargo to <code class="font-mono text-xs">~/.bashrc</code> so Ubuntu/Debian desktop terminals find <code class="font-mono text-xs">bowfin</code> immediately: <code class="font-mono text-xs px-1.5 py-0.5 rounded" style="background-color: var(--bg-surface-solid);">echo \'export PATH="$HOME/.cargo/bin:$PATH"\' &gt;&gt; ~/.bashrc &amp;&amp; source ~/.bashrc</code></li>' +
        '</ol>',
      plain: 'Now paste this command to install Bowfin\'s pinned <code class="font-mono text-xs">1.80.0</code> Rust toolchain and build the standalone <code class="font-mono text-xs">bowfin</code> <code class="font-mono text-xs">0.0.1</code> binary (takes 1–3 minutes the first time):',
      cmd: INSTALL_PRIMARY_CMD,
      createHint: 'Linux / macOS terminal paste writes <code class="text-[#CFE7F5]">./first.bow</code> via <code class="text-[#CFE7F5]">cat &lt;&lt; \'EOF\' &gt; first.bow</code>'
    },
    windows: {
      name: 'Windows',
      keys: ['⊞ Win'],
      instructions: 'Press the <strong>Windows</strong> key, type <code class="font-mono text-xs px-1.5 py-0.5 rounded" style="background-color: var(--bg-surface-solid);">PowerShell</code> (or <code class="font-mono text-xs px-1.5 py-0.5 rounded" style="background-color: var(--bg-surface-solid);">Terminal</code>), and press <strong>Enter</strong>.',
      heading: 'Install Bowfin 0.0.1 on Windows',
      prereqHtml:
        '<div class="font-semibold" style="color: var(--text-primary);">One-time setup (Microsoft C++ linker <code class="font-mono text-xs">link.exe</code> and <code class="font-mono text-xs">rustup</code>):</div>' +
        '<ol class="space-y-2">' +
          '<li><strong>1. C++ Build Tools (<code class="font-mono text-xs">link.exe</code>):</strong> Install <a href="https://visualstudio.microsoft.com/visual-cpp-build-tools/" target="_blank" rel="noopener noreferrer" class="underline" style="color: var(--accent-cyan);">Visual Studio C++ Build Tools</a> and check <strong>"Desktop development with C++"</strong> so Cargo has the native Windows linker.</li>' +
          '<li><strong>2. Official <code class="font-mono text-xs">rustup</code> + fresh window:</strong> Run <code class="font-mono text-xs px-1.5 py-0.5 rounded" style="background-color: var(--bg-surface-solid);">winget install --id Rustlang.Rustup -e --source winget</code> (or visit <a href="https://rustup.rs" target="_blank" rel="noopener noreferrer" class="underline" style="color: var(--accent-cyan);">rustup.rs</a>), then <strong>close PowerShell and open a brand-new window</strong> so Windows loads <code class="font-mono text-xs">%USERPROFILE%\\.cargo\\bin</code> onto your <code class="font-mono text-xs">PATH</code>.</li>' +
        '</ol>',
      plain: 'Paste these two lines into PowerShell to install Bowfin\'s pinned <code class="font-mono text-xs">1.80.0</code> Rust toolchain and compile <code class="font-mono text-xs">bowfin.exe</code> <code class="font-mono text-xs">0.0.1</code> cleanly on your own machine:',
      cmd: INSTALL_PRIMARY_CMD,
      createHint: 'Windows PowerShell paste writes BOM-free ASCII <code class="text-[#CFE7F5]">.\\first.bow</code> via <code class="text-[#CFE7F5]">@\' ... \'@ | Set-Content -Encoding ascii first.bow</code>'
    }
  };

  // Real verbatim `bowfin verify first.bow` outputs from Bowfin 0.0.1 (`prod`)
  const FIRST_VERIFY_PASS_STDOUT = [
    'verified supported integer contracts: first.bow',
    '  function bodies proven: 1 (subtraction safety, field ranges, postconditions)',
    '  calls checked: 1 (argument ranges, mutable access, preconditions)',
    '  scope: ordinary control flow with loop-stable Copy state and iteration-local Move/borrowing plus stable carried references and specialized signed i64 contract prototype; general ownership, effects, and code generation are not implemented'
  ].join('\n');

  const FIRST_VERIFY_FAIL_STDERR = [
    'error: precondition cannot be established',
    '',
    '  --> first.bow:25:1',
    '',
    '25 | consume(&mutable battery, 90);',
    '   | ^',
    '',
    'required:',
    '    amount <= battery.charge',
    '',
    'known:',
    '    amount == 90',
    '    battery.charge == 80',
    '',
    '90 <= 80 is false'
  ].join('\n');

  const BD014_CANONICAL_HTML = [
    '<span class="tok-comment">// Amended BD-014 example: canonical explicit Bowfin keywords (`function`,</span>',
    '<span class="tok-comment">// `mutable`, `&amp;mutable`, `Error`) compile to the exact same AST and proof</span>',
    '<span class="tok-comment">// obligations as their compact Rust-style aliases.</span>',
    '',
    '<span class="tok-comment">// Percent constrains battery charge values to 0 through 100 inclusive.</span>',
    '<span class="tok-kw">type</span> <span class="tok-type">Percent</span> = <span class="tok-kw">range</span> <span class="tok-num">0..100</span>;',
    '',
    '<span class="tok-comment">// FaultCode names recoverable low-charge status codes from 1 through 3.</span>',
    '<span class="tok-kw">type</span> <span class="tok-type">FaultCode</span> = <span class="tok-kw">range</span> <span class="tok-num">1..3</span>;',
    '',
    '<span class="tok-comment">// Battery stores its remaining charge in the bounded Percent domain.</span>',
    '<span class="tok-kw">record</span> <span class="tok-type">Battery</span> {',
    '    charge: <span class="tok-type">Percent</span>',
    '}',
    '',
    '<span class="tok-comment">// Statically verified drain: `requires` ensures enough charge is stored, and</span>',
    '<span class="tok-comment">// `ensures` proves the new charge equals `old(battery.charge) - amount`.</span>',
    '<span class="tok-contract">verified</span> <span class="tok-kw">function</span> <span class="tok-fn">drain</span>(battery: &amp;<span class="tok-kw">mutable</span> <span class="tok-type">Battery</span>, amount: <span class="tok-type">Percent</span>)',
    '    <span class="tok-contract">requires</span> amount &lt;= battery.charge',
    '    <span class="tok-contract">ensures</span> battery.charge == <span class="tok-fn">old</span>(battery.charge) - amount',
    '{',
    '    battery.charge -= amount;',
    '}',
    '',
    '<span class="tok-comment">// Ordinary function checking a reserve floor and returning `Ok` or `Error`.</span>',
    '<span class="tok-kw">function</span> <span class="tok-fn">reserve_check</span>(',
    '    battery: &amp;<span class="tok-kw">mutable</span> <span class="tok-type">Battery</span>,',
    '    floor: <span class="tok-type">Percent</span>,',
    '    code: <span class="tok-type">FaultCode</span>',
    ') -&gt; <span class="tok-type">Result</span>&lt;success: <span class="tok-type">Percent</span>, failure: <span class="tok-type">FaultCode</span>&gt; {',
    '    <span class="tok-comment">// Copy the current bounded charge into a local mutable variable.</span>',
    '    <span class="tok-kw">let</span> <span class="tok-kw">mutable</span> current = battery.charge;',
    '    <span class="tok-kw">if</span> current &lt;= floor {',
    '        <span class="tok-kw">return</span> <span class="tok-fn">Error</span>(code);',
    '    }',
    '    <span class="tok-kw">return</span> <span class="tok-fn">Ok</span>(current);',
    '}'
  ].join('\n');

  const BD014_ALIAS_HTML = [
    '<span class="tok-comment">// Amended BD-014 example: compact Rust-style aliases (`fn`, `mut`, `&amp;mut`,</span>',
    '<span class="tok-comment">// `Err`) normalize in the lexer to the exact same AST, types, ownership, and</span>',
    '<span class="tok-comment">// verifier obligations as canonical explicit Bowfin keywords.</span>',
    '',
    '<span class="tok-comment">// Percent constrains battery charge values to 0 through 100 inclusive.</span>',
    '<span class="tok-kw">type</span> <span class="tok-type">Percent</span> = <span class="tok-kw">range</span> <span class="tok-num">0..100</span>;',
    '',
    '<span class="tok-comment">// FaultCode names recoverable low-charge status codes from 1 through 3.</span>',
    '<span class="tok-kw">type</span> <span class="tok-type">FaultCode</span> = <span class="tok-kw">range</span> <span class="tok-num">1..3</span>;',
    '',
    '<span class="tok-comment">// Battery stores its remaining charge in the bounded Percent domain.</span>',
    '<span class="tok-kw">record</span> <span class="tok-type">Battery</span> {',
    '    charge: <span class="tok-type">Percent</span>',
    '}',
    '',
    '<span class="tok-comment">// Statically verified drain: `requires` ensures enough charge is stored, and</span>',
    '<span class="tok-comment">// `ensures` proves the new charge equals `old(battery.charge) - amount`.</span>',
    '<span class="tok-contract">verified</span> <span class="tok-kw">fn</span> <span class="tok-fn">drain</span>(battery: &amp;<span class="tok-kw">mut</span> <span class="tok-type">Battery</span>, amount: <span class="tok-type">Percent</span>)',
    '    <span class="tok-contract">requires</span> amount &lt;= battery.charge',
    '    <span class="tok-contract">ensures</span> battery.charge == <span class="tok-fn">old</span>(battery.charge) - amount',
    '{',
    '    battery.charge -= amount;',
    '}',
    '',
    '<span class="tok-comment">// Ordinary function checking a reserve floor and returning `Ok` or `Err`.</span>',
    '<span class="tok-kw">fn</span> <span class="tok-fn">reserve_check</span>(',
    '    battery: &amp;<span class="tok-kw">mut</span> <span class="tok-type">Battery</span>,',
    '    floor: <span class="tok-type">Percent</span>,',
    '    code: <span class="tok-type">FaultCode</span>',
    ') -&gt; <span class="tok-type">Result</span>&lt;success: <span class="tok-type">Percent</span>, failure: <span class="tok-type">FaultCode</span>&gt; {',
    '    <span class="tok-comment">// Copy the current bounded charge into a local mutable variable.</span>',
    '    <span class="tok-kw">let</span> <span class="tok-kw">mut</span> current = battery.charge;',
    '    <span class="tok-kw">if</span> current &lt;= floor {',
    '        <span class="tok-kw">return</span> <span class="tok-fn">Err</span>(code);',
    '    }',
    '    <span class="tok-kw">return</span> <span class="tok-fn">Ok</span>(current);',
    '}'
  ].join('\n');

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

  // ---------- Motion & Clipboard Utilities ----------
  function prefersReducedMotion() {
    return Boolean(
      window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches
    );
  }

  function scrollBehavior() {
    return prefersReducedMotion() ? 'auto' : 'smooth';
  }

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

  // ---------- View Navigation & URL Hash Routing (#9 WEB-m03) ----------
  function parseHashTarget(hash) {
    const raw = String(hash || '').replace(/^#\/?/, '').trim().toLowerCase();
    if (raw === '' || raw === 'home') {
      return { type: 'view', view: 'home' };
    }
    if (VALID_VIEWS.indexOf(raw) !== -1) {
      return { type: 'view', view: raw };
    }
    if (raw === 'explore-section') {
      return { type: 'anchor', view: 'home', elementId: 'explore-section' };
    }
    if (raw === 'main-content') {
      return { type: 'inpage', elementId: 'main-content' };
    }
    return { type: 'view', view: 'home' };
  }

  function setView(viewName, options) {
    const opts = options || {};
    const targetView = VALID_VIEWS.indexOf(viewName) !== -1 ? viewName : 'home';
    currentView = targetView;

    document.querySelectorAll('.view-section').forEach(function (sec) {
      sec.classList.toggle('active', sec.id === 'view-' + targetView);
    });

    document.querySelectorAll('[data-nav]').forEach(function (btn) {
      const isMatch = btn.getAttribute('data-nav') === targetView;
      btn.classList.toggle('active', isMatch);
      btn.style.color = isMatch ? 'var(--accent-cyan)' : 'var(--text-secondary)';
      if (isMatch) {
        btn.setAttribute('aria-current', 'page');
      } else {
        btn.removeAttribute('aria-current');
      }
    });

    const drawer = document.getElementById('mobile-nav-drawer');
    const menuBtn = document.getElementById('mobile-menu-btn');
    if (drawer && !drawer.classList.contains('hidden')) {
      drawer.classList.add('hidden');
      if (menuBtn) menuBtn.setAttribute('aria-expanded', 'false');
    }

    if (opts.updateHistory !== false && window.history && window.history.pushState) {
      const baseUrl = window.location.pathname + window.location.search;
      const desiredHash = targetView === 'home' ? '' : '#' + targetView;
      if (window.location.hash !== desiredHash) {
        window.history.pushState({ view: targetView }, '', baseUrl + desiredHash);
      }
    }

    if (opts.scroll !== false) {
      window.scrollTo({ top: 0, behavior: scrollBehavior() });
    }
  }

  function syncFromLocation(isInitialLoad) {
    const parsed = parseHashTarget(window.location.hash);
    if (parsed.type === 'inpage') {
      return;
    }
    if (parsed.type === 'anchor') {
      setView(parsed.view, { updateHistory: false, scroll: false });
      const target = document.getElementById(parsed.elementId);
      if (target) {
        target.scrollIntoView({ behavior: scrollBehavior(), block: 'start' });
      }
      return;
    }
    setView(parsed.view, {
      updateHistory: false,
      scroll: !isInitialLoad
    });
    if (isInitialLoad && window.location.hash === '#home' && window.history && window.history.replaceState) {
      window.history.replaceState({ view: 'home' }, '', window.location.pathname + window.location.search);
    }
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
    if (target) target.scrollIntoView({ behavior: scrollBehavior(), block: 'start' });
  });

  document.getElementById('home-to-rust-btn').addEventListener('click', function () {
    setView('rust');
  });

  document.getElementById('home-to-roadmap-btn').addEventListener('click', function () {
    setView('roadmap');
  });

  window.addEventListener('popstate', function () {
    syncFromLocation(false);
  });

  window.addEventListener('hashchange', function () {
    syncFromLocation(false);
  });

  // ---------- Theme Toggle & System Color-Scheme Fallback (#8 WEB-m02) ----------
  function applyTheme(isDark, persist) {
    document.documentElement.classList.toggle('dark', isDark);
    const toggleBtn = document.getElementById('theme-toggle-btn');
    document.getElementById('theme-icon').textContent = isDark ? '☀' : '☾';
    document.getElementById('theme-label').textContent = isDark ? 'Light' : 'Dark';
    toggleBtn.setAttribute('aria-label', isDark ? 'Switch to light theme' : 'Switch to dark theme');
    toggleBtn.setAttribute('aria-pressed', String(isDark));
    if (persist) {
      try {
        localStorage.setItem('bowfin-theme', isDark ? 'dark' : 'light');
      } catch (e) { /* ignore storage limits */ }
    }
  }

  document.getElementById('theme-toggle-btn').addEventListener('click', function () {
    applyTheme(!document.documentElement.classList.contains('dark'), true);
  });

  (function initTheme() {
    let savedTheme = null;
    try {
      savedTheme = localStorage.getItem('bowfin-theme');
    } catch (e) { /* ignore storage errors */ }

    if (savedTheme === 'light' || savedTheme === 'dark') {
      applyTheme(savedTheme === 'dark', false);
    } else if (window.matchMedia && window.matchMedia('(prefers-color-scheme: light)').matches) {
      applyTheme(false, false);
    } else {
      applyTheme(true, false);
    }

    if (window.matchMedia) {
      const mq = window.matchMedia('(prefers-color-scheme: light)');
      if (mq && mq.addEventListener) {
        mq.addEventListener('change', function (e) {
          let stored = null;
          try { stored = localStorage.getItem('bowfin-theme'); } catch (err) { /* ignore */ }
          if (!stored) {
            applyTheme(!e.matches, false);
          }
        });
      }
    }
  })();

  // ---------- Home: Assurance Levels Ladder ----------
  function selectAssuranceRung(rungKey) {
    const info = ASSURANCE_RUNGS[rungKey];
    if (!info) return;
    document.querySelectorAll('.assurance-node').forEach(function (node) {
      const active = node.getAttribute('data-rung') === rungKey;
      node.classList.toggle('active-rung', active);
      node.setAttribute('aria-pressed', String(active));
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
      pill.setAttribute('aria-pressed', String(active));
      pill.style.borderColor = active ? 'var(--accent-cyan)' : 'var(--border-hairline)';
      pill.style.backgroundColor = active ? 'color-mix(in srgb, var(--accent-cyan) 14%, transparent)' : 'transparent';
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
    const heading = document.getElementById('verify-output-heading');
    const diag = document.getElementById('verify-diagnostic');

    if (amount <= charge) {
      const remaining = charge - amount;
      box.style.backgroundColor = '#0D1B1E';
      box.style.borderColor = '#1F5B66';
      box.style.color = '#CCF4F9';
      badge.style.backgroundColor = 'rgba(66, 222, 238, 0.18)';
      badge.style.color = '#42DEEE';
      badge.textContent = '✓ VERIFIED BEFORE RUNTIME';
      heading.style.color = '#8CDCE7';
      heading.textContent = 'What the verifier proves';
      diag.textContent =
        'Precondition satisfied:\n' +
        '    ' + amount + ' <= ' + charge + ' holds statically\n\n' +
        'Subtraction & range safety:\n' +
        '    ' + charge + ' - ' + amount + ' == ' + remaining + ' stays within Percent (0..100)\n\n' +
        'Postcondition guaranteed:\n' +
        '    battery.charge == old(battery.charge) - amount (' + remaining + ')';
    } else {
      box.style.backgroundColor = '#1A1116';
      box.style.borderColor = '#6B2D3E';
      box.style.color = '#F7D5DC';
      badge.style.backgroundColor = 'rgba(244, 63, 94, 0.2)';
      badge.style.color = '#FDA4AF';
      badge.textContent = '✕ REJECTED BEFORE RUNTIME';
      heading.style.color = '#F4B4C2';
      heading.textContent = 'Compiler diagnostic';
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

  // ---------- Start in 5 Minutes: OS Switcher, Tabpanel & Copy (#1, #3, #4, #8) ----------
  function renderOs(osKey, focusTab) {
    if (OS_ORDER.indexOf(osKey) === -1) osKey = 'mac';
    currentOs = osKey;
    const g = OS_GUIDES[osKey];

    document.querySelectorAll('.os-tab-btn').forEach(function (btn) {
      const active = btn.getAttribute('data-os') === osKey;
      btn.setAttribute('aria-selected', String(active));
      btn.setAttribute('tabindex', active ? '0' : '-1');
      btn.style.backgroundColor = active ? '#42DEEE' : 'transparent';
      btn.style.color = active ? '#081016' : 'var(--text-secondary)';
      if (active && focusTab) {
        btn.focus();
      }
    });

    const tabpanel = document.getElementById('os-guide-tabpanel');
    if (tabpanel) {
      tabpanel.setAttribute('aria-labelledby', 'os-tab-' + osKey);
    }

    document.getElementById('os-name-inline').textContent = g.name;
    const keysEl = document.getElementById('terminal-keys');
    keysEl.innerHTML = g.keys.map(function (k) {
      return '<span class="kbd-cap">' + k + '</span>';
    }).join('<span class="text-xs font-mono" style="color: var(--text-muted);">+</span>');

    document.getElementById('terminal-instructions').innerHTML = g.instructions;
    document.getElementById('install-heading').textContent = g.heading;
    document.getElementById('install-prereq-box').innerHTML = g.prereqHtml;
    document.getElementById('install-plain-english').innerHTML = g.plain;
    document.getElementById('install-cmd-text').textContent = g.cmd;
    document.getElementById('create-first-hint').innerHTML = g.createHint;
  }

  document.querySelectorAll('.os-tab-btn').forEach(function (btn) {
    btn.addEventListener('click', function () {
      renderOs(btn.getAttribute('data-os'), false);
    });

    btn.addEventListener('keydown', function (e) {
      const idx = OS_ORDER.indexOf(currentOs);
      if (e.key === 'ArrowRight') {
        e.preventDefault();
        renderOs(OS_ORDER[(idx + 1) % OS_ORDER.length], true);
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        renderOs(OS_ORDER[(idx - 1 + OS_ORDER.length) % OS_ORDER.length], true);
      } else if (e.key === 'Home') {
        e.preventDefault();
        renderOs(OS_ORDER[0], true);
      } else if (e.key === 'End') {
        e.preventDefault();
        renderOs(OS_ORDER[OS_ORDER.length - 1], true);
      }
    });
  });

  document.getElementById('copy-install-btn').addEventListener('click', function () {
    copyText(OS_GUIDES[currentOs].cmd, 'Copied 0.0.1 install command');
  });

  document.getElementById('toggle-source-fallback').addEventListener('click', function () {
    const panel = document.getElementById('source-fallback-panel');
    const hidden = panel.classList.toggle('hidden');
    this.setAttribute('aria-expanded', String(!hidden));
    document.getElementById('fallback-arrow').textContent = hidden ? '▸' : '▾';
  });

  document.getElementById('copy-source-btn').addEventListener('click', function () {
    copyText(INSTALL_CLONE_CMD, 'Copied repo clone & install commands');
  });

  function getFirstProgramText() {
    return [
      '// First Bowfin program: model a bounded 0..100 battery percentage and let',
      '// `bowfin verify` prove the `consume` contract before any code can run.',
      '',
      '// Percent restricts charge values to the inclusive integer domain 0..100.',
      'type Percent = range 0..100;',
      '',
      '// Battery holds its current charge inside that bounded Percent domain.',
      'record Battery {',
      '    charge: Percent',
      '}',
      '',
      '// Subtract `amount` from `battery`: `requires` obligates every caller to keep',
      '// `amount` within `battery.charge`, and `ensures` proves the remaining charge',
      '// equals `old(battery.charge) - amount` with no integer underflow.',
      'verified function consume(battery: &mutable Battery, amount: Percent)',
      '    requires amount <= battery.charge',
      '    ensures battery.charge == old(battery.charge) - amount',
      '{',
      '    battery.charge -= amount;',
      '}',
      '',
      '// Top-level call harness: start a mutable battery at 80% and test a draw.',
      '// Try changing 50 to 90 and re-running `bowfin verify first.bow`.',
      'let mutable battery = Battery { charge: 80 };',
      'consume(&mutable battery, ' + firstProgramAmount + ');'
    ].join('\n');
  }

  function getCreateFirstCommand() {
    const body = getFirstProgramText();
    if (currentOs === 'windows') {
      return "@'\n" + body + "\n'@ | Set-Content -Encoding ascii first.bow";
    }
    return "cat << 'EOF' > first.bow\n" + body + "\nEOF";
  }

  document.getElementById('copy-create-first-btn').addEventListener('click', function () {
    const label = currentOs === 'windows'
      ? 'Copied PowerShell command to create first.bow'
      : 'Copied terminal command to create first.bow';
    copyText(getCreateFirstCommand(), label);
  });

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
    const isOk = amount === 50;

    okBtn.setAttribute('aria-pressed', String(isOk));
    failBtn.setAttribute('aria-pressed', String(!isOk));

    if (isOk) {
      okBtn.style.backgroundColor = 'color-mix(in srgb, var(--accent-cyan) 16%, transparent)';
      okBtn.style.color = 'var(--accent-cyan)';
      okBtn.style.borderColor = 'color-mix(in srgb, var(--accent-cyan) 45%, transparent)';
      failBtn.style.backgroundColor = 'transparent';
      failBtn.style.color = 'var(--text-secondary)';
      failBtn.style.borderColor = 'var(--border-hairline)';
      out.style.backgroundColor = '#0D1B1E';
      out.style.borderColor = '#1F5B66';
      out.style.color = '#CCF4F9';
      out.textContent = FIRST_VERIFY_PASS_STDOUT;
    } else {
      failBtn.style.backgroundColor = 'rgba(244,63,94,0.16)';
      failBtn.style.color = 'var(--accent-error)';
      failBtn.style.borderColor = 'rgba(244,63,94,0.45)';
      okBtn.style.backgroundColor = 'transparent';
      okBtn.style.color = 'var(--text-secondary)';
      okBtn.style.borderColor = 'var(--border-hairline)';
      out.style.backgroundColor = '#1A1116';
      out.style.borderColor = '#6B2D3E';
      out.style.color = '#F7D5DC';
      out.textContent = FIRST_VERIFY_FAIL_STDERR;
    }
  }

  document.getElementById('first-try-ok').addEventListener('click', function () { setFirstPreview(50); });
  document.getElementById('first-try-fail').addEventListener('click', function () { setFirstPreview(90); });

  // ---------- From Rust: BD-014 Spelling Toggle & Cards (#2 WEB-M01, #8 WEB-m02) ----------
  function setSpellingMode(mode) {
    const isCanon = mode === 'canonical';
    const canonBtn = document.getElementById('spell-canonical-btn');
    const aliasBtn = document.getElementById('spell-alias-btn');
    const codeBlock = document.getElementById('bd014-code-block');
    const caption = document.getElementById('bd014-caption');

    canonBtn.setAttribute('aria-pressed', String(isCanon));
    aliasBtn.setAttribute('aria-pressed', String(!isCanon));
    canonBtn.style.backgroundColor = isCanon ? '#42DEEE' : 'transparent';
    canonBtn.style.color = isCanon ? '#081016' : 'var(--text-secondary)';
    aliasBtn.style.backgroundColor = !isCanon ? '#C0A2FF' : 'transparent';
    aliasBtn.style.color = !isCanon ? '#081016' : 'var(--text-secondary)';

    if (isCanon) {
      codeBlock.innerHTML = BD014_CANONICAL_HTML;
      caption.innerHTML = 'Showing <strong>Canonical Bowfin</strong>: verified cleanly in <code class="font-mono">bowfin 0.0.1</code>; zero files in <code class="font-mono">examples/*.bow</code> use abbreviated keywords.';
    } else {
      codeBlock.innerHTML = BD014_ALIAS_HTML;
      caption.innerHTML = 'Showing <strong>Rust-Style Aliases</strong>: verified cleanly in <code class="font-mono">bowfin 0.0.1</code> with identical AST, types, and proof obligations under amended BD-014.';
    }
  }

  document.getElementById('spell-canonical-btn').addEventListener('click', function () { setSpellingMode('canonical'); });
  document.getElementById('spell-alias-btn').addEventListener('click', function () { setSpellingMode('alias'); });

  function renderRustCards(filter) {
    currentRustFilter = filter;
    document.querySelectorAll('.rust-filter-btn').forEach(function (btn) {
      const active = btn.getAttribute('data-rust-filter') === filter;
      btn.setAttribute('aria-pressed', String(active));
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
      const badgeBg = c.category === 'transfers'
        ? 'color-mix(in srgb, var(--accent-cyan) 12%, transparent)'
        : 'color-mix(in srgb, var(--accent-violet) 14%, transparent)';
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
      btn.setAttribute('aria-pressed', String(active));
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
      const borderCol = isSel ? 'var(--accent-cyan)' : 'var(--border-hairline)';
      const pillColor = t.num === 1 ? 'var(--accent-cyan)' : (t.category === 'aerospace' ? 'var(--accent-amber)' : 'var(--accent-blue)');
      return (
        '<button type="button" data-target-num="' + t.num + '" aria-pressed="' + String(isSel) + '" class="target-row-btn w-full text-left surface-card rounded-xl p-4 transition-all flex items-center justify-between gap-4" style="border-color:' + borderCol + '; box-shadow:' + (isSel ? '0 0 0 1px var(--accent-cyan)' : 'none') + ';">' +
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
  renderOs('mac', false);
  setFirstPreview(50);
  setSpellingMode('canonical');
  renderRustCards('all');
  renderTargets('all');
  syncFromLocation(true);
})();
