let currentOrderId = null;
let currentTotal = 0;
let currentPaid = 0;
let pedidosSelecionadosRomaneio = [];
let pedidosCache = []; // Cache para facilitar acesso

function mudarAba(aba) {
    document.getElementById('view-pedidos').classList.add('hidden');
    document.getElementById('view-romaneios').classList.add('hidden');
    document.getElementById('tab-pedidos').classList.replace('bg-white', 'bg-white/50');
    document.getElementById('tab-pedidos').classList.replace('text-green-600', 'text-gray-600');
    document.getElementById('tab-romaneios').classList.replace('bg-white', 'bg-white/50');
    document.getElementById('tab-romaneios').classList.replace('text-purple-600', 'text-gray-600');

    if (aba === 'pedidos') {
        document.getElementById('view-pedidos').classList.remove('hidden');
        document.getElementById('tab-pedidos').classList.replace('bg-white/50', 'bg-white');
        document.getElementById('tab-pedidos').classList.replace('text-gray-600', 'text-green-600');
    } else {
        document.getElementById('view-romaneios').classList.remove('hidden');
        document.getElementById('tab-romaneios').classList.replace('bg-white/50', 'bg-white');
        document.getElementById('tab-romaneios').classList.replace('text-gray-600', 'text-purple-600');
        atualizarRomaneios();
    }
}

function atualizar() {
    fetch('/api/pedidos')
        .then(r => r.json())
        .then(pedidos => {
            pedidosCache = pedidos;
            renderizarCaixa(pedidos);
            renderizarDeliveryPronto(pedidos);
            atualizarMetricas(pedidos);
        })
        .catch(err => console.error("Erro ao atualizar caixa", err));
}

function atualizarMetricas(pedidos) {
    // Filtra pedidos de hoje (assumindo que o backend retorna data_pedido ou hora)
    // Como o backend agora retorna data_pedido, podemos filtrar melhor.
    // Se não tiver data_pedido, usa hora (fallback para hoje).

    const hoje = new Date().toISOString().split('T')[0];

    const pedidosHoje = pedidos.filter(p => {
        if (p.data_pedido) {
            return p.data_pedido.startsWith(hoje);
        }
        return true; // Fallback: assume que pedidos sem data completa são recentes/hoje
    });

    const totalBruto = pedidosHoje.reduce((acc, p) => acc + parseFloat(p.total), 0);
    const qtdProntos = pedidosHoje.filter(p => p.status === 'PRONTO').length;

    // Lucro Líquido = Total Pago (considerando parciais e totais)
    // Se pago=true, usa total. Se não, usa valor_pago.
    // Mas valor_pago deve ser sempre atualizado.
    const lucroLiquido = pedidosHoje.reduce((acc, p) => acc + (parseFloat(p.valor_pago) || 0), 0);

    document.getElementById('bruto').textContent = `R$ ${totalBruto.toFixed(2).replace('.', ',')}`;
    document.getElementById('qtd').textContent = qtdProntos;
    document.getElementById('lucro').textContent = `R$ ${lucroLiquido.toFixed(2).replace('.', ',')}`;
}

function renderizarCaixa(pedidos) {
    const lista = document.getElementById('view-pedidos');
    lista.innerHTML = '';

    // Filtra pedidos não pagos completamente
    // E que NÃO estão em um romaneio fechado (status_entrega != ENTREGUE)
    const naoPagos = pedidos.filter(p => !p.pago && p.status_entrega !== 'ENTREGUE');

    // Agrupa por mesa
    const mesas = {};
    const individuais = [];

    naoPagos.forEach(p => {
        if (p.mesa) {
            if (!mesas[p.mesa]) mesas[p.mesa] = [];
            mesas[p.mesa].push(p);
        } else {
            individuais.push(p);
        }
    });

    // Renderiza Mesas
    Object.keys(mesas).sort((a, b) => parseInt(a) - parseInt(b)).forEach(mesa => {
        const pedidosMesa = mesas[mesa];
        const totalMesa = pedidosMesa.reduce((acc, p) => acc + parseFloat(p.total), 0);
        const pagoMesa = pedidosMesa.reduce((acc, p) => acc + (parseFloat(p.valor_pago) || 0), 0);
        const restanteMesa = totalMesa - pagoMesa;

        const todosProntos = pedidosMesa.every(p => p.status === 'PRONTO');
        const responsavel = pedidosMesa.find(p => p.responsavel_mesa)?.responsavel_mesa || "Não informado";
        const mainOrderId = pedidosMesa[0].id;

        const card = document.createElement('div');
        card.className = `bg-white rounded-3xl shadow-xl p-6 border-t-8 ${todosProntos ? 'border-green-500' : 'border-orange-500'} flex flex-col`;
        card.innerHTML = `
            <div class="flex justify-between items-start mb-4">
                <div>
                    <h2 class="text-3xl font-black text-gray-800">Mesa ${mesa}</h2>
                    <p class="text-gray-500 text-sm"><i class="fas fa-user mr-1"></i>${responsavel}</p>
                </div>
                <div class="text-right">
                    <span class="block text-2xl font-bold text-blue-600">R$ ${totalMesa.toFixed(2).replace('.', ',')}</span>
                    ${pagoMesa > 0 ? `<span class="text-sm text-green-600 font-bold">Pago: R$ ${pagoMesa.toFixed(2).replace('.', ',')}</span>` : ''}
                </div>
            </div>
            
            <div class="space-y-3 mb-6 flex-1 overflow-y-auto max-h-60 custom-scrollbar">
                ${pedidosMesa.map(p => `
                    <div class="border-b border-gray-100 pb-2 last:border-0">
                        <div class="flex justify-between items-center mb-1">
                            <span class="font-bold text-gray-700">#${p.codigo}</span>
                            <span class="text-xs px-2 py-1 rounded-full ${p.status === 'PRONTO' ? 'bg-green-100 text-green-700' : 'bg-yellow-100 text-yellow-700'} font-bold">${p.status}</span>
                        </div>
                        <p class="text-sm text-gray-600 leading-relaxed">${p.itens.map(i => `${i.quantidade}x ${i.nome}`).join(', ')}</p>
                    </div>
                `).join('')}
            </div>

            <div class="space-y-3 mt-auto">
                <div class="flex space-x-2">
                    <button onclick="abrirModalPagamento('${mainOrderId}', ${totalMesa}, ${pagoMesa})" 
                        class="flex-1 bg-blue-100 text-blue-700 py-3 rounded-xl font-bold hover:bg-blue-200 transition">
                        <i class="fas fa-coins mr-2"></i>Parcial
                    </button>
                    <button onclick="pagarMesa('${mesa}', '${pedidosMesa.map(p => p.id).join(',')}')" 
                        class="flex-1 bg-green-600 text-white py-3 rounded-xl font-bold hover:bg-green-700 transition shadow-lg">
                        <i class="fas fa-check-double mr-2"></i>Fechar
                    </button>
                </div>
            </div>
        `;
        lista.appendChild(card);
    });

    // Renderiza Individuais (Balcão/Delivery)
    if (individuais.length > 0) {
        const cardInd = document.createElement('div');
        cardInd.className = "bg-gray-50 rounded-3xl shadow-xl p-8 border-t-8 border-gray-400 col-span-full";
        cardInd.innerHTML = `
            <h2 class="text-3xl font-black text-gray-800 mb-6 flex items-center">
                <i class="fas fa-shopping-bag mr-3 text-gray-400"></i>Balcão / Delivery
            </h2>
            <div class="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
                ${individuais.map(p => {
            const isEntrega = p.tipo_entrega === 'ENTREGA';
            const detalheEntrega = isEntrega
                ? `<div class="text-xs text-gray-500 mt-2 bg-orange-50 p-3 rounded-lg border border-orange-100">
                             <p class="font-bold text-orange-800 mb-1"><i class="fas fa-motorcycle mr-1"></i>Entrega</p>
                             <p>${p.bairro}, ${p.numero}</p>
                             <p>${p.cliente.nome} - ${p.cliente.telefone}</p>
                             <p class="mt-1 font-bold text-purple-600">${p.status_entrega || 'PENDENTE'}</p>
                           </div>`
                : `<div class="text-xs text-gray-500 mt-2 bg-gray-100 p-3 rounded-lg border border-gray-200 flex items-center"><i class="fas fa-store mr-2"></i>Retirada no Balcão</div>`;

            return `
                    <div class="bg-white p-5 rounded-2xl shadow-sm border border-gray-200 hover:shadow-md transition">
                        <div class="flex justify-between items-start mb-3">
                            <div>
                                <span class="font-bold text-lg text-gray-800">#${p.codigo}</span>
                                <div class="text-xs text-gray-500 mt-1">${p.metodo_pagamento || 'Pagamento pendente'}</div>
                            </div>
                            <span class="text-xl font-bold text-green-600">R$ ${parseFloat(p.total).toFixed(2).replace('.', ',')}</span>
                        </div>
                        <p class="text-sm font-bold text-gray-700 mb-2">${p.cliente.nome}</p>
                        <div class="text-sm text-gray-600 mb-3 space-y-1">
                            ${p.itens.map(i => `
                                <div>
                                    <span class="font-bold">${i.quantidade}x</span> ${i.nome}
                                    ${i.adicionais && i.adicionais.length > 0 ? `
                                        <div class="pl-4 text-xs text-gray-500">
                                            ${i.adicionais.map(add => `+ ${add.nome}`).join('<br>')}
                                        </div>
                                    ` : ''}
                                </div>
                            `).join('')}
                        </div>
                        ${detalheEntrega}
                        <button onclick="pagarPedido('${p.id}')" class="w-full bg-green-500 text-white py-3 rounded-xl font-bold hover:bg-green-600 mt-4 shadow-md transition transform hover:scale-[1.02]">
                            Marcar Pago
                        </button>
                    </div>
                `}).join('')}
            </div>
        `;
        lista.appendChild(cardInd);
    }
}

// --- Lógica de Delivery / Romaneio ---

function renderizarDeliveryPronto(pedidos) {
    const container = document.getElementById('lista-delivery-pronto');
    container.innerHTML = '';

    // Filtra pedidos de ENTREGA que estão PRONTOS e ainda não saíram (PENDENTE)
    // E que NÃO estão pagos (ou estão pagos mas precisam ser entregues)
    // Na verdade, delivery só paga na volta ou antes.
    // O filtro deve ser: ENTREGA + PRONTO + (PENDENTE ou SAIU_ENTREGA mas aqui só mostra PENDENTE para adicionar ao romaneio)
    // Se já saiu, não mostra aqui.

    const prontos = pedidos.filter(p =>
        p.tipo_entrega === 'ENTREGA' &&
        p.status === 'PRONTO' &&
        p.status_entrega === 'PENDENTE'
    );

    if (prontos.length === 0) {
        container.innerHTML = '<p class="text-center text-gray-400 py-4">Nenhum pedido pronto para entrega</p>';
        return;
    }

    // Agrupa por bairro
    const porBairro = {};
    prontos.forEach(p => {
        const bairro = p.bairro || 'Sem Bairro';
        if (!porBairro[bairro]) porBairro[bairro] = [];
        porBairro[bairro].push(p);
    });

    const bairrosOrdenados = Object.keys(porBairro).sort();

    container.innerHTML = bairrosOrdenados.map(bairro => `
        <div class="mb-4">
            <h4 class="font-bold text-gray-700 mb-2 border-b border-gray-100 pb-1 flex items-center">
                <i class="fas fa-map-marker-alt text-orange-500 mr-2"></i> ${bairro}
                <span class="ml-2 bg-gray-100 text-gray-600 text-xs px-2 py-0.5 rounded-full">${porBairro[bairro].length}</span>
            </h4>
            <div class="space-y-2">
                ${porBairro[bairro].map(p => `
                    <div class="p-3 rounded-xl border-2 cursor-pointer transition flex justify-between items-center ${pedidosSelecionadosRomaneio.includes(p.id) ? 'border-purple-500 bg-purple-50' : 'border-gray-100 hover:border-purple-200 bg-white'}"
                         onclick="toggleSelecaoRomaneio('${p.id}')">
                        <div>
                            <div class="flex items-center space-x-2">
                                <span class="font-bold text-gray-800">#${p.codigo}</span>
                                <span class="text-xs text-gray-500">${p.cliente.nome.split(' ')[0]}</span>
                            </div>
                            <p class="text-xs text-gray-400">${p.itens.length} itens • ${p.numero}</p>
                        </div>
                        <span class="font-bold text-green-600 text-sm">R$ ${parseFloat(p.total).toFixed(2).replace('.', ',')}</span>
                    </div>
                `).join('')}
            </div>
        </div>
    `).join('');
}

function toggleSelecaoRomaneio(id) {
    if (pedidosSelecionadosRomaneio.includes(id)) {
        pedidosSelecionadosRomaneio = pedidosSelecionadosRomaneio.filter(pid => pid !== id);
    } else {
        pedidosSelecionadosRomaneio.push(id);
    }
    atualizarUISelecaoRomaneio();
    renderizarDeliveryPronto(pedidosCache); // Re-renderiza para atualizar estilos
}

function atualizarUISelecaoRomaneio() {
    document.getElementById('count-selecionados').textContent = pedidosSelecionadosRomaneio.length;
    const container = document.getElementById('lista-selecionados-romaneio');

    if (pedidosSelecionadosRomaneio.length === 0) {
        container.innerHTML = '<p class="col-span-full text-center text-gray-400 py-8">Arraste ou clique nos pedidos à esquerda para adicionar</p>';
        return;
    }

    container.innerHTML = pedidosSelecionadosRomaneio.map(pid => {
        const p = pedidosCache.find(x => x.id === pid);
        if (!p) return '';
        return `
            <div class="bg-white p-3 rounded-lg shadow-sm border border-purple-100 flex justify-between items-center">
                <div>
                    <span class="font-bold text-gray-800">#${p.codigo}</span>
                    <p class="text-xs text-gray-500 font-bold">${p.cliente.nome}</p>
                    <p class="text-xs text-gray-500"><i class="fas fa-map-marker-alt mr-1"></i>${p.bairro}, ${p.numero}</p>
                </div>
                <button onclick="toggleSelecaoRomaneio('${pid}')" class="text-red-400 hover:text-red-600"><i class="fas fa-times"></i></button>
            </div>
        `;
    }).join('');
}



async function atualizarRomaneios() {
    try {
        const res = await fetch('/api/romaneios/abertos');
        const romaneios = await res.json();
        const container = document.getElementById('lista-romaneios-abertos');

        if (romaneios.length === 0) {
            container.innerHTML = '<p class="text-gray-400 text-center">Nenhum romaneio em aberto.</p>';
            return;
        }

        container.innerHTML = romaneios.map(r => `
            <div class="bg-white border border-gray-200 rounded-xl p-4 shadow-sm">
                <div class="flex justify-between items-center mb-2">
                    <span class="font-bold text-gray-800">${r.motorista}</span>
                    <span class="text-xs bg-purple-100 text-purple-700 px-2 py-1 rounded-full font-bold">EM ENTREGA</span>
                </div>
                <p class="text-xs text-gray-500 mb-4">Saída: ${r.data_saida}</p>
                <button onclick="fecharRomaneio('${r.id}')" class="w-full bg-green-100 text-green-700 py-2 rounded-lg font-bold hover:bg-green-200 transition">
                    <i class="fas fa-check mr-2"></i>Confirmar Retorno
                </button>
            </div>
        `).join('');
    } catch (e) {
        console.error(e);
    }
}

async function fecharRomaneio(id) {
    if (!confirm("Confirmar retorno do motorista e baixa nos pedidos?")) return;

    try {
        const res = await fetch('/api/romaneio/fechar', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ id })
        });

        if (res.ok) {
            atualizarRomaneios();
            atualizar(); // Atualiza lista de pedidos (devem sumir ou marcar entregue)
        } else {
            alert("Erro ao fechar romaneio.");
        }
    } catch (e) {
        console.error(e);
    }
}

async function criarRomaneio() {
    const motorista = document.getElementById('select-motorista').value;

    if (pedidosSelecionadosRomaneio.length === 0) {
        alert("Selecione pelo menos um pedido!");
        return;
    }

    if (!motorista) {
        alert("Selecione um motorista!");
        return;
    }

    try {
        const res = await fetch('/api/romaneios', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                motorista: motorista,
                pedidos: pedidosSelecionadosRomaneio
            })
        });

        const data = await res.json();

        if (res.ok) {
            alert(`Romaneio criado com sucesso!\nMotorista: ${data.motorista}\nID: ${data.id}`);
            pedidosSelecionadosRomaneio = [];
            document.getElementById('select-motorista').value = "";
            atualizarUISelecaoRomaneio();
            atualizarRomaneios();
            atualizar();
        } else {
            alert("Erro ao criar romaneio: " + (data.erro || "Desconhecido"));
        }
    } catch (e) {
        console.error(e);
        alert("Erro de conexão ao criar romaneio.");
    }
}

// --- Pagamentos ---

function pagarPedido(id) {
    if (!confirm("Confirmar pagamento integral deste pedido?")) return;

    fetch(`/api/pedido/${id}/pagar`, { method: 'POST' })
        .then(() => atualizar());
}

function pagarMesa(mesa, ids) {
    const pedidos = pedidosCache.filter(p => p.mesa === mesa && !p.pago);
    if (pedidos.length === 0) return;

    const total = pedidos.reduce((acc, p) => acc + p.total, 0);
    const pago = pedidos.reduce((acc, p) => acc + (p.valor_pago || 0), 0);

    abrirModalPagamento(pedidos[0].id, total, pago, true); // true = fechar mesa
}

// Modal Pagamento
function abrirModalPagamento(id, total, pago, isFechamento = false) {
    currentOrderId = id;
    currentTotal = total;
    currentPaid = pago;

    const restante = total - pago;

    document.getElementById('modal-total-mesa').textContent = `R$ ${total.toFixed(2).replace('.', ',')}`;
    document.getElementById('modal-restante').textContent = `R$ ${restante.toFixed(2).replace('.', ',')}`;

    // Se for fechamento, preenche com o valor total restante
    document.getElementById('valor-pagamento').value = isFechamento ? restante.toFixed(2) : '';

    document.getElementById('modal-pagamento').classList.remove('hidden');
    document.getElementById('valor-pagamento').focus();
}

function fecharModalPagamento() {
    document.getElementById('modal-pagamento').classList.add('hidden');
    currentOrderId = null;
}

function confirmarPagamentoParcial() {
    const valor = parseFloat(document.getElementById('valor-pagamento').value);
    const metodo = document.getElementById('modal-metodo-pagamento').value;

    if (!valor || valor <= 0) {
        alert("Digite um valor válido.");
        return;
    }

    const restante = currentTotal - currentPaid;
    if (valor > restante + 0.01) {
        alert("Valor maior que o restante!");
        return;
    }

    fetch(`/api/pedido/${currentOrderId}/pagar_parcial`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ valor: valor, metodo_pagamento: metodo }) // Envia método
    })
        .then(res => res.json())
        .then(data => {
            if (data.ok) {
                fecharModalPagamento();
                atualizar();
            } else {
                alert("Erro ao processar pagamento.");
            }
        })
        .catch(err => {
            console.error(err);
            alert("Erro de conexão.");
        });
}

atualizar();
setInterval(atualizar, 5000);
