/**
 * @fileoverview Template HTML/CSS/JS moderno para teste completo da API do DOC Intelligence.
 *
 * @module frontend/dashboard.template
 */

export function getDashboardHTML(): string {
  return `<!DOCTYPE html>
<html lang="pt-BR" class="dark">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>DOC Intelligence — Studio de Testes & Dashboard</title>
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&family=JetBrains+Mono:wght@400;500;600&display=swap" rel="stylesheet">
  <style>
    :root {
      --bg-base: #0a0d14;
      --bg-surface: #111622;
      --bg-card: #161d2d;
      --bg-card-hover: #1c253a;
      --border: rgba(255, 255, 255, 0.08);
      --border-focus: #3b82f6;
      --text-main: #f8fafc;
      --text-muted: #94a3b8;
      --text-dim: #64748b;
      --primary: #3b82f6;
      --primary-hover: #2563eb;
      --accent: #6366f1;
      --success: #10b981;
      --warning: #f59e0b;
      --danger: #ef4444;
      --purple: #a855f7;
      --radius: 12px;
      --shadow: 0 10px 25px -5px rgba(0, 0, 0, 0.5), 0 8px 10px -6px rgba(0, 0, 0, 0.5);
      --glow: 0 0 20px rgba(59, 130, 246, 0.25);
    }

    * { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      font-family: 'Plus Jakarta Sans', sans-serif;
      background: var(--bg-base);
      color: var(--text-main);
      min-height: 100vh;
      display: flex;
      flex-direction: column;
      line-height: 1.5;
      overflow-x: hidden;
    }

    /* Top Bar */
    header {
      background: rgba(17, 22, 34, 0.85);
      backdrop-filter: blur(12px);
      border-bottom: 1px solid var(--border);
      position: sticky;
      top: 0;
      z-index: 50;
      padding: 0.75rem 1.5rem;
    }
    .header-container {
      max-width: 1400px;
      margin: 0 auto;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 1rem;
      flex-wrap: wrap;
    }
    .brand {
      display: flex;
      align-items: center;
      gap: 0.75rem;
    }
    .brand-icon {
      width: 38px;
      height: 38px;
      background: linear-gradient(135deg, var(--primary), var(--accent));
      border-radius: 10px;
      display: flex;
      align-items: center;
      justify-content: center;
      font-weight: 800;
      font-size: 1.1rem;
      box-shadow: var(--glow);
    }
    .brand-title {
      font-size: 1.15rem;
      font-weight: 700;
      letter-spacing: -0.02em;
    }
    .brand-badge {
      font-size: 0.7rem;
      background: rgba(59, 130, 246, 0.15);
      color: var(--primary);
      border: 1px solid rgba(59, 130, 246, 0.3);
      padding: 0.15rem 0.5rem;
      border-radius: 9999px;
      font-weight: 600;
    }

    .persona-bar {
      display: flex;
      align-items: center;
      background: var(--bg-surface);
      border: 1px solid var(--border);
      border-radius: 10px;
      padding: 0.25rem;
      gap: 0.25rem;
    }
    .persona-btn {
      background: transparent;
      border: none;
      color: var(--text-muted);
      padding: 0.4rem 0.75rem;
      border-radius: 8px;
      font-size: 0.8rem;
      font-weight: 600;
      cursor: pointer;
      display: flex;
      align-items: center;
      gap: 0.4rem;
      transition: all 0.2s;
    }
    .persona-btn.active {
      background: var(--primary);
      color: white;
      box-shadow: var(--glow);
    }
    .persona-btn:hover:not(.active) {
      color: var(--text-main);
      background: rgba(255, 255, 255, 0.05);
    }

    .top-actions {
      display: flex;
      align-items: center;
      gap: 0.75rem;
    }
    .status-pill {
      display: flex;
      align-items: center;
      gap: 0.4rem;
      font-size: 0.75rem;
      padding: 0.35rem 0.7rem;
      border-radius: 9999px;
      background: rgba(16, 185, 129, 0.1);
      border: 1px solid rgba(16, 185, 129, 0.25);
      color: var(--success);
    }
    .status-dot {
      width: 7px;
      height: 7px;
      background: var(--success);
      border-radius: 50%;
      box-shadow: 0 0 8px var(--success);
      animation: pulse 2s infinite;
    }
    @keyframes pulse { 0%, 100% { opacity: 1; } 50% { opacity: 0.4; } }

    /* Main Container */
    main {
      max-width: 1400px;
      margin: 1.5rem auto;
      padding: 0 1.5rem;
      flex: 1;
      width: 100%;
    }

    /* Tabs */
    .tabs-nav {
      display: flex;
      gap: 0.5rem;
      border-bottom: 1px solid var(--border);
      padding-bottom: 0.75rem;
      margin-bottom: 1.5rem;
      overflow-x: auto;
    }
    .tab-btn {
      background: transparent;
      border: 1px solid transparent;
      color: var(--text-muted);
      padding: 0.6rem 1.1rem;
      border-radius: 10px;
      font-size: 0.85rem;
      font-weight: 600;
      cursor: pointer;
      display: flex;
      align-items: center;
      gap: 0.5rem;
      white-space: nowrap;
      transition: all 0.2s;
    }
    .tab-btn:hover {
      background: rgba(255, 255, 255, 0.03);
      color: var(--text-main);
    }
    .tab-btn.active {
      background: var(--bg-surface);
      border-color: var(--border);
      color: var(--primary);
    }

    /* Tab Content Panes */
    .tab-pane { display: none; }
    .tab-pane.active { display: block; animation: fadeIn 0.3s ease; }
    @keyframes fadeIn { from { opacity: 0; transform: translateY(6px); } to { opacity: 1; transform: translateY(0); } }

    /* Layout Grids */
    .grid-2 {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(380px, 1fr));
      gap: 1.5rem;
    }
    .grid-3 {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(280px, 1fr));
      gap: 1rem;
    }

    /* Cards */
    .card {
      background: var(--bg-surface);
      border: 1px solid var(--border);
      border-radius: var(--radius);
      padding: 1.5rem;
      box-shadow: var(--shadow);
    }
    .card-title {
      font-size: 1rem;
      font-weight: 700;
      margin-bottom: 1rem;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 0.5rem;
    }

    /* Form Controls */
    .form-group {
      margin-bottom: 1rem;
    }
    .form-label {
      display: block;
      font-size: 0.8rem;
      font-weight: 600;
      color: var(--text-muted);
      margin-bottom: 0.4rem;
    }
    .form-input, .form-select, .form-textarea {
      width: 100%;
      background: var(--bg-card);
      border: 1px solid var(--border);
      border-radius: 8px;
      color: var(--text-main);
      padding: 0.6rem 0.8rem;
      font-size: 0.85rem;
      font-family: inherit;
      outline: none;
      transition: border-color 0.2s;
    }
    .form-input:focus, .form-select:focus, .form-textarea:focus {
      border-color: var(--border-focus);
      box-shadow: 0 0 0 2px rgba(59, 130, 246, 0.2);
    }
    .form-textarea { min-height: 80px; resize: vertical; }

    /* Buttons */
    .btn {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 0.5rem;
      background: var(--primary);
      color: white;
      border: none;
      border-radius: 8px;
      padding: 0.6rem 1.1rem;
      font-size: 0.85rem;
      font-weight: 600;
      cursor: pointer;
      transition: all 0.2s;
      text-decoration: none;
    }
    .btn:hover { background: var(--primary-hover); transform: translateY(-1px); }
    .btn-secondary {
      background: var(--bg-card);
      border: 1px solid var(--border);
      color: var(--text-main);
    }
    .btn-secondary:hover { background: var(--bg-card-hover); }
    .btn-success { background: var(--success); }
    .btn-success:hover { background: #059669; }
    .btn-danger { background: var(--danger); }
    .btn-danger:hover { background: #dc2626; }
    .btn-warning { background: var(--warning); color: #000; }
    .btn-warning:hover { background: #d97706; }
    .btn-sm { padding: 0.35rem 0.65rem; font-size: 0.75rem; border-radius: 6px; }

    /* Drag & Drop Upload Zone */
    .dropzone {
      border: 2px dashed rgba(255, 255, 255, 0.15);
      border-radius: var(--radius);
      padding: 2rem 1.5rem;
      text-align: center;
      background: rgba(22, 29, 45, 0.5);
      cursor: pointer;
      transition: all 0.2s;
    }
    .dropzone:hover, .dropzone.dragover {
      border-color: var(--primary);
      background: rgba(59, 130, 246, 0.05);
    }
    .dropzone-icon {
      font-size: 2.2rem;
      margin-bottom: 0.5rem;
      color: var(--primary);
    }

    /* Samples button row */
    .sample-row {
      display: flex;
      gap: 0.5rem;
      flex-wrap: wrap;
      margin-top: 0.75rem;
    }

    /* Tables */
    .table-responsive {
      overflow-x: auto;
      border-radius: var(--radius);
      border: 1px solid var(--border);
    }
    table {
      width: 100%;
      border-collapse: collapse;
      text-align: left;
      font-size: 0.85rem;
    }
    th {
      background: var(--bg-card);
      color: var(--text-muted);
      font-weight: 600;
      padding: 0.75rem 1rem;
      border-bottom: 1px solid var(--border);
    }
    td {
      padding: 0.75rem 1rem;
      border-bottom: 1px solid var(--border);
      color: var(--text-main);
    }
    tr:last-child td { border-bottom: none; }
    tr:hover td { background: rgba(255, 255, 255, 0.02); }

    /* Badges */
    .badge {
      display: inline-flex;
      align-items: center;
      gap: 0.3rem;
      padding: 0.2rem 0.55rem;
      border-radius: 9999px;
      font-size: 0.72rem;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.03em;
    }
    .badge-approved { background: rgba(16, 185, 129, 0.15); color: #34d399; border: 1px solid rgba(16, 185, 129, 0.3); }
    .badge-review { background: rgba(245, 158, 11, 0.15); color: #fbbf24; border: 1px solid rgba(245, 158, 11, 0.3); }
    .badge-processing { background: rgba(59, 130, 246, 0.15); color: #60a5fa; border: 1px solid rgba(59, 130, 246, 0.3); }
    .badge-uploaded { background: rgba(148, 163, 184, 0.15); color: #94a3b8; border: 1px solid rgba(148, 163, 184, 0.3); }
    .badge-duplicate { background: rgba(168, 85, 247, 0.15); color: #c084fc; border: 1px solid rgba(168, 85, 247, 0.3); }
    .badge-rejected { background: rgba(239, 68, 68, 0.15); color: #f87171; border: 1px solid rgba(239, 68, 68, 0.3); }

    /* Code & JSON display */
    pre, code {
      font-family: 'JetBrains Mono', monospace;
    }
    .code-box {
      background: #0d1117;
      border: 1px solid rgba(255, 255, 255, 0.08);
      border-radius: 8px;
      padding: 0.75rem;
      font-size: 0.75rem;
      color: #7ee787;
      overflow-x: auto;
      max-height: 250px;
    }

    /* Modal */
    .modal-overlay {
      position: fixed;
      inset: 0;
      background: rgba(0, 0, 0, 0.75);
      backdrop-filter: blur(6px);
      display: none;
      align-items: center;
      justify-content: center;
      z-index: 100;
      padding: 1rem;
    }
    .modal-overlay.open { display: flex; animation: fadeIn 0.2s ease; }
    .modal-content {
      background: var(--bg-surface);
      border: 1px solid var(--border);
      border-radius: var(--radius);
      width: 100%;
      max-width: 650px;
      max-height: 90vh;
      overflow-y: auto;
      box-shadow: 0 25px 50px -12px rgba(0, 0, 0, 0.75);
      padding: 1.5rem;
    }

    /* Toast */
    .toast-container {
      position: fixed;
      bottom: 1.5rem;
      right: 1.5rem;
      z-index: 1000;
      display: flex;
      flex-direction: column;
      gap: 0.5rem;
    }
    .toast {
      background: var(--bg-card);
      border: 1px solid var(--border);
      border-left: 4px solid var(--primary);
      padding: 0.75rem 1rem;
      border-radius: 8px;
      box-shadow: var(--shadow);
      font-size: 0.85rem;
      display: flex;
      align-items: center;
      gap: 0.5rem;
      min-width: 280px;
      animation: slideIn 0.3s ease;
    }
    .toast.success { border-left-color: var(--success); }
    .toast.error { border-left-color: var(--danger); }
    @keyframes slideIn { from { transform: translateX(100%); opacity: 0; } to { transform: translateX(0); opacity: 1; } }

    /* Progress bar */
    .progress-track {
      background: rgba(255, 255, 255, 0.08);
      height: 8px;
      border-radius: 4px;
      overflow: hidden;
      margin-top: 0.35rem;
    }
    .progress-fill {
      height: 100%;
      background: linear-gradient(90deg, var(--primary), var(--accent));
      border-radius: 4px;
      transition: width 0.3s ease;
    }
  </style>
</head>
<body>

  <!-- Header -->
  <header>
    <div class="header-container">
      <div class="brand">
        <div class="brand-icon">DI</div>
        <div>
          <div style="display: flex; align-items: center; gap: 0.5rem;">
            <span class="brand-title">DOC Intelligence</span>
            <span class="brand-badge">Studio v1.0</span>
          </div>
          <p style="font-size: 0.7rem; color: var(--text-dim);">Classificação, Extração com IA & Revisão Humana</p>
        </div>
      </div>

      <!-- Persona Switcher -->
      <div class="persona-bar">
        <button class="persona-btn active" onclick="switchPersona('ATTENDANT', 'attendant-01', 'tenant-alpha')">
          👤 Atendente
        </button>
        <button class="persona-btn" onclick="switchPersona('REVIEWER', 'reviewer-01', 'tenant-alpha')">
          ⚖️ Revisor
        </button>
        <button class="persona-btn" onclick="switchPersona('ADMIN', 'admin-01', 'tenant-alpha')">
          👑 Admin
        </button>
      </div>

      <!-- System Health & Token -->
      <div class="top-actions">
        <div class="status-pill" id="health-status">
          <div class="status-dot"></div>
          <span id="health-text">API Online</span>
        </div>
        <button class="btn btn-secondary btn-sm" onclick="openTokenModal()">
          🔑 Token JWT (<span id="current-role-badge">ATTENDANT</span>)
        </button>
        <a href="/docs" target="_blank" class="btn btn-secondary btn-sm">
          📖 Swagger / OpenAPI
        </a>
      </div>
    </div>
  </header>

  <!-- Main Workspace -->
  <main>
    <!-- Navigation Tabs -->
    <div class="tabs-nav">
      <button class="tab-btn active" onclick="switchTab('tab-upload')">📤 1. Ingestão & Upload</button>
      <button class="tab-btn" onclick="switchTab('tab-docs')">📑 2. Documentos & Extração IA</button>
      <button class="tab-btn" onclick="switchTab('tab-review')">⚖️ 3. Fila de Revisão Humana</button>
      <button class="tab-btn" onclick="switchTab('tab-monitoring')">📊 4. Métricas & Monitoramento</button>
      <button class="tab-btn" onclick="switchTab('tab-security')">🛡️ 5. Laboratório de Segurança</button>
    </div>

    <!-- TAB 1: UPLOAD & INGESTÃO -->
    <div id="tab-upload" class="tab-pane active">
      <div class="grid-2">
        <!-- Upload Form -->
        <div class="card">
          <div class="card-title">
            <span>Enviar Novo Documento</span>
            <span style="font-size: 0.75rem; color: var(--text-dim);">PDF, JPEG, PNG, WebP (≤ 20MB)</span>
          </div>

          <div class="dropzone" id="dropzone" onclick="document.getElementById('file-input').click()">
            <div class="dropzone-icon">📁</div>
            <p style="font-weight: 600; margin-bottom: 0.25rem;">Clique ou arraste um arquivo aqui</p>
            <p style="font-size: 0.75rem; color: var(--text-muted);">Validação de Magic Bytes reais e Anti-Malware ativos</p>
            <input type="file" id="file-input" style="display: none;" onchange="handleFileSelected(this.files[0])">
          </div>

          <div id="selected-file-info" style="display: none; margin-top: 1rem; padding: 0.75rem; background: var(--bg-card); border-radius: 8px;">
            <div style="display: flex; justify-content: space-between; align-items: center;">
              <div>
                <p id="file-name" style="font-weight: 600; font-size: 0.85rem;"></p>
                <p id="file-size" style="font-size: 0.75rem; color: var(--text-muted);"></p>
              </div>
              <button class="btn btn-sm" onclick="performUpload()">Fazer Upload 🚀</button>
            </div>
          </div>

          <div style="margin-top: 1.5rem;">
            <label class="form-label">⚡ Teste Rápido com Amostras Virtuais (Gera bytes válidos):</label>
            <div class="sample-row">
              <button class="btn btn-secondary btn-sm" onclick="generateAndUploadSample('CNH')">📄 CNH (PDF)</button>
              <button class="btn btn-secondary btn-sm" onclick="generateAndUploadSample('RG')">🪪 RG (JPEG)</button>
              <button class="btn btn-secondary btn-sm" onclick="generateAndUploadSample('COMPROVANTE_RESIDENCIA')">🏠 Comp. Residência</button>
              <button class="btn btn-secondary btn-sm" onclick="generateAndUploadSample('MALWARE_TEST')">⚠️ Malware Test (.exe falso)</button>
            </div>
          </div>
        </div>

        <!-- Ingestion Status & Response -->
        <div class="card">
          <div class="card-title">
            <span>Resultado da Ingestão</span>
            <span id="upload-status-pill" class="badge badge-uploaded" style="display:none;">STATUS</span>
          </div>

          <div id="upload-empty-state" style="text-align: center; padding: 3rem 1rem; color: var(--text-dim);">
            Envie um documento para visualizar a resposta imediata da API, hash SHA-256 e status do enfileiramento.
          </div>

          <div id="upload-result-container" style="display: none;">
            <div style="margin-bottom: 1rem;">
              <p style="font-size: 0.8rem; color: var(--text-muted);">ID do Documento:</p>
              <p id="res-doc-id" style="font-family: 'JetBrains Mono'; font-size: 0.85rem; color: var(--primary); font-weight: 600;"></p>
            </div>

            <div class="grid-2" style="margin-bottom: 1rem;">
              <div>
                <p style="font-size: 0.8rem; color: var(--text-muted);">Hash SHA-256:</p>
                <p id="res-hash" style="font-family: 'JetBrains Mono'; font-size: 0.75rem; word-break: break-all;"></p>
              </div>
              <div>
                <p style="font-size: 0.8rem; color: var(--text-muted);">Status Inicial:</p>
                <p id="res-status" style="font-weight: 700;"></p>
              </div>
            </div>

            <p style="font-size: 0.8rem; color: var(--text-muted); margin-bottom: 0.25rem;">Resposta HTTP Bruta:</p>
            <pre class="code-box" id="res-raw-json"></pre>
          </div>
        </div>
      </div>
    </div>

    <!-- TAB 2: DOCUMENTOS & EXTRAÇÃO IA -->
    <div id="tab-docs" class="tab-pane">
      <div class="card">
        <div class="card-title">
          <span>Documentos no Escopo (<span id="docs-count">0</span>)</span>
          <div style="display: flex; gap: 0.5rem; align-items: center;">
            <button class="btn btn-secondary btn-sm" onclick="loadDocuments()">🔄 Atualizar</button>
          </div>
        </div>

        <div class="table-responsive">
          <table>
            <thead>
              <tr>
                <th>ID / Nome Original</th>
                <th>MIME</th>
                <th>Status</th>
                <th>Criado Em</th>
                <th>Ações</th>
              </tr>
            </thead>
            <tbody id="docs-table-body">
              <tr>
                <td colspan="5" style="text-align: center; color: var(--text-dim); padding: 2rem;">Carregando documentos...</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>

    <!-- TAB 3: FILA DE REVISÃO HUMANA -->
    <div id="tab-review" class="tab-pane">
      <div class="card">
        <div class="card-title">
          <span>Fila de Revisão Humana (SELECT FOR UPDATE SKIP LOCKED)</span>
          <div style="display: flex; gap: 0.5rem;">
            <button class="btn btn-secondary btn-sm" onclick="loadReviewQueue()">🔄 Atualizar Fila</button>
          </div>
        </div>

        <div id="review-rbac-warning" style="display: none; margin-bottom: 1rem; padding: 0.75rem; background: rgba(239, 68, 68, 0.1); border: 1px solid rgba(239, 68, 68, 0.2); border-radius: 8px; color: #fca5a5; font-size: 0.85rem;">
          ⚠️ Você está logado como <strong>ATTENDANT</strong>. Para acessar a fila de revisão humana, mude sua persona no topo para <strong>REVIEWER</strong> ou <strong>ADMIN</strong>.
        </div>

        <div class="table-responsive">
          <table>
            <thead>
              <tr>
                <th>ID</th>
                <th>Nome Original</th>
                <th>Tipo Sugerido</th>
                <th>Confiança</th>
                <th>Motivo da Fila</th>
                <th>Ação</th>
              </tr>
            </thead>
            <tbody id="review-table-body">
              <tr>
                <td colspan="6" style="text-align: center; color: var(--text-dim); padding: 2rem;">Carregando fila...</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>

    <!-- TAB 4: MÉTRICAS & MONITORAMENTO -->
    <div id="tab-monitoring" class="tab-pane">
      <div class="card" style="margin-bottom: 1.5rem;">
        <div class="card-title">
          <span>Métricas Operacionais da Fila de IA (Restrito: ADMIN)</span>
          <button class="btn btn-secondary btn-sm" onclick="loadMonitoringMetrics()">🔄 Atualizar Métricas</button>
        </div>

        <div id="monitoring-rbac-warning" style="display: none; margin-bottom: 1rem; padding: 0.75rem; background: rgba(239, 68, 68, 0.1); border: 1px solid rgba(239, 68, 68, 0.2); border-radius: 8px; color: #fca5a5; font-size: 0.85rem;">
          ⚠️ Esta área exige o papel <strong>ADMIN</strong>. Se receber 403 Forbidden, alterne a persona no topo para Admin.
        </div>

        <div class="grid-3" id="metrics-grid">
          <div class="card" style="background: var(--bg-card);">
            <p style="font-size: 0.75rem; color: var(--text-muted);">Jobs na Fila (Waiting)</p>
            <p id="metric-waiting" style="font-size: 1.8rem; font-weight: 800; color: var(--primary);">-</p>
          </div>
          <div class="card" style="background: var(--bg-card);">
            <p style="font-size: 0.75rem; color: var(--text-muted);">Jobs em Execução (Active)</p>
            <p id="metric-active" style="font-size: 1.8rem; font-weight: 800; color: var(--warning);">-</p>
          </div>
          <div class="card" style="background: var(--bg-card);">
            <p style="font-size: 0.75rem; color: var(--text-muted);">Jobs Concluídos (Completed)</p>
            <p id="metric-completed" style="font-size: 1.8rem; font-weight: 800; color: var(--success);">-</p>
          </div>
          <div class="card" style="background: var(--bg-card);">
            <p style="font-size: 0.75rem; color: var(--text-muted);">Jobs com Falha (Failed)</p>
            <p id="metric-failed" style="font-size: 1.8rem; font-weight: 800; color: var(--danger);">-</p>
          </div>
          <div class="card" style="background: var(--bg-card);">
            <p style="font-size: 0.75rem; color: var(--text-muted);">Status do Redis</p>
            <p id="metric-redis" style="font-size: 1.2rem; font-weight: 700; color: var(--purple);">-</p>
          </div>
        </div>
      </div>
    </div>

    <!-- TAB 5: LABORATÓRIO DE SEGURANÇA OWASP -->
    <div id="tab-security" class="tab-pane">
      <div class="grid-2">
        <div class="card">
          <div class="card-title">
            <span>🛡️ Teste de Proteção Anti-BOLA / IDOR</span>
          </div>
          <p style="font-size: 0.85rem; color: var(--text-muted); margin-bottom: 1rem;">
            Simule o Usuário B (com outro token JWT) tentando acessar um documento pertencente ao Usuário A. A API deve retornar estritamente <strong>404 Not Found</strong>.
          </p>
          <div class="form-group">
            <label class="form-label">ID do Documento Alvo:</label>
            <input type="text" id="sec-target-doc-id" class="form-input" placeholder="Cole o ID de um documento aqui">
          </div>
          <button class="btn btn-warning btn-sm" onclick="testBOLAAttack()">Simular Ataque BOLA ⚔️</button>
          <div id="sec-bola-result" style="margin-top: 1rem; display: none;">
            <pre class="code-box" id="sec-bola-output"></pre>
          </div>
        </div>

        <div class="card">
          <div class="card-title">
            <span>🛡️ Teste de Prevenção RBAC (BFLA)</span>
          </div>
          <p style="font-size: 0.85rem; color: var(--text-muted); margin-bottom: 1rem;">
            Tente executar uma ação de Revisor ou Admin utilizando um token com perfil <code>ATTENDANT</code>.
          </p>
          <button class="btn btn-danger btn-sm" onclick="testRBACViolation()">Disparar Ação Não Autorizada 🚫</button>
          <div id="sec-rbac-result" style="margin-top: 1rem; display: none;">
            <pre class="code-box" id="sec-rbac-output"></pre>
          </div>
        </div>
      </div>
    </div>
  </main>

  <!-- Modal de Detalhes do Documento -->
  <div class="modal-overlay" id="doc-modal">
    <div class="modal-content">
      <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 1rem;">
        <h3 style="font-size: 1.1rem; font-weight: 700;">Detalhes do Documento & IA</h3>
        <button class="btn btn-secondary btn-sm" onclick="closeDocModal()">✕</button>
      </div>

      <div id="modal-loading" style="text-align: center; padding: 2rem; color: var(--text-dim);">Carregando detalhes...</div>

      <div id="modal-body" style="display: none;">
        <div style="margin-bottom: 1rem;">
          <p style="font-size: 0.75rem; color: var(--text-muted);">Nome Original & Status:</p>
          <div style="display: flex; align-items: center; gap: 0.5rem; margin-top: 0.25rem;">
            <strong id="m-filename"></strong>
            <span id="m-status-badge" class="badge"></span>
          </div>
        </div>

        <!-- AI Confidence Section -->
        <div id="m-ai-section" style="background: var(--bg-card); border-radius: 8px; padding: 1rem; margin-bottom: 1rem;">
          <div style="display: flex; justify-content: space-between; align-items: center;">
            <span style="font-size: 0.8rem; font-weight: 600;">Confiança da IA vs. Threshold:</span>
            <span id="m-score-val" style="font-weight: 700; font-family: 'JetBrains Mono'; color: var(--primary);"></span>
          </div>
          <div class="progress-track">
            <div id="m-score-bar" class="progress-fill" style="width: 0%;"></div>
          </div>
          <div style="display: flex; justify-content: space-between; font-size: 0.7rem; color: var(--text-dim); margin-top: 0.25rem;">
            <span>0%</span>
            <span id="m-threshold-label">Threshold: 80%</span>
            <span>100%</span>
          </div>
        </div>

        <!-- Extracted Fields -->
        <div style="margin-bottom: 1rem;">
          <p style="font-size: 0.8rem; font-weight: 600; margin-bottom: 0.5rem;">Campos Extraídos pela IA:</p>
          <div id="m-fields-container" style="display: flex; flex-direction: column; gap: 0.4rem;"></div>
        </div>

        <!-- Raw JSON -->
        <div>
          <p style="font-size: 0.75rem; color: var(--text-muted); margin-bottom: 0.25rem;">JSON Completo:</p>
          <pre class="code-box" id="m-raw-json"></pre>
        </div>
      </div>
    </div>
  </div>

  <!-- Modal de Revisão Humana -->
  <div class="modal-overlay" id="review-modal">
    <div class="modal-content">
      <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 1rem;">
        <h3 style="font-size: 1.1rem; font-weight: 700;">Julgamento Humano do Documento</h3>
        <button class="btn btn-secondary btn-sm" onclick="closeReviewModal()">✕</button>
      </div>

      <input type="hidden" id="rev-doc-id">
      <div style="margin-bottom: 1rem;">
        <p style="font-size: 0.8rem; color: var(--text-muted);">Documento:</p>
        <p id="rev-doc-title" style="font-weight: 700;"></p>
      </div>

      <div class="form-group">
        <label class="form-label">Ação de Revisão:</label>
        <select id="rev-action" class="form-select" onchange="toggleReviewFields(this.value)">
          <option value="APPROVED">✅ APROVAR (APPROVED)</option>
          <option value="REJECTED">❌ REJEITAR (REJECTED)</option>
          <option value="REPROCESS">🔄 REPROCESSAR (REPROCESS)</option>
          <option value="MARKED_DUPLICATE">📋 MARCAR DUPLICATA (MARKED_DUPLICATE)</option>
        </select>
      </div>

      <div class="form-group" id="rev-notes-group">
        <label class="form-label">Observações / Justificativa:</label>
        <textarea id="rev-notes" class="form-textarea" placeholder="Insira o motivo da decisão..."></textarea>
      </div>

      <div style="display: flex; justify-content: flex-end; gap: 0.5rem; margin-top: 1.5rem;">
        <button class="btn btn-secondary btn-sm" onclick="closeReviewModal()">Cancelar</button>
        <button class="btn btn-sm" onclick="submitReviewAction()">Confirmar Decisão</button>
      </div>
    </div>
  </div>

  <!-- Modal Token JWT -->
  <div class="modal-overlay" id="token-modal">
    <div class="modal-content">
      <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 1rem;">
        <h3 style="font-size: 1.1rem; font-weight: 700;">Token JWT Ativo</h3>
        <button class="btn btn-secondary btn-sm" onclick="closeTokenModal()">✕</button>
      </div>

      <div class="form-group">
        <label class="form-label">Payload Decodificado:</label>
        <pre class="code-box" id="token-payload-display"></pre>
      </div>

      <div class="form-group">
        <label class="form-label">Token Bearer:</label>
        <textarea id="token-raw-display" class="form-textarea" readonly style="font-family: 'JetBrains Mono'; font-size: 0.75rem;"></textarea>
      </div>

      <button class="btn btn-secondary btn-sm" onclick="copyTokenToClipboard()">📋 Copiar Token</button>
    </div>
  </div>

  <!-- Toast notifications -->
  <div class="toast-container" id="toast-container"></div>

  <!-- Client Logic -->
  <script>
    let currentAuth = {
      role: 'ATTENDANT',
      sub: 'attendant-01',
      tenantId: 'tenant-alpha',
      token: ''
    };

    let selectedUploadFile = null;

    // Inicia gerando token inicial
    window.addEventListener('DOMContentLoaded', async () => {
      await switchPersona('ATTENDANT', 'attendant-01', 'tenant-alpha');
      checkHealth();
      setupDragDrop();
    });

    async function switchPersona(role, sub, tenantId) {
      currentAuth.role = role;
      currentAuth.sub = sub;
      currentAuth.tenantId = tenantId;

      document.querySelectorAll('.persona-btn').forEach(btn => {
        btn.classList.toggle('active', btn.innerText.includes(role === 'ATTENDANT' ? 'Atendente' : role === 'REVIEWER' ? 'Revisor' : 'Admin'));
      });

      document.getElementById('current-role-badge').innerText = role;

      try {
        const res = await fetch('/auth/dev-token', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ role, sub, tenantId })
        });
        const data = await res.json();
        currentAuth.token = data.token;
        showToast(\`Persona alternada: \${role} (\${sub})\`, 'success');
      } catch (err) {
        showToast('Erro ao obter token de desenvolvimento', 'error');
      }
    }

    async function checkHealth() {
      try {
        const res = await fetch('/health');
        if (res.ok) {
          document.getElementById('health-status').style.borderColor = 'rgba(16, 185, 129, 0.25)';
          document.getElementById('health-text').innerText = 'API Online';
        }
      } catch (e) {
        document.getElementById('health-status').style.borderColor = 'rgba(239, 68, 68, 0.25)';
        document.getElementById('health-text').innerText = 'API Offline';
      }
    }

    function switchTab(tabId) {
      document.querySelectorAll('.tab-pane').forEach(el => el.classList.remove('active'));
      document.querySelectorAll('.tab-btn').forEach(el => el.classList.remove('active'));
      
      const target = document.getElementById(tabId);
      if (target) target.classList.add('active');
      
      const btn = Array.from(document.querySelectorAll('.tab-btn')).find(b => b.getAttribute('onclick').includes(tabId));
      if (btn) btn.classList.add('active');

      if (tabId === 'tab-docs') loadDocuments();
      if (tabId === 'tab-review') loadReviewQueue();
      if (tabId === 'tab-monitoring') loadMonitoringMetrics();
    }

    function setupDragDrop() {
      const dropzone = document.getElementById('dropzone');
      ['dragenter', 'dragover'].forEach(name => {
        dropzone.addEventListener(name, (e) => { e.preventDefault(); dropzone.classList.add('dragover'); });
      });
      ['dragleave', 'drop'].forEach(name => {
        dropzone.addEventListener(name, (e) => { e.preventDefault(); dropzone.classList.remove('dragover'); });
      });
      dropzone.addEventListener('drop', (e) => {
        if (e.dataTransfer.files.length) handleFileSelected(e.dataTransfer.files[0]);
      });
    }

    function handleFileSelected(file) {
      if (!file) return;
      selectedUploadFile = file;
      document.getElementById('selected-file-info').style.display = 'block';
      document.getElementById('file-name').innerText = file.name;
      document.getElementById('file-size').innerText = \`\${(file.size / 1024).toFixed(1)} KB • \${file.type || 'MIME desconhecido'}\`;
    }

    async function performUpload() {
      if (!selectedUploadFile) return showToast('Selecione um arquivo primeiro', 'error');

      const formData = new FormData();
      formData.append('file', selectedUploadFile);

      showToast('Enviando documento...', 'info');

      try {
        const res = await fetch('/documents/upload', {
          method: 'POST',
          headers: { 'Authorization': \`Bearer \${currentAuth.token}\` },
          body: formData
        });

        const data = await res.json();

        if (!res.ok) {
          showToast(\`Erro no upload: \${data.message || data.error}\`, 'error');
          return;
        }

        showToast('Documento recebido com sucesso!', 'success');
        displayUploadResult(data);
      } catch (err) {
        showToast(\`Falha na requisição: \${err.message}\`, 'error');
      }
    }

    function displayUploadResult(data) {
      document.getElementById('upload-empty-state').style.display = 'none';
      document.getElementById('upload-result-container').style.display = 'block';

      document.getElementById('res-doc-id').innerText = data.id;
      document.getElementById('res-hash').innerText = data.sha256Hash || 'N/A';
      document.getElementById('res-status').innerText = data.status;
      document.getElementById('res-raw-json').innerText = JSON.stringify(data, null, 2);

      const pill = document.getElementById('upload-status-pill');
      pill.style.display = 'inline-flex';
      pill.className = 'badge ' + getBadgeClass(data.status);
      pill.innerText = data.status;
    }

    async function generateAndUploadSample(type) {
      let blob, filename;
      if (type === 'CNH') {
        blob = new Blob(['%PDF-1.4 Fake CNH Document Binary Content for DOC Intelligence Studio Testing'], { type: 'application/pdf' });
        filename = 'cnh-amostra.pdf';
      } else if (type === 'RG') {
        const jpegHeader = new Uint8Array([0xFF, 0xD8, 0xFF, 0xE0, 0x00, 0x10, 0x4A, 0x46, 0x49, 0x46]);
        blob = new Blob([jpegHeader, 'Fake RG Document Body'], { type: 'image/jpeg' });
        filename = 'rg-amostra.jpg';
      } else if (type === 'COMPROVANTE_RESIDENCIA') {
        blob = new Blob(['%PDF-1.4 Conta de Luz Residencial Amostra'], { type: 'application/pdf' });
        filename = 'comprovante-luz.pdf';
      } else if (type === 'MALWARE_TEST') {
        // MZ executable header disguised as PDF to test Magic Bytes defense
        const exeHeader = new Uint8Array([0x4D, 0x5A, 0x90, 0x00, 0x03, 0x00]);
        blob = new Blob([exeHeader, 'Malicious executable disguised as pdf'], { type: 'application/pdf' });
        filename = 'malware-disfarcado.pdf';
      }

      selectedUploadFile = new File([blob], filename, { type: blob.type });
      handleFileSelected(selectedUploadFile);
      await performUpload();
    }

    async function loadDocuments() {
      const tbody = document.getElementById('docs-table-body');
      tbody.innerHTML = '<tr><td colspan="5" style="text-align: center; color: var(--text-dim); padding: 2rem;">Carregando documentos...</td></tr>';

      try {
        const res = await fetch('/documents?limit=20', {
          headers: { 'Authorization': \`Bearer \${currentAuth.token}\` }
        });
        const data = await res.json();

        if (!res.ok) {
          tbody.innerHTML = \`<tr><td colspan="5" style="text-align: center; color: var(--danger);">\${data.message || data.error}</td></tr>\`;
          return;
        }

        document.getElementById('docs-count').innerText = data.total || data.data.length;

        if (data.data.length === 0) {
          tbody.innerHTML = '<tr><td colspan="5" style="text-align: center; color: var(--text-dim); padding: 2rem;">Nenhum documento encontrado neste tenant/escopo.</td></tr>';
          return;
        }

        tbody.innerHTML = data.data.map(doc => \`
          <tr>
            <td>
              <div style="font-weight: 600;">\${doc.originalFilename}</div>
              <div style="font-family: 'JetBrains Mono'; font-size: 0.7rem; color: var(--text-dim);">\${doc.id}</div>
            </td>
            <td><code style="font-size: 0.75rem;">\${doc.mimeType}</code></td>
            <td><span class="badge \${getBadgeClass(doc.status)}">\${doc.status}</span></td>
            <td style="font-size: 0.75rem; color: var(--text-muted);">\${new Date(doc.createdAt).toLocaleString('pt-BR')}</td>
            <td>
              <button class="btn btn-secondary btn-sm" onclick="openDocModal('\${doc.id}')">Ver Detalhes 🔍</button>
            </td>
          </tr>
        \`).join('');
      } catch (err) {
        tbody.innerHTML = \`<tr><td colspan="5" style="text-align: center; color: var(--danger);">Erro: \${err.message}</td></tr>\`;
      }
    }

    async function openDocModal(docId) {
      const modal = document.getElementById('doc-modal');
      const loading = document.getElementById('modal-loading');
      const body = document.getElementById('modal-body');
      
      modal.classList.add('open');
      loading.style.display = 'block';
      body.style.display = 'none';

      try {
        const res = await fetch(\`/documents/\${docId}\`, {
          headers: { 'Authorization': \`Bearer \${currentAuth.token}\` }
        });
        const data = await res.json();

        loading.style.display = 'none';
        body.style.display = 'block';

        document.getElementById('m-filename').innerText = data.originalFilename;
        const badge = document.getElementById('m-status-badge');
        badge.className = 'badge ' + getBadgeClass(data.status);
        badge.innerText = data.status;

        // Confidence score
        const score = data.processingResult?.confidenceScore ?? 0;
        const threshold = (data.processingResult?.confidenceThresholdUsed ?? 0.8) * 100;
        const scorePct = Math.round(score * 100);
        document.getElementById('m-score-val').innerText = \`\${scorePct}%\`;
        document.getElementById('m-score-bar').style.width = \`\${scorePct}%\`;
        document.getElementById('m-threshold-label').innerText = \`Threshold: \${threshold}%\`;

        // Extracted fields
        const fields = data.processingResult?.extractedFields || {};
        const fieldsCont = document.getElementById('m-fields-container');
        if (Object.keys(fields).length === 0) {
          fieldsCont.innerHTML = '<span style="font-size: 0.8rem; color: var(--text-dim);">Nenhum campo extraído até o momento.</span>';
        } else {
          fieldsCont.innerHTML = Object.entries(fields).map(([k, v]) => \`
            <div style="display: flex; justify-content: space-between; background: var(--bg-card); padding: 0.4rem 0.6rem; border-radius: 6px; font-size: 0.8rem;">
              <strong style="color: var(--text-muted);">\${k}:</strong>
              <span style="font-family: 'JetBrains Mono';">\${v}</span>
            </div>
          \`).join('');
        }

        document.getElementById('m-raw-json').innerText = JSON.stringify(data, null, 2);
      } catch (err) {
        loading.innerText = 'Erro ao carregar documento: ' + err.message;
      }
    }

    function closeDocModal() { document.getElementById('doc-modal').classList.remove('open'); }

    async function loadReviewQueue() {
      const tbody = document.getElementById('review-table-body');
      const warning = document.getElementById('review-rbac-warning');
      tbody.innerHTML = '<tr><td colspan="6" style="text-align: center; color: var(--text-dim); padding: 2rem;">Carregando fila...</td></tr>';
      warning.style.display = currentAuth.role === 'ATTENDANT' ? 'block' : 'none';

      try {
        const res = await fetch('/review/queue?limit=10', {
          headers: { 'Authorization': \`Bearer \${currentAuth.token}\` }
        });
        const data = await res.json();

        if (!res.ok) {
          tbody.innerHTML = \`<tr><td colspan="6" style="text-align: center; color: var(--danger);">\${data.message || data.error}</td></tr>\`;
          return;
        }

        if (data.data.length === 0) {
          tbody.innerHTML = '<tr><td colspan="6" style="text-align: center; color: var(--text-dim); padding: 2rem;">Fila vazia! Nenhum documento aguardando revisão humana.</td></tr>';
          return;
        }

        tbody.innerHTML = data.data.map(item => \`
          <tr>
            <td style="font-family: 'JetBrains Mono'; font-size: 0.75rem;">\${item.id.slice(0, 8)}...</td>
            <td style="font-weight: 600;">\${item.originalFilename}</td>
            <td><code style="font-size: 0.75rem;">\${item.documentType || 'N/A'}</code></td>
            <td><strong>\${Math.round((item.confidenceScore || 0) * 100)}%</strong></td>
            <td><span class="badge badge-review">\${item.failureReason || 'UNDER_REVIEW'}</span></td>
            <td>
              <button class="btn btn-sm" onclick="openReviewModal('\${item.id}', '\${item.originalFilename}')">Julgar ⚖️</button>
            </td>
          </tr>
        \`).join('');
      } catch (err) {
        tbody.innerHTML = \`<tr><td colspan="6" style="text-align: center; color: var(--danger);">Erro: \${err.message}</td></tr>\`;
      }
    }

    function openReviewModal(docId, title) {
      document.getElementById('rev-doc-id').value = docId;
      document.getElementById('rev-doc-title').innerText = title;
      document.getElementById('rev-notes').value = '';
      document.getElementById('review-modal').classList.add('open');
    }

    function closeReviewModal() { document.getElementById('review-modal').classList.remove('open'); }

    async function submitReviewAction() {
      const docId = document.getElementById('rev-doc-id').value;
      const action = document.getElementById('rev-action').value;
      const notes = document.getElementById('rev-notes').value;

      try {
        const res = await fetch(\`/review/\${docId}\`, {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': \`Bearer \${currentAuth.token}\`
          },
          body: JSON.stringify({ action, notes })
        });

        const data = await res.json();
        if (!res.ok) {
          showToast(\`Erro ao julgar: \${data.message || data.error}\`, 'error');
          return;
        }

        showToast(\`Decisão \${action} gravada com sucesso!\`, 'success');
        closeReviewModal();
        loadReviewQueue();
      } catch (err) {
        showToast(\`Erro: \${err.message}\`, 'error');
      }
    }

    async function loadMonitoringMetrics() {
      const warning = document.getElementById('monitoring-rbac-warning');
      warning.style.display = currentAuth.role !== 'ADMIN' ? 'block' : 'none';

      try {
        const res = await fetch('/monitoring/queue-health', {
          headers: { 'Authorization': \`Bearer \${currentAuth.token}\` }
        });
        const data = await res.json();

        if (!res.ok) {
          showToast(\`Monitoramento: \${data.message || data.error}\`, 'error');
          return;
        }

        document.getElementById('metric-waiting').innerText = data.counts?.waiting ?? 0;
        document.getElementById('metric-active').innerText = data.counts?.active ?? 0;
        document.getElementById('metric-completed').innerText = data.counts?.completed ?? 0;
        document.getElementById('metric-failed').innerText = data.counts?.failed ?? 0;
        document.getElementById('metric-redis').innerText = data.redisStatus || 'OK';
      } catch (err) {
        showToast(\`Erro ao carregar métricas: \${err.message}\`, 'error');
      }
    }

    async function testBOLAAttack() {
      const docId = document.getElementById('sec-target-doc-id').value.trim();
      if (!docId) return showToast('Insira o ID de um documento', 'error');

      // Gera token para outro usuário em outro tenant
      const attackerTokenRes = await fetch('/auth/dev-token', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ role: 'ATTENDANT', sub: 'attacker-user-99', tenantId: 'attacker-tenant' })
      });
      const attackerData = await attackerTokenRes.json();

      const res = await fetch(\`/documents/\${docId}\`, {
        headers: { 'Authorization': \`Bearer \${attackerData.token}\` }
      });
      const data = await res.json();

      const out = document.getElementById('sec-bola-output');
      document.getElementById('sec-bola-result').style.display = 'block';
      out.innerText = \`Status HTTP: \${res.status} \${res.statusText}\\n\\nPayload:\\n\${JSON.stringify(data, null, 2)}\`;

      if (res.status === 404) {
        showToast('🛡️ Proteção Anti-BOLA confirmada: Retornou 404 Not Found!', 'success');
      } else {
        showToast('Aviso: Comportamento inesperado na proteção BOLA', 'error');
      }
    }

    async function testRBACViolation() {
      // Cria token de Attendant e tenta acessar métricas de Admin
      const attendantRes = await fetch('/auth/dev-token', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ role: 'ATTENDANT', sub: 'simple-attendant', tenantId: 'tenant-alpha' })
      });
      const attData = await attendantRes.json();

      const res = await fetch('/monitoring/queue-health', {
        headers: { 'Authorization': \`Bearer \${attData.token}\` }
      });
      const data = await res.json();

      const out = document.getElementById('sec-rbac-output');
      document.getElementById('sec-rbac-result').style.display = 'block';
      out.innerText = \`Status HTTP: \${res.status} \${res.statusText}\\n\\nPayload:\\n\${JSON.stringify(data, null, 2)}\`;

      if (res.status === 403) {
        showToast('🛡️ Proteção RBAC confirmada: Retornou 403 Forbidden!', 'success');
      }
    }

    function openTokenModal() {
      document.getElementById('token-payload-display').innerText = JSON.stringify({
        sub: currentAuth.sub,
        role: currentAuth.role,
        tenantId: currentAuth.tenantId,
        issuer: 'doc-intelligence',
        audience: 'doc-intelligence-internal'
      }, null, 2);
      document.getElementById('token-raw-display').value = currentAuth.token;
      document.getElementById('token-modal').classList.add('open');
    }

    function closeTokenModal() { document.getElementById('token-modal').classList.remove('open'); }

    function copyTokenToClipboard() {
      navigator.clipboard.writeText(currentAuth.token);
      showToast('Token JWT copiado para a área de transferência!', 'success');
    }

    function getBadgeClass(status) {
      switch (status) {
        case 'APPROVED': return 'badge-approved';
        case 'UNDER_REVIEW': return 'badge-review';
        case 'PROCESSING': case 'PENDING_PROCESSING': return 'badge-processing';
        case 'DUPLICATE': return 'badge-duplicate';
        case 'REJECTED': case 'FAILED': return 'badge-rejected';
        default: return 'badge-uploaded';
      }
    }

    function showToast(msg, type = 'info') {
      const container = document.getElementById('toast-container');
      const toast = document.createElement('div');
      toast.className = \`toast \${type}\`;
      toast.innerText = msg;
      container.appendChild(toast);
      setTimeout(() => { toast.remove(); }, 4000);
    }
  </script>
</body>
</html>`;
}
