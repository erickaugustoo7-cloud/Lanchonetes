const API_URL = 'http://127.0.0.1:5000/api';
const PEDIDOS_CONTAINER = document.getElementById('pedidos-container');
const STATUS_COZINHA = document.getElementById('status-cozinha');

// Filtro de Data
let filtroData = 'hoje'; // 'hoje' ou 'todos'

function toggleFiltroData() {
    filtroData = filtroData === 'hoje' ? 'todos' : 'hoje';
    const btn = document.getElementById('btn-filtro-data');
    if (btn) {
        btn.textContent = filtroData === 'hoje' ? '📅 Ver Todos' : '📅 Ver Hoje';
        btn.className = filtroData === 'hoje'
            ? "bg-blue-100 text-blue-700 px-4 py-2 rounded-lg font-bold hover:bg-blue-200 transition ml-4"
            : "bg-gray-100 text-gray-700 px-4 py-2 rounded-lg font-bold hover:bg-gray-200 transition ml-4";
    }
    carregarPedidos();
}

function renderizarPedidos(pedidos) {
    const container = PEDIDOS_CONTAINER;

    if (pedidos.length === 0) {
        container.innerHTML = `
            <div class="col-span-full flex flex-col items-center justify-center text-gray-400 py-20">
                <i class="fas fa-check-circle text-6xl mb-4"></i>
                <p class="text-2xl font-medium">Tudo tranquilo por aqui</p>
            </div>
        `;
        return;
    }

    container.innerHTML = pedidos.map(p => {
        const isPronto = p.status === "PRONTO";
        const isEntrega = p.tipo_entrega === 'ENTREGA';
        const isSaiuEntrega = p.status_entrega === 'SAIU_ENTREGA';

        // Identificação do Cliente/Mesa
        const titulo = p.mesa ? `Mesa ${p.mesa}` : (p.cliente.nome || 'Cliente');
        const subtitulo = p.mesa ? (p.responsavel_mesa || 'Sem responsável') : (isEntrega ? 'Entrega' : 'Balcão');

        // Data/Hora
        // Se tiver data_pedido (YYYY-MM-DD HH:MM:SS), formata. Se não, usa hora.
        let dataHoraDisplay = p.hora;
        if (p.data_pedido) {
            const dataObj = new Date(p.data_pedido);
            const dia = dataObj.getDate().toString().padStart(2, '0');
            const mes = (dataObj.getMonth() + 1).toString().padStart(2, '0');
            const hora = dataObj.getHours().toString().padStart(2, '0');
            const min = dataObj.getMinutes().toString().padStart(2, '0');
            dataHoraDisplay = `${dia}/${mes} ${hora}:${min}`;
        }

        // Label do Status
        let statusLabel = 'PREPARANDO';
        let statusClass = 'bg-orange-100 text-orange-700';
        let iconClass = 'clock';

        if (isPronto) {
            if (p.mesa) {
                statusLabel = 'SERVIDO';
                statusClass = 'bg-blue-100 text-blue-700';
                iconClass = 'concierge-bell';
            } else if (isEntrega) {
                if (isSaiuEntrega) {
                    statusLabel = 'SAIU ENTREGA';
                    statusClass = 'bg-purple-100 text-purple-700';
                    iconClass = 'motorcycle';
                } else {
                    statusLabel = 'PRONTO ENTREGA';
                    statusClass = 'bg-green-100 text-green-700';
                    iconClass = 'check-circle';
                }
            } else {
                statusLabel = 'PRONTO RETIRADA';
                statusClass = 'bg-green-100 text-green-700';
                iconClass = 'check-circle';
            }
        }

        const itensHTML = p.itens.map(i => `
            <div class="py-2 border-b border-gray-100 last:border-0">
                <div class="flex justify-between items-center">
                    <div class="flex items-center">
                        <span class="bg-orange-100 text-orange-700 font-bold w-8 h-8 rounded-full flex items-center justify-center mr-3 text-sm">
                            ${i.quantidade}
                        </span>
                        <div class="flex flex-col">
                            <span class="text-gray-700 font-medium text-lg leading-tight mb-1">${i.nome}</span>
                            ${i.adicionais && i.adicionais.length > 0 ? `
                                <div class="pl-0 space-y-1">
                                    ${i.adicionais.map(add => `
                                        <p class="text-sm text-gray-500 flex items-center">
                                            <i class="fas fa-plus text-xs text-orange-500 mr-1"></i> ${add.nome}
                                        </p>
                                    `).join('')}
                                </div>
                            ` : ''}
                        </div>
                    </div>
                </div>
            </div>
        `).join('');

        return `
            <div class="bg-white rounded-2xl shadow-lg overflow-hidden border border-gray-100 flex flex-col h-full transform transition hover:scale-[1.02]">
                <div class="p-6 ${isPronto ? 'bg-green-50' : 'bg-orange-50'} border-b border-gray-100">
                    <div class="flex justify-between items-start mb-2">
                        <div>
                            <h2 class="text-2xl font-bold text-gray-800">${titulo}</h2>
                            <p class="text-xs text-gray-500 font-bold mt-1"><i class="far fa-clock mr-1"></i>${dataHoraDisplay}</p>
                        </div>
                        <span class="text-sm font-bold px-3 py-1 rounded-full ${statusClass}">
                            <i class="fas fa-${iconClass} mr-2"></i>${statusLabel}
                        </span>
                    </div>
                    <p class="text-gray-600 font-medium flex items-center mt-2">
                        <i class="fas fa-${p.mesa ? 'users' : 'user'} mr-2 opacity-60"></i>${subtitulo}
                    </p>
                </div>
                
                <div class="p-6 flex-1 overflow-y-auto max-h-96 custom-scrollbar">
                    <div class="space-y-1">
                        ${itensHTML}
                    </div>
                </div>

                <div class="p-6 bg-gray-50 border-t border-gray-100 mt-auto">
                    <button ${isPronto ? 'disabled' : ''}
                        onclick="atualizarStatus('${p.id}', 'PRONTO')"
                        class="w-full py-4 rounded-xl font-bold text-lg shadow-md transition flex items-center justify-center
                        ${isPronto
                ? 'bg-gray-300 text-gray-500 cursor-default'
                : 'bg-orange-500 text-white hover:bg-orange-600 hover:shadow-lg'
            }">
                        <i class="fas fa-${isPronto ? 'check' : 'fire'} mr-2"></i>
                        ${isPronto ? 'Concluído' : 'Marcar Pronto'}
                    </button>
                </div>
            </div>
        `;
    }).join('');
}

let ultimosPedidos = [];

async function carregarPedidos() {
    try {
        const res = await fetch(`${API_URL}/pedidos`);
        let pedidos = await res.json();

        // Filtro de Data
        if (filtroData === 'hoje') {
            const hoje = new Date().toISOString().split('T')[0];
            pedidos = pedidos.filter(p => {
                if (p.data_pedido) return p.data_pedido.startsWith(hoje);
                return true; // Fallback
            });
        }

        // Ordena: PREPARANDO primeiro, depois por data (mais antigos primeiro)
        pedidos.sort((a, b) => {
            if (a.status === b.status) {
                // Se status igual, ordena por data (mais antigo primeiro para FIFO)
                const dataA = a.data_pedido || a.hora;
                const dataB = b.data_pedido || b.hora;
                return dataA > dataB ? 1 : -1;
            }
            return a.status === 'PREPARANDO' ? -1 : 1;
        });

        // Verifica novos pedidos para alerta sonoro (apenas se for de hoje/recente)
        const novos = pedidos.filter(p => !ultimosPedidos.includes(p.id) && p.status === 'PREPARANDO');
        if (novos.length > 0 && ultimosPedidos.length > 0) {
            tocarAlerta();
        }
        ultimosPedidos = pedidos.map(p => p.id);

        renderizarPedidos(pedidos);

        if (STATUS_COZINHA) {
            STATUS_COZINHA.innerHTML = `<span class="inline-block w-2 h-2 rounded-full bg-green-500 mr-2"></span>Atualizado em tempo real`;
            STATUS_COZINHA.className = "text-center mb-8 text-sm font-medium text-gray-500 bg-white inline-block px-4 py-1 rounded-full shadow-sm mx-auto";
        }
    } catch (err) {
        console.error(err);
        if (STATUS_COZINHA) {
            STATUS_COZINHA.textContent = "Desconectado";
            STATUS_COZINHA.className = "text-center mb-8 text-sm font-bold text-red-500";
        }
    }
}

function tocarAlerta() {
    const audio = new Audio('https://assets.mixkit.co/active_storage/sfx/2869/2869-preview.mp3');
    audio.play().catch(e => console.log("Audio play failed", e));

    if ('speechSynthesis' in window) {
        const msg = new SpeechSynthesisUtterance("Novo pedido na cozinha");
        msg.lang = 'pt-BR';
        window.speechSynthesis.speak(msg);
    }
}

async function atualizarStatus(id, status) {
    if (status === 'PRONTO') {
        try {
            await fetch(`${API_URL}/pedido/${id}/pronto`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' }
            });
            carregarPedidos();
        } catch (e) {
            console.error(e);
            alert("Erro ao atualizar status");
        }
    }
}

window.atualizarStatus = atualizarStatus;

// Adiciona botão de filtro se não existir
if (!document.getElementById('btn-filtro-data')) {
    const header = document.querySelector('header div');
    if (header) {
        const btn = document.createElement('button');
        btn.id = 'btn-filtro-data';
        btn.textContent = '📅 Ver Todos';
        btn.className = "bg-blue-100 text-blue-700 px-4 py-2 rounded-lg font-bold hover:bg-blue-200 transition ml-4";
        btn.onclick = toggleFiltroData;
        header.appendChild(btn);
    }
}

carregarPedidos();
setInterval(carregarPedidos, 5000);