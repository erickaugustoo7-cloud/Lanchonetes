import sqlite3

def check_schema():
    conn = sqlite3.connect('lanchonete.db')
    cursor = conn.cursor()
    
    print("--- COLUMNS IN PEDIDOS TABLE ---")
    data = cursor.execute("PRAGMA table_info(pedidos)")
    columns = [row[1] for row in data.fetchall()]
    print(columns)
    
    missing = []
    for col in ['romaneio_id', 'status_entrega', 'bairro', 'numero', 'tipo_entrega']:
        if col not in columns:
            missing.append(col)
            
    if missing:
        print(f"\nMISSING COLUMNS: {missing}")
    else:
        print("\nAll expected columns present.")
        
    conn.close()

if __name__ == "__main__":
    check_schema()
