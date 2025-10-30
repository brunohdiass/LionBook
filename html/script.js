// ==============================
// 🌐 CONFIGURAÇÃO DA API
// ==============================
const API_BASE_URL = 'https://projeto-revis-o-api.onrender.com/v1/lionbook';
let API_TOKEN = localStorage.getItem('token');

// Função utilitária para fazer requisições
async function apiRequest(endpoint, options = {}) {
  const headers = {
    'Content-Type': 'application/json',
    ...options.headers
  };

  if (API_TOKEN) {
    headers['Authorization'] = `Bearer ${API_TOKEN}`;
  }

  try {
    console.log(`📡 Fazendo requisição para: ${API_BASE_URL}${endpoint}`, options);
    
    const response = await fetch(`${API_BASE_URL}${endpoint}`, {
      headers,
      ...options
    });

    if (response.status === 401) {
      logout();
      throw new Error('Sessão expirada');
    }

    if (!response.ok) {
      let errorText = await response.text();
      if (errorText.includes('<!DOCTYPE html>')) {
        errorText = `Erro interno do servidor (${response.status})`;
      }
      throw new Error(`Erro API ${response.status}: ${errorText}`);
    }

    const data = await response.json();
    console.log(`✅ Resposta da API:`, data);
    return data;

  } catch (error) {
    console.error('❌ Erro na requisição API:', error);
    throw error;
  }
}

// ==============================
// 🔐 LOGIN
// ==============================
const loginForm = document.getElementById("loginForm");
const togglePassword = document.getElementById("togglePassword");

// ==============================
// 🏠 HOME
// ==============================
const logoutBtn = document.getElementById("logoutBtn");
const welcomeUser = document.getElementById("welcomeUser");
const novoLivroBtn = document.getElementById("novoLivroBtn");
const estoqueBtn = document.getElementById("estoqueBtn");

// ==============================
// 📚 CADASTRO DE LIVROS
// ==============================
const cadastroForm = document.getElementById("cadastroForm");
const cancelarBtn = document.getElementById("cancelarBtn");

// ==============================
// 📊 ESTOQUE
// ==============================
const estoqueForm = document.getElementById("estoqueForm");

// ==============================
// 👁️ TOGGLE PASSWORD VISIBILITY
// ==============================
if (togglePassword) {
  togglePassword.addEventListener("click", function() {
    const passwordInput = document.getElementById("loginSenha");
    const type = passwordInput.getAttribute("type") === "password" ? "text" : "password";
    passwordInput.setAttribute("type", type);
    this.classList.toggle("bi-eye");
    this.classList.toggle("bi-eye-slash");
  });
}

// ==============================
// 🚪 FUNÇÃO DE LOGIN COM USUÁRIO ESTÁTICO
// ==============================
if (loginForm) {
  loginForm.addEventListener("submit", async (e) => {
    e.preventDefault();

    const nome = document.getElementById("loginNome")?.value.trim();
    const senha = document.getElementById("loginSenha")?.value.trim();

    if (!nome || !senha) {
      alert("Preencha todos os campos!");
      return;
    }

    // 🔐 USUÁRIO ESTÁTICO PARA TESTE
    const usuarioTeste = {
      nome: "admin",
      senha: "1234"
    };

    if (nome === usuarioTeste.nome && senha === usuarioTeste.senha) {
      const usuarioLogado = {
        id: 1,
        nome: "admin",
        email: "admin@teste.com"
      };
      
      const tokenSimulado = "token_teste_" + Date.now();
      
      localStorage.setItem('token', tokenSimulado);
      localStorage.setItem('usuarioLogado', JSON.stringify(usuarioLogado));
      API_TOKEN = tokenSimulado;

      alert("Login realizado com sucesso! (Usuário teste)");
      window.location.href = "home.html";
    } else {
      alert("Usuário ou senha incorretos! Use: admin / 1234");
    }

    loginForm.reset();
  });
}

// ==============================
// 🦁 TELA HOME (VERIFICA LOGIN E CARREGA DADOS)
// ==============================
if (welcomeUser) {
  const usuarioLogado = JSON.parse(localStorage.getItem("usuarioLogado"));
  if (usuarioLogado && API_TOKEN) {
    welcomeUser.textContent = ` - Olá, ${usuarioLogado.nome}!`;
    carregarLivrosHome();
  } else {
    window.location.href = "index.html";
  }
}

// ==============================
// 🚪 LOGOUT
// ==============================
function logout() {
  localStorage.removeItem("usuarioLogado");
  localStorage.removeItem("token");
  API_TOKEN = null;
  window.location.href = "index.html";
}

if (logoutBtn) {
  logoutBtn.addEventListener("click", () => {
    const confirmar = confirm("Deseja realmente sair?");
    if (confirmar) {
      logout();
    }
  });
}

// ==============================
// 📚 CADASTRO DE LIVROS COM API - CORRIGIDO
// ==============================
if (cadastroForm) {
  cadastroForm.addEventListener("submit", async (e) => {
    e.preventDefault();

    // ✅ VERIFICAÇÃO SEGURA DOS ELEMENTOS
    const tituloInput = document.getElementById("titulo");
    const quantidadeInput = document.getElementById("quantidade");
    const isbnInput = document.getElementById("isbn");
    const dataPublicacaoInput = document.getElementById("dataPublicacao");

    // Verifica se todos os elementos existem
    if (!tituloInput || !quantidadeInput || !isbnInput || !dataPublicacaoInput) {
      console.error('❌ Elementos do formulário não encontrados:', {
        titulo: !!tituloInput,
        quantidade: !!quantidadeInput,
        isbn: !!isbnInput,
        dataPublicacao: !!dataPublicacaoInput
      });
      alert("Erro: Formulário incompleto. Recarregue a página.");
      return;
    }

    const titulo = tituloInput.value.trim();
    const quantidade = quantidadeInput.value.trim();
    const isbn = isbnInput.value.trim();
    const dataPublicacao = dataPublicacaoInput.value;

    if (!titulo || !quantidade || !isbn || !dataPublicacao) {
      alert("Preencha todos os campos!");
      return;
    }

    try {
      // ✅ FORMATO CORRIGIDO
      const novoLivro = {
        titulo: titulo,
        quantidade: parseInt(quantidade),
        isbn: isbn,
        dataPublicacao: dataPublicacao,
      };

      console.log('📤 Enviando dados do livro:', novoLivro);

      const response = await apiRequest('/livro', {
        method: 'POST',
        body: JSON.stringify(novoLivro)
      });

      alert("📗 Livro cadastrado com sucesso!");
      window.location.href = "home.html";

    } catch (error) {
      console.error('❌ Erro ao cadastrar livro:', error);
      
      if (error.message.includes('500')) {
        alert("❌ Erro interno do servidor. Usando modo local temporariamente...");
        
        // ✅ FALLBACK PARA LOCALSTORAGE
        usarModoLocal(titulo, quantidade, isbn, dataPublicacao);
      } else if (error.message.includes('409') || error.message.includes('ISBN')) {
        alert("Já existe um livro cadastrado com este ISBN!");
      } else if (error.message.includes('400')) {
        alert("Dados inválidos. Verifique os campos preenchidos.");
      } else {
        alert("Erro ao cadastrar livro: " + error.message);
      }
    }
  });
}

// ==============================
// 💾 MODO LOCAL (FALLBACK)
// ==============================
function usarModoLocal(titulo, quantidade, isbn, dataPublicacao) {
  try {
    const livros = JSON.parse(localStorage.getItem('livros')) || [];
    
    // Verifica se ISBN já existe
    const isbnExistente = livros.find(livro => livro.isbn === isbn);
    if (isbnExistente) {
      alert("Já existe um livro cadastrado com este ISBN!");
      return;
    }
    
    const novoLivro = {
      id: Date.now(),
      titulo,
      quantidade: parseInt(quantidade),
      isbn,
      dataPublicacao: formatarData(dataPublicacao),
    };

    livros.push(novoLivro);
    localStorage.setItem('livros', JSON.stringify(livros));

    alert("📗 Livro cadastrado com sucesso! (Modo local)");
    window.location.href = "home.html";
    
  } catch (error) {
    console.error('Erro no modo local:', error);
    alert("Erro ao salvar livro localmente!");
  }
}

// ==============================
// 📋 CARREGAR LIVROS NA HOME COM API - CORRIGIDO
// ==============================
async function carregarLivrosHome() {
  const tbody = document.getElementById("tabelaLivrosBody");
  if (!tbody) {
    console.error('❌ Tabela de livros não encontrada');
    return;
  }

  try {
    // ✅ Tenta carregar da API primeiro
    const response = await apiRequest('/livro');
    const livros = response.data || response;
    
    tbody.innerHTML = '';
    
    if (!livros || livros.length === 0) {
      // ✅ Se não há livros na API, tenta do localStorage
      const livrosLocais = JSON.parse(localStorage.getItem('livros')) || [];
      if (livrosLocais.length > 0) {
        exibirLivrosNaTabela(livrosLocais, tbody);
        return;
      }
      
      tbody.innerHTML = `
        <tr>
          <td colspan="6" style="text-align: center; padding: 20px;">
            Nenhum livro cadastrado. Clique em "NOVO LIVRO" para adicionar.
          </td>
        </tr>
      `;
      return;
    }
    
    exibirLivrosNaTabela(livros, tbody);
    
  } catch (error) {
    console.error('❌ Erro ao carregar livros da API, usando modo local:', error);
    
    // ✅ FALLBACK: Carrega do localStorage
    const livros = JSON.parse(localStorage.getItem('livros')) || [];
    tbody.innerHTML = '';
    
    if (livros.length === 0) {
      tbody.innerHTML = `
        <tr>
          <td colspan="6" style="text-align: center; padding: 20px;">
            Nenhum livro cadastrado. Clique em "NOVO LIVRO" para adicionar.
          </td>
        </tr>
      `;
      return;
    }
    
    exibirLivrosNaTabela(livros, tbody);
  }
}

// ==============================
// 📊 FUNÇÃO AUXILIAR PARA EXIBIR LIVROS
// ==============================
function exibirLivrosNaTabela(livros, tbody) {
  tbody.innerHTML = '';
  
  livros.forEach(livro => {
    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td>${livro.id || livro._id}</td>
      <td>${livro.titulo}</td>
      <td>${livro.quantidade}</td>
      <td>${livro.isbn}</td>
      <td>${formatarData(livro.dataPublicacao)}</td>
      <td class="acoes">
        <button class="btn-editar" onclick="editarLivro('${livro.id || livro._id}')">
          <i class="bi bi-pencil"></i>
        </button>
        <button class="btn-deletar" onclick="deletarLivro('${livro.id || livro._id}')">
          <i class="bi bi-trash"></i>
        </button>
      </td>
    `;
    tbody.appendChild(tr);
  });
}

// ==============================
// 🗑️ DELETAR LIVRO COM API - CORRIGIDO
// ==============================
async function deletarLivro(id) {
  const confirmar = confirm("Tem certeza que deseja excluir este livro?");
  if (confirmar) {
    try {
      // ✅ Tenta deletar da API
      await apiRequest(`/livro/${id}`, {
        method: 'DELETE'
      });
      alert("Livro excluído com sucesso da API!");
      
    } catch (error) {
      console.error('❌ Erro ao deletar da API, deletando localmente:', error);
      
      // ✅ FALLBACK: Deleta do localStorage
      let livros = JSON.parse(localStorage.getItem('livros')) || [];
      livros = livros.filter(livro => (livro.id || livro._id) != id);
      localStorage.setItem('livros', JSON.stringify(livros));
      alert("Livro excluído com sucesso (modo local)!");
    }
    
    await carregarLivrosHome();
  }
}

// ==============================
// ✏️ EDITAR LIVRO
// ==============================
function editarLivro(id) {
  alert(`Funcionalidade de edição para o livro ID: ${id}\nEsta funcionalidade pode ser implementada posteriormente.`);
}

// ==============================
// 📅 FUNÇÕES DE FORMATAÇÃO DE DATA
// ==============================
function formatarData(data) {
  if (!data) return '-';
  try {
    const date = new Date(data);
    return date.toLocaleDateString('pt-BR');
  } catch (e) {
    return data;
  }
}

function formatarDataParaAPI(data) {
  if (!data) return '';
  try {
    const date = new Date(data);
    return date.toISOString().split('T')[0];
  } catch (e) {
    return data;
  }
}

// ==============================
// ➕ BOTÃO NOVO LIVRO
// ==============================
if (novoLivroBtn) {
  novoLivroBtn.addEventListener("click", () => {
    window.location.href = "cadastroLivros.html";
  });
}

// ==============================
// ❌ BOTÃO CANCELAR
// ==============================
if (cancelarBtn) {
  cancelarBtn.addEventListener("click", () => {
    window.location.href = "home.html";
  });
}

// ==============================
// 📊 BOTÃO ESTOQUE
// ==============================
if (estoqueBtn) {
  estoqueBtn.addEventListener("click", () => {
    window.location.href = "estoque.html";
  });
}

// ==============================
// 📦 INICIALIZAÇÃO DA PÁGINA ESTOQUE
// ==============================
if (estoqueForm) {
  carregarLivrosParaEstoque();
  carregarHistoricoEstoque();
  
  estoqueForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    await processarMovimentacaoEstoque();
  });
}

// ==============================
// 📚 CARREGAR LIVROS PARA SELECIONAR NO ESTOQUE COM API
// ==============================
async function carregarLivrosParaEstoque() {
  const livroSelect = document.getElementById("livroSelect");
  if (!livroSelect) return;
  
  try {
    const response = await apiRequest('/livro');
    const livros = response.data || response;
    
    livroSelect.innerHTML = '<option value="">Selecione um livro</option>';
    
    livros.forEach(livro => {
      const option = document.createElement('option');
      option.value = livro.id || livro._id;
      option.textContent = `${livro.titulo} (Estoque: ${livro.quantidade})`;
      option.setAttribute('data-estoque', livro.quantidade);
      livroSelect.appendChild(option);
    });
  } catch (error) {
    console.error('Erro ao carregar livros para estoque:', error);
  }
}

// ==============================
// 📈 PROCESSAR MOVIMENTAÇÃO DE ESTOQUE COM API
// ==============================
async function processarMovimentacaoEstoque() {
  const livroSelect = document.getElementById("livroSelect");
  const tipoMovimento = document.getElementById("tipoMovimento");
  const quantidadeMovimento = document.getElementById("quantidadeMovimento");

  const livroId = livroSelect.value;
  const tipo = tipoMovimento.value;
  const quantidade = parseInt(quantidadeMovimento.value);

  if (!livroId || !tipo || !quantidade) {
    alert("Preencha todos os campos!");
    return;
  }

  try {
    const movimentacao = {
      livroId,
      tipo,
      quantidade,
      data: new Date().toISOString()
    };

    await apiRequest('/estoque/movimentacao', {
      method: 'POST',
      body: JSON.stringify(movimentacao)
    });

    alert(`✅ Movimentação de estoque realizada com sucesso!`);
    
    estoqueForm.reset();
    await carregarLivrosParaEstoque();
    await carregarHistoricoEstoque();
    
  } catch (error) {
    console.error('Erro ao processar movimentação:', error);
    if (error.message.includes('insuficiente')) {
      alert("Quantidade insuficiente em estoque!");
    } else {
      alert("Erro ao processar movimentação de estoque!");
    }
  }
}

// ==============================
// 📋 CARREGAR HISTÓRICO DE ESTOQUE COM API
// ==============================
async function carregarHistoricoEstoque() {
  const historicoBody = document.getElementById("historicoBody");
  if (!historicoBody) return;
  
  try {
    const response = await apiRequest('/estoque/historico');
    const historico = response.data || response;
    
    historicoBody.innerHTML = '';
    
    if (!historico || historico.length === 0) {
      historicoBody.innerHTML = `
        <tr>
          <td colspan="5" style="text-align: center; padding: 20px;">
            Nenhuma movimentação registrada.
          </td>
        </tr>
      `;
      return;
    }
    
    historico.forEach(mov => {
      const tr = document.createElement('tr');
      const tipoClass = mov.tipo === 'entrada' ? 'movimento-entrada' : 'movimento-saida';
      const tipoTexto = mov.tipo === 'entrada' ? 'Entrada' : 'Saída';
      const sinal = mov.tipo === 'entrada' ? '+' : '-';
      
      tr.innerHTML = `
        <td>${formatarDataHora(mov.data)}</td>
        <td>${mov.livroTitulo || mov.titulo}</td>
        <td class="${tipoClass}">${tipoTexto}</td>
        <td class="${tipoClass}">${sinal}${mov.quantidade}</td>
        <td>${mov.estoqueAtual}</td>
      `;
      historicoBody.appendChild(tr);
    });
  } catch (error) {
    console.error('Erro ao carregar histórico:', error);
    historicoBody.innerHTML = `
      <tr>
        <td colspan="5" style="text-align: center; padding: 20px; color: red;">
          Erro ao carregar histórico.
        </td>
      </tr>
    `;
  }
}

// ==============================
// 📅 FORMATAR DATA E HORA
// ==============================
function formatarDataHora(data) {
  if (!data) return '-';
  const date = new Date(data);
  return date.toLocaleString('pt-BR');
}

// ==============================
// 🏠 VOLTAR PARA HOME
// ==============================
function voltarHome() {
  window.location.href = "home.html";
}

// ==============================
// 🔄 VALIDAÇÃO DE QUANTIDADE MÁXIMA PARA SAÍDAS
// ==============================
document.addEventListener('DOMContentLoaded', function() {
  const tipoMovimento = document.getElementById("tipoMovimento");
  const livroSelect = document.getElementById("livroSelect");
  const quantidadeMovimento = document.getElementById("quantidadeMovimento");
  
  if (tipoMovimento && livroSelect && quantidadeMovimento) {
    tipoMovimento.addEventListener('change', validarQuantidadeMaxima);
    livroSelect.addEventListener('change', validarQuantidadeMaxima);
  }
});

function validarQuantidadeMaxima() {
  const tipoMovimento = document.getElementById("tipoMovimento");
  const livroSelect = document.getElementById("livroSelect");
  const quantidadeMovimento = document.getElementById("quantidadeMovimento");
  
  if (!tipoMovimento || !livroSelect || !quantidadeMovimento) return;
  
  const selectedOption = livroSelect.options[livroSelect.selectedIndex];
  const estoqueAtual = parseInt(selectedOption.getAttribute('data-estoque')) || 0;
  
  if (tipoMovimento.value === 'saida') {
    quantidadeMovimento.max = estoqueAtual;
    if (parseInt(quantidadeMovimento.value) > estoqueAtual) {
      quantidadeMovimento.value = estoqueAtual;
    }
  } else {
    quantidadeMovimento.removeAttribute('max');
  }
}

// ==============================
// 🔄 INICIALIZAÇÃO GERAL
// ==============================
document.addEventListener('DOMContentLoaded', function() {
  API_TOKEN = localStorage.getItem('token');
  
  const paginasProtegidas = ['home.html', 'cadastroLivros.html', 'estoque.html'];
  const paginaAtual = window.location.pathname.split('/').pop();
  
  if (paginasProtegidas.includes(paginaAtual)) {
    const usuarioLogado = JSON.parse(localStorage.getItem("usuarioLogado"));
    if (!usuarioLogado || !API_TOKEN) {
      window.location.href = "index.html";
      return;
    }
  }
  
  if (paginaAtual === 'estoque.html') {
    validarQuantidadeMaxima();
  }
  
  if (paginaAtual === 'home.html') {
    carregarLivrosHome();
  }
});

// ==============================
// 🎯 FUNÇÃO PARA LIMPAR DADOS (APENAS PARA DESENVOLVIMENTO)
// ==============================
async function limparDados() {
  if (confirm('⚠️ ATENÇÃO: Isso irá limpar TODOS os dados do sistema. Continuar?')) {
    try {
      localStorage.removeItem('livros');
      localStorage.removeItem('historicoEstoque');
      alert('Dados limpos com sucesso!');
      if (window.location.pathname.includes('home.html')) {
        await carregarLivrosHome();
      }
    } catch (error) {
      console.error('Erro ao limpar dados:', error);
      alert('Erro ao limpar dados!');
    }
  }
}

// ==============================
// 📊 RELATÓRIO DE ESTOQUE COM API
// ==============================
async function gerarRelatorioEstoque() {
  try {
    const response = await apiRequest('/livro');
    const livros = response.data || response;
    
    if (!livros || livros.length === 0) {
      alert("Nenhum livro cadastrado para gerar relatório.");
      return;
    }
    
    let relatorio = "📊 RELATÓRIO DE ESTOQUE\n\n";
    let totalLivros = 0;
    
    livros.forEach(livro => {
      relatorio += `📖 ${livro.titulo}\n`;
      relatorio += `   ISBN: ${livro.isbn}\n`;
      relatorio += `   Estoque: ${livro.quantidade}\n`;
      relatorio += `   Publicação: ${formatarData(livro.dataPublicacao)}\n\n`;
      totalLivros += livro.quantidade;
    });
    
    relatorio += `📈 TOTAL GERAL: ${totalLivros} livros em estoque`;
    
    alert(relatorio);
  } catch (error) {
    console.error('Erro ao gerar relatório:', error);
    alert('Erro ao gerar relatório!');
  }
}