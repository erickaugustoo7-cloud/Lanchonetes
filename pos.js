let carrinho = [];
let cardapioData = [];
let categoriaAtiva = null;
let subcategoriaAtiva = null;

// Mapeamento de ícones por categoria
const iconesCategoria = {
    "Lanches": "fa-burger",
    "Bebidas": "fa-wine-glass",
    "Porções": "fa-drumstick-bite",
    "Sobremesas": "fa-ice-cream",
    "Combos": "fa-boxes-stacked",
    "Extras": "fa-circle-plus"
};

document.addEventListener('DOMContentLoaded', () => {
    carregarCardapio();
});

async function carregarCardapio() {
    try {
        const res = await fetch('/api/cardapio');
        cardapioData = await res.json();
        console.log("Cardápio carregado:", cardapioData);
        renderizarCategorias();
    } catch (err) {
        console.error("Erro ao carregar cardápio", err);
        alert("Erro ao carregar cardápio. Verifique a conexão.");
    }
}

function renderizarCategorias() {
    const sidebar = document.getElementById('sidebar-categorias');
    if (!sidebar) {
        console.error("Elemento sidebar-categorias não encontrado!");
        return;
    }

    sidebar.innerHTML = cardapioData.map((cat, idx) => {
        const icone = iconesCategoria[cat.categoria] || "fa-utensils";
        return `
        <button onclick="selecionarCategoria(${idx})" 
            id="cat-btn-${idx}"
            class="w-full p-2 md:p-3 rounded-xl transition flex flex-col items-center justify-center space-y-1 md:space-y-2 ${idx === 0 ? 'bg-orange-500 text-white' : 'text-gray-600 hover:bg-orange-50'}">
            <i class="fas ${icone} text-base md:text-2xl"></i>
            <span class="text-xs md:text-sm font-bold text-center leading-tight">${cat.categoria.substring(0, 8)}</span>
        </button>
    `}).join('');

    // Seleciona primeira categoria automaticamente
    if (cardapioData.length > 0) {
        selecionarCategoria(0);
    }
}

function selecionarCategoria(idx) {
    categoriaAtiva = idx;
    subcategoriaAtiva = null;

    // Atualiza visual dos botões
    document.querySelectorAll('[id^="cat-btn-"]').forEach((btn, i) => {
        if (i === idx) {
            btn.className = "w-full p-2 md:p-3 rounded-xl transition flex flex-col items-center justify-center space-y-1 md:space-y-2 bg-orange-500 text-white shadow-lg";
        } else {
            btn.className = "w-full p-2 md:p-3 rounded-xl transition flex flex-col items-center justify-center space-y-1 md:space-y-2 text-gray-600 hover:bg-orange-50";
        }
    });

    const categoria = cardapioData[idx];

    // Renderiza subcategorias se houver mais de uma
    if (categoria.subcategorias.length > 1) {
        renderizarSubcategorias(categoria.subcategorias);
    } else {
        document.getElementById('subcategorias-container').classList.add('hidden');
        renderizarProdutos(categoria.subcategorias[0].itens);
    }
}

function renderizarSubcategorias(subcategorias) {
    const container = document.getElementById('subcategorias-container');
    container.classList.remove('hidden');

    container.innerHTML = subcategorias.map((sub, idx) => `
        <button onclick="selecionarSubcategoria(${idx})" 
            id="sub-btn-${idx}"
            class="px-3 md:px-6 py-2 md:py-3 rounded-xl font-bold whitespace-nowrap transition text-sm md:text-base ${idx === 0 ? 'bg-orange-500 text-white' : 'bg-white text-gray-600 hover:bg-orange-50'}">
            ${sub.nome}
        </button>
    `).join('');

    // Seleciona primeira subcategoria
    selecionarSubcategoria(0);
}

function selecionarSubcategoria(idx) {
    subcategoriaAtiva = idx;

    // Atualiza visual
    document.querySelectorAll('[id^="sub-btn-"]').forEach((btn, i) => {
        if (i === idx) {
            btn.className = "px-3 md:px-6 py-2 md:py-3 rounded-xl font-bold whitespace-nowrap transition text-sm md:text-base bg-orange-500 text-white shadow-md";
        } else {
            btn.className = "px-3 md:px-6 py-2 md:py-3 rounded-xl font-bold whitespace-nowrap transition text-sm md:text-base bg-white text-gray-600 hover:bg-orange-50";
        }
    });

    const categoria = cardapioData[categoriaAtiva];
    const subcategoria = categoria.subcategorias[idx];
    renderizarProdutos(subcategoria.itens);
}

function renderizarProdutos(itens) {
    const grid = document.getElementById('produtos-grid');
    if (!grid) {
        console.error("Elemento produtos-grid não encontrado!");
        return;
    }

    console.log(`Renderizando ${itens.length} produtos`);

    if (itens.length === 0) {
        grid.innerHTML = '<div class="col-span-full text-center py-12 text-gray-400"><i class="fas fa-box-open text-4xl mb-4"></i><p>Nenhum produto encontrado</p></div>';
        return;
    }

    // Gradientes coloridos como fallback
    const gradientes = [
        'from-orange-400 to-red-500',
        'from-yellow-400 to-orange-500',
        'from-green-400 to-teal-500',
        'from-blue-400 to-indigo-500',
        'from-purple-400 to-pink-500',
        'from-red-400 to-pink-500'
    ];

    grid.innerHTML = itens.map((item, idx) => {
        const gradiente = gradientes[idx % gradientes.length];
        const temFoto = item.foto && item.foto.trim() !== '';

        return `
        <div class="bg-white rounded-xl shadow-sm hover:shadow-md transition border border-gray-100 flex flex-row h-28 md:h-32 group overflow-hidden relative"> <!-- Horizontal Card -->
            
            <!-- Área da Imagem (Esquerda, Fixa) -->
            <div class="relative w-28 md:w-32 h-full bg-gradient-to-br ${gradiente} flex-shrink-0">
                ${temFoto ? `
                    <img 
                        src="${item.foto}" 
                        alt="${item.nome}" 
                        loading="lazy"
                        class="w-full h-full object-cover absolute inset-0 transition-opacity duration-300"
                        onload="this.style.opacity='1'"
                        onerror="this.style.display='none'"
                    >
                ` : ''}
                <div class="absolute inset-0 flex items-center justify-center pointer-events-none ${temFoto ? 'opacity-0' : 'opacity-50'}">
                    <i class="fas fa-utensils text-white text-2xl md:text-3xl"></i>
                </div>
            </div>

            <!-- Conteúdo (Direita, Flexível) -->
            <div class="p-3 flex flex-col flex-1 min-w-0 justify-between">
                <div>
                    <div class="flex justify-between items-start">
                        <h4 class="font-bold text-gray-800 text-sm md:text-base leading-tight mb-1 line-clamp-2">${item.nome}</h4>
                        <span class="font-bold text-green-600 text-sm whitespace-nowrap ml-2">R$ ${item.preco.toFixed(2).replace('.', ',')}</span>
                    </div>
                    <p class="text-[10px] text-gray-500 line-clamp-2 leading-tight">${item.descricao || ''}</p>
                </div>
                
                <!-- Controles -->
                <div class="flex items-center justify-end">
                    <div class="flex items-center bg-gray-50 rounded-lg p-1 border border-gray-100">
                        <button onclick="remover('${item.id}')" 
                            class="w-7 h-7 md:w-8 md:h-8 rounded-md bg-white text-red-500 shadow-sm flex items-center justify-center active:scale-95 transition border border-gray-200 hover:bg-red-50">
                            <i class="fas fa-minus text-xs"></i>
                        </button>
                        <span id="qtd-${item.id}" class="font-bold text-gray-800 w-8 text-center text-sm">0</span>
                        <button onclick="adicionar('${item.id}', '${item.nome.replace(/'/g, "\\'")}', ${item.preco})" 
                            class="w-7 h-7 md:w-8 md:h-8 rounded-md bg-orange-500 text-white shadow-sm flex items-center justify-center active:scale-95 transition hover:bg-orange-600">
                            <i class="fas fa-plus text-xs"></i>
                        </button>
                    </div>
                </div>
            </div>
        </div>
    `}).join('');


    // Atualiza quantidades se houver itens no carrinho
    carrinho.forEach(item => {
        const el = document.getElementById(`qtd-${item.id}`);
        if (el) el.textContent = item.quantidade;
    });

    console.log('Produtos renderizados com sucesso!');
}

// Variável global para guardar o extra sendo adicionado
let extraPendente = null;

function adicionar(id, nome, preco) {
    // 1. Verificar categoria do item
    let categoriaItem = null;
    let itemData = null;

    // Busca rápida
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
        const lanchesNoCarrinho = carrinho.filter(i => {
            // Simplificação: considera tudo que não é bebida/sobremesa/extra como lanche
            // Ou verifica se tem id numérico (1,2,3...) que são os lanches
            return !isNaN(i.id) || i.id.length < 3; // IDs de lanches são '1', '2'...
        });

        if (lanchesNoCarrinho.length > 0) {
            abrirSelecaoExtra({ id, nome, preco }, lanchesNoCarrinho);
            return;
        }
    }

    // Comportamento Padrão
    adicionarAoCarrinho(id, nome, preco);
}

function adicionarAoCarrinho(id, nome, preco, parentId = null) {
    // Se for um item "novo" (customizado), ele não agrupas por ID simples
    // Mas aqui vamos manter lógica simples: agrupa se ID for igual E não tiver adicionais

    const existente = carrinho.find(i => i.id === id && (!i.adicionais || i.adicionais.length === 0));

    if (existente) {
        existente.quantidade++;
    } else {
        carrinho.push({ id, nome, preco, quantidade: 1, adicionais: [] });
    }
    atualizarUI(id);
}

function abrirSelecaoExtra(extra, lanches) {
    extraPendente = extra;
    const modal = document.getElementById('modal-selecao-extra');
    const painel = document.getElementById('selecao-extra-panel');
    const lista = document.getElementById('lista-lanches-selecao');
    const nomeDisplay = document.getElementById('extra-nome-display');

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
    modal.classList.add('opacity-0');
    painel.classList.remove('scale-100');
    painel.classList.add('scale-95');
    setTimeout(() => modal.classList.add('hidden', 'pointer-events-none'), 300);
}

function confirmarExtra(lancheIdx) {
    if (!extraPendente) return;

    if (lancheIdx === -1) {
        adicionarAoCarrinho(extraPendente.id, extraPendente.nome, extraPendente.preco);
    } else {
        // Encontra o lanche REAL no carrinho (cuidado com filtros)
        // Recalculando quem são os lanches
        const lanchesNoCarrinho = carrinho.filter(i => !isNaN(i.id) || i.id.length < 3);
        const alvo = lanchesNoCarrinho[lancheIdx];

        if (alvo) {
            // Lógica de split se quantidade > 1
            if (alvo.quantidade > 1) {
                alvo.quantidade--;
                // Cria clone
                const novoItem = JSON.parse(JSON.stringify(alvo));
                novoItem.quantidade = 1;
                // Garante array de adicionais
                if (!novoItem.adicionais) novoItem.adicionais = [];
                novoItem.adicionais.push(extraPendente);
                carrinho.push(novoItem);
            } else {
                if (!alvo.adicionais) alvo.adicionais = [];
                alvo.adicionais.push(extraPendente);
            }
        }
    }

    fecharSelecaoExtra();
    atualizarUI();
    // Renderiza carrinho se aberto
    const modal = document.getElementById('modal-carrinho');
    if (modal && !modal.classList.contains('hidden')) renderizarCarrinhoModal();
}

function atualizarUI(id = null) {
    if (id) {
        const el = document.getElementById(`qtd-${id}`);
        // Soma quantidade total desse ID no carrinho (incluindo versões customizadas)
        const qtdTotal = carrinho.filter(i => i.id === id).reduce((acc, curr) => acc + curr.quantidade, 0);
        if (el) el.textContent = qtdTotal;
    }
    atualizarCarrinhoUI();
}

// Função auxiliar para remover item pelo índice no array do carrinho (necessário para itens customizados)
function removerCarrinhoIndex(index) {
    if (index >= 0 && index < carrinho.length) {
        const id = carrinho[index].id;
        carrinho[index].quantidade--;
        if (carrinho[index].quantidade <= 0) {
            carrinho.splice(index, 1);
        }
        atualizarUI(id);
        renderizarCarrinhoModal();
    }
}

function adicionarCarrinhoIndex(index) {
    if (index >= 0 && index < carrinho.length) {
        carrinho[index].quantidade++;
        atualizarUI(carrinho[index].id);
        renderizarCarrinhoModal();
    }
}

function remover(id) {
    // Procura o primeiro item com esse ID
    const index = carrinho.findIndex(i => i.id === id);
    if (index !== -1) {
        removerCarrinhoIndex(index);
    }
}

function removerExtra(itemIndex, extraIndex) {
    if (itemIndex >= 0 && itemIndex < carrinho.length) {
        const item = carrinho[itemIndex];
        if (item.adicionais && extraIndex >= 0 && extraIndex < item.adicionais.length) {
            item.adicionais.splice(extraIndex, 1);

            // Se o item tem quantidade > 1, isso remove o extra de TODAS as unidades daquele item agrupado?
            // NÃO, minha lógica de adicionarAoCarrinho separa itens com extras diferentes.
            // Mas se eu tenho [X-Burger (Qtd: 2) + Bacon], e removo Bacon, vira [X-Burger (Qtd: 2)].
            // Que pode ser mergeado com outro [X-Burger] existente? Sim, idealmente.
            // Mas por simplicidade, apenas remove o extra.

            atualizarUI();
            renderizarCarrinhoModal();
        }
    }
}

function atualizarCarrinhoUI() {
    const total = carrinho.reduce((acc, item) => {
        const extras = item.adicionais ? item.adicionais.reduce((a, b) => a + b.preco, 0) : 0;
        return acc + ((item.preco + extras) * item.quantidade);
    }, 0);
    const count = carrinho.reduce((acc, item) => acc + item.quantidade, 0);

    document.getElementById('header-total').textContent = total.toFixed(2).replace('.', ',');
    document.getElementById('carrinho-total').textContent = `R$ ${total.toFixed(2).replace('.', ',')} `;

    const badge = document.getElementById('header-count');
    if (count > 0) {
        badge.textContent = count;
        badge.classList.remove('scale-0');
        badge.classList.add('scale-100');
    } else {
        badge.classList.remove('scale-100');
        badge.classList.add('scale-0');
    }
}

function abrirCarrinho() {
    if (carrinho.length === 0) {
        alert("Carrinho vazio! Adicione itens primeiro.");
        return;
    }

    renderizarCarrinhoModal();
    const modal = document.getElementById('modal-carrinho');
    const panel = document.getElementById('carrinho-panel');

    modal.classList.remove('hidden', 'pointer-events-none');
    setTimeout(() => {
        modal.classList.remove('opacity-0');
        panel.classList.remove('translate-x-full');
    }, 10);
}

function fecharCarrinho() {
    const modal = document.getElementById('modal-carrinho');
    const panel = document.getElementById('carrinho-panel');

    modal.classList.add('opacity-0');
    panel.classList.add('translate-x-full');

    setTimeout(() => {
        modal.classList.add('hidden', 'pointer-events-none');
    }, 300);
}

function renderizarCarrinhoModal() {
    const lista = document.getElementById('carrinho-lista');
    const count = document.getElementById('carrinho-itens-count');

    const totalItens = carrinho.reduce((acc, i) => acc + i.quantidade, 0);
    count.textContent = `${totalItens} ${totalItens === 1 ? 'item' : 'itens'} `;

    if (carrinho.length === 0) {
        lista.innerHTML = '<p class="text-center text-gray-400 py-8">Carrinho vazio</p>';
        return;
    }

    lista.innerHTML = carrinho.map((item, index) => `
        <div class="bg-white rounded-xl p-3 md:p-4 shadow-sm border border-gray-100 relative overflow-hidden">
            <div class="flex justify-between items-start mb-2 md:mb-3">
                <div class="flex-1">
                    <h4 class="font-bold text-gray-800 text-sm md:text-base">${item.nome}</h4>
                    ${item.adicionais && item.adicionais.length > 0 ? `
                        <div class="mt-1 space-y-1">
                            ${item.adicionais.map((add, idxAd) => `
                                <p class="text-xs text-gray-500 flex items-center justify-between">
                                    <span class="flex items-center"><i class="fas fa-plus text-[10px] text-orange-500 mr-1"></i> ${add.nome} (+ R$ ${add.preco.toFixed(2).replace('.', ',')})</span>
                                    <button onclick="removerExtra(${index}, ${idxAd})" class="w-4 h-4 rounded-full bg-red-50 text-red-500 flex items-center justify-center hover:bg-red-100 transition ml-2">
                                        <i class="fas fa-times text-[10px]"></i>
                                    </button>
                                </p>
                            `).join('')}
                        </div>
                    ` : ''}
                </div>
                <span class="font-bold text-green-600 text-sm md:text-base">R$ ${((item.preco + (item.adicionais ? item.adicionais.reduce((a, b) => a + b.preco, 0) : 0)) * item.quantidade).toFixed(2).replace('.', ',')}</span>
            </div>
            <div class="flex items-center justify-between">
                <div class="flex items-center space-x-2 md:space-x-3">
                    <button onclick="removerCarrinhoIndex(${index})" class="w-7 h-7 md:w-8 md:h-8 rounded-full bg-gray-100 text-gray-600 flex items-center justify-center hover:bg-red-100 hover:text-red-600 transition">
                        <i class="fas fa-minus text-xs md:text-sm"></i>
                    </button>
                    <span class="font-bold text-gray-800 min-w-[24px] md:min-w-[32px] text-center text-sm md:text-base">${item.quantidade}</span>
                    <button onclick="adicionarCarrinhoIndex(${index})" class="w-7 h-7 md:w-8 md:h-8 rounded-full bg-orange-500 text-white flex items-center justify-center hover:bg-orange-600 transition">
                        <i class="fas fa-plus text-xs md:text-sm"></i>
                    </button>
                </div>
                <span class="text-xs md:text-sm text-gray-500">Unit: R$ ${(item.preco + (item.adicionais ? item.adicionais.reduce((a, b) => a + b.preco, 0) : 0)).toFixed(2).replace('.', ',')}</span>
            </div>
        </div>
        `).join('');

    // Lógica de Upsell (Sugestões)
    const itensSugestao = [];
    ['Extras'].forEach(catNome => {
        const cat = cardapioData.find(c => c.categoria === catNome);
        if (cat && cat.subcategorias) {
            cat.subcategorias.forEach(sub => {
                if (sub.itens) itensSugestao.push(...sub.itens);
            });
        }
    });

    // Filtra itens já no carrinho e pega 6 aleatórios
    const sugestoes = itensSugestao
        .filter(i => !carrinho.find(c => c.id === i.id))
        .sort(() => 0.5 - Math.random())
        .slice(0, 6);

    if (sugestoes.length > 0) {
        lista.innerHTML += `
            <div class="mt-6 pt-4 border-t border-gray-100">
                <h3 class="font-bold text-gray-800 mb-3 text-sm flex items-center">
                    <i class="fas fa-fire text-orange-500 mr-2"></i>Turbine seu pedido
                </h3>
                <div class="flex space-x-3 overflow-x-auto pb-2 custom-scrollbar">
                    ${sugestoes.map(s => `
                        <div class="flex-shrink-0 w-32 bg-white rounded-xl p-2 border border-gray-100 shadow-sm flex flex-col">
                            <div class="h-20 w-full mb-2 bg-gray-100 rounded-lg relative overflow-hidden">
                                ${s.foto ? `<img src="${s.foto}" class="w-full h-full object-cover">` : '<div class="flex items-center justify-center h-full text-gray-300"><i class="fas fa-utensils"></i></div>'}
                            </div>
                            <p class="font-bold text-xs text-gray-800 line-clamp-1 mb-1 leading-tight" title="${s.nome}">${s.nome}</p>
                            <div class="flex justify-between items-center mt-auto pt-1">
                                <span class="text-xs font-bold text-green-600">R$ ${s.preco.toFixed(2).replace('.', ',')}</span>
                                <button onclick="adicionar('${s.id}', '${s.nome.replace(/'/g, "\\'")}', ${s.preco})" 
                                    class="w-6 h-6 rounded-lg bg-orange-500 text-white text-xs flex items-center justify-center shadow-sm active:scale-95 transition">
                                    <i class="fas fa-plus"></i>
                                </button>
                            </div>
                        </div>
                    `).join('')}
                </div>
            </div>
        `;
    }
}

function irParaCheckout() {
    fecharCarrinho();
    setTimeout(() => {
        const modal = document.getElementById('modal-checkout');
        const panel = document.getElementById('checkout-panel');

        modal.classList.remove('hidden', 'pointer-events-none');
        setTimeout(() => {
            modal.classList.remove('opacity-0');
            panel.classList.remove('scale-95');
            panel.classList.add('scale-100');
        }, 10);
    }, 300);
}

function fecharCheckout() {
    const modal = document.getElementById('modal-checkout');
    const panel = document.getElementById('checkout-panel');

    modal.classList.add('opacity-0');
    panel.classList.remove('scale-100');
    panel.classList.add('scale-95');

    setTimeout(() => {
        modal.classList.add('hidden', 'pointer-events-none');
    }, 300);
}

function toggleEntrega(isEntrega) {
    const campos = document.getElementById('campos-entrega');
    const msg = document.getElementById('msg-retirada');

    if (isEntrega) {
        campos.classList.remove('hidden');
        msg.classList.add('hidden');
    } else {
        campos.classList.add('hidden');
        msg.classList.remove('hidden');
    }
}

async function finalizarPedido(event) {
    event.preventDefault();

    const nome = document.getElementById('cliente-nome').value;
    const tipoEntrega = document.querySelector('input[name="tipo_entrega"]:checked').value;
    const metodoPagamento = document.querySelector('input[name="pagamento"]:checked').value;

    const pedido = {
        cliente: {
            nome: nome,
            telefone: tipoEntrega === 'ENTREGA' ? document.getElementById('cliente-telefone').value : '',
            endereco: tipoEntrega === 'ENTREGA' ? document.getElementById('endereco-rua').value : 'Balcão'
        },
        itens: carrinho,
        total: carrinho.reduce((acc, i) => acc + (i.preco * i.quantidade), 0),
        pagamento: metodoPagamento,
        tipo_entrega: tipoEntrega,
        bairro: tipoEntrega === 'ENTREGA' ? document.getElementById('endereco-bairro').value : '',
        numero: tipoEntrega === 'ENTREGA' ? document.getElementById('endereco-numero').value : '',
        metodo_pagamento: metodoPagamento
    };

    try {
        const res = await fetch('/api/pedido', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(pedido)
        });

        if (res.ok) {
            const data = await res.json();
            alert(`✅ Pedido #${data.codigo} enviado com sucesso!`);
            carrinho = [];
            atualizarCarrinhoUI();
            fecharCheckout();
            document.getElementById('form-checkout').reset();
        } else {
            const err = await res.json();
            alert(`Erro: ${err.erro || 'Erro desconhecido'} `);
        }
    } catch (err) {
        console.error(err);
        alert("Erro de conexão. Tente novamente.");
    }
}
