document.addEventListener('DOMContentLoaded', () => {
  // ===== Utilitários de log =====
  // Registra uma mensagem de sucesso padronizada no console
  function logSuccess(action, details) {
    try {
      // Mantém um formato consistente para facilitar consulta no console
      console.log(`[OK] ${action}`, details ?? '');
    } catch (_) {
      // Evita quebrar fluxo em ambientes sem console
    }
  }

  // Registra uma mensagem de erro padronizada no console
  function logError(action, error) {
    try {
      console.error(`[ERRO] ${action}`, error);
    } catch (_) {}
  }

  // ===== Persistência (localStorage) =====
  // Chave única de armazenamento dos problemas
  const STORAGE_KEY = 'ps_app_problemas';

  // Lê a lista de problemas do localStorage com tolerância a falhas
  function readProblems() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed;
      logError('read_problems_formato_invalido', parsed);
      return [];
    } catch (e) {
      logError('read_problems', e);
      return [];
    }
  }

  // Salva a lista de problemas no localStorage
  function writeProblems(list) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
      logSuccess('write_problems', { total: list.length });
      return true;
    } catch (e) {
      logError('write_problems', e);
      return false;
    }
  }

  // ===== Funções auxiliares =====
  // Gera um identificador único simples
  function genId() {
    return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
  }

  // Formata data ISO para apresentação local
  function formatDate(isoString) {
    try {
      return new Date(isoString).toLocaleString();
    } catch {
      return isoString;
    }
  }

  // Sanitiza texto para evitar injeção de HTML na lista
  function escapeHtml(str) {
    return String(str).replace(/[&<>'"]/g, ch => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;'
    })[ch]);
  }

  // ===== Validação =====
  // Valida os campos obrigatórios do problema
  function validateProblem(input) {
    const errors = {};
    if (!input.titulo || input.titulo.trim().length < 3) {
      errors.titulo = 'Informe um título (mín. 3 caracteres).';
    }
    if (!input.descricao || input.descricao.trim().length < 5) {
      errors.descricao = 'Informe uma descrição (mín. 5 caracteres).';
    }
    return { valid: Object.keys(errors).length === 0, errors };
  }

  // ===== Roteamento por página =====
  const page = document.body?.dataset?.page;

  // --- Tela inicial ---
  if (page === 'home') {
    const btnCadastro = document.getElementById('btn-ir-cadastro');
    const btnVisualizar = document.getElementById('btn-ir-visualizar');
    if (btnCadastro) {
      btnCadastro.addEventListener('click', () => {
        logSuccess('navegacao_cadastro', 'Usuário clicou para cadastrar');
      });
    }
    if (btnVisualizar) {
      btnVisualizar.addEventListener('click', () => {
        logSuccess('navegacao_visualizar', 'Usuário clicou para visualizar');
      });
    }
  }

  // --- Tela de cadastro ---
  if (page === 'cadastro') {
    const form = document.getElementById('form-problema');
    const errTitulo = document.getElementById('err-titulo');
    const errDescricao = document.getElementById('err-descricao');
    const btnLimpar = document.getElementById('btn-limpar');

    // Limpa mensagens de erro do formulário
    function clearErrors() {
      if (errTitulo) errTitulo.textContent = '';
      if (errDescricao) errDescricao.textContent = '';
    }

    if (btnLimpar) {
      btnLimpar.addEventListener('click', () => {
        clearErrors();
        logSuccess('limpar_formulario', 'Formulário limpo');
      });
    }

    if (form) {
      form.addEventListener('submit', (e) => {
        e.preventDefault();
        clearErrors();

        const titulo = document.getElementById('titulo')?.value || '';
        const descricao = document.getElementById('descricao')?.value || '';
        const solucao = document.getElementById('solucao')?.value || '';
        const categoria = document.getElementById('categoria')?.value || '';

        const { valid, errors } = validateProblem({ titulo, descricao });
        if (!valid) {
          if (errors.titulo && errTitulo) errTitulo.textContent = errors.titulo;
          if (errors.descricao && errDescricao) errDescricao.textContent = errors.descricao;
          logError('validacao_cadastro', errors);
          return;
        }

        const novo = {
          id: genId(),
          titulo: titulo.trim(),
          descricao: descricao.trim(),
          solucao: solucao.trim(),
          categoria: categoria || '',
          criadoEm: new Date().toISOString(),
        };

        const itens = readProblems();
        itens.push(novo);
        const ok = writeProblems(itens);
        if (ok) {
          logSuccess('salvar_problema', { id: novo.id });
          window.location.href = 'visualizar.html';
        } else {
          logError('salvar_problema', 'Falha ao persistir dados');
        }
      });
    }
  }

  // --- Tela de visualização ---
  if (page === 'visualizar') {
    const ul = document.getElementById('lista-problemas');
    const empty = document.getElementById('lista-vazia');
    const busca = document.getElementById('busca');
    const detalhes = document.getElementById('detalhes');
    const detTitulo = document.getElementById('det-titulo');
    const detDescricao = document.getElementById('det-descricao');
    const detSolucao = document.getElementById('det-solucao');
    const detCategoria = document.getElementById('det-categoria');
    const detData = document.getElementById('det-data');
    const btnVoltar = document.getElementById('btn-voltar-lista');
    const btnExcluir = document.getElementById('btn-excluir');

    let cache = readProblems();
    let currentId = null;

    function applyFilter(term) {
      const t = (term || '').toLowerCase().trim();
      return cache.filter(p =>
        p.titulo.toLowerCase().includes(t) || (p.categoria || '').toLowerCase().includes(t)
      );
    }

    function renderList(term) {
      if (!ul || !empty) return;

      const items = applyFilter(term);
      ul.innerHTML = '';
      if (items.length === 0) {
        empty.style.display = 'block';
        ul.style.display = 'none';
        return;
      }
      empty.style.display = 'none';
      ul.style.display = 'block';

      for (const p of items) {
        const li = document.createElement('li');
        li.dataset.id = p.id;
        li.innerHTML = `<span class="title">${escapeHtml(p.titulo)}</span><span class="meta">${escapeHtml(p.categoria || 'Sem categoria')}</span>`;
        li.addEventListener('click', () => showDetails(p.id));
        ul.appendChild(li);
      }
      logSuccess('render_lista', { total: items.length });
    }

    function showDetails(id) {
      const item = cache.find(p => p.id === id);
      if (!item) {
        logError('abrir_detalhes', `ID não encontrado: ${id}`);
        return;
      }
      currentId = id;
      if (detalhes) detalhes.style.display = 'block';
      if (ul) ul.style.display = 'none';
      if (empty) empty.style.display = 'none';

      if (detTitulo) detTitulo.textContent = item.titulo;
      if (detDescricao) detDescricao.textContent = item.descricao;
      if (detSolucao) detSolucao.textContent = item.solucao || '—';
      if (detCategoria) detCategoria.textContent = item.categoria || '—';
      if (detData) detData.textContent = formatDate(item.criadoEm);

      logSuccess('abrir_detalhes', { id });
    }

    if (btnVoltar) {
      btnVoltar.addEventListener('click', () => {
        if (detalhes) detalhes.style.display = 'none';
        renderList(busca?.value || '');
        logSuccess('voltar_lista', 'Retornou à listagem');
      });
    }

    if (btnExcluir) {
      btnExcluir.addEventListener('click', () => {
        if (!currentId) return;
        const confirmar = confirm('Deseja excluir este registro?');
        if (!confirmar) {
          logSuccess('cancelar_exclusao', { id: currentId });
          return;
        }
        cache = cache.filter(p => p.id !== currentId);
        const ok = writeProblems(cache);
        if (ok) {
          logSuccess('excluir_problema', { id: currentId });
          if (detalhes) detalhes.style.display = 'none';
          currentId = null;
          renderList(busca?.value || '');
        } else {
          logError('excluir_problema', 'Falha ao persistir após exclusão');
        }
      });
    }

    if (busca) {
      busca.addEventListener('input', (e) => {
        renderList(e.target.value);
        logSuccess('filtrar_lista', e.target.value);
      });
    }

    // Inicializa a listagem
    renderList('');
  }
});