// script.js — VERSÃO FINAL COM CHECKOUT COMPLETO E FOTOS (22/11/2025)
const API_URL = 'http://127.0.0.1:5000/api';
let cardapio = [];
let carrinho = [];

async function carregarCardapio() {
    const res = await fetch(`${API_URL}/cardapio`);
    cardapio = await res.json();

    document.getElementById('cardapio-container').innerHTML = cardapio.map(item => `
        <div class="bg-white rounded-2xl shadow-xl overflow-hidden card-hover">
            <img src="${item.foto}" alt="${item.nome}" class="w-full h-48 object-cover">
            <div class="p-6">
                <h3 class="text-2xl font-bold text-gray-800">${item.nome}</h3>
                <p class="text-gray-600 mt-2">${item.descricao}</p>
                <div class="flex justify-between items-center mt-6">
                    <span class="text-3xl font-black text-green-600">R$ ${item.preco.toFixed(2).replace('.',',')}</span>
                    <button onclick="adicionar('${item.id}')" 
                            class="bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-3 px-8 rounded-xl transition shadow-lg">
                        Adicionar
                    </button>
                </div>
            </div>
        </div>
    `).join('');
}

function adicionar(id) {
    const item = cardapio.find(i => i.id === id);
    const existente = carrinho.find(c => c.id === id);
    if (existente) existente.qtd++;
    else carrinho.push({ ...item, qtd: 1 });
    atualizarCarrinho();
}

function atualizarCarrinho() {
    const total = carrinho.reduce((s, i) => s + i.preco * i.qtd, 0);
    document.getElementById('valor-total').textContent = `R$ ${total.toFixed(2).replace('.',',')}`;
    document.getElementById('finalizar-pedido-btn').disabled = carrinho.length === 0;

    // Atualiza resumo no modal
    document.getElementById('resumo-itens').innerHTML = carrinho.map(i => `
        <div class="flex justify-between py-2">
            <span>${i.qtd}× ${i.nome}</span>
            <span>R$ ${(i.preco * i.qtd).toFixed(2).replace('.',',')}</span>
        </div>
    `).join('');
    document.getElementById('total-final').textContent = total.toFixed(2).replace('.',',');
}

// Abrir modal
document.getElementById('finalizar-pedido-btn').onclick = () => {
    if (carrinho.length === 0) return;
    document.getElementById('modal-checkout').classList.remove('hidden');
    document.getElementById('modal-checkout').classList.add('flex');
};

// Fechar modal
function fecharModal() {
    document.getElementById('modal-checkout').classList.add('hidden');
}

// Enviar pedido com dados do cliente
document.getElementById('form-checkout').onsubmit = async (e) => {
    e.preventDefault();
    const pedido = {
        cliente: {
            nome: document.getElementById('nome').value,
            telefone: document.getElementById('telefone').value,
            endereco: document.getElementById('endereco').value,
            obs: document.getElementById('obs').value || "Sem observações"
        },
        itens: carrinho.map(i => ({ nome: i.nome, preco: i.preco, quantidade: i.qtd })),
        total: carrinho.reduce((s, i) => s + i.preco * i.qtd, 0)
    };

    await fetch(`${API_URL}/pedido`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(pedido)
    });

    alert(`Pedido #${Math.floor(Math.random()*9999)} enviado!\nCliente: ${pedido.cliente.nome}\nTotal: R$ ${pedido.total.toFixed(2).replace('.',',')}`);
    fecharModal();
    carrinho = [];
    atualizarCarrinho();
};

// Inicia o sistema
carregarCardapio();
atualizarCarrinho();