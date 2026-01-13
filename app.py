from flask import Flask, jsonify, request, send_from_directory
from flask_cors import CORS
import json, uuid, os
from datetime import datetime
import logging
import database

# Configuração de Logging
logging.basicConfig(level=logging.INFO, format='%(asctime)s - %(levelname)s - %(message)s')
logger = logging.getLogger(__name__)

app = Flask(__name__, static_folder=None)
CORS(app)

# Garante arquivos (apenas cardapio.json agora)
if not os.path.exists('cardapio.json'):
    with open('cardapio.json', 'w', encoding='utf-8') as file:
        json.dump([], file)

@app.route('/')
def index():
    return send_from_directory('.', 'index.html')

@app.route('/<path:filename>')
def arquivos(filename):
    return send_from_directory('.', filename)

@app.route('/api/cardapio')
def cardapio():
    try:
        with open('cardapio.json', 'r', encoding='utf-8') as f:
            return jsonify(json.load(f))
    except Exception as e:
        logger.error(f"Erro ao ler cardapio: {e}")
        return jsonify([]), 500

@app.route('/api/pedidos')
def pedidos():
    try:
        return jsonify(database.get_pedidos())
    except Exception as e:
        logger.error(f"Erro ao ler pedidos: {e}")
        return jsonify([]), 500

@app.route('/api/pedido', methods=['POST'])
def novo_pedido():
    dados = request.get_json()
    
    # Validação Básica
    if not dados or 'itens' not in dados or not dados['itens']:
        return jsonify({"erro": "Dados inválidos ou carrinho vazio"}), 400
    
    # Validação Cliente (se não for mesa)
    if not dados.get('mesa') and ('cliente' not in dados or not dados['cliente'].get('nome')):
        return jsonify({"erro": "Dados do cliente incompletos"}), 400

    # Lógica de Agrupamento de Pedidos por Mesa
    if dados.get('mesa'):
        pedido_existente = database.get_unpaid_order_by_table(dados['mesa'])
        if pedido_existente:
            try:
                database.update_order_add_items(
                    pedido_existente['id'], 
                    dados['itens'], 
                    dados.get("total", 0),
                    dados.get("responsavel_mesa")
                )
                logger.info(f"PEDIDO ATUALIZADO MESA {dados['mesa']} - #{pedido_existente['codigo']}")
                return jsonify({"ok": True, "codigo": pedido_existente['codigo']}), 200
            except Exception as e:
                logger.error(f"Erro ao atualizar pedido da mesa: {e}")
                return jsonify({"erro": "Erro ao atualizar pedido"}), 500

    pedido = {
        "id": str(uuid.uuid4()),
        "codigo": str(uuid.uuid4())[:4].upper(),
        "hora": datetime.now().strftime("%H:%M"),
        "status": "PREPARANDO",
        "total": dados.get("total", 0),
        "pagamento": dados.get("pagamento", "Dinheiro"),
        "cliente": dados.get("cliente", {"nome": "Cliente", "telefone": "", "endereco": ""}),
        "itens": dados["itens"],
        "mesa": dados.get("mesa", ""),
        "responsavel_mesa": dados.get("responsavel_mesa", ""),
        "tipo_entrega": dados.get("tipo_entrega", ""),
        "bairro": dados.get("bairro", ""),
        "numero": dados.get("numero", ""),
        "destinatario": dados.get("destinatario", ""),
        "metodo_pagamento": dados.get("metodo_pagamento", "")
    }

    try:
        database.add_pedido(pedido)

        # LOGGING
        logger.info("=" * 40)
        if pedido['mesa']:
            logger.info(f"NOVO PEDIDO MESA {pedido['mesa']} - #{pedido['codigo']}")
            logger.info(f"Responsável: {pedido['responsavel_mesa']}")
        else:
            logger.info(f"NOVO PEDIDO #{pedido['codigo']} - R$ {pedido['total']:.2f}")
            logger.info(f"Tipo: {pedido['tipo_entrega']}")
        logger.info("=" * 40)

        return jsonify({"ok": True, "codigo": pedido['codigo']}), 201
    except Exception as e:
        logger.error(f"Erro ao salvar pedido: {e}")
        return jsonify({"erro": "Erro interno ao salvar pedido"}), 500

@app.route('/api/pedido/<id>/pronto', methods=['POST'])
def marcar_pronto(id):
    try:
        database.update_pedido_status(id, "PRONTO")
        logger.info(f"Pedido {id} MARCADO COMO PRONTO!")
        return jsonify({"ok": True})
    except Exception as e:
        logger.error(f"Erro ao atualizar pedido: {e}")
        return jsonify({"erro": "Erro interno"}), 500

@app.route('/api/pedido/<id>/pagar', methods=['POST'])
def marcar_pago(id):
    try:
        database.mark_paid(id)
        logger.info(f"Pedido {id} MARCADO COMO PAGO!")
        return jsonify({"ok": True})
    except Exception as e:
        logger.error(f"Erro ao pagar pedido: {e}")
        return jsonify({"erro": "Erro interno"}), 500

@app.route('/api/pedido/<id>/pagar_parcial', methods=['POST'])
def pagar_parcial(id):
    try:
        dados = request.get_json()
        valor = dados.get('valor', 0)
        metodo = dados.get('metodo_pagamento')
        
        if valor <= 0:
            return jsonify({"erro": "Valor inválido"}), 400
            
        database.mark_partially_paid(id, valor, metodo)
        logger.info(f"Pedido {id} PAGAMENTO PARCIAL: R$ {valor} - {metodo}")
        return jsonify({"ok": True})
    except Exception as e:
        logger.error(f"Erro ao pagar parcial: {e}")
        return jsonify({"erro": "Erro interno"}), 500

@app.route('/api/mesa/<mesa>/status')
def status_mesa(mesa):
    try:
        # Busca pedidos da mesa que não estão pagos
        pedidos = database.get_pedidos()
        pedidos_mesa = [p for p in pedidos if p['mesa'] == mesa and not p['pago']]
        
        if not pedidos_mesa:
            return jsonify({"aberta": False})
        
        # Pega o responsável do primeiro pedido
        responsavel = next((p['responsavel_mesa'] for p in pedidos_mesa if p['responsavel_mesa']), "")
        
        return jsonify({
            "aberta": True,
            "responsavel": responsavel,
            "total_pendente": sum(p['total'] for p in pedidos_mesa)
        })
    except Exception as e:
        logger.error(f"Erro ao verificar mesa: {e}")
        return jsonify({"erro": "Erro interno"}), 500



@app.route('/api/romaneio/fechar', methods=['POST'])
def fechar_romaneio():
    try:
        dados = request.get_json()
        romaneio_id = dados.get('id')
        
        if not romaneio_id:
            return jsonify({"erro": "ID inválido"}), 400
            
        database.close_romaneio(romaneio_id)
        logger.info(f"ROMANEIO FECHADO: {romaneio_id}")
        return jsonify({"ok": True})
    except Exception as e:
        logger.error(f"Erro ao fechar romaneio: {e}")
        return jsonify({"erro": "Erro interno"}), 500

@app.route('/api/romaneios/abertos')
def romaneios_abertos():
    try:
        return jsonify(database.get_romaneios_abertos())
    except Exception as e:
        logger.error(f"Erro ao listar romaneios: {e}")
        return jsonify({"erro": "Erro interno"}), 500

@app.route('/api/romaneios', methods=['POST'])
def criar_romaneio():
    try:
        dados = request.get_json()
        motorista = dados.get('motorista')
        pedidos_ids = dados.get('pedidos')
        
        if not motorista or not pedidos_ids:
            return jsonify({"erro": "Dados inválidos"}), 400
            
        romaneio = database.create_romaneio(motorista, pedidos_ids)
        logger.info(f"ROMANEIO CRIADO: {romaneio['id']} - {motorista} ({len(pedidos_ids)} pedidos)")
        return jsonify(romaneio)
    except Exception as e:
        logger.error(f"Erro ao criar romaneio: {e}")
        return jsonify({"erro": f"Erro interno: {str(e)}"}), 500

if __name__ == '__main__':
    logger.info("SISTEMA PREMIUM LANCHES INICIADO -> http://127.0.0.1:5000")
    logger.info("Acesso na rede local: http://<SEU_IP>:5000")
    app.run(host='0.0.0.0', port=5000, debug=False)