import sqlite3
import json
import os
from datetime import datetime
import uuid

DB_NAME = 'lanchonete.db'

def get_db_connection():
    conn = sqlite3.connect(DB_NAME)
    conn.row_factory = sqlite3.Row
    return conn

def init_db():
    conn = get_db_connection()
    c = conn.cursor()
    
    # Tabela de Pedidos
    c.execute('''
        CREATE TABLE IF NOT EXISTS pedidos (
            id TEXT PRIMARY KEY,
            codigo TEXT,
            hora TEXT,
            status TEXT,
            total REAL,
            pagamento TEXT,
            cliente_nome TEXT,
            cliente_telefone TEXT,
            cliente_endereco TEXT,
            itens TEXT,
            mesa TEXT,
            pago INTEGER DEFAULT 0,
            responsavel_mesa TEXT,
            tipo_entrega TEXT,
            bairro TEXT,
            numero TEXT,
            destinatario TEXT,
            metodo_pagamento TEXT,
            valor_pago REAL DEFAULT 0,
            status_entrega TEXT,
            romaneio_id TEXT,
            data_pedido TEXT
        )
    ''')

    # Tabela de Romaneios
    c.execute('''
        CREATE TABLE IF NOT EXISTS romaneios (
            id TEXT PRIMARY KEY,
            motorista TEXT,
            data_saida TEXT,
            data_retorno TEXT,
            status TEXT
        )
    ''')
    
    # Migration simples para adicionar colunas se não existirem
    try:
        c.execute('ALTER TABLE pedidos ADD COLUMN mesa TEXT')
    except sqlite3.OperationalError:
        pass 

    try:
        c.execute('ALTER TABLE pedidos ADD COLUMN pago INTEGER DEFAULT 0')
    except sqlite3.OperationalError:
        pass

    # Novas colunas
    for col in ['responsavel_mesa', 'tipo_entrega', 'bairro', 'numero', 'destinatario', 'metodo_pagamento', 'valor_pago', 'status_entrega', 'romaneio_id', 'data_pedido']:
        try:
            c.execute(f'ALTER TABLE pedidos ADD COLUMN {col} TEXT') # SQLite é flexível com tipos, mas valor_pago idealmente REAL
        except sqlite3.OperationalError:
            pass
    
    conn.commit()
    conn.close()

def add_pedido(pedido):
    conn = get_db_connection()
    c = conn.cursor()
    c.execute('''
        INSERT INTO pedidos (id, codigo, hora, status, total, pagamento, cliente_nome, cliente_telefone, cliente_endereco, itens, mesa, pago, responsavel_mesa, tipo_entrega, bairro, numero, destinatario, metodo_pagamento, valor_pago, status_entrega, romaneio_id, data_pedido)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    ''', (
        pedido['id'],
        pedido['codigo'],
        pedido['hora'],
        pedido['status'],
        pedido['total'],
        pedido['pagamento'],
        pedido['cliente']['nome'],
        pedido['cliente']['telefone'],
        pedido['cliente']['endereco'],
        json.dumps(pedido['itens'], ensure_ascii=False),
        pedido.get('mesa', ''),
        0, # Default não pago
        pedido.get('responsavel_mesa', ''),
        pedido.get('tipo_entrega', ''),
        pedido.get('bairro', ''),
        pedido.get('numero', ''),
        pedido.get('destinatario', ''),
        pedido.get('metodo_pagamento', ''),
        0.0, # Valor pago inicial
        'PENDENTE', # status_entrega
        '', # romaneio_id
        pedido.get('data_pedido', datetime.now().strftime("%Y-%m-%d %H:%M:%S"))
    ))
    conn.commit()
    conn.close()

def get_pedidos():
    conn = get_db_connection()
    pedidos = conn.execute('SELECT * FROM pedidos ORDER BY hora DESC').fetchall()
    conn.close()
    
    lista = []
    for p in pedidos:
        # Garante que mesa existe no dict
        mesa = p['mesa'] if 'mesa' in p.keys() and p['mesa'] else ""
        # Garante que pago existe
        pago = bool(p['pago']) if 'pago' in p.keys() else False
        
        lista.append({
            "id": p['id'],
            "codigo": p['codigo'],
            "hora": p['hora'],
            "status": p['status'],
            "total": p['total'],
            "pagamento": p['pagamento'],
            "cliente": {
                "nome": p['cliente_nome'],
                "telefone": p['cliente_telefone'],
                "endereco": p['cliente_endereco']
            },
            "itens": json.loads(p['itens']),
            "mesa": mesa,
            "pago": pago,
            "responsavel_mesa": p['responsavel_mesa'] if 'responsavel_mesa' in p.keys() else "",
            "tipo_entrega": p['tipo_entrega'] if 'tipo_entrega' in p.keys() else "",
            "bairro": p['bairro'] if 'bairro' in p.keys() else "",
            "numero": p['numero'] if 'numero' in p.keys() else "",
            "destinatario": p['destinatario'] if 'destinatario' in p.keys() else "",
            "metodo_pagamento": p['metodo_pagamento'] if 'metodo_pagamento' in p.keys() else "",
            "valor_pago": p['valor_pago'] if 'valor_pago' in p.keys() and p['valor_pago'] else 0.0,
            "status_entrega": p['status_entrega'] if 'status_entrega' in p.keys() else "PENDENTE",
            "romaneio_id": p['romaneio_id'] if 'romaneio_id' in p.keys() else "",
            "data_pedido": p['data_pedido'] if 'data_pedido' in p.keys() else p['hora'] # Fallback
        })
    return lista

def update_pedido_status(id, status):
    conn = get_db_connection()
    conn.execute('UPDATE pedidos SET status = ? WHERE id = ?', (status, id))
    conn.commit()
    conn.close()

def mark_paid(id):
    conn = get_db_connection()
    conn.execute('UPDATE pedidos SET pago = 1, valor_pago = total WHERE id = ?', (id,))
    conn.commit()
    conn.close()

def mark_partially_paid(id, valor, metodo_pagamento=None):
    conn = get_db_connection()
    # Soma ao valor já pago
    conn.execute('UPDATE pedidos SET valor_pago = COALESCE(valor_pago, 0) + ? WHERE id = ?', (valor, id))
    
    # Atualiza método de pagamento se fornecido
    if metodo_pagamento:
        conn.execute('UPDATE pedidos SET metodo_pagamento = ? WHERE id = ?', (metodo_pagamento, id))

    # Se valor pago >= total, marca como pago
    conn.execute('UPDATE pedidos SET pago = 1 WHERE id = ? AND valor_pago >= total', (id,))
    conn.commit()
    conn.close()

def get_unpaid_order_by_table(mesa):
    conn = get_db_connection()
    row = conn.execute('SELECT * FROM pedidos WHERE mesa = ? AND pago = 0', (mesa,)).fetchone()
    conn.close()
    return row

def update_order_add_items(order_id, new_items, additional_total, new_responsible=None):
    conn = get_db_connection()
    row = conn.execute('SELECT itens, responsavel_mesa FROM pedidos WHERE id = ?', (order_id,)).fetchone()
    if row:
        existing_items = json.loads(row['itens'])
        existing_items.extend(new_items)
        updated_items_json = json.dumps(existing_items, ensure_ascii=False)
        
        # Update responsible if provided and different
        current_responsible = row['responsavel_mesa']
        final_responsible = new_responsible if new_responsible else current_responsible

        # IMPORTANT: Revert status to PREPARANDO so kitchen sees the new items
        conn.execute('UPDATE pedidos SET itens = ?, total = total + ?, responsavel_mesa = ?, status = ? WHERE id = ?', 
                     (updated_items_json, additional_total, final_responsible, 'PREPARANDO', order_id))
    conn.commit()
    conn.close()

    conn.commit()
    conn.close()

def create_romaneio(motorista, pedidos_ids):
    conn = get_db_connection()
    romaneio_id = str(uuid.uuid4())
    data_saida = datetime.now().strftime("%Y-%m-%d %H:%M:%S")
    
    conn.execute('INSERT INTO romaneios (id, motorista, data_saida, status) VALUES (?, ?, ?, ?)', 
                 (romaneio_id, motorista, data_saida, 'EM_ENTREGA'))
    
    for pid in pedidos_ids:
        conn.execute('UPDATE pedidos SET romaneio_id = ?, status_entrega = ? WHERE id = ?', 
                     (romaneio_id, 'SAIU_ENTREGA', pid))
        
    conn.commit()
    conn.close()
    return romaneio_id

def close_romaneio(romaneio_id):
    conn = get_db_connection()
    data_retorno = datetime.now().strftime("%Y-%m-%d %H:%M:%S")
    
    conn.execute('UPDATE romaneios SET status = ?, data_retorno = ? WHERE id = ?', 
                 ('FINALIZADO', data_retorno, romaneio_id))
    
    # Marca pedidos como entregues e pagos (se for o fluxo desejado)
    conn.execute('UPDATE pedidos SET status_entrega = ?, pago = 1, valor_pago = total WHERE romaneio_id = ?', 
                 ('ENTREGUE', romaneio_id))
                 
    conn.commit()
    conn.close()

def get_romaneios_abertos():
    conn = get_db_connection()
    romaneios = conn.execute('SELECT * FROM romaneios WHERE status = "EM_ENTREGA"').fetchall()
    conn.close()
    return [dict(r) for r in romaneios]

# Inicializa o banco ao importar
init_db()
def create_romaneio(motorista, pedidos_ids):
    conn = get_db_connection()
    c = conn.cursor()
    
    romaneio_id = str(uuid.uuid4())[:8]
    agora = datetime.now().strftime("%Y-%m-%d %H:%M:%S")
    
    # Cria Romaneio
    c.execute('INSERT INTO romaneios (id, motorista, data_saida, status) VALUES (?, ?, ?, ?)',
              (romaneio_id, motorista, agora, 'EM_ENTREGA'))
              
    # Atualiza Pedidos
    for pid in pedidos_ids:
        c.execute('UPDATE pedidos SET romaneio_id = ?, status_entrega = ? WHERE id = ?',
                  (romaneio_id, 'SAIU_ENTREGA', pid))
                  
    conn.commit()
    conn.close()
    return {"id": romaneio_id, "motorista": motorista, "data_saida": agora}
