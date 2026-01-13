import sqlite3
import json

conn = sqlite3.connect('lanchonete.db')
cursor = conn.cursor()

print("=" * 60)
print("VERIFICAÇÃO DE PEDIDOS DE ENTREGA")
print("=" * 60)

# Busca todos os pedidos
cursor.execute('''
    SELECT id, codigo, tipo_entrega, status, status_entrega, bairro, numero, pago, itens
    FROM pedidos 
    ORDER BY id DESC 
    LIMIT 10
''')

pedidos = cursor.fetchall()

if not pedidos:
    print("\n❌ Nenhum pedido encontrado no banco!")
else:
    print(f"\n✅ Total de pedidos encontrados: {len(pedidos)}\n")
    
    entregas = []
    for p in pedidos:
        id, codigo, tipo_entrega, status, status_entrega, bairro, numero, pago, itens = p
        
        print(f"Pedido #{codigo}")
        print(f"  - ID: {id}")
        print(f"  - Tipo Entrega: '{tipo_entrega}'")
        print(f"  - Status: '{status}'")
        print(f"  - Status Entrega: '{status_entrega}'")
        print(f"  - Bairro: '{bairro}'")
        print(f"  - Número: '{numero}'")
        print(f"  - Pago: {pago}")
        
        # Verifica se deve aparecer para romaneio
        if tipo_entrega == 'ENTREGA' and status == 'PRONTO' and status_entrega == 'PENDENTE':
            print(f"  ✅ DEVE APARECER PARA ROMANEIO")
            entregas.append(codigo)
        else:
            print(f"  ❌ NÃO aparece (tipo={tipo_entrega}, status={status}, status_entrega={status_entrega})")
        
        print()
    
    print("=" * 60)
    print(f"Pedidos prontos para romaneio: {len(entregas)}")
    if entregas:
        print(f"Códigos: {', '.join(entregas)}")
    print("=" * 60)

conn.close()
