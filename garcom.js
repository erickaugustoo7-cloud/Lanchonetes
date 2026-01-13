let mesaSelecionada = null;
let carrinho = [];
let cardapioData = [];
let extraPendente = null;

// Inicialização
document.addEventListener('DOMContentLoaded', () => {
    gerarMesas();
    carregarCardapio();
});

function gerarMesas() {
    const grid = document.getElementById('mesas-grid');
    grid.innerHTML = '';
    for (let i = 1; i <= 20; i++) {
        const btn = document.createElement('button');
        btn.className = 'mesa-btn border-2 border-gray-300 rounded-lg p-2 font-bold text-gray-600 hover:bg-gray-50';
        btn.textContent = i;
        btn.onclick = () => selecionarMesa(i, btn);
        grid.appendChild(btn);
    }
}

async function selecionarMesa(num, btn) {
    mesaSelecionada = num;

    document.querySelectorAll('.mesa-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');

    document.getElementById('mesa-info').classList.remove('hidden');
    document.getElementById('num-mesa').textContent = num;

    // Fetch table status
    const respInput = document.getElementById('responsavel');
    respInput.value = '';
    respInput.disabled = true; // Disable while loading

    try {
        const res = await fetch(`/api/mesa/${num}/status`);
        const data = await res.json();
        if (data.aberta && data.responsavel) {
            respInput.value = data.responsavel;
        }
    } catch (e) {
        console.error("Erro ao verificar mesa", e);
    } finally {
        respInput.disabled = false;
        respInput.focus();
    }

    atualizarBotao();
}

function limparMesa() {
    mesaSelecionada = null;
    document.querySelectorAll('.mesa-btn').forEach(b => b.classList.remove('active'));
    document.getElementById('mesa-info').classList.add('hidden');
    document.getElementById('responsavel').value = '';
    atualizarBotao();
}

async function carregarCardapio() {
    try {
        const res = await fetch('/api/cardapio');
        cardapioData = await res.json();
        const categorias = cardapioData;

        const lista = document.getElementById('cardapio-lista');
        lista.innerHTML = '';

        categorias.forEach(cat => {
            const tituloCat = document.createElement('h3');
            tituloCat.className = "font-bold text-gray-800 mt-6 mb-2 border-b border-gray-200 pb-1 text-lg";
            tituloCat.textContent = cat.categoria;
            lista.appendChild(tituloCat);

            cat.subcategorias.forEach(sub => {
                sub.itens.forEach(item => {
                    const div = document.createElement('div');
                    div.className = 'flex justify-between items-start border-b border-gray-100 py-4';
                    div.innerHTML = `
                        <div class="flex-1 pr-2">
                            <p class="font-bold text-gray-800 text-lg">${item.nome}</p>
                            <p class="text-sm text-gray-500 mb-1">${item.descricao || ''}</p>
                            <p class="text-base font-semibold text-green-600">R$ ${item.preco.toFixed(2).replace('.', ',')}</p>
                        </div>
                        <div class="flex items-center bg-gray-100 rounded-full p-1">
                            <button onclick="alterarQtd('${item.id}', -1)" class="w-8 h-8 rounded-full bg-white text-red-500 shadow-sm flex items-center justify-center font-bold disabled:opacity-50">
                                <i class="fas fa-minus"></i>
                            </button>
                            <span id="qtd-${item.id}" class="w-8 text-center font-bold text-gray-700">0</span>
                            <button onclick="alterarQtd('${item.id}', 1, '${item.nome}', ${item.preco})" class="w-8 h-8 rounded-full bg-white text-green-600 shadow-sm flex items-center justify-center font-bold">
                                <i class="fas fa-plus"></i>
                            </button>
                        </div>
                    `;
                    lista.appendChild(div);
                });
            });
        });
    } catch (err) {
        console.error("Erro ao carregar cardápio", err);
        alert("Erro ao carregar cardápio. Tente recarregar a página.");
    }
}

// Função para adicionar Item (com verificação de Extras)
function adicionar(id, nome, preco) {
    // 1. Verificar categoria do item
    let categoriaItem = null;
    let itemData = null;

    for (const cat of cardapioData) {
        if (cat.subcategorias) {
            for (const sub of cat.subcategorias) {
                const found = sub.itens.find(i => i.id === id);
                if (found) {
                    categoriaItem = cat.categoria;
                    itemData = found;
                    break;
                }
            }
        }
        if (itemData) break;
    }

    // 2. Se for Extra/Adicional, verifica se há lanches no carrinho
    const isExtra = categoriaItem === 'Extras' || categoriaItem === 'Porções' || (itemData && itemData.nome.toLowerCase().includes('extra'));

    if (isExtra) {
        const lanchesNoCarrinho = carrinho.filter(i => !isNaN(i.id) || i.id.length < 3);
        if (lanchesNoCarrinho.length > 0) {
            abrirSelecaoExtra({ id, nome, preco }, lanchesNoCarrinho);
            return;
        }
    }

    // Comportamento Padrão
    adicionarAoCarrinho(id, nome, preco);
}

function adicionarAoCarrinho(id, nome, preco) {
    // Agrupa se ID for igual E não tiver adicionais
    const existente = carrinho.find(i => i.id === id && (!i.adicionais || i.adicionais.length === 0));

    if (existente) {
        existente.quantidade++;
    } else {
        carrinho.push({ id, nome, preco, quantidade: 1, adicionais: [] });
    }
    atualizarUI(id);
}

function remover(id) {
    // Remove do último item adicionado com esse ID (simplificação)
    // Ou remove do primeiro que encontrar
    const index = carrinho.findLastIndex(i => i.id === id);
    if (index !== -1) {
        carrinho[index].quantidade--;
        if (carrinho[index].quantidade <= 0) {
            carrinho.splice(index, 1);
        }
        atualizarUI(id);
    }
}

function alterarQtd(id, delta, nome, preco) {
    if (delta > 0) {
        adicionar(id, nome, preco);
    } else {
        remover(id);
    }
}

function atualizarUI(id) {
    const qtdTotal = carrinho.filter(i => i.id === id).reduce((acc, curr) => acc + curr.quantidade, 0);
    const qtdEl = document.getElementById(`qtd-${id}`);

    if (qtdEl) {
        qtdEl.textContent = qtdTotal;
        if (qtdTotal > 0) qtdEl.classList.add('text-blue-600');
        else qtdEl.classList.remove('text-blue-600');
    }

    atualizarTotal();
}

function atualizarTotal() {
    const total = carrinho.reduce((acc, item) => {
        const extras = item.adicionais ? item.adicionais.reduce((a, b) => a + b.preco, 0) : 0;
        return acc + ((item.preco + extras) * item.quantidade);
    }, 0);
    document.getElementById('total').textContent = `R$ ${total.toFixed(2).replace('.', ',')}`;
    atualizarBotao();
}

// Lógica do Modal de Extras (Portado do pos.js)
function abrirSelecaoExtra(extra, lanches) {
    extraPendente = extra;
    const modal = document.getElementById('modal-selecao-extra');
    const painel = document.getElementById('selecao-extra-panel');
    const lista = document.getElementById('lista-lanches-selecao');
    const nomeDisplay = document.getElementById('extra-nome-display');

    if (!modal || !painel || !lista) return;

    nomeDisplay.innerHTML = `Adicionar <b>${extra.nome}</b> para qual item?`;

    lista.innerHTML = lanches.map((lanche, idx) => `
        <button onclick="confirmarExtra(${idx})" class="w-full text-left p-3 rounded-xl border border-gray-100 bg-gray-50 hover:bg-orange-50 hover:border-orange-200 transition flex justify-between items-center group">
            <div>
                <span class="font-bold text-gray-800">${lanche.nome}</span>
                ${lanche.adicionais && lanche.adicionais.length > 0 ? `<p class="text-xs text-gray-500">+ ${lanche.adicionais.length} extras</p>` : ''}
            </div>
            <i class="fas fa-plus-circle text-gray-300 group-hover:text-orange-500 text-xl"></i>
        </button>
    `).join('') + `
        <button onclick="confirmarExtra(-1)" class="w-full text-left p-3 rounded-xl border-2 border-dashed border-gray-300 hover:border-gray-400 text-gray-500 hover:text-gray-700 transition flex items-center justify-center font-bold mt-2">
            Adicionar Separado
        </button>
    `;

    modal.classList.remove('hidden', 'pointer-events-none');
    setTimeout(() => {
        modal.classList.remove('opacity-0');
        painel.classList.remove('scale-95');
        painel.classList.add('scale-100');
    }, 10);
}

function fecharSelecaoExtra() {
    const modal = document.getElementById('modal-selecao-extra');
    const painel = document.getElementById('selecao-extra-panel');
    if (!modal) return;
    modal.classList.add('opacity-0');
    painel.classList.remove('scale-100');
    painel.classList.add('scale-95');
    setTimeout(() => modal.classList.add('hidden', 'pointer-events-none'), 300);
}

function confirmingExtra(lancheIdx) { // Placeholder name correction
    confirmarExtra(lancheIdx);
}

function confirmarExtra(lancheIdx) {
    if (!extraPendente) return;

    if (lancheIdx === -1) {
        adicionarAoCarrinho(extraPendente.id, extraPendente.nome, extraPendente.preco);
    } else {
        const lanchesNoCarrinho = carrinho.filter(i => !isNaN(i.id) || i.id.length < 3);
        const alvo = lanchesNoCarrinho[lancheIdx];

        if (alvo) {
            if (alvo.quantidade > 1) {
                alvo.quantidade--;
                const novoItem = JSON.parse(JSON.stringify(alvo));
                novoItem.quantidade = 1;
                if (!novoItem.adicionais) novoItem.adicionais = [];
                novoItem.adicionais.push(extraPendente);
                carrinho.push(novoItem);

                // Precisa atualizar UI do item alvo
                // Mas IDs são iguais, então atualizarUI(id) recalcula tudo.
            } else {
                if (!alvo.adicionais) alvo.adicionais = [];
                alvo.adicionais.push(extraPendente);
            }
        }
    }

    fecharSelecaoExtra();
    // Atualiza totais. UI de quantidade não muda pois extras não contam como 'itens' no contador do cardápio,
    // mas se adicionou separado (lancheIdx -1), conta.
    // Se vinculou, o item pai continua sendo 1.
    // Entretanto se o extra tiver ID próprio e botão próprio, atualizarUI deve ser chamado para ele se for adicionar separado.

    if (lancheIdx === -1) {
        atualizarUI(extraPendente.id);
    }

    atualizarTotal();
}

function atualizarBotao() {
    const btn = document.getElementById('btn-enviar');
    const responsavel = document.getElementById('responsavel').value.trim();

    // Habilita se tiver mesa selecionada E itens no carrinho
    // Responsável é opcional, mas recomendado. Se quiser obrigatório, adicione && responsavel
    btn.disabled = !mesaSelecionada || carrinho.length === 0;
}

// Atualiza botão quando digita o responsável
document.getElementById('responsavel').addEventListener('input', atualizarBotao);

async function enviarPedido() {
    if (!mesaSelecionada || carrinho.length === 0) return;

    const responsavel = document.getElementById('responsavel').value.trim() || "Mesa " + mesaSelecionada;
    const metodoPagamento = document.getElementById('pagamento').value;
    const btn = document.getElementById('btn-enviar');
    btn.disabled = true;
    btn.innerHTML = '<i class="fas fa-spinner fa-spin mr-2"></i>Enviando...';

    // Agrupar itens iguais
    const itensAgrupados = [];
    carrinho.forEach(item => {
        const existente = itensAgrupados.find(i => i.id === item.id);
        if (existente) {
            existente.quantidade++;
        } else {
            itensAgrupados.push({ ...item });
        }
    });

    const pedido = {
        cliente: {
            nome: responsavel,
            telefone: "",
            endereco: "Local"
        },
        itens: itensAgrupados,
        total: carrinho.reduce((acc, item) => acc + item.preco, 0),
        pagamento: "Aguardando",
        mesa: mesaSelecionada.toString(),
        responsavel_mesa: responsavel,
        metodo_pagamento: metodoPagamento
    };

    try {
        const res = await fetch('/api/pedido', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(pedido)
        });

        if (res.ok) {
            alert(`Pedido enviado com sucesso!`);
            // Reset
            carrinho = [];
            limparMesa();
            document.querySelectorAll('[id^="qtd-"]').forEach(el => {
                el.textContent = '0';
                el.classList.remove('text-blue-600');
            });
            atualizarTotal();
        } else {
            const errData = await res.json();
            alert(`Erro ao enviar pedido: ${errData.erro || 'Erro desconhecido'}`);
        }
    } catch (err) {
        console.error("Erro de conexão:", err);
        alert('Erro de conexão. Verifique se o servidor está rodando.');
    } finally {
        btn.textContent = 'Enviar Pedido';
        atualizarBotao();
    }
}
