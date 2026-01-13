import sqlite3
import json

DB_NAME = 'lanchonete.db'

def verify():
    try:
        conn = sqlite3.connect(DB_NAME)
        conn.row_factory = sqlite3.Row
        cursor = conn.cursor()
        
        print(f"--- Verificando {DB_NAME} ---")
        
        # Check tables
        cursor.execute("SELECT name FROM sqlite_master WHERE type='table';")
        tables = cursor.fetchall()
        print("Tabelas encontradas:", [t['name'] for t in tables])
        
        # Check pedidos
        print("\n--- Pedidos ---")
        pedidos = cursor.execute("SELECT * FROM pedidos").fetchall()
        if not pedidos:
            print("Nenhum pedido encontrado.")
        else:
            for p in pedidos:
                print(f"ID: {p['id']}")
                print(f"Código: {p['codigo']}")
                print(f"Status: {p['status']}")
                print(f"Total: {p['total']}")
                print(f"Cliente: {p['cliente_nome']}")
                print("-" * 20)
                
        conn.close()
        print("\nVerificação concluída com sucesso.")
        
    except Exception as e:
        print(f"Erro ao verificar banco de dados: {e}")

if __name__ == "__main__":
    verify()
